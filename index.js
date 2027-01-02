/**
 * Host side for @local/dsh-local-tweaks:
 * 1. Persists per-feature toggle & Tarkov Lite state in plugin-data/dsh-local-tweaks/settings.json
 *    and exposes GET/POST /api/local-tweaks.settings.
 * 2. Serves GET /api/local-tweaks.sfx for custom or fallback task status sound effects.
 * 3. Serves read-only GET /api/local-tweaks.perf-patches for on-demand patch status inspection.
 */

import { existsSync, readFileSync } from 'node:fs'
import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { inspectPerfPatchStatus } from './scripts/patch-third-party-perf.mjs'

export const name = 'local-tweaks'
export const inject = ['connection']

const SETTINGS_ROUTE = '/api/local-tweaks.settings'
const SFX_ROUTE = '/api/local-tweaks.sfx'
const PERF_PATCHES_ROUTE = '/api/local-tweaks.perf-patches'
const ALLOWED_SFX_TYPES = new Set(['done', 'approval', 'error', 'tool_error'])
const MAX_SFX_BYTES = 5 * 1024 * 1024
const PLUGIN_ROOT = dirname(fileURLToPath(import.meta.url))
const BUNDLED_SFX_DIR = join(PLUGIN_ROOT, 'assets', 'sfx')
const PERF_PATCH_SCRIPT_PATH = join(PLUGIN_ROOT, 'scripts', 'patch-third-party-perf.mjs')

export const DEFAULT_SETTINGS = Object.freeze({
  adaptiveHeader: true,
  sessionExport: true,
  tarkovBanner: true,
  tarkovBannerText1: '注意！这是“Deepseek Harness”的Beta测试版本。',
  tarkovBannerText2: 'Beta测试版本不代表本产品的最终质量。感谢您的理解和支持，祝你好运！',
  tarkovBannerOpacity: 0.55,
  tarkovSfx: true,
  tarkovSfxVolume: 30,
})

function clampNumber(raw, fallback, min, max, stepDecimals = 0) {
  if (raw === undefined || raw === null || raw === '') return fallback
  const num = Number(raw)
  if (!Number.isFinite(num)) return fallback
  const factor = 10 ** stepDecimals
  const rounded = stepDecimals > 0 ? Math.round(num * factor) / factor : Math.round(num)
  return Math.min(max, Math.max(min, rounded))
}

export function sanitizeSettings(raw, fallback = DEFAULT_SETTINGS) {
  const source = raw && typeof raw === 'object' ? raw : {}
  return {
    adaptiveHeader: typeof source.adaptiveHeader === 'boolean' ? source.adaptiveHeader : fallback.adaptiveHeader,
    sessionExport: typeof source.sessionExport === 'boolean' ? source.sessionExport : fallback.sessionExport,
    tarkovBanner: typeof source.tarkovBanner === 'boolean' ? source.tarkovBanner : fallback.tarkovBanner,
    tarkovBannerText1:
      typeof source.tarkovBannerText1 === 'string'
        ? source.tarkovBannerText1.slice(0, 240)
        : fallback.tarkovBannerText1,
    tarkovBannerText2:
      typeof source.tarkovBannerText2 === 'string'
        ? source.tarkovBannerText2.slice(0, 240)
        : fallback.tarkovBannerText2,
    tarkovBannerOpacity: clampNumber(source.tarkovBannerOpacity, fallback.tarkovBannerOpacity, 0.2, 1, 2),
    tarkovSfx: typeof source.tarkovSfx === 'boolean' ? source.tarkovSfx : fallback.tarkovSfx,
    tarkovSfxVolume: clampNumber(source.tarkovSfxVolume, fallback.tarkovSfxVolume, 0, 100, 0),
  }
}

function safeGet(ctx, service) {
  try {
    return typeof ctx?.get === 'function' ? ctx.get(service) : undefined
  } catch {
    return undefined
  }
}

function resolveDshHome(ctx) {
  const provided = safeGet(ctx, 'dshHomePath')
  if (typeof provided === 'function') {
    try {
      const value = provided()
      if (typeof value === 'string' && value !== '') return value
    } catch {
      // Fall through to default home directory.
    }
  }
  return join(homedir(), '.dsh')
}

function resolveProfileDir(ctx, config) {
  if (typeof config?.profileDir === 'string' && config.profileDir !== '') {
    return config.profileDir
  }
  const profileDir = safeGet(ctx, 'profileContext')?.dir
  if (typeof profileDir === 'string' && profileDir !== '') {
    return profileDir
  }
  return join(resolveDshHome(ctx), 'profiles', 'desktop')
}

