/**
 * 会话 → 原样 HTML 渲染核心。
 *
 * 这里不含任何文件系统/网络入口：调用方把已经解析好的 v4 事件传进来，拿回一个自包含的
 * HTML 字符串。命令行（export-faithful.mjs）和 DSH 插件（plugin/index.js）共用这一份，
 * 所以两边产出的页面一定一样。
 *
 * GenUI 组件不是仿制的：规格按官方 artifact 格式打包，页面启动后交给 GenUI 插件自带的
 * standalone 运行时（lib/assets/standalone-runtime.js）用同一套组件代码渲染；
 * 纯文本会话（无 GenUI 块）不依赖或内嵌该运行时。
 */

import { existsSync, readFileSync, readdirSync, realpathSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { extname, isAbsolute, join, relative, resolve } from 'node:path'
import { constants as zlibConstants, zstdDecompressSync } from 'node:zlib'

/* ────────────────────────────── GenUI 资源定位与主题兜底 ────────────────────────────── */

let cachedDir = null

/** 当上游包缺失、不含 src/ 或格式变化时兜底的 DSH 独立主题令牌。 */
const FALLBACK_THEME_CSS = `:root {
  color-scheme: light;
  --dsw-static-neutral-bluish-00: rgb(255, 255, 255);
  --dsw-static-neutral-bluish-50: rgb(249, 250, 251);
  --dsw-static-neutral-bluish-300: rgb(207, 211, 214);
  --dsw-static-neutral-bluish-400: rgb(173, 178, 184);
  --dsw-static-neutral-bluish-600: rgb(129, 133, 140);
  --dsw-static-neutral-bluish-700: rgb(97, 102, 107);
  --dsw-static-neutral-bluish-800: rgb(53, 54, 56);
  --dsw-static-neutral-bluish-850: rgb(44, 44, 46);
  --dsw-static-neutral-bluish-875: rgb(35, 35, 36);
  --dsw-static-neutral-bluish-900: rgb(27, 27, 28);
  --dsw-static-neutral-bluish-950: rgb(21, 21, 23);
  --dsw-static-neutral-bluish-1000: rgb(15, 17, 21);
  --dsw-alias-bg-base: var(--dsw-static-neutral-bluish-00);
  --dsw-alias-bg-layer-1: var(--dsw-static-neutral-bluish-00);
  --dsw-alias-bg-layer-2: var(--dsw-static-neutral-bluish-00);
  --dsw-alias-bg-layer-3: var(--dsw-static-neutral-bluish-00);
  --dsw-alias-border-l1: rgba(0, 0, 0, 0.04);
  --dsw-alias-border-l2: rgba(0, 0, 0, 0.1);
  --dsw-alias-fill-hover: #eef2f7;
  --dsw-alias-label-primary: var(--dsw-static-neutral-bluish-1000);
  --dsw-alias-label-secondary: var(--dsw-static-neutral-bluish-700);
  --dsw-alias-label-tertiary: var(--dsw-static-neutral-bluish-600);
  --dsw-alias-label-caption: var(--dsw-static-neutral-bluish-400);
  --dsw-alias-markdown-code-block: var(--dsw-static-neutral-bluish-50);
  --dsw-alias-markdown-hr: #cbd5e1;
  --dsw-static-deepseek-100: rgb(228, 237, 253);
  --dsw-static-deepseek-400: rgb(122, 170, 255);
  --dsw-static-deepseek-500: rgb(65, 118, 230);
  --dsw-static-deepseek-800: rgb(52, 65, 91);
  --dsw-static-green-100: rgb(230, 250, 237);
  --dsw-static-green-400: rgb(78, 209, 126);
  --dsw-static-green-500: rgb(34, 197, 94);
  --dsw-static-green-900: rgb(35, 60, 44);
  --dsw-static-amber-100: rgb(254, 245, 231);
  --dsw-static-amber-400: rgb(247, 173, 49);
  --dsw-static-amber-500: rgb(245, 158, 11);
  --dsw-static-amber-600: rgb(221, 134, 41);
  --dsw-static-amber-900: rgb(39, 36, 31);
  --dsw-static-red-400: rgb(242, 90, 90);
  --dsw-static-red-600: rgb(236, 19, 19);
  --dsw-alias-state-business-primary: var(--dsw-static-deepseek-500);
  --dsw-alias-state-business-tertiary: var(--dsw-static-deepseek-100);
  --dsw-alias-state-success-primary: var(--dsw-static-green-500);
  --dsw-alias-state-success-secondary: var(--dsw-static-green-400);
  --dsw-alias-state-success-tertiary: var(--dsw-static-green-100);
  --dsw-alias-state-warn-label: var(--dsw-static-amber-600);
  --dsw-alias-state-warn-primary: var(--dsw-static-amber-500);
  --dsw-alias-state-warn-secondary: var(--dsw-static-amber-400);
  --dsw-alias-state-warn-tertiary: var(--dsw-static-amber-100);
  --dsw-alias-state-error-primary: var(--dsw-static-red-600);
  --dsw-alias-state-error-secondary: var(--dsw-static-red-400);
  --dsw-static-deepseek-300: rgb(183, 200, 254);
  --dsw-static-deepseek-450: rgb(86, 134, 254);
  --dsw-static-blue-450: rgb(77, 147, 248);
}
body[data-ds-dark-theme] {
  color-scheme: dark;
  --dsw-alias-bg-base: var(--dsw-static-neutral-bluish-950);
  --dsw-alias-bg-layer-1: var(--dsw-static-neutral-bluish-875);
  --dsw-alias-bg-layer-2: var(--dsw-static-neutral-bluish-850);
  --dsw-alias-bg-layer-3: var(--dsw-static-neutral-bluish-800);
  --dsw-alias-border-l1: rgba(255, 255, 255, 0.06);
  --dsw-alias-border-l2: rgba(255, 255, 255, 0.12);
  --dsw-alias-fill-hover: #2b3542;
  --dsw-alias-label-primary: var(--dsw-static-neutral-bluish-50);
  --dsw-alias-label-secondary: var(--dsw-static-neutral-bluish-300);
  --dsw-alias-label-tertiary: var(--dsw-static-neutral-bluish-400);
  --dsw-alias-label-caption: var(--dsw-static-neutral-bluish-600);
  --dsw-alias-markdown-code-block: var(--dsw-static-neutral-bluish-900);
  --dsw-alias-markdown-hr: #465365;
  --dsw-alias-state-business-primary: var(--dsw-static-deepseek-400);
  --dsw-alias-state-business-tertiary: var(--dsw-static-deepseek-800);
  --dsw-alias-state-success-primary: var(--dsw-static-green-500);
  --dsw-alias-state-success-secondary: var(--dsw-static-green-400);
  --dsw-alias-state-success-tertiary: var(--dsw-static-green-900);
  --dsw-alias-state-warn-label: var(--dsw-static-amber-600);
  --dsw-alias-state-warn-primary: var(--dsw-static-amber-500);
  --dsw-alias-state-warn-secondary: var(--dsw-static-amber-400);
  --dsw-alias-state-warn-tertiary: var(--dsw-static-amber-900);
  --dsw-alias-state-error-primary: var(--dsw-static-red-400);
  --dsw-alias-state-error-secondary: var(--dsw-static-red-400);
}
html { min-height: 100%; }
body { margin: 0; min-height: 100vh; background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary); font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }`

/** 找到已安装的 GenUI 插件目录（含 standalone 运行时和引擎包）。 */
export function genuiDir() {
  const configured = process.env.DSH_GENUI_DIR
  if (configured === undefined && cachedDir !== null) {
    if (existsSync(join(cachedDir, 'lib', 'assets', 'standalone-runtime.js'))) return cachedDir
    cachedDir = null
  }
  const candidates = []
  if (configured !== undefined && configured !== '') candidates.push(configured)
  candidates.push(join(homedir(), '.dsh', 'profiles', 'desktop', 'node_modules', '@changfenhuang', 'dsh-genui'))
  const profiles = join(homedir(), '.dsh', 'profiles')
  if (existsSync(profiles)) {
    for (const name of readdirSync(profiles)) {
      candidates.push(join(profiles, name, 'node_modules', '@changfenhuang', 'dsh-genui'))
    }
  }
  for (const dir of candidates) {
    if (existsSync(join(dir, 'lib', 'assets', 'standalone-runtime.js'))) {
      cachedDir = dir
      return dir
    }
  }
  throw new Error('找不到 GenUI 插件（@changfenhuang/dsh-genui）；可用 DSH_GENUI_DIR 指定目录')
}

function readAsset(name) {
  return readFileSync(join(genuiDir(), 'lib', 'assets', name))
}

function themeCss() {
  try {
    const source = readFileSync(join(genuiDir(), 'src', 'client', 'artifact', 'standalone-theme.ts'), 'utf8')
    const match = /export\s+const\s+STANDALONE_THEME_CSS\s*=\s*`([^`]*)`/u.exec(source)
    if (match !== null && !/<\/style/iu.test(match[1])) return match[1]
  } catch {
    // 找不到 GenUI 源码或格式不符时回落到内置令牌
  }
  return FALLBACK_THEME_CSS
}

/* ────────────────────────────── 事件 → 轮次 ────────────────────────────── */

function textOf(message, locale = 'zh') {
  const parts = []
  for (const block of message.content ?? []) {
    if (block.type === 'text' && typeof block.text === 'string' && block.text !== '') parts.push(block.text)
    else if (block.type === 'image') {
      const label = locale === 'en' ? 'Image' : '图片'
      const fallback = locale === 'en' ? 'untitled' : '未命名'
      parts.push(`[${label}: ${block.attachment?.name ?? fallback}]`)
    } else if (block.type === 'file') {
      const label = locale === 'en' ? 'File' : '文件'
      const fallback = locale === 'en' ? 'untitled' : '未命名'
      parts.push(`[${label}: ${block.attachment?.name ?? fallback}]`)
    }
  }
  return parts.join('\n\n')
}

/**
 * 把事件流折成轮次，并记录每轮覆盖的 seq 区间（turn/end 的 seq 就是 turnTail 给的序号）。
 * @param events - v4 逻辑事件（按 seq 升序）。
 * @param {'zh'|'en'} [locale] - 附件占位提示语言。
 * @returns 轮次数组，每项带 segments 与 startSeq/endSeq。
 */
export function collectTurns(events, locale = 'zh') {
  const turns = []
  let current
  const begin = () => {
    current = { segments: [], startSeq: undefined, endSeq: undefined }
    turns.push(current)
    return current
  }
  const active = () => current ?? begin()
  for (const event of events) {
    switch (event.type) {
      case 'turn/start': {
        const turn = begin()
        turn.startSeq = event.seq
        break
      }
      case 'turn/end': {
        if (current !== undefined) current.endSeq = event.seq
        current = undefined
        break
      }
      case 'user/message': {
        if (event.surfaceOp !== 'append' || event.data.source?.kind !== 'user') break
        const text = textOf(event.data, locale)
        if (text.trim() !== '') active().segments.push({ kind: 'user', text })
        break
      }
      case 'assistant/message': {
        if (event.surfaceOp !== 'append') break
        const text = textOf(event.data.message, locale)
        if (text.trim() === '') break
        active().segments.push({ kind: 'assistant', text })
        break
      }
      default: break
    }
  }
  return turns.filter(turn => turn.segments.length > 0)
}

/** 会话标题（最后一次 session/title）与会话 id / 工作区；优先取宿主单独传入的 SessionHeader。 */
export function sessionInfo(events, sessionHeader) {
  const fallbackHeader = events.find(event => event.type === 'session')
  const header = sessionHeader?.id !== undefined ? sessionHeader : (fallbackHeader ?? sessionHeader)
  const title = [...events].reverse().find(event => event.type === 'session/title')?.data?.title?.trim()
  return {
    id: header?.id ?? 'session',
    cwd: header?.cwd ?? '',
    title: title !== undefined && title !== '' ? title : (header?.id ?? 'Session'),
  }
}

/** 由助手消息 id 反查它所在的 seq（assistant-actions 槽只给 messageId）。 */
export function seqOfMessage(events, messageId) {
  if (typeof messageId !== 'string' || messageId === '') return undefined
  let found
  for (const event of events) {
    if (event.type !== 'assistant/message') continue
    if (event.data?.message?.id === messageId) found = event.seq
  }
  return found
}

/** 按 closing seq 或消息 seq 选中一轮；落在空隙里就取最近的前一轮。 */
export function pickTurn(turns, seq) {
  const hasSeq = typeof seq === 'number' && !Number.isNaN(seq)
  if (!hasSeq) return { turns, offset: 0, filtered: false }
  if (turns.length === 0) return { turns: [], offset: 0, filtered: true }
  let index = -1
  for (let i = 0; i < turns.length; i += 1) {
    const turn = turns[i]
    const start = turn.startSeq ?? -Infinity
    const end = turn.endSeq ?? Infinity
    if (seq >= start && seq <= end) { index = i; break }
    if (seq >= start) index = i
  }
  if (index < 0) index = 0
  return { turns: [turns[index]], offset: index, filtered: true }
}

/* ────────────────────────────── 围栏拆分 ────────────────────────────── */

const FENCE_OPEN = /^ {0,3}(`{3,}|~{3,})\s*([A-Za-z0-9_-]+)?[>。．.,、:：]?\s*$/u

