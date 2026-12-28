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
const ALLOWED_SFX_MIMES = new Set([
  'audio/mp4',
  'audio/x-m4a',
  'audio/mpeg',
  'audio/ogg',
  'audio/wav',
  'audio/webm',
  'audio/aac',
])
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

/**
 * Resolve the DSH home directory. 0.3.0 exposes `dshHomePath` as a *function*
 * (`dshHomePath(...segments)`), while older builds and hand-built contexts may
 * inject a plain string, so both shapes are accepted.
 */
function resolveDshHome(ctx) {
  const provided = safeGet(ctx, 'dshHomePath')
  if (typeof provided === 'function') {
    try {
      const value = provided()
      if (typeof value === 'string' && value !== '') return value
    } catch {
      // Fall through to the string/home fallbacks.
    }
  }
  if (typeof provided === 'string' && provided !== '') return provided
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

function resolveTarkovPrefsPath(ctx, config) {
  if (config?.tarkovPrefsPath === null) return null
  if (typeof config?.tarkovPrefsPath === 'string' && config.tarkovPrefsPath !== '') {
    return config.tarkovPrefsPath
  }
  return join(resolveDshHome(ctx), 'dsh-tarkov', 'prefs.json')
}

function resolveTarkovSoundsDir(ctx, config) {
  if (config?.tarkovSoundsDir === null) return null
  if (typeof config?.tarkovSoundsDir === 'string' && config.tarkovSoundsDir !== '') {
    return config.tarkovSoundsDir
  }
  return join(resolveDshHome(ctx), 'dsh-tarkov', 'sounds')
}

function resolveBundledSfxDir(config) {
  if (config?.bundledSfxDir === null) return null
  if (typeof config?.bundledSfxDir === 'string' && config.bundledSfxDir !== '') {
    return config.bundledSfxDir
  }
  return BUNDLED_SFX_DIR
}

function resolveTarkovSfxDir(ctx, config) {
  if (config?.tarkovSfxDir === null) return null
  if (typeof config?.tarkovSfxDir === 'string' && config.tarkovSfxDir !== '') {
    return config.tarkovSfxDir
  }
  return join(resolveDshHome(ctx), 'profiles', 'desktop', 'node_modules', 'dsh-theme-tarkov', 'assets', 'sfx')
}

function readTarkovPrefs(tarkovPrefsPath) {
  if (!tarkovPrefsPath || !existsSync(tarkovPrefsPath)) return null
  try {
    const parsed = JSON.parse(readFileSync(tarkovPrefsPath, 'utf8'))
    return parsed && typeof parsed === 'object' ? parsed : null
  } catch {
    return null
  }
}

function loadTarkovSeed(tarkovPrefsPath) {
  const prefs = readTarkovPrefs(tarkovPrefsPath)
  if (!prefs) return {}
  const seed = {}
  if (prefs.banner && typeof prefs.banner === 'object') {
    if (typeof prefs.banner.text1 === 'string') seed.tarkovBannerText1 = prefs.banner.text1
    if (typeof prefs.banner.text2 === 'string') seed.tarkovBannerText2 = prefs.banner.text2
    if (prefs.banner.opacity !== undefined) seed.tarkovBannerOpacity = prefs.banner.opacity
  }
  if (prefs.sfx && typeof prefs.sfx === 'object') {
    if (prefs.sfx.volume !== undefined) seed.tarkovSfxVolume = prefs.sfx.volume
  }
  return seed
}

function loadInitialSettings(settingsPath, config, tarkovPrefsPath) {
  const tarkovFallback = sanitizeSettings(loadTarkovSeed(tarkovPrefsPath), DEFAULT_SETTINGS)
  const configFallback = sanitizeSettings(config, tarkovFallback)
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

async function readTarkovPrefsAsync(tarkovPrefsPath) {
  if (!tarkovPrefsPath) return null
  try {
    const parsed = JSON.parse(await readFile(tarkovPrefsPath, 'utf8'))
    return parsed && typeof parsed === 'object' ? parsed : null
  } catch {
    return null
  }
}

async function respondSfx(request, tarkovPrefsPath, tarkovSoundsDir, bundledSfxDir, tarkovSfxDir) {
  const url = new URL(request.url)
  const type = url.searchParams.get('type')
  if (!type || !ALLOWED_SFX_TYPES.has(type)) {
    return new Response('invalid sfx type', { status: 400 })
  }

  const prefs = await readTarkovPrefsAsync(tarkovPrefsPath)
  const dataUrl = prefs?.sfx?.sounds?.[type]?.dataUrl
  if (typeof dataUrl === 'string' && dataUrl !== '') {
    const match = /^data:([^;,]+);base64,([A-Za-z0-9+/=\s]+)$/.exec(dataUrl)
    if (match) {
      const mime = match[1].trim().toLowerCase()
      if (ALLOWED_SFX_MIMES.has(mime)) {
        try {
          const b64 = match[2].replace(/\s+/g, '')
          const buffer = Buffer.from(b64, 'base64')
          if (buffer.length > 0 && buffer.length <= MAX_SFX_BYTES) {
            return new Response(buffer, {
              status: 200,
              headers: {
                'content-type': mime,
                'x-content-type-options': 'nosniff',
                'cache-control': 'no-store',
              },
            })
          }
        } catch {
          // Fall through to file fallbacks.
        }
      }
    }
  }

  for (const dir of [tarkovSoundsDir, bundledSfxDir, tarkovSfxDir]) {
    if (!dir) continue
    const assetPath = join(dir, `${type}.m4a`)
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
      // Fall through to next fallback / synthesized client chime.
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
  const tarkovPrefsPath = resolveTarkovPrefsPath(ctx, config)
  const tarkovSoundsDir = resolveTarkovSoundsDir(ctx, config)
  const bundledSfxDir = resolveBundledSfxDir(config)
  const tarkovSfxDir = resolveTarkovSfxDir(ctx, config)
  let state = loadInitialSettings(settingsPath, config, tarkovPrefsPath)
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
      fetch: (request) => respondSfx(request, tarkovPrefsPath, tarkovSoundsDir, bundledSfxDir, tarkovSfxDir),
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