function resolveSettingsPath(ctx, config) {
  if (typeof config?.settingsPath === 'string' && config.settingsPath !== '') {
    return config.settingsPath
  }
  return join(resolveProfileDir(ctx, config), 'plugin-data', 'dsh-local-tweaks', 'settings.json')
}

function resolveBundledSfxDir(config) {
  if (config?.bundledSfxDir === null) return null
  if (typeof config?.bundledSfxDir === 'string' && config.bundledSfxDir !== '') {
    return config.bundledSfxDir
  }
  return BUNDLED_SFX_DIR
}

function loadInitialSettings(settingsPath, config) {
  const configFallback = sanitizeSettings(config, DEFAULT_SETTINGS)
  if (!existsSync(settingsPath)) return configFallback
  try {
    const parsed = JSON.parse(readFileSync(settingsPath, 'utf8'))
    return sanitizeSettings(parsed, configFallback)
  } catch {
    return configFallback
  }
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  })
}

async function respondSfx(request, bundledSfxDir) {
  const url = new URL(request.url)
  const type = url.searchParams.get('type')
  if (!type || !ALLOWED_SFX_TYPES.has(type)) {
    return new Response('invalid sfx type', { status: 400 })
  }

  if (bundledSfxDir) {
    const assetPath = join(bundledSfxDir, `${type}.m4a`)
    try {
      const buffer = await readFile(assetPath)
      if (buffer.length > 0 && buffer.length <= MAX_SFX_BYTES) {
        return new Response(buffer, {
          status: 200,
          headers: {
            'content-type': 'audio/mp4',
            'x-content-type-options': 'nosniff',
            'cache-control': 'no-store',
          },
        })
      }
    } catch {
      // Fall through to 204 so the client uses its synthesized chime.
    }
  }

  return new Response(null, {
    status: 204,
    headers: {
      'cache-control': 'no-store',
    },
  })
}

export function apply(ctx, config = {}) {
  const profileDir = resolveProfileDir(ctx, config)
  const settingsPath = resolveSettingsPath(ctx, config)
  const perfPatchScriptPath =
    typeof config?.perfPatchScriptPath === 'string' && config.perfPatchScriptPath !== ''
      ? config.perfPatchScriptPath
      : PERF_PATCH_SCRIPT_PATH
  const bundledSfxDir = resolveBundledSfxDir(config)
  let state = loadInitialSettings(settingsPath, config)
  let writeChain = Promise.resolve()
  let writeSeq = 0

  const persist = (next) => {
    const task = writeChain.then(async () => {
      await mkdir(dirname(settingsPath), { recursive: true })
      const tempPath = `${settingsPath}.${process.pid}.${Date.now()}.${++writeSeq}.tmp`
      try {
        await writeFile(tempPath, `${JSON.stringify(next, null, 2)}\n`, 'utf8')
        await rename(tempPath, settingsPath)
        state = next
      } catch (error) {
        await unlink(tempPath).catch(() => {})
        throw error
      }
    })
    writeChain = task.catch(() => {})
    return task
  }

  ctx.effect(() => {
    const connection = safeGet(ctx, 'connection')
    if (connection === undefined) return () => {}

    const disposeSettings = connection.fetch.register({
      path: SETTINGS_ROUTE,
      methods: ['GET', 'POST'],
      requestBody: 'buffered',
      fetch: async (request) => {
        if (request.method === 'GET') {
          return jsonResponse(state)
        }
        let body
        try {
          body = await request.json()
        } catch {
          return jsonResponse({ error: 'invalid json body' }, 400)
        }
        if (!body || typeof body !== 'object' || Array.isArray(body)) {
          return jsonResponse({ error: 'settings payload must be an object' }, 400)
        }
        const next = sanitizeSettings(body, state)
        try {
          await persist(next)
        } catch (error) {
          return jsonResponse({
            error: `failed to persist settings: ${error instanceof Error ? error.message : String(error)}`,
          }, 500)
        }
        return jsonResponse(state)
      },
    })

    const disposeSfx = connection.fetch.register({
      path: SFX_ROUTE,
      methods: ['GET'],
      requestBody: 'buffered',
      fetch: (request) => respondSfx(request, bundledSfxDir),
    })

    const disposePerfPatches = connection.fetch.register({
      path: PERF_PATCHES_ROUTE,
      methods: ['GET'],
      requestBody: 'buffered',
      fetch: () => {
        try {
          return jsonResponse(inspectPerfPatchStatus({ profileDir, scriptPath: perfPatchScriptPath }))
        } catch (error) {
          return jsonResponse({
            error: `failed to inspect perf patches: ${error instanceof Error ? error.message : String(error)}`,
          }, 500)
        }
      },
    })

    return () => {
      disposePerfPatches()
      disposeSfx()
      disposeSettings()
    }
  }, 'dsh-local-tweaks: host routes')
}
