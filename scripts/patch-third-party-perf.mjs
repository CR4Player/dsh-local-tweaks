#!/usr/bin/env node
/**
 * Idempotent performance patcher for always-on third-party DSH plugins:
 * - @michengai/dsh-archive-manager (rAF-coalesce & passive global scroll/resize listeners;
 *   >= 1.10.3 already refactored MutationObserver upstream)
 * - dsh-prompt (relax 300-350ms setInterval loops to 2500ms skipping hidden tabs)
 *
 * Note: dsh-purge >= 1.1.86 refactored upstream (moved to lib/client.js, removed
 * unthrottled body childList MutationObservers, 400ms timer, and backdrop-filter blur)
 * and has been retired from this patcher.
 *
 * Usage:
 *   node scripts/patch-third-party-perf.mjs [--check] [--restore] [--profile-dir <dir>]
 */

import { spawnSync } from 'node:child_process'
import { copyFileSync, existsSync, readFileSync, realpathSync, renameSync, unlinkSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

function parseArgs(argv) {
  let checkOnly = false
  let restore = false
  let profileDir = join(homedir(), '.dsh', 'profiles', 'desktop')

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === '--check') checkOnly = true
    else if (arg === '--restore') restore = true
    else if (arg === '--profile-dir' && argv[i + 1]) {
      profileDir = resolve(argv[++i])
    } else {
      console.error(`Unknown argument: ${arg}`)
      process.exit(2)
    }
  }
  return { checkOnly, restore, profileDir }
}

export const PATCH_SPECS = [
  {
    plugin: '@michengai/dsh-archive-manager',
    relPath: join('node_modules', '@michengai', 'dsh-archive-manager', 'lib', 'client.js'),
    summaryZh: '3 处全局 scroll/resize 监听改为 passive + rAF 合帧',
    summaryEn: 'Coalesce 3 global scroll/resize listeners with passive + rAF',
    patches: [
      {
        id: 'am-reposition',
        marker: '/*dsh-perf-patch:am-reposition*/',
        expectedCount: 1,
        apply(content) {
          const regex =
            /let ([A-Za-z_$][\w$]*)=e\(\(\)=>([A-Za-z_$][\w$]*)\(\),"reposition"\);return window\.addEventListener\("resize",\1\),window\.addEventListener\("scroll",\1,!0\),\(\)=>\{window\.removeEventListener\("resize",\1\),window\.removeEventListener\("scroll",\1,!0\)\}/g
          let count = 0
          const updated = content.replace(regex, (_full, fn, cb) => {
            count++
            return `let ${fn}=e(()=>${cb}(),"reposition"),_dpp_r1=0,_dpp_${fn}=()=>{/*dsh-perf-patch:am-reposition*/if(_dpp_r1)return;_dpp_r1=typeof requestAnimationFrame=="function"?requestAnimationFrame(()=>{_dpp_r1=0;${fn}()}):(${fn}(),0)};return window.addEventListener("resize",_dpp_${fn},{passive:!0}),window.addEventListener("scroll",_dpp_${fn},{capture:!0,passive:!0}),()=>{_dpp_r1&&typeof cancelAnimationFrame=="function"&&cancelAnimationFrame(_dpp_r1),_dpp_r1=0,window.removeEventListener("resize",_dpp_${fn}),window.removeEventListener("scroll",_dpp_${fn},!0)}`
          })
          return { count, updated }
        },
      },
      {
        id: 'am-update-pos',
        marker: '/*dsh-perf-patch:am-update-pos*/',
        expectedCount: 2,
        apply(content) {
          const regex =
            /([A-Za-z_$][\w$]*)\(\),window\.addEventListener\("scroll",\1,!0\),window\.addEventListener\("resize",\1\);let ([A-Za-z_$][\w$]*)=null;return typeof ResizeObserver<"u"&&([A-Za-z_$][\w$]*)\.current&&\(\2=new ResizeObserver\(\1\),\2\.observe\(\3\.current\)\),\(\)=>\{\2\?\.disconnect\(\),window\.removeEventListener\("scroll",\1,!0\),window\.removeEventListener\("resize",\1\)\}/g
          let count = 0
          const updated = content.replace(regex, (_full, fn, ro, ref) => {
            count++
            return `let _dpp_r${count}=0,_dpp_${fn}=()=>{/*dsh-perf-patch:am-update-pos*/if(_dpp_r${count})return;_dpp_r${count}=typeof requestAnimationFrame=="function"?requestAnimationFrame(()=>{_dpp_r${count}=0;${fn}()}):(${fn}(),0)};${fn}(),window.addEventListener("scroll",_dpp_${fn},{capture:!0,passive:!0}),window.addEventListener("resize",_dpp_${fn},{passive:!0});let ${ro}=null;return typeof ResizeObserver<"u"&&${ref}.current&&(${ro}=new ResizeObserver(_dpp_${fn}),${ro}.observe(${ref}.current)),()=>{_dpp_r${count}&&typeof cancelAnimationFrame=="function"&&cancelAnimationFrame(_dpp_r${count}),_dpp_r${count}=0,${ro}?.disconnect(),window.removeEventListener("scroll",_dpp_${fn},!0),window.removeEventListener("resize",_dpp_${fn})}`
          })
          return { count, updated }
        },
      },
    ],
  },
  {
    plugin: 'dsh-prompt',
    relPath: join('node_modules', 'dsh-prompt', 'lib', 'client.js'),
    summaryZh: '2 处 300–350ms 定时器放宽至 2500ms 且切后台跳过',
    summaryEn: 'Relax 2 300–350ms intervals to 2500ms skipping hidden tabs',
    patches: [
      {
        id: 'dp-sync',
        marker: '/*dsh-perf-patch:dp-sync*/',
        expectedCount: 1,
        apply(content) {
          return replaceExact(
            content,
            'const timer = setInterval(sync, 350);',
            'const timer = setInterval(() => { if (!document.hidden) sync(); }, 2500);/*dsh-perf-patch:dp-sync*/',
            1,
          )
        },
      },
      {
        id: 'dp-push',
        marker: '/*dsh-perf-patch:dp-push*/',
        expectedCount: 1,
        apply(content) {
          return replaceExact(
            content,
            'const timer = setInterval(push, 300);',
            'const timer = setInterval(() => { if (!document.hidden) push(); }, 2500);/*dsh-perf-patch:dp-push*/',
            1,
          )
        },
      },
    ],
  },
]