/** 把一段消息拆成 Markdown 片段与 GenUI 规格。 */
export function splitMessage(text, locale = 'zh') {
  const lines = text.replace(/\r\n?/gu, '\n').split('\n')
  const parts = []
  let buffer = []
  let i = 0
  const flush = () => {
    const body = buffer.join('\n')
    if (body.trim() !== '') parts.push({ kind: 'md', text: body })
    buffer = []
  }
  while (i < lines.length) {
    const opening = FENCE_OPEN.exec(lines[i])
    if (opening === null) { buffer.push(lines[i]); i += 1; continue }
    const marker = opening[1]
    const info = (opening[2] ?? '').toLowerCase()
    const closer = new RegExp(`^ {0,3}${marker[0] === '`' ? '`' : '~'}{${String(marker.length)},}\\s*$`, 'u')
    let j = i + 1
    while (j < lines.length && !closer.test(lines[j])) j += 1
    const body = lines.slice(i + 1, j).join('\n')
    if (info !== 'dsh-ui' && info !== 'dshui' && info !== 'ds-ui') {
      buffer.push(...lines.slice(i, Math.min(j + 1, lines.length)))
      i = j + 1
      continue
    }
    let spec
    try { spec = JSON.parse(body) } catch {
      const notice = locale === 'en'
        ? '> ⚠️ Failed to parse this GenUI specification. Raw JSON below:'
        : '> ⚠️ 这一块 GenUI 规格没能解析，下面是原文：'
      buffer.push(notice, '', '```json', body, '```')
      i = j + 1
      continue
    }
    flush()
    parts.push({ kind: 'spec', spec })
    i = j + 1
  }
  flush()
  return parts
}

