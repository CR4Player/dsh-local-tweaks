#!/usr/bin/env node
/**
 * Idempotent performance patcher for always-on third-party DSH plugins:
 * - @michengai/dsh-archive-manager (rAF-coalesce & passive global scroll/resize listeners;
 *   >= 1.10.3 already refactored MutationObserver upstream)
 * - dsh-prompt (relax 300-350ms setInterval loops to 2500ms skipping hidden tabs)
 * - dsh-purge (150ms coalesce MutationObserver, drop style attr filter, relax 400ms/1000ms timers)
 *
 * Usage:
 *   node scripts/patch-third-party-perf.mjs [--check] [--restore] [--profile-dir <dir>]
 */

import { spawnSync } from 'node:child_process'
import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'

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

const PATCH_SPECS = [
  {
    plugin: '@michengai/dsh-archive-manager',
    relPath: join('node_modules', '@michengai', 'dsh-archive-manager', 'lib', 'client.js'),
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
  {
    plugin: 'dsh-purge',
    relPath: join('node_modules', 'dsh-purge', 'client.js'),
    patches: [
      {
        id: 'purge-mo',
        marker: '/*dsh-perf-patch:purge-mo*/',
        expectedCount: 2,
        apply(content) {
          const regex =
            /([ \t]*)const obs = typeof MutationObserver !== "undefined"\r?\n\1\t\? new MutationObserver\(\(\) => ensure\(\)\)\r?\n\1\t: null;\r?\n\1if \(obs\) obs\.observe\(document\.body, \{ childList: true, subtree: true \}\);\r?\n\1const iv = setInterval\(ensure, 1000\);\r?\n\1return \(\) => \{\r?\n\1\tdead = true;\r?\n\1\tif \(obs\) obs\.disconnect\(\);\r?\n\1\tclearInterval\(iv\);\r?\n\1\};/g
          let count = 0
          const updated = content.replace(regex, (full, indent) => {
            count++
            const eol = full.includes('\r\n') ? '\r\n' : '\n'
            return [
              `${indent}/*dsh-perf-patch:purge-mo*/`,
              `${indent}let _moT = 0;`,
              `${indent}const _sched = () => {`,
              `${indent}\tif (dead || document.hidden || _moT) return;`,
              `${indent}\t_moT = setTimeout(() => { _moT = 0; if (!dead && !document.hidden) ensure(); }, 150);`,
              `${indent}};`,
              `${indent}const obs = typeof MutationObserver !== "undefined"`,
              `${indent}\t? new MutationObserver(_sched)`,
              `${indent}\t: null;`,
              `${indent}if (obs) obs.observe(document.body, { childList: true, subtree: true });`,
              `${indent}const iv = setInterval(() => { if (!document.hidden) ensure(); }, 3000);`,
              `${indent}return () => {`,
              `${indent}\tdead = true;`,
              `${indent}\tif (_moT) { clearTimeout(_moT); _moT = 0; }`,
              `${indent}\tif (obs) obs.disconnect();`,
              `${indent}\tclearInterval(iv);`,
              `${indent}};`,
            ].join(eol)
          })
          return { count, updated }
        },
      },
      {
        id: 'purge-theme',
        marker: '/*dsh-perf-patch:purge-theme*/',
        expectedCount: 1,
        apply(content) {
          const regex =
            /([ \t]*)const obs = new MutationObserver\(sync\);\r?\n\1if \(document\.body\) obs\.observe\(document\.body, \{ attributes: true, attributeFilter: \["data-ds-dark-theme", "class", "style"\] \}\);\r?\n\1obs\.observe\(document\.documentElement, \{ attributes: true, attributeFilter: \["data-ds-dark-theme", "class", "style"\] \}\);/g
          let count = 0
          const updated = content.replace(regex, (full, indent) => {
            count++
            const eol = full.includes('\r\n') ? '\r\n' : '\n'
            return [
              `${indent}/*dsh-perf-patch:purge-theme*/`,
              `${indent}let _tr = 0;`,
              `${indent}const _sync = () => { if (_tr) return; _tr = requestAnimationFrame(() => { _tr = 0; sync(); }); };`,
              `${indent}const obs = new MutationObserver(_sync);`,
              `${indent}if (document.body) obs.observe(document.body, { attributes: true, attributeFilter: ["data-ds-dark-theme", "class"] });`,
              `${indent}obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-ds-dark-theme", "class"] });`,
            ].join(eol)
          })
          return { count, updated }
        },
      },
      {
        id: 'purge-tick',
        marker: '/*dsh-perf-patch:purge-tick*/',
        expectedCount: 1,
        apply(content) {
          return replaceExact(
            content,
            'const iv = window.setInterval(tick, 400);',
            'const iv = window.setInterval(() => { if (!document.hidden) tick(); }, 1500);/*dsh-perf-patch:purge-tick*/',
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

const { checkOnly, restore, profileDir } = parseArgs(process.argv.slice(2))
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
    writeFileSync(filePath, content, 'utf8')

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