function replaceExact(content, target, replacement) {
  const parts = content.split(target)
  const count = parts.length - 1
  if (count === 0) return { count: 0, updated: content }
  return { count, updated: parts.join(replacement) }
}

function syntaxCheck(filePath) {
  const res = spawnSync(process.execPath, ['--check', filePath], { encoding: 'utf8' })
  return {
    ok: res.status === 0,
    stderr: res.stderr?.trim() || res.stdout?.trim() || '',
  }
}

export const RETIRED_PLUGINS = [
  {
    plugin: 'dsh-purge',
    since: '>= 1.1.86',
    reasonZh: '上游已重构并移除无节流全树监听与毛玻璃，不再需要补丁',
    reasonEn: 'Refactored upstream; unthrottled observers and blur removed',
  },
]

function readInstalledVersion(profileDir, pluginName) {
  const pkgJsonPath = join(profileDir, 'node_modules', ...pluginName.split('/'), 'package.json')
  if (!existsSync(pkgJsonPath)) return null
  try {
    const parsed = JSON.parse(readFileSync(pkgJsonPath, 'utf8'))
    return typeof parsed?.version === 'string' && parsed.version !== '' ? parsed.version : null
  } catch {
    return null
  }
}

export function inspectPerfPatchStatus({
  profileDir = join(homedir(), '.dsh', 'profiles', 'desktop'),
  scriptPath = fileURLToPath(import.meta.url),
} = {}) {
  const plugins = PATCH_SPECS.map((spec) => {
    const version = readInstalledVersion(profileDir, spec.plugin)
    const filePath = join(profileDir, spec.relPath)
    const bakPath = `${filePath}.dsh-perf-orig.bak`
    if (!existsSync(filePath)) {
      return {
        plugin: spec.plugin,
        version,
        status: 'missing',
        hasBackup: existsSync(bakPath),
        summaryZh: spec.summaryZh,
        summaryEn: spec.summaryEn,
        patches: spec.patches.map((patch) => ({
          id: patch.id,
          patched: false,
          foundCount: 0,
          expectedCount: patch.expectedCount,
        })),
      }
    }

    const content = readFileSync(filePath, 'utf8')
    const patches = spec.patches.map((patch) => {
      const foundCount = content.split(patch.marker).length - 1
      return {
        id: patch.id,
        patched: foundCount >= patch.expectedCount,
        foundCount,
        expectedCount: patch.expectedCount,
      }
    })
    const patchedCount = patches.filter((item) => item.patched).length
    const status =
      patchedCount === patches.length ? 'patched' : patchedCount === 0 ? 'pending' : 'partial'

    return {
      plugin: spec.plugin,
      version,
      status,
      hasBackup: existsSync(bakPath),
      summaryZh: spec.summaryZh,
      summaryEn: spec.summaryEn,
      patches,
    }
  })

  return {
    scriptPath,
    profileDir,
    command: `node "${scriptPath}"`,
    checkCommand: `node "${scriptPath}" --check`,
    restoreCommand: `node "${scriptPath}" --restore`,
    checkedAt: new Date().toISOString(),
    plugins,
    retired: RETIRED_PLUGINS,
  }
}