/* ────────────────────────────── Markdown → HTML ────────────────────────────── */

function escapeHtml(text) {
  return String(text)
    .replace(/&/gu, '&amp;')
    .replace(/</gu, '&lt;')
    .replace(/>/gu, '&gt;')
    .replace(/"/gu, '&quot;')
    .replace(/'/gu, '&#39;')
}

function unescapeBasicEntities(text) {
  return String(text)
    .replace(/&amp;/gu, '&')
    .replace(/&lt;/gu, '<')
    .replace(/&gt;/gu, '>')
    .replace(/&quot;/gu, '"')
    .replace(/&#39;/gu, "'")
}

const RASTER_DATA_IMAGE = /^data:image\/(?:png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/iu

/** 校验链接/图片 URL 协议，阻断 javascript:、data:text/html 等 XSS 向量。 */
function safeUrl(escapedUrl, kind) {
  const decoded = unescapeBasicEntities(escapedUrl).trim()
  if (decoded === '') return null
  // 去掉控制字符后再判断协议，避免 `java\tscript:` 绕过。
  const normalized = decoded.replace(/[\u0000-\u0020\u007f]+/gu, '')
  if (normalized === '') return null
  // 若文本里残留未转义的数值字符引用（如 `javascript&#58;`），拒绝当作协议或 URL 使用。
  const schemeProbe = normalized.replace(/&#x?[0-9a-f]+;?/giu, ':')
  const schemeMatch = /^([a-zA-Z][a-zA-Z0-9+.-]*):/u.exec(schemeProbe)
  if (schemeMatch === null) {
    if (decoded.startsWith('//')) return null
    return decoded
  }
  const scheme = schemeMatch[1].toLowerCase()
  if (kind === 'link') {
    return scheme === 'http' || scheme === 'https' || scheme === 'mailto' ? decoded : null
  }
  if (scheme === 'http' || scheme === 'https') return decoded
  if (scheme === 'data') return RASTER_DATA_IMAGE.test(normalized) ? normalized : null
  return null
}

function formatInlineFormatting(text) {
  let out = text.replace(/\*\*([^*\n]+)\*\*/gu, '<strong>$1</strong>')
  out = out.replace(/~~([^~\n]+)~~/gu, '<del>$1</del>')
  out = out.replace(/(^|[\s(（])\*([^*\n]+)\*(?=[\s)）.,，。:：;；!?！？]|$)/gu, '$1<em>$2</em>')
  return out
}

function inlineHtml(text) {
  // 1. 先抽离行内代码，防止其中的 `**`、`*`、`[a](b)` 被后续正则误解析。
  const codes = []
  const withCodePlaceholders = String(text).replace(/`([^`\n]+)`/gu, (_m, code) => {
    const idx = codes.length
    codes.push(`<code>${escapeHtml(code)}</code>`)
    return `\uE000CODE${String(idx)}\uE001`
  })

  // 2. 转义剩余纯文本（含引号），确保后续正则只面对安全字符。
  let out = escapeHtml(withCodePlaceholders)

  // 3. 抽离图片与链接，保护 URL 与 alt 不受强调语法干扰。
  const tokens = []
  const stashToken = (html) => {
    const idx = tokens.length
    tokens.push(html)
    return `\uE000TOK${String(idx)}\uE001`
  }

  out = out.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/gu, (_m, alt, rawUrl) => {
    const clean = safeUrl(rawUrl, 'image')
    if (clean === null) return stashToken(`![${alt}](${rawUrl})`)
    return stashToken(`<img alt="${alt}" src="${escapeHtml(clean)}">`)
  })

  out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/gu, (_m, label, rawUrl) => {
    const clean = safeUrl(rawUrl, 'link')
    const formattedLabel = formatInlineFormatting(label)
    if (clean === null) return stashToken(`${formattedLabel} (${rawUrl})`)
    const external = /^https?:/iu.test(clean) ? ' target="_blank" rel="noopener noreferrer"' : ''
    return stashToken(`<a href="${escapeHtml(clean)}"${external}>${formattedLabel}</a>`)
  })

  // 4. 强调语法（粗体、删除线、斜体）仅作用于普通文本。
  out = formatInlineFormatting(out)

  // 5. 还原链接/图片与行内代码占位符。
  out = out.replace(/\uE000TOK(\d+)\uE001/gu, (_m, idx) => tokens[Number(idx)] ?? '')
  out = out.replace(/\uE000CODE(\d+)\uE001/gu, (_m, idx) => codes[Number(idx)] ?? '')
  return out
}

function splitRow(line) {
  const trimmed = line.trim().replace(/^\|/u, '').replace(/\|$/u, '')
  const cells = []
  let current = ''
  for (let i = 0; i < trimmed.length; i += 1) {
    if (trimmed[i] === '\\' && trimmed[i + 1] === '|') { current += '|'; i += 1; continue }
    if (trimmed[i] === '|') { cells.push(current.trim()); current = ''; continue }
    current += trimmed[i]
  }
  cells.push(current.trim())
  return cells
}

const TABLE_SEPARATOR = /^\s*\|?[\s:-]*-{2,}[\s:|-]*$/u
const LIST_ITEM = /^([ \t]*)([-*+]|\d+\.)\s+(.*)$/u

function indentSize(indent) {
  let width = 0
  for (const ch of indent) width += ch === '\t' ? 2 : 1
  return width
}

function parseListBlock(lines, startIndex) {
  const first = LIST_ITEM.exec(lines[startIndex])
  const baseIndent = indentSize(first[1])
  const ordered = /\d/u.test(first[2])
  const items = []
  let i = startIndex

  while (i < lines.length) {
    const match = LIST_ITEM.exec(lines[i])
    if (match === null) break
    const indent = indentSize(match[1])
    if (indent < baseIndent) break
    if (indent > baseIndent) {
      if (items.length === 0) break
      const child = parseListBlock(lines, i)
      items[items.length - 1].childrenHtml.push(child.html)
      i = child.nextIndex
      continue
    }
    const itemOrdered = /\d/u.test(match[2])
    if (itemOrdered !== ordered) break
    items.push({ text: match[3], childrenHtml: [] })
    i += 1
  }

  const tag = ordered ? 'ol' : 'ul'
  const renderedItems = items.map((item) => {
    const task = /^\[([ xX])\]\s+(.*)$/u.exec(item.text)
    if (task !== null) {
      const checked = task[1].toLowerCase() === 'x' ? ' checked' : ''
      return `<li class="task-item"><input type="checkbox" disabled${checked}> <span>${inlineHtml(task[2])}</span>${item.childrenHtml.join('')}</li>`
    }
    return `<li>${inlineHtml(item.text)}${item.childrenHtml.join('')}</li>`
  })

  return { html: `<${tag}>${renderedItems.join('')}</${tag}>`, nextIndex: i }
}

/** 极简 GFM → HTML（正文部分；GenUI 组件不走这里）。 */
export function markdownToHtml(markdown) {
  const lines = markdown.replace(/\r\n?/gu, '\n').split('\n')
  const html = []
  let i = 0
  while (i < lines.length) {
    const line = lines[i]
    const fenceOpen = /^ {0,3}(`{3,}|~{3,})\s*([A-Za-z0-9_+-]*)\s*$/u.exec(line)
    if (fenceOpen !== null) {
      const marker = fenceOpen[1]
      const lang = fenceOpen[2]
      const closer = new RegExp(`^ {0,3}${marker[0] === '`' ? '`' : '~'}{${String(marker.length)},}\\s*$`, 'u')
      let j = i + 1
      const body = []
      while (j < lines.length && !closer.test(lines[j])) { body.push(lines[j]); j += 1 }
      html.push(`<pre class="code"${lang === '' ? '' : ` data-lang="${escapeHtml(lang)}"`}><code>${escapeHtml(body.join('\n'))}</code></pre>`)
      i = j + 1
      continue
    }
    if (/^\s*$/u.test(line)) { i += 1; continue }
    const heading = /^(#{1,6})\s+(.*)$/u.exec(line)
    if (heading !== null) {
      const level = Math.min(heading[1].length + 1, 6)
      html.push(`<h${String(level)}>${inlineHtml(heading[2])}</h${String(level)}>`)
      i += 1
      continue
    }
    if (/^\s*(-{3,}|\*{3,})\s*$/u.test(line)) { html.push('<hr>'); i += 1; continue }
    if (line.trimStart().startsWith('|') && i + 1 < lines.length && TABLE_SEPARATOR.test(lines[i + 1])) {
      const head = splitRow(line)
      i += 2
      const rows = []
      while (i < lines.length && lines[i].trimStart().startsWith('|')) { rows.push(splitRow(lines[i])); i += 1 }
      const thead = `<thead><tr>${head.map(cell => `<th>${inlineHtml(cell)}</th>`).join('')}</tr></thead>`
      const tbody = `<tbody>${rows.map(row => `<tr>${row.map(cell => `<td>${inlineHtml(cell).replace(/&lt;br&gt;/gu, '<br>')}</td>`).join('')}</tr>`).join('')}</tbody>`
      html.push(`<div class="table-scroll"><table>${thead}${tbody}</table></div>`)
      continue
    }
    if (line.trimStart().startsWith('>')) {
      const body = []
      while (i < lines.length && lines[i].trimStart().startsWith('>')) {
        body.push(lines[i].replace(/^\s*>\s?/u, ''))
        i += 1
      }
      html.push(`<blockquote>${markdownToHtml(body.join('\n'))}</blockquote>`)
      continue
    }
    if (LIST_ITEM.test(line)) {
      const parsed = parseListBlock(lines, i)
      html.push(parsed.html)
      i = parsed.nextIndex
      continue
    }
    const paragraph = []
    while (i < lines.length && !/^\s*$/u.test(lines[i])
      && !/^ {0,3}(`{3,}|~{3,})/u.test(lines[i])
      && !/^(#{1,6})\s+/u.test(lines[i])
      && !lines[i].trimStart().startsWith('|')
      && !lines[i].trimStart().startsWith('>')
      && !LIST_ITEM.test(lines[i])
      && !/^\s*(-{3,}|\*{3,})\s*$/u.test(lines[i])) {
      paragraph.push(lines[i])
      i += 1
    }
    if (paragraph.length === 0) { i += 1; continue }
    html.push(`<p>${paragraph.map(inlineHtml).join('<br>')}</p>`)
  }
  return html.join('\n')
}

/* ────────────────────────────── 图形引擎与本地媒体 ────────────────────────────── */

/** 扫描规格，决定要内嵌哪些图形引擎。 */
export function requiredEngines(specs) {
  const assets = new Set()
  const core = new Set(['bar', 'line', 'area', 'pie', 'scatter', 'bigline'])
  const visit = value => {
    if (Array.isArray(value)) { for (const item of value) visit(item); return }
    if (value === null || typeof value !== 'object') return
    const type = value.type
    if (type === 'mermaid') assets.add('mermaid')
    else if (type === 'scene3d') assets.add('three')
    else if (type === 'map') assets.add('maplibre')
    else if (type === 'icon') assets.add('icons')
    else if (type === 'echart') assets.add(value.option === undefined && core.has(value.preset ?? 'bar') ? 'echarts-core' : 'echarts-full')
    for (const item of Object.values(value)) visit(item)
  }
  for (const spec of specs) visit(spec)
  return [...assets]
}

const MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', svg: 'image/svg+xml' }
const DEFAULT_MEDIA_MAX_BYTES = 10 * 1024 * 1024

function resolveAllowedRoots(roots) {
  const resolved = []
  for (const root of roots) {
    if (typeof root !== 'string' || root.trim() === '') continue
    try {
      const real = realpathSync(resolve(root))
      resolved.push(process.platform === 'win32' ? real.toLowerCase() : real)
    } catch { /* 不存在的目录忽略 */ }
  }
  return resolved
}

function isWithinRoots(targetPath, resolvedRoots) {
  if (resolvedRoots.length === 0) return false
  const candidate = process.platform === 'win32' ? targetPath.toLowerCase() : targetPath
  return resolvedRoots.some((root) => {
    const rel = relative(root, candidate)
    return rel !== '' && !rel.startsWith('..') && !isAbsolute(rel)
  })
}

/**
 * 把允许目录内的 `/api/file?path=…` 本地图片内嵌成 data: URL，离线打开也能看到图。
 * 不会原地修改传入的 spec；越界、非常规文件或超过上限（默认 10 MB）的图片保持原地址。
 * @param {unknown} spec - 单个 GenUI 规格。
 * @param {{ allowedRoots?: readonly string[], maxBytes?: number }} [options]
 */
export function inlineLocalMedia(spec, options = {}) {
  const cloned = structuredClone(spec)
  const maxBytes = typeof options.maxBytes === 'number' && options.maxBytes > 0
    ? options.maxBytes
    : DEFAULT_MEDIA_MAX_BYTES
  const roots = resolveAllowedRoots(
    options.allowedRoots ?? [join(homedir(), '.dsh', 'attachments'), join(homedir(), '.dsh', 'sessions')],
  )
  const visit = value => {
    if (Array.isArray(value)) { for (const item of value) visit(item); return }
    if (value === null || typeof value !== 'object') return
    for (const key of ['src', 'image']) {
      const target = value[key]
      if (typeof target !== 'string' || !target.startsWith('/api/file?')) continue
      try {
        const parsed = new URL(target, 'http://localhost')
        if (parsed.pathname !== '/api/file') continue
        const filePath = parsed.searchParams.get('path')
        if (filePath === null || filePath.trim() === '') continue
        const mime = MIME[extname(filePath).slice(1).toLowerCase()]
        if (mime === undefined) continue
        const resolvedPath = resolve(filePath)
        if (!existsSync(resolvedPath)) continue
        const real = realpathSync(resolvedPath)
        if (!isWithinRoots(real, roots)) continue
        const stat = statSync(real)
        if (!stat.isFile() || stat.size > maxBytes) continue
        value[key] = `data:${mime};base64,${readFileSync(real).toString('base64')}`
      } catch { /* 保留原地址 */ }
    }
    for (const item of Object.values(value)) visit(item)
  }
  visit(cloned)
  return cloned
}

/* ────────────────────────────── 版式 ────────────────────────────── */

const DOC_CSS = `
/* 补齐独立主题没有、DSH 正文排版要用的 token（取值照抄 DSH 的 design-platform / base）。 */
:root {
  --dsw-radius-xs: 4px;
  --dsw-radius-sm: 8px;
  --dsw-radius-md: 12px;
  --dsw-font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Helvetica Neue", Helvetica, Arial, sans-serif;
  --ds-font-family-code: "SF Mono", "JetBrains Mono", "Fira Code", Consolas, "Liberation Mono", Menlo, Courier, "PingFang SC", "Microsoft YaHei";
  --dsw-alias-border-l3: rgba(0, 0, 0, 0.12);
  --dsw-alias-link: var(--dsw-static-deepseek-500, #4176e6);
  --dsw-alias-markdown-inline-code: rgb(245 245 245);
}
body[data-ds-dark-theme] {
  --dsw-alias-border-l3: rgba(255, 255, 255, 0.16);
  --dsw-alias-link: var(--dsw-static-deepseek-400, #7aaaff);
  --dsw-alias-markdown-inline-code: rgb(38 38 38);
}

body { padding-bottom: 72px; font: 400 14px/24px var(--dsw-font-family); }
/* 跟着窗口走：窄屏收边距，宽屏逐级放宽列宽，中间回到 DSH 的正文列宽。 */
.doc { width: min(calc(100% - 48px), 900px); margin: 0 auto; padding: 40px 0 0; }
@media (min-width: 1200px) { .doc { width: min(calc(100% - 64px), 1120px); } }
@media (min-width: 1600px) { .doc { width: min(calc(100% - 96px), 1360px); } }
@media (min-width: 2000px) { .doc { width: min(calc(100% - 128px), 1600px); } }
@media (max-width: 720px) {
  .doc { width: calc(100% - 32px); padding-top: 24px; }
  body { padding-bottom: 40px; }
}
.doc > header { margin-bottom: 4px; }
.doc > header h1 { font-size: 22px; line-height: 1.4; font-weight: 600; margin: 0 0 8px; }
.doc .meta { font: 12px/20px var(--ds-font-family-code); color: var(--dsw-alias-label-tertiary); }
.turn { margin-top: 28px; padding-top: 18px; border-top: 1px solid var(--dsw-alias-border-l1); }
.turn > h2 { font-size: 12px; font-weight: 500; letter-spacing: .02em; color: var(--dsw-alias-label-caption); margin: 0 0 12px; }
.turn > h2 em { font-style: normal; font-weight: 600; color: var(--dsw-alias-label-tertiary); }
.msg-user {
  margin: 0 0 20px; padding-left: 14px; border-left: 2px solid var(--dsw-alias-label-caption);
  color: var(--dsw-alias-label-secondary); white-space: pre-wrap;
}
.msg-assistant { color: var(--dsw-alias-label-primary); overflow-wrap: anywhere; }
.msg-assistant > *:first-child { margin-top: 0 !important; }
.msg-assistant > *:last-child { margin-bottom: 0 !important; }
.msg-assistant p { margin: 16px 0; }
.msg-assistant :is(h1, h2, h3, h4, h5, h6) { font-weight: 600; line-height: 1.4; }
.msg-assistant h2 { font-size: 22px; margin: 32px 0 16px; }
.msg-assistant h3 { font-size: 20px; margin: 32px 0 16px; }
.msg-assistant h4 { font-size: 17px; margin: 16px 0; }
.msg-assistant h5, .msg-assistant h6 { font-size: 15px; margin: 16px 0; }
.msg-assistant strong { font-weight: 600; }
.msg-assistant ul, .msg-assistant ol { margin: 16px 0; padding-left: 18px; }
.msg-assistant li > ul, .msg-assistant li > ol { margin: 6px 0 0; }
.msg-assistant li:not(:first-child) { margin-top: 6px; }
.msg-assistant li::marker { color: var(--dsw-alias-label-secondary); }
.msg-assistant li.task-item { list-style: none; margin-left: -18px; display: flex; align-items: baseline; gap: 6px; }
.msg-assistant li.task-item input[type="checkbox"] { margin: 0; accent-color: var(--dsw-alias-state-business-primary); }
.msg-assistant a { color: var(--dsw-alias-link); font-weight: 500; text-decoration: none; }
.msg-assistant a:hover { text-decoration: underline dotted; text-underline-offset: 3px; }
.msg-assistant blockquote {
  margin: 16px 0 0; padding-left: 14px;
  border-left: 2px solid var(--dsw-alias-label-caption); color: var(--dsw-alias-label-secondary);
}
.msg-assistant hr { border: 0; height: .5px; margin: 32px 0; background: var(--dsw-alias-border-l2); }
.msg-assistant :not(pre) > code {
  display: inline-flex; align-items: center; box-sizing: border-box;
  font-family: var(--ds-font-family-code); font-size: .875em;
  background: var(--dsw-alias-markdown-inline-code);
  border: .5px solid var(--dsw-alias-border-l1); border-radius: var(--dsw-radius-xs); padding: 0 5px;
}
.msg-assistant pre.code {
  margin: 16px 0; padding: 12px 14px; overflow: auto;
  background: var(--dsw-alias-markdown-code-block);
  border: .5px solid var(--dsw-alias-border-l1); border-radius: var(--dsw-radius-md);
  font-family: var(--ds-font-family-code); font-size: 12.5px; line-height: 20px;
}
.msg-assistant pre.code code { background: none; border: 0; padding: 0; font-size: inherit; }
.msg-assistant img { max-width: min(100%, 640px); border-radius: var(--dsw-radius-md); }

/* DSH 正文表格：无外框、只有横向分隔线、首列不缩进；宽度跟着容器，装不下才横向滚动。 */
.table-scroll { max-width: 100%; overflow-x: auto; overscroll-behavior-x: contain; margin: 16px 0; }
.table-scroll table { border-collapse: collapse; width: max-content; min-width: 100%; font-size: 13px; line-height: 20px; }
.table-scroll th {
  text-align: start; padding: 10px 16px;
  border-bottom: .5px solid var(--dsw-alias-border-l3); border-top: none;
  font-weight: 600; min-width: 100px;
}
.table-scroll td {
  padding: 10px 16px; vertical-align: top;
  border-bottom: .5px solid var(--dsw-alias-border-l2);
  min-width: 100px;
}
.table-scroll th:first-child, .table-scroll td:first-child { padding-left: 0; }
.table-scroll td:last-child { padding-right: 0; }
.table-scroll code { font-size: 11px; }
@media (max-width: 720px) {
  .table-scroll th, .table-scroll td { padding: 8px 10px; min-width: 72px; font-size: 12.5px; }
}

.genui-slot { margin: 16px 0; }
.genui-slot:empty { display: none; }
.genui-slot.genui-failed {
  border: 1px dashed var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-md);
  padding: 12px 14px; color: var(--dsw-alias-label-tertiary); font-size: 13px;
}
`

const BOOTSTRAP = `
const isEn = (document.documentElement.lang || '').toLowerCase().startsWith('en');
async function loadBundle(element) {
  const binary = atob(element.textContent.trim());
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index++) bytes[index] = binary.charCodeAt(index);
  const url = URL.createObjectURL(new Blob([bytes], { type: 'text/javascript' }));
  try {
    await new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = url;
      script.onload = resolve;
      script.onerror = reject;
      document.head.appendChild(script);
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}
async function start() {
  for (const element of document.querySelectorAll('[data-genui-bundle]')) await loadBundle(element);
  const encoded = document.getElementById('genui-artifacts').textContent.trim();
  const bytes = Uint8Array.from(atob(encoded), character => character.charCodeAt(0));
  const artifacts = JSON.parse(new TextDecoder().decode(bytes));
  for (let index = 0; index < artifacts.length; index++) {
    const root = document.getElementById('genui-slot-' + index);
    if (!root) continue;
    try {
      window.__GenuiStandalone__.mount(root, artifacts[index]);
    } catch (error) {
      root.classList.add('genui-failed');
      const prefix = isEn ? 'Failed to render this GenUI block: ' : '这一块 GenUI 渲染失败：';
      root.textContent = prefix + (error && error.message ? error.message : String(error));
    }
  }
}
start().catch(error => {
  const pre = document.createElement('pre');
  pre.style.cssText = 'color:#e5484d;padding:16px;white-space:pre-wrap';
  const prefix = isEn ? 'Failed to start GenUI runtime: ' : 'GenUI 运行时启动失败：';
  pre.textContent = prefix + (error && error.message ? error.message : String(error));
  document.body.prepend(pre);
});
`

/* ────────────────────────────── 组装文档 ────────────────────────────── */

function toBase64(bytes) {
  return Buffer.from(bytes).toString('base64')
}

/**
 * 渲染一份自包含 HTML。
 * @param {object} options
 * @param {object} [options.session] - 宿主 SessionHeader（`sessionQuery.readSession()` 返回的 `snapshot.session`）。
 * @param {Array} options.events - v4 逻辑事件。
 * @param {number} [options.seq] - turnTail 给的 closing seq；给了就只渲染那一轮。
 * @param {'dark'|'light'} [options.theme] - 外观。
 * @param {'zh'|'en'} [options.locale] - 组件与文档语言。
 * @param {readonly string[]} [options.allowedMediaRoots] - 允许内嵌本地图片的白名单根目录。
 * @returns {{ html: string, title: string, id: string, turns: number, offset: number, filtered: boolean, specs: number }}
 */
export function buildDocument({ session, events, seq, theme = 'dark', locale = 'zh', allowedMediaRoots }) {
  const lang = locale === 'en' ? 'en' : 'zh'
  const info = sessionInfo(events, session)
  const all = collectTurns(events, lang)
  const picked = pickTurn(all, seq)
  const specs = []
  const sections = []
  picked.turns.forEach((turn, localIndex) => {
    const turnIndex = localIndex + picked.offset
    const turnHeading = lang === 'en'
      ? `<h2>Turn <em>${String(turnIndex + 1)}</em></h2>`
      : `<h2>第 <em>${String(turnIndex + 1)}</em> 轮</h2>`
    const blocks = ['<section class="turn">', turnHeading]
    for (const segment of turn.segments) {
      if (segment.kind === 'user') {
        blocks.push(`<div class="msg-user">${escapeHtml(segment.text.trim())}</div>`)
        continue
      }
      blocks.push('<div class="msg-assistant">')
      for (const part of splitMessage(segment.text.trim(), lang)) {
        if (part.kind === 'md') {
          const rendered = markdownToHtml(part.text)
          if (rendered !== '') blocks.push(rendered)
        } else {
          specs.push(part.spec)
          blocks.push(`<div class="genui-slot" id="genui-slot-${String(specs.length - 1)}"></div>`)
        }
      }
      blocks.push('</div>')
    }
    blocks.push('</section>')
    sections.push(blocks.join('\n'))
  })

  const hasGenui = specs.length > 0
  let artifactsScript = ''
  let engines = []
  let runtime = ''
  let bootstrapScript = ''
  if (hasGenui) {
    const roots = allowedMediaRoots ?? [info.cwd, join(homedir(), '.dsh', 'attachments'), join(homedir(), '.dsh', 'sessions')].filter(Boolean)
    const artifacts = specs.map(spec => ({
      format: 'dsh-genui',
      version: 1,
      spec: inlineLocalMedia(spec, { allowedRoots: roots }),
      presentation: { locale: lang, theme },
    }))
    const encodedArtifacts = toBase64(new TextEncoder().encode(JSON.stringify(artifacts)))
    artifactsScript = `<script type="application/octet-stream" id="genui-artifacts">${encodedArtifacts}</script>`
    engines = requiredEngines(specs).map(name => `<script type="application/octet-stream" data-genui-bundle="${name}">${toBase64(readAsset(`${name}.js`))}</script>`)
    runtime = `<script type="application/octet-stream" data-genui-bundle="runtime">${toBase64(readAsset('standalone-runtime.js'))}</script>`
    bootstrapScript = `<script>${BOOTSTRAP}</script>`
  }

  const turnLabel = lang === 'en'
    ? (picked.filtered ? `Turn ${String(picked.offset + 1)}` : `${String(all.length)} ${all.length === 1 ? 'turn' : 'turns'}`)
    : (picked.filtered ? `第 ${String(picked.offset + 1)} 轮` : `${String(all.length)} 轮`)

  const genuiScripts = hasGenui
    ? [artifactsScript, ...engines, runtime, bootstrapScript].join('\n')
    : ''

  const html = `<!doctype html>
<html lang="${lang === 'zh' ? 'zh-CN' : 'en'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(info.title)}</title>
<style>${themeCss()}</style>
<style>${DOC_CSS}</style>
</head>
<body${theme === 'dark' ? ' data-ds-dark-theme' : ''}>
<article class="doc">
<header>
<h1>${escapeHtml(info.title)}</h1>
<div class="meta">${escapeHtml(info.id)}${info.cwd === '' ? '' : ` · ${escapeHtml(info.cwd)}`} · ${escapeHtml(turnLabel)}</div>
</header>
${sections.join('\n')}
</article>
${genuiScripts === '' ? '' : `${genuiScripts}\n`}</body>
</html>
`

  return { html, title: info.title, id: info.id, turns: picked.turns.length, offset: picked.offset, filtered: picked.filtered, specs: specs.length }
}

/** 下载文件名：安全的 ASCII 主干。 */
export function downloadName(id, offset, filtered) {
  const safe = String(id).replace(/[^A-Za-z0-9_-]/gu, '_') || 'session'
  return filtered ? `${safe}-turn-${String(offset + 1)}.html` : `${safe}.html`
}

/** 清理非法文件名字符，生成用于 Content-Disposition `filename*` 的可读本地化文件名。 */
export function prettyDownloadName(title, offset, filtered, locale = 'zh') {
  const cleaned = String(title ?? '')
    .replace(/[\\/:*?"<>|\u0000-\u001f]+/gu, ' ')
    .replace(/\s+/gu, ' ')
    .trim()
    .slice(0, 80)
    .trim() || 'session'
  if (!filtered) return `${cleaned}.html`
  return locale === 'en'
    ? `${cleaned} (Turn ${String(offset + 1)}).html`
    : `${cleaned}（第 ${String(offset + 1)} 轮）.html`
}

const ZSTD_MAGIC = 0xFD2FB528

/**
 * 解压 DSH 拼接多帧的 Zstandard 日志流（RFC 8878）。
 * Node 内置 `zstdDecompressSync` 只会解第一帧并静默丢弃后续帧；
 * 这里逐帧扫描头/块边界并逐帧解压，同时兼容 skippable 帧与尾部截断帧恢复。
 * @param {Buffer} buffer - 原始 `.zstd` 文件字节。
 * @returns {Buffer} 拼接后的完整明文字节。
 */
export function decompressZstdFrames(buffer) {
  const chunks = []
  let offset = 0

  const recoverTorn = (start) => {
    try {
      const recovered = zstdDecompressSync(buffer.subarray(start), { finishFlush: zlibConstants.ZSTD_e_flush })
      if (recovered.length > 0) chunks.push(recovered)
    } catch { /* 无法恢复的截断尾帧忽略 */ }
  }

  while (offset < buffer.length) {
    const start = offset
    if (buffer.length - offset < 4) { recoverTorn(start); break }
    const magic = buffer.readUInt32LE(offset)
    offset += 4

    if (((magic & 0xFFFFFFF0) >>> 0) === 0x184D2A50) {
      if (buffer.length - offset < 4) break
      const skipLen = buffer.readUInt32LE(offset)
      offset += 4
      if (buffer.length - offset < skipLen) break
      offset += skipLen
      continue
    }

    if (magic !== ZSTD_MAGIC) {
      throw new Error(`corrupt Zstandard stream: invalid frame magic at byte ${String(start)}`)
    }

    if (offset >= buffer.length) { recoverTorn(start); break }
    const descriptor = buffer.readUInt8(offset)
    offset += 1
    if ((descriptor & 0x18) !== 0) {
      throw new Error(`corrupt Zstandard stream: reserved frame-header bit at byte ${String(offset - 1)}`)
    }

    const contentSizeFlag = descriptor >>> 6
    const singleSegment = (descriptor & 0x20) !== 0
    const checksum = (descriptor & 0x04) !== 0
    const dictFlag = descriptor & 0x03
    const dictBytes = dictFlag === 3 ? 4 : dictFlag
    const contentSizeBytes = contentSizeFlag === 0 ? (singleSegment ? 1 : 0) : (1 << contentSizeFlag)
    const remainingHeaderBytes = (singleSegment ? 0 : 1) + dictBytes + contentSizeBytes
    if (buffer.length - offset < remainingHeaderBytes) { recoverTorn(start); break }
    offset += remainingHeaderBytes

    let torn = false
    for (;;) {
      if (buffer.length - offset < 3) { torn = true; break }
      const blockHeader = buffer.readUIntLE(offset, 3)
      offset += 3
      const lastBlock = (blockHeader & 1) !== 0
      const blockType = (blockHeader >>> 1) & 0x03
      const blockSize = blockHeader >>> 3
      if (blockType === 0x03) {
        throw new Error(`corrupt Zstandard stream: reserved block type at byte ${String(offset - 3)}`)
      }
      const payloadBytes = blockType === 0x01 ? 1 : blockSize
      if (buffer.length - offset < payloadBytes) { torn = true; break }
      offset += payloadBytes
      if (lastBlock) break
    }
    if (torn) { recoverTorn(start); break }

    if (checksum) {
      if (buffer.length - offset < 4) { recoverTorn(start); break }
      offset += 4
    }

    chunks.push(zstdDecompressSync(buffer.subarray(start, offset)))
  }

  return Buffer.concat(chunks)
}