function runCli(argv = process.argv.slice(2)) {
  const { checkOnly, restore, profileDir } = parseArgs(argv)
  let hasError = false

  for (const spec of PATCH_SPECS) {
    const filePath = join(profileDir, spec.relPath)
    const bakPath = `${filePath}.dsh-perf-orig.bak`

    if (!existsSync(filePath)) {
      console.log(`[SKIP] ${spec.plugin}: missing ${filePath}`)
      continue
    }

    if (restore) {
      if (!existsSync(bakPath)) {
        console.log(`[SKIP] ${spec.plugin}: no backup at ${bakPath}`)
        continue
      }
      copyFileSync(bakPath, filePath)
      console.log(`[RESTORED] ${spec.plugin} <- ${bakPath}`)
      continue
    }

    let content = readFileSync(filePath, 'utf8')
    const hadAnyMarker = content.includes('/*dsh-perf-patch:')
    const fileResults = []
    let fileChanged = false

    for (const patch of spec.patches) {
      const markerCount = content.split(patch.marker).length - 1
      if (markerCount >= patch.expectedCount) {
        fileResults.push(`${patch.id}:already-patched(${markerCount})`)
        continue
      }
      if (checkOnly) {
        fileResults.push(`${patch.id}:pending`)
        continue
      }

      const { count, updated } = patch.apply(content)
      if (count !== patch.expectedCount) {
        console.error(
          `[ERROR] ${spec.plugin} (${patch.id}): expected ${patch.expectedCount} match(es), got ${count}`,
        )
        hasError = true
        fileResults.push(`${patch.id}:mismatch(${count}/${patch.expectedCount})`)
        continue
      }
      content = updated
      fileChanged = true
      fileResults.push(`${patch.id}:patched(${count})`)
    }

    if (!checkOnly && fileChanged) {
      const hadBak = existsSync(bakPath)
      if (!hadBak || !hadAnyMarker) copyFileSync(filePath, bakPath)
      const tmpPath = `${filePath}.${process.pid}.${Date.now()}.tmp`
      try {
        writeFileSync(tmpPath, content, 'utf8')
        renameSync(tmpPath, filePath)
      } catch (err) {
        try { unlinkSync(tmpPath) } catch {}
        throw err
      }

      const check = syntaxCheck(filePath)
      if (!check.ok) {
        console.error(`[ERROR] ${spec.plugin}: syntax check failed after patch: ${check.stderr}`)
        if (existsSync(bakPath)) {
          copyFileSync(bakPath, filePath)
          console.error(`[ROLLBACK] Restored ${filePath} from ${bakPath}`)
        }
        hasError = true
        continue
      }
      console.log(`[APPLIED] ${spec.plugin}: ${fileResults.join(', ')} | node --check: OK`)
    } else {
      const label = checkOnly ? '[CHECK]' : '[OK]'
      console.log(`${label} ${spec.plugin}: ${fileResults.join(', ')}`)
    }
  }

  process.exit(hasError ? 1 : 0)
}

function isDirectRun() {
  if (!process.argv[1]) return false
  try {
    return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(resolve(process.argv[1]))
  } catch {
    return resolve(fileURLToPath(import.meta.url)) === resolve(process.argv[1])
  }
}

if (isDirectRun()) runCli()
