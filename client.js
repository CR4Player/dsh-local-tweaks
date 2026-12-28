window.__ModuleLoader__.load({
  id: '@local/dsh-local-tweaks',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const SETTINGS_ROUTE = 'api/local-tweaks.settings'
    const SFX_ROUTE = 'api/local-tweaks.sfx'
    const PERF_PATCHES_ROUTE = 'api/local-tweaks.perf-patches'
    const STORAGE_KEY = 'dsh-local-tweaks:settings'

    const ADAPTIVE_STYLE_ID = 'dsh-adaptive-header'
    const EXPORT_STYLE_ID = 'dsh-session-faithful-export-style'
    const TARKOV_BANNER_STYLE_ID = 'dsh-tarkov-lite-banner-style'
    const TARKOV_BANNER_ID = 'tarkov-beta-banner'
    const SETTINGS_STYLE_ID = 'dsh-local-tweaks-settings-style'

    const DEFAULT_SETTINGS = {
      adaptiveHeader: true,
      sessionExport: true,
      tarkovBanner: true,
      tarkovBannerText1: '注意！这是“Deepseek Harness”的Beta测试版本。',
      tarkovBannerText2: 'Beta测试版本不代表本产品的最终质量。感谢您的理解和支持，祝你好运！',
      tarkovBannerOpacity: 0.55,
      tarkovSfx: true,
      tarkovSfxVolume: 30,
    }

    const TEXT = {
      zh: {
        settingsTitle: '本地增强',
        settingsSubtitle: '统一管理本地自研功能模块，开关与参数调整后无需重启即可实时生效。',
        adaptiveTitle: '顶栏自适应宽度',
        adaptiveDesc: '让会话标题栏的面包屑导航自适应吸收多余宽度，标题充分利用左侧空间，操作控件对齐右侧。',
        exportTitle: '会话原样导出',
        exportDesc: '采用通用 DOM 快照所见即所得导出整段或单轮对话为单文件 HTML；支持「仅输入与回复」与「完整记录（离线可展开/折叠）」双模式，兼容 dsh-genui-a2ui、图表、Mermaid、公式等任意插件。',
        noChatContent: '当前页面没有可导出的对话内容',
        partialHistoryNote: '已导出当前已加载内容（更早历史请先上滑加载后再导出）',
        exportedAt: '导出时间',
        turnBadge: (n) => `第 ${n} 轮`,
        modeClean: '仅输入与回复',
        modeCleanDesc: '保留提问、正文回复与 A2UI 图表卡片',
        modeFull: '完整记录（可折叠）',
        modeFullDesc: '含全部思考与工具过程，离线可自由展开收起',
        expandAll: '全部展开',
        collapseAll: '全部折叠',
        bannerTitle: '新会话警告横幅',
        bannerDesc: '通过原生 Hero 插槽在新会话页渲染塔科夫风格橙色警告横幅，零常驻监听。',
        bannerOpacity: '背景透明度',
        bannerLine1: '第一行文案',
        bannerLine2: '第二行文案',
        sfxTitle: '任务状态提示音',
        sfxDesc: '基于原生会话状态与事件订阅触发提示音（完成 / 待确认 / 工具失败 / 出错），零轮询开销。',
        sfxVolume: '提示音音量',
        sfxTestDone: '试听完成',
        sfxTestApproval: '试听待确认',
        sfxTestToolError: '试听工具失败',
        sfxTestError: '试听出错',
        enabled: '已开启',
        disabled: '已关闭',
        saveFailed: '保存设置失败',
        perfTitle: '第三方插件性能补丁（只读状态）',
        perfDesc: '本插件内置 scripts/patch-third-party-perf.mjs 离线补丁脚本。仅在打开本设置页时按需检测一次（零常驻开销）；目标插件升级覆盖后，请关闭 DSH 再运行脚本。',
        perfRefresh: '刷新状态',
        perfLoading: '检测中…',
        perfLoadFailed: '检测补丁状态失败',
        perfAllPatched: '已全部生效',
        perfNeedsAttention: '有补丁未生效',
        perfNoneInstalled: '未安装目标插件',
        perfStatusPatched: '已生效',
        perfStatusPending: '未生效（升级后已覆盖）',
        perfStatusPartial: '部分生效',
        perfStatusMissing: '未安装',
        perfCopyApply: '复制应用命令',
        perfCopyCheck: '复制检查命令',
        perfCopied: '已复制',
        perfCloseHint: '运行命令前请先关闭 DSH；支持追加 --restore 从备份还原。',
        perfRetiredLabel: '已退休',
        menu: '导出为原样 HTML',
        turn: '导出本轮',
        busy: '导出中…',
        failed: '导出失败',
      },
      en: {
        settingsTitle: 'Local Tweaks',
        settingsSubtitle: 'Manage combined local enhancements. Changes apply immediately without restarting.',
        adaptiveTitle: 'Adaptive Session Header',
        adaptiveDesc: 'Let the breadcrumb nav absorb remaining header width so titles use the left side and actions align right.',
        exportTitle: 'Session HTML Export',
        exportDesc: 'Export the full conversation or a single turn as a standalone WYSIWYG HTML snapshot with Input/Output Only and Full Collapsible modes.',
        noChatContent: 'No visible conversation content to export',
        partialHistoryNote: 'Exported loaded turns (scroll up first to load earlier history)',
        exportedAt: 'Exported',
        turnBadge: (n) => `Turn ${n}`,
        modeClean: 'Input & Output Only',
        modeCleanDesc: 'Prompts, replies, and A2UI cards only',
        modeFull: 'Full Transcript (Collapsible)',
        modeFullDesc: 'Includes reasoning & tools with offline fold/unfold',
        expandAll: 'Expand All',
        collapseAll: 'Collapse All',
        bannerTitle: 'New Session Warning Banner',
        bannerDesc: 'Render a Tarkov-style orange warning banner via the native hero slot with zero observers.',
        bannerOpacity: 'Background Opacity',
        bannerLine1: 'Line 1 Text',
        bannerLine2: 'Line 2 Text',
        sfxTitle: 'Task Status SFX',
        sfxDesc: 'Play completion, approval, tool error, and session error chimes from native events with zero polling.',
        sfxVolume: 'Volume',
        sfxTestDone: 'Test Done',
        sfxTestApproval: 'Test Approval',
        sfxTestToolError: 'Test Tool Error',
        sfxTestError: 'Test Error',
        enabled: 'Enabled',
        disabled: 'Disabled',
        saveFailed: 'Failed to save settings',
        perfTitle: 'Third-Party Perf Patches (Read-Only)',
        perfDesc: 'Bundled offline patcher scripts/patch-third-party-perf.mjs. Checked on demand only when this settings page is opened (zero background cost). Re-run after closing DSH whenever a target plugin updates.',
        perfRefresh: 'Refresh',
        perfLoading: 'Checking…',
        perfLoadFailed: 'Failed to check patch status',
        perfAllPatched: 'All Applied',
        perfNeedsAttention: 'Needs Re-apply',
        perfNoneInstalled: 'No Targets',
        perfStatusPatched: 'Applied',
        perfStatusPending: 'Pending (Overwritten)',
        perfStatusPartial: 'Partial',
        perfStatusMissing: 'Not Installed',
        perfCopyApply: 'Copy Apply Command',
        perfCopyCheck: 'Copy Check Command',
        perfCopied: 'Copied',
        perfCloseHint: 'Close DSH before running the script; append --restore to revert from backup.',
        perfRetiredLabel: 'Retired',
        menu: 'Export as HTML',
        turn: 'Export this turn',
        busy: 'Exporting…',
        failed: 'Export failed',
      },
    }

    const ADAPTIVE_CSS = `
header[data-window-drag]:has([data-slot="conversation.session.header.actions"]) nav[aria-label] {
  flex: 1 1 0;
  min-width: 0;
}
header[data-window-drag] div:has(> [data-slot="conversation.session.header.actions"]) {
  margin-left: auto;
}
header[data-window-drag]:has([data-slot="conversation.session.header.actions"]) nav[aria-label] > span :is(button, [data-slot] span, [data-slot] button),
header[data-window-drag]:has([data-slot="conversation.session.header.actions"]) nav[aria-label] > span > span:not(:first-child),
header[data-window-drag]:has([data-slot="conversation.session.header.actions"]) nav[aria-label] > span:first-child > span {
  max-width: 45cqw;
}
header[data-window-drag]:has([data-slot="conversation.session.header.actions"]) nav[aria-label] > span:only-child :is(span, button) {
  max-width: 100%;
}
`

    const EXPORT_CSS = `
.sfx-action {
  display: inline-flex; align-items: center; justify-content: center;
  width: calc(28px + var(--dsh-content-font-delta, 0px));
  height: calc(28px + var(--dsh-content-font-delta, 0px));
  padding: 6px; border: none; border-radius: var(--dsw-radius-sm, 8px);
  background: transparent; color: var(--dsw-alias-label-tertiary);
  cursor: pointer;
}
.sfx-action svg {
  width: calc(17px + var(--dsh-content-font-delta, 0px));
  height: calc(17px + var(--dsh-content-font-delta, 0px));
  display: block;
}
@media (hover: hover) {
  .sfx-action:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.14)); color: var(--dsw-alias-label-secondary); }
}
.sfx-action[disabled] { opacity: .4; cursor: default; }
.sfx-action:focus-visible { outline: none; box-shadow: 0 0 0 2px var(--dsw-alias-state-business-primary, #4176e6); }
.sfx-popover {
  position: fixed;
  z-index: 9999;
  min-width: 224px;
  max-width: 280px;
  padding: 5px;
  border-radius: var(--dsw-radius-md, 10px);
  border: 1px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, .24));
  background: var(--dsw-alias-bg-layer-2, #242528);
  box-shadow: 0 10px 28px rgba(0, 0, 0, .28);
  display: flex;
  flex-direction: column;
  gap: 2px;
  box-sizing: border-box;
}
.sfx-popover-item {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  padding: 8px 10px;
  border: none;
  border-radius: var(--dsw-radius-sm, 7px);
  background: transparent;
  color: var(--dsw-alias-label-primary, #f4f4f6);
  text-align: left;
  cursor: pointer;
}
.sfx-popover-item:hover,
.sfx-popover-item:focus-visible {
  outline: none;
  background: var(--dsw-alias-fill-hover, rgba(127, 127, 127, .18));
}
.sfx-popover-title {
  font-size: 13px;
  font-weight: 500;
  line-height: 1.35;
}
.sfx-popover-sub {
  font-size: 11.5px;
  line-height: 1.35;
  color: var(--dsw-alias-label-secondary, rgba(161, 161, 170, .92));
}
`

    const TARKOV_BANNER_CSS = `
#${TARKOV_BANNER_ID} {
  display: flex;
  align-items: center;
  gap: 16px;
  width: min(94%, 720px);
  margin: 18px auto 10px;
  padding: 15px 22px 15px 16px;
  background: rgba(224, 121, 48, var(--tarkov-banner-opacity, 0.55));
  border-radius: 6px;
  box-sizing: border-box;
  text-align: left;
}
.tarkov-banner-icon {
  flex-shrink: 0;
  width: 42px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #1c1207;
  color: #e07930;
  font: 800 24px/1 system-ui, "Microsoft YaHei", sans-serif;
  clip-path: polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%);
  user-select: none;
}
.tarkov-banner-text {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}
.tarkov-banner-line1 {
  color: #111111;
  font-weight: 700;
  font-size: 18px;
  line-height: 1.5;
  letter-spacing: 1.5px;
  word-break: break-word;
}
.tarkov-banner-line2 {
  color: #111111;
  font-size: 15px;
  line-height: 1.5;
  letter-spacing: 1.5px;
  word-break: break-word;
}
@media (max-width: 640px) {
  #${TARKOV_BANNER_ID} { gap: 12px; padding: 12px 14px; }
  .tarkov-banner-icon { width: 34px; height: 30px; font-size: 20px; }
  .tarkov-banner-line1 { font-size: 15px; letter-spacing: 0.8px; }
  .tarkov-banner-line2 { font-size: 13px; letter-spacing: 0.8px; }
}
`

    const SETTINGS_CSS = `
.dsh-lt-panel {
  display: flex;
  flex-direction: column;
  gap: 16px;
  max-width: 680px;
}
.dsh-lt-header {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.dsh-lt-title {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: var(--dsw-alias-label-primary);
}
.dsh-lt-subtitle {
  margin: 0;
  font-size: 13px;
  line-height: 1.5;
  color: var(--dsw-alias-label-secondary);
}
.dsh-lt-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.dsh-lt-card {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 14px 16px;
  border-radius: var(--dsw-radius-md, 12px);
  border: 1px solid var(--dsw-alias-border-primary, rgba(127, 127, 127, .18));
  background: var(--dsw-alias-bg-secondary, rgba(127, 127, 127, .05));
}
.dsh-lt-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}
.dsh-lt-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}
.dsh-lt-name-row {
  display: flex;
  align-items: center;
  gap: 8px;
}
.dsh-lt-name {
  font-size: 14px;
  font-weight: 600;
  color: var(--dsw-alias-label-primary);
}
.dsh-lt-badge {
  font-size: 11px;
  line-height: 1.4;
  padding: 1px 7px;
  border-radius: 999px;
  font-weight: 500;
}
.dsh-lt-badge[data-on="true"] {
  background: color-mix(in srgb, var(--dsw-alias-state-business-primary, #4176e6) 16%, transparent);
  color: var(--dsw-alias-state-business-primary, #4176e6);
}
.dsh-lt-badge[data-on="false"] {
  background: rgba(127, 127, 127, .14);
  color: var(--dsw-alias-label-tertiary);
}
.dsh-lt-badge[data-state="ok"] {
  background: rgba(34, 197, 94, .16);
  color: #16a34a;
}
.dsh-lt-badge[data-state="warn"] {
  background: rgba(245, 158, 11, .18);
  color: #d97706;
}
.dsh-lt-badge[data-state="muted"] {
  background: rgba(127, 127, 127, .14);
  color: var(--dsw-alias-label-tertiary);
}
.dsh-lt-patch-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.dsh-lt-patch-item {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 8px 10px;
  border-radius: var(--dsw-radius-sm, 8px);
  border: 1px solid var(--dsw-alias-border-primary, rgba(127, 127, 127, .14));
  background: var(--dsw-alias-bg-primary, rgba(127, 127, 127, .04));
}
.dsh-lt-patch-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}
.dsh-lt-patch-name {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--dsw-alias-label-primary);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}
.dsh-lt-patch-ver {
  margin-left: 6px;
  font-size: 11.5px;
  font-weight: 400;
  color: var(--dsw-alias-label-tertiary);
}
.dsh-lt-patch-summary {
  font-size: 12px;
  line-height: 1.4;
  color: var(--dsw-alias-label-secondary);
}
.dsh-lt-code-row {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.dsh-lt-code {
  margin: 0;
  padding: 7px 10px;
  border-radius: var(--dsw-radius-sm, 8px);
  border: 1px solid var(--dsw-alias-border-primary, rgba(127, 127, 127, .18));
  background: rgba(0, 0, 0, .06);
  color: var(--dsw-alias-label-primary);
  font: 11.5px/1.45 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  overflow-x: auto;
  white-space: pre-wrap;
  word-break: break-all;
}
.dsh-lt-note {
  font-size: 12px;
  line-height: 1.45;
  color: var(--dsw-alias-label-tertiary);
}
.dsh-lt-desc {
  font-size: 12.5px;
  line-height: 1.45;
  color: var(--dsw-alias-label-secondary);
}
.dsh-lt-subcontrols {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding-top: 10px;
  border-top: 1px solid var(--dsw-alias-border-primary, rgba(127, 127, 127, .14));
}
.dsh-lt-row {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}
.dsh-lt-field-label {
  flex: 0 0 88px;
  font-size: 12.5px;
  color: var(--dsw-alias-label-secondary);
}
.dsh-lt-range {
  flex: 1 1 180px;
  accent-color: var(--dsw-alias-state-business-primary, #4176e6);
  cursor: pointer;
}
.dsh-lt-value {
  flex: 0 0 42px;
  text-align: right;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  color: var(--dsw-alias-label-secondary);
}
.dsh-lt-input {
  flex: 1 1 240px;
  min-width: 0;
  padding: 6px 10px;
  border-radius: var(--dsw-radius-sm, 8px);
  border: 1px solid var(--dsw-alias-border-primary, rgba(127, 127, 127, .24));
  background: var(--dsw-alias-bg-primary, transparent);
  color: var(--dsw-alias-label-primary);
  font-size: 12.5px;
  outline: none;
}
.dsh-lt-input:focus-visible {
  border-color: var(--dsw-alias-state-business-primary, #4176e6);
}
.dsh-lt-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.dsh-lt-btn {
  padding: 5px 11px;
  border-radius: var(--dsw-radius-sm, 8px);
  border: 1px solid var(--dsw-alias-border-primary, rgba(127, 127, 127, .24));
  background: var(--dsw-alias-bg-primary, rgba(127, 127, 127, .08));
  color: var(--dsw-alias-label-primary);
  font-size: 12px;
  cursor: pointer;
}
.dsh-lt-btn:hover {
  background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, .16));
}
.dsh-lt-btn:focus-visible {
  outline: none;
  box-shadow: 0 0 0 2px var(--dsw-alias-state-business-primary, #4176e6);
}
.dsh-lt-switch {
  position: relative;
  flex: 0 0 auto;
  width: 42px;
  height: 24px;
  padding: 0;
  border: none;
  border-radius: 999px;
  background: rgba(127, 127, 127, .32);
  cursor: pointer;
  transition: background-color 140ms ease;
}
.dsh-lt-switch[aria-checked="true"] {
  background: var(--dsw-alias-state-business-primary, #4176e6);
}
.dsh-lt-switch[disabled] {
  opacity: .55;
  cursor: wait;
}
.dsh-lt-switch:focus-visible {
  outline: none;
  box-shadow: 0 0 0 2px var(--dsw-alias-state-business-primary, #4176e6);
}
.dsh-lt-thumb {
  position: absolute;
  top: 3px;
  left: 3px;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: #ffffff;
  box-shadow: 0 1px 3px rgba(0, 0, 0, .25);
  transition: transform 140ms ease;
}
.dsh-lt-switch[aria-checked="true"] .dsh-lt-thumb {
  transform: translateX(18px);
}
.dsh-lt-error {
  font-size: 12.5px;
  color: var(--dsw-alias-state-error-primary, #e5484d);
}
`

    function dict() {
      const lang = (document.documentElement.lang || 'zh').toLowerCase()
      return TEXT[lang.startsWith('en') ? 'en' : 'zh']
    }

    function localeParam() {
      return (document.documentElement.lang || 'zh').toLowerCase().startsWith('en') ? 'en' : 'zh'
    }

    function clampNumber(raw, fallback, min, max, decimals = 0) {
      if (raw === undefined || raw === null || raw === '') return fallback
      const num = Number(raw)
      if (!Number.isFinite(num)) return fallback
      const factor = 10 ** decimals
      const rounded = decimals > 0 ? Math.round(num * factor) / factor : Math.round(num)
      return Math.min(max, Math.max(min, rounded))
    }

    function sanitizeSettings(raw, fallback = DEFAULT_SETTINGS) {
      const src = raw && typeof raw === 'object' ? raw : {}
      return {
        adaptiveHeader: typeof src.adaptiveHeader === 'boolean' ? src.adaptiveHeader : fallback.adaptiveHeader,
        sessionExport: typeof src.sessionExport === 'boolean' ? src.sessionExport : fallback.sessionExport,
        tarkovBanner: typeof src.tarkovBanner === 'boolean' ? src.tarkovBanner : fallback.tarkovBanner,
        tarkovBannerText1:
          typeof src.tarkovBannerText1 === 'string'
            ? src.tarkovBannerText1.slice(0, 240)
            : fallback.tarkovBannerText1,
        tarkovBannerText2:
          typeof src.tarkovBannerText2 === 'string'
            ? src.tarkovBannerText2.slice(0, 240)
            : fallback.tarkovBannerText2,
        tarkovBannerOpacity: clampNumber(src.tarkovBannerOpacity, fallback.tarkovBannerOpacity, 0.2, 1, 2),
        tarkovSfx: typeof src.tarkovSfx === 'boolean' ? src.tarkovSfx : fallback.tarkovSfx,
        tarkovSfxVolume: clampNumber(src.tarkovSfxVolume, fallback.tarkovSfxVolume, 0, 100, 0),
      }
    }

    function settingsEqual(a, b) {
      return (
        a.adaptiveHeader === b.adaptiveHeader &&
        a.sessionExport === b.sessionExport &&
        a.tarkovBanner === b.tarkovBanner &&
        a.tarkovBannerText1 === b.tarkovBannerText1 &&
        a.tarkovBannerText2 === b.tarkovBannerText2 &&
        a.tarkovBannerOpacity === b.tarkovBannerOpacity &&
        a.tarkovSfx === b.tarkovSfx &&
        a.tarkovSfxVolume === b.tarkovSfxVolume
      )
    }

    function readCachedSettings() {
      try {
        const raw = window.localStorage?.getItem(STORAGE_KEY)
        if (!raw) return { ...DEFAULT_SETTINGS }
        return sanitizeSettings(JSON.parse(raw), DEFAULT_SETTINGS)
      } catch {
        return { ...DEFAULT_SETTINGS }
      }
    }

    function writeCachedSettings(next) {
      try {
        window.localStorage?.setItem(STORAGE_KEY, JSON.stringify(next))
      } catch {
        // Ignore storage quota or private mode failures.
      }
    }

    function mountStyle(id, css) {
      document.getElementById(id)?.remove()
      const style = document.createElement('style')
      style.id = id
      style.textContent = css
      document.head.appendChild(style)
      return () => {
        if (style.isConnected) style.remove()
      }
    }

    function DownloadIcon() {
      return h('svg', {
        viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.4,
        strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
      }, [
        h('path', { key: 'tray', d: 'M2.5 10.5v2.2c0 .5.4.8.8.8h9.4c.4 0 .8-.3.8-.8v-2.2' }),
        h('path', { key: 'stem', d: 'M8 2.4v7.1' }),
        h('path', { key: 'head', d: 'M5.2 6.8 8 9.6l2.8-2.8' }),
      ])
    }

    const SNAPSHOT_STRIP_SELECTORS = [
      'script',
      '[data-clock]',
      '[data-chat-history]',
      '[data-text-interaction-surface]',
      '[data-chat-running]',
      '[data-dpg-orb-ui]',
      '[data-dpg-sb-layer]',
      '.sfx-action',
    ]

    const SNAPSHOT_SHELL_CSS = `
html, body {
  height: auto !important;
  min-height: 100vh;
  overflow: auto !important;
  margin: 0;
  padding: 0;
}
.dsh-snap-main {
  max-width: 960px;
  margin: 0 auto;
  padding: 24px 24px 72px;
  box-sizing: border-box;
}
.dsh-snap-header {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 8px 12px;
  margin: 0 0 20px;
  padding: 0 0 12px;
  border-bottom: 1px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.18));
}
.dsh-snap-title {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  line-height: 1.4;
  color: var(--dsw-alias-label-primary, inherit);
}
.dsh-snap-badge {
  font-size: 12px;
  padding: 1px 8px;
  border-radius: 999px;
  background: rgba(127, 127, 127, 0.16);
  color: var(--dsw-alias-label-secondary, inherit);
}
.dsh-snap-meta {
  margin-left: auto;
  font-size: 12px;
  color: var(--dsw-alias-label-tertiary, inherit);
}
.dsh-snap-toolbar {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.dsh-snap-toolbtn {
  padding: 3px 10px;
  border-radius: 6px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.28));
  background: transparent;
  color: var(--dsw-alias-label-secondary, inherit);
  font-size: 12px;
  line-height: 1.4;
  cursor: pointer;
}
.dsh-snap-toolbtn:hover {
  background: var(--dsw-alias-fill-hover, rgba(127, 127, 127, 0.14));
  color: var(--dsw-alias-label-primary, inherit);
}
.dsh-snap-think-body {
  white-space: pre-wrap;
  padding: 6px 0 10px 22px;
  font-size: 13px;
  line-height: 1.65;
  color: var(--dsw-alias-label-secondary, #a1a1aa);
  word-break: break-word;
}
[data-snap-disclosure-body][hidden],
[data-step-process-body][hidden],
[data-turn-process-hidden="true"],
[hidden="until-found"] {
  display: none !important;
}
button[data-turn-process]:not([disabled]),
button[data-process-activity][aria-controls],
[data-disclosure-row][data-expandable="true"] {
  cursor: pointer;
}
.dsh-snap-canvas-img {
  display: block;
  max-width: 100%;
  height: auto;
}
[data-chat-flow] {
  max-width: none !important;
  padding-left: 0 !important;
  padding-right: 0 !important;
}
[data-clock],
[data-chat-history],
[data-text-interaction-surface],
[data-chat-running],
[data-dpg-orb-ui],
[data-dpg-sb-layer],
.sfx-action {
  display: none !important;
}
`

    function escapeHtml(value) {
      return String(value ?? '')
        .replace(/&/gu, '&amp;')
        .replace(/</gu, '&lt;')
        .replace(/>/gu, '&gt;')
        .replace(/"/gu, '&quot;')
        .replace(/'/gu, '&#39;')
    }

    function escapeStyleText(css) {
      return String(css ?? '').replace(/<\/style/giu, '<\\/style')
    }

    function buildSnapshotFilename(title, turnNumber = null, locale = 'zh') {
      const cleaned = String(title ?? '')
        .replace(/[\\/:*?"<>|\u0000-\u001f]+/gu, ' ')
        .replace(/\s+/gu, ' ')
        .trim()
        .slice(0, 80)
        .trim() || 'session'
      if (turnNumber === null || turnNumber === undefined || turnNumber === '') return `${cleaned}.html`
      return locale === 'en'
        ? `${cleaned} (Turn ${String(turnNumber)}).html`
        : `${cleaned}（第 ${String(turnNumber)} 轮）.html`
    }

    function serializeElementAttrs(el) {
      if (!el || !el.attributes) return ''
      const attrs = []
      for (const attr of Array.from(el.attributes)) {
        if (!attr?.name) continue
        attrs.push(`${attr.name}="${escapeHtml(attr.value ?? '')}"`)
      }
      return attrs.length > 0 ? ` ${attrs.join(' ')}` : ''
    }

    function matchesStripSelector(el) {
      if (!el || el.nodeType !== 1) return false
      const tag = String(el.tagName || '').toLowerCase()
      if (tag === 'script') return true
      if (typeof el.matches === 'function') {
        try {
          return el.matches(SNAPSHOT_STRIP_SELECTORS.join(','))
        } catch {
          // Fall through to attribute checks for lightweight mocks.
        }
      }
      if (typeof el.hasAttribute === 'function') {
        if (
          el.hasAttribute('data-clock') ||
          el.hasAttribute('data-chat-history') ||
          el.hasAttribute('data-text-interaction-surface') ||
          el.hasAttribute('data-chat-running') ||
          el.hasAttribute('data-dpg-orb-ui') ||
          el.hasAttribute('data-dpg-sb-layer')
        ) {
          return true
        }
      }
      const cls = typeof el.className === 'string' ? el.className : ''
      if (cls.split(/\s+/).includes('sfx-action')) return true
      return false
    }

    const SKIP_STYLE_IDS = new Set([
      'dsh-local-tweaks-settings-style',
      'dsh-powertools-glow-style',
      'dsh-tarkov-lite-banner-style',
      'dsh-adaptive-header',
    ])

    function collectPageStyles(flowEl) {
      const chunks = []
      const seenCss = new Set()
      const sheets = document.styleSheets ? Array.from(document.styleSheets) : []
      for (const sheet of sheets) {
        const ownerId = sheet.ownerNode?.id
        if (ownerId && SKIP_STYLE_IDS.has(ownerId)) continue
        let cssText = ''
        try {
          if (sheet.cssRules) {
            cssText = Array.from(sheet.cssRules).map((r) => r.cssText).join('\n')
          }
        } catch {
          // Cross-origin stylesheet; fall back to inline ownerNode text if present.
          const owner = sheet.ownerNode
          if (owner && String(owner.tagName || '').toUpperCase() === 'STYLE') {
            cssText = owner.textContent || ''
          }
        }
        const trimmed = cssText.trim()
        if (trimmed !== '' && !seenCss.has(trimmed)) {
          seenCss.add(trimmed)
          chunks.push(trimmed)
        }
      }

      // Preserve inline CSS custom properties set on ancestors of the chat flow.
      const varMap = new Map()
      const chain = []
      let cur = flowEl
      while (cur && cur.nodeType === 1) {
        chain.push(cur)
        cur = cur.parentElement ?? null
      }
      for (let i = chain.length - 1; i >= 0; i--) {
        const style = chain[i].style
        if (!style || typeof style.length !== 'number') continue
        for (let j = 0; j < style.length; j++) {
          const prop = style[j]
          if (typeof prop === 'string' && prop.startsWith('--')) {
            const val = style.getPropertyValue(prop)
            if (val) varMap.set(prop, val)
          }
        }
      }
      if (varMap.size > 0) {
        const decls = [...varMap.entries()].map(([k, v]) => `  ${k}: ${v};`).join('\n')
        chunks.push(`:root {\n${decls}\n}`)
      }

      chunks.push(SNAPSHOT_SHELL_CSS)
      return chunks.join('\n\n')
    }

    function blobToDataUrl(blob) {
      return new Promise((resolve, reject) => {
        if (typeof FileReader === 'function') {
          const reader = new FileReader()
          reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '')
          reader.onerror = () => reject(reader.error || new Error('FileReader failed'))
          reader.readAsDataURL(blob)
          return
        }
        if (typeof blob?.arrayBuffer === 'function') {
          blob.arrayBuffer().then((ab) => {
            const bytes = new Uint8Array(ab)
            let bin = ''
            for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i])
            const mime = blob.type || 'application/octet-stream'
            const b64 = typeof btoa === 'function' ? btoa(bin) : Buffer.from(bytes).toString('base64')
            resolve(`data:${mime};base64,${b64}`)
          }, reject)
          return
        }
        reject(new Error('No blob reader available'))
      })
    }

    const MAX_INLINE_IMAGE_BYTES = 10 * 1024 * 1024
    const INLINE_IMAGE_CONCURRENCY = 4
    const INLINE_IMAGE_TIMEOUT_MS = 8000

    async function inlineImages(imgPairs) {
      let cursor = 0
      const processOne = async ([origImg, clonedImg]) => {
        const rawSrc = origImg.currentSrc || origImg.getAttribute?.('src') || origImg.src || ''
        if (!rawSrc || rawSrc.startsWith('data:')) return
        let dataUrl = ''
        try {
          if (typeof fetch === 'function') {
            const init = typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
              ? { signal: AbortSignal.timeout(INLINE_IMAGE_TIMEOUT_MS) }
              : undefined
            const res = await fetch(rawSrc, init)
            if (res.ok) {
              const blob = await res.blob()
              if (blob.size <= MAX_INLINE_IMAGE_BYTES) {
                dataUrl = await blobToDataUrl(blob)
              }
            }
          }
        } catch {
          // Fall through to canvas capture fallback.
        }
        if (!dataUrl && origImg.complete && origImg.naturalWidth > 0 && origImg.naturalHeight > 0) {
          try {
            const cvs = document.createElement('canvas')
            cvs.width = origImg.naturalWidth
            cvs.height = origImg.naturalHeight
            const c2d = cvs.getContext?.('2d')
            if (c2d) {
              c2d.drawImage(origImg, 0, 0)
              const candidate = cvs.toDataURL('image/png')
              if (candidate.length <= MAX_INLINE_IMAGE_BYTES * 1.4) dataUrl = candidate
            }
          } catch {
            // Keep original URL if tainted or unavailable.
          }
        }
        if (dataUrl && dataUrl.startsWith('data:')) {
          clonedImg.setAttribute('src', dataUrl)
          clonedImg.removeAttribute?.('srcset')
        }
      }
      const workers = Array.from({ length: Math.min(INLINE_IMAGE_CONCURRENCY, imgPairs.length) }, async () => {
        while (cursor < imgPairs.length) {
          const idx = cursor++
          await processOne(imgPairs[idx])
        }
      })
      await Promise.all(workers)
    }

    function freezeCanvasElement(orig) {
      if (typeof orig.toDataURL !== 'function') return null
      let dataUrl = ''
      try {
        dataUrl = orig.toDataURL('image/png')
      } catch {
        return null
      }
      if (!dataUrl || !dataUrl.startsWith('data:image/')) return null
      const img = document.createElement('img')
      img.setAttribute('src', dataUrl)
      const cls = typeof orig.className === 'string' && orig.className.trim() !== ''
        ? `${orig.className.trim()} dsh-snap-canvas-img`
        : 'dsh-snap-canvas-img'
      img.setAttribute('class', cls)
      const aria = orig.getAttribute?.('aria-label')
      if (aria) img.setAttribute('alt', aria)
      const rect = typeof orig.getBoundingClientRect === 'function' ? orig.getBoundingClientRect() : null
      const w = rect?.width > 0 ? Math.round(rect.width) : (Number(orig.width) || 0)
      const h = rect?.height > 0 ? Math.round(rect.height) : (Number(orig.height) || 0)
      if (w > 0 && h > 0) {
        img.setAttribute('width', String(w))
        img.setAttribute('height', String(h))
        img.setAttribute('style', `width:${w}px;max-width:100%;height:auto;aspect-ratio:${w}/${h};`)
      } else if (w > 0) {
        img.setAttribute('width', String(w))
      }
      return img
    }

    const CLEAN_ALLOWED_FLOW_KINDS = new Set(['user', 'assistant-step', 'turn-tail'])
    const VISUAL_CONTENT_TAGS = new Set(['IMG', 'SVG', 'CANVAS', 'TABLE', 'PRE', 'IFRAME', 'VIDEO', 'AUDIO'])

    function shouldStripInCleanMode(el) {
      if (!el || el.nodeType !== 1) return false
      if (typeof el.hasAttribute === 'function') {
        if (el.hasAttribute('data-chat-group-key')) return true
        if (el.hasAttribute('data-turn-process-member')) return true
      }
      if (el.getAttribute?.('data-chat-group-part') === 'reasoning') return true
      if (el.getAttribute?.('data-variant') === 'think') return true
      if (typeof el.hasAttribute === 'function' && el.hasAttribute('data-chat-flow-kind')) {
        return !CLEAN_ALLOWED_FLOW_KINDS.has(el.getAttribute('data-chat-flow-kind'))
      }
      return false
    }

    function hasVisualOrTextContent(el) {
      if (!el) return false
      if (el.nodeType === 3) return String(el.textContent || '').trim() !== ''
      if (el.nodeType !== 1) return false
      if (VISUAL_CONTENT_TAGS.has(String(el.tagName || '').toUpperCase())) return true
      for (const child of Array.from(el.childNodes || [])) {
        if (hasVisualOrTextContent(child)) return true
      }
      return false
    }

    function collectReasoningByTurn(ctx, sessionId) {
      const map = new Map()
      if (!sessionId) return map
      const sessions = readServiceSafe(ctx, 'sessions')
      let entries = null
      try {
        entries = sessions?.binding?.(sessionId)?.eventSource?.getSnapshot?.()?.entries
      } catch {
        entries = null
      }
      if (!Array.isArray(entries)) return map
      for (const item of entries) {
        const ev = item?.event ?? item
        if (!ev || ev.type !== 'assistant/message') continue
        const turnKey = ev.data?.turn !== undefined && ev.data?.turn !== null ? String(ev.data.turn) : ''
        if (!turnKey) continue
        const blocks = ev.data?.message?.content
        if (!Array.isArray(blocks)) continue
        for (const block of blocks) {
          if (block?.type !== 'reasoning' || typeof block.text !== 'string') continue
          const text = block.text.trim()
          if (!text) continue
          if (!map.has(turnKey)) map.set(turnKey, [])
          map.get(turnKey).push(text)
        }
      }
      return map
    }

    function takeReasoningForThinkRow(state, turnId, summaryText) {
      if (!state.reasoningByTurn || !turnId) return ''
      const list = state.reasoningByTurn.get(String(turnId))
      if (!Array.isArray(list) || list.length === 0) return ''
      if (!state.usedReasoning) state.usedReasoning = new Map()
      let used = state.usedReasoning.get(String(turnId))
      if (!used) {
        used = new Set()
        state.usedReasoning.set(String(turnId), used)
      }
      const normSummary = String(summaryText || '').replace(/\s+/g, ' ').trim()
      if (normSummary) {
        for (let i = 0; i < list.length; i++) {
          if (used.has(i)) continue
          const firstLine = (list[i].split('\n')[0] || '').replaceAll('**', '').replace(/\s+/g, ' ').trim()
          if (firstLine && (normSummary.includes(firstLine) || firstLine.includes(normSummary))) {
            used.add(i)
            return list[i]
          }
        }
      }
      for (let i = 0; i < list.length; i++) {
        if (!used.has(i)) {
          used.add(i)
          return list[i]
        }
      }
      return ''
    }

    function buildOfflineDisclosureScript() {
      return `(() => {
  function setTurnProcessOpen(btn, open) {
    if (!btn || btn.disabled) return;
    const turn = btn.getAttribute('data-turn-process');
    if (open) {
      btn.setAttribute('data-open', 'true');
      btn.setAttribute('aria-expanded', 'true');
    } else {
      btn.removeAttribute('data-open');
      btn.setAttribute('aria-expanded', 'false');
    }
    if (turn === null) return;
    const scope = btn.closest('[data-chat-flow]') || document;
    const members = scope.querySelectorAll('[data-chat-turn="' + turn + '"][data-turn-process-member], [data-chat-turn="' + turn + '"][data-chat-group-key]');
    members.forEach((el) => {
      if (open) {
        el.removeAttribute('hidden');
        el.removeAttribute('data-turn-process-hidden');
      } else {
        el.setAttribute('hidden', 'until-found');
        el.setAttribute('data-turn-process-hidden', 'true');
      }
    });
  }
  function setGroupOpen(btn, open) {
    const id = btn.getAttribute('aria-controls');
    if (!id) return;
    const body = document.getElementById(id);
    if (!body) return;
    btn.setAttribute('aria-expanded', String(open));
    if (open) {
      body.removeAttribute('hidden');
      body.removeAttribute('data-turn-process-hidden');
    } else {
      body.setAttribute('hidden', 'until-found');
    }
  }
  function findDisclosureParts(header) {
    const root = header && header.parentElement;
    if (!root) return null;
    const bodies = Array.from(root.children).filter((el) => el !== header && el.hasAttribute('data-snap-disclosure-body'));
    if (bodies.length === 0) return null;
    return { root, bodies };
  }
  function setDisclosureOpen(header, open) {
    const parts = findDisclosureParts(header);
    if (!parts) return;
    const { root, bodies } = parts;
    if (open) root.setAttribute('data-open', 'true');
    else root.removeAttribute('data-open');
    const toggleTarget = header.querySelector('[data-disclosure-row][data-expandable="true"], button[aria-expanded]');
    if (toggleTarget) toggleTarget.setAttribute('aria-expanded', String(open));
    const thinkRoot = root.closest('[data-variant="think"]');
    if (thinkRoot) {
      if (open) thinkRoot.setAttribute('data-expanded', 'true');
      else thinkRoot.removeAttribute('data-expanded');
    }
    bodies.forEach((b) => {
      if (open) b.removeAttribute('hidden');
      else b.setAttribute('hidden', '');
    });
  }
  function setAll(open) {
    document.querySelectorAll('button[data-turn-process]').forEach((btn) => setTurnProcessOpen(btn, open));
    document.querySelectorAll('button[data-process-activity][aria-controls]').forEach((btn) => setGroupOpen(btn, open));
    document.querySelectorAll('[data-disclosure-header]').forEach((header) => setDisclosureOpen(header, open));
  }
  document.addEventListener('click', (e) => {
    const target = e.target;
    if (!target || typeof target.closest !== 'function') return;
    const actionBtn = target.closest('[data-snap-action]');
    if (actionBtn) {
      const act = actionBtn.getAttribute('data-snap-action');
      setAll(act === 'expand-all');
      return;
    }
    const turnBtn = target.closest('button[data-turn-process]');
    if (turnBtn) {
      if (turnBtn.disabled) return;
      const isOpen = turnBtn.getAttribute('aria-expanded') === 'true' || turnBtn.hasAttribute('data-open');
      setTurnProcessOpen(turnBtn, !isOpen);
      return;
    }
    const groupBtn = target.closest('button[data-process-activity][aria-controls]');
    if (groupBtn) {
      const isOpen = groupBtn.getAttribute('aria-expanded') === 'true';
      setGroupOpen(groupBtn, !isOpen);
      return;
    }
    const discTarget = target.closest('[data-disclosure-row][data-expandable="true"], [data-disclosure-header] button[aria-expanded]');
    if (discTarget) {
      const header = discTarget.closest('[data-disclosure-header]');
      if (!header) return;
      const parts = findDisclosureParts(header);
      if (!parts) return;
      const isOpen = !parts.bodies[0].hasAttribute('hidden');
      setDisclosureOpen(header, !isOpen);
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const target = e.target;
    if (!target || typeof target.closest !== 'function') return;
    const discTarget = target.closest('[data-disclosure-row][data-expandable="true"]');
    if (!discTarget) return;
    const header = discTarget.closest('[data-disclosure-header]');
    if (!header) return;
    const parts = findDisclosureParts(header);
    if (!parts) return;
    e.preventDefault();
    const isOpen = !parts.bodies[0].hasAttribute('hidden');
    setDisclosureOpen(header, !isOpen);
  });
})();`
    }

    function cloneNodeForSnapshot(orig, state) {
      if (!orig) return null
      if (orig.nodeType === 3 || orig.nodeType === 8) {
        return orig.cloneNode(false)
      }
      if (orig.nodeType !== 1) return null
      if (matchesStripSelector(orig)) return null
      if (state.mode === 'clean' && shouldStripInCleanMode(orig)) return null

      const tag = String(orig.tagName || '').toUpperCase()
      if (tag === 'CANVAS') {
        const frozen = freezeCanvasElement(orig)
        if (frozen) return frozen
      }

      const clone = orig.cloneNode(false)

      // Freeze live form / disclosure control state.
      if (tag === 'INPUT') {
        const inputType = String(orig.type || orig.getAttribute?.('type') || '').toLowerCase()
        if (inputType === 'checkbox' || inputType === 'radio') {
          if (orig.checked) clone.setAttribute('checked', '')
          else clone.removeAttribute?.('checked')
        } else if (typeof orig.value === 'string') {
          clone.setAttribute('value', orig.value)
        }
      } else if (tag === 'TEXTAREA') {
        clone.textContent = typeof orig.value === 'string' ? orig.value : (orig.textContent || '')
        return clone
      } else if (tag === 'OPTION') {
        if (orig.selected) clone.setAttribute('selected', '')
        else clone.removeAttribute?.('selected')
      } else if (tag === 'DETAILS') {
        if (orig.open) clone.setAttribute('open', '')
        else clone.removeAttribute?.('open')
      } else if (tag === 'IMG') {
        state.imgPairs.push([orig, clone])
      } else if (tag === 'USE') {
        const ref = orig.getAttribute?.('href') || orig.getAttribute?.('xlink:href') || ''
        if (ref.startsWith('#') && ref.length > 1) state.useRefs.add(ref.slice(1))
      } else if (tag === 'IFRAME') {
        try {
          const idoc = orig.contentDocument
          if (idoc?.documentElement) {
            const clonedDocEl = idoc.documentElement.cloneNode(true)
            for (const scriptEl of Array.from(clonedDocEl.querySelectorAll?.('script') || [])) {
              scriptEl.remove()
            }
            if (typeof clonedDocEl.outerHTML === 'string') {
              clone.setAttribute('srcdoc', `<!doctype html>${clonedDocEl.outerHTML}`)
              clone.removeAttribute?.('src')
            }
          }
        } catch {
          // Cross-origin iframe; leave as-is.
        }
        return clone
      }

      const prevTurn = state.currentTurn
      const prevInThink = state.inThinkRow
      const ownTurn = orig.getAttribute?.('data-chat-turn')
      if (ownTurn !== null && ownTurn !== undefined && ownTurn !== '') {
        state.currentTurn = String(ownTurn)
      }
      if (orig.getAttribute?.('data-variant') === 'think') {
        state.inThinkRow = true
      }

      // Preserve open Shadow DOM via Declarative Shadow DOM template.
      if (orig.shadowRoot && typeof document.createElement === 'function') {
        const tpl = document.createElement('template')
        tpl.setAttribute('shadowrootmode', 'open')
        const target = tpl.content ?? tpl
        const adopted = orig.shadowRoot.adoptedStyleSheets
        if (adopted && adopted.length > 0) {
          const cssParts = []
          for (const sheet of adopted) {
            try {
              cssParts.push(Array.from(sheet.cssRules).map((r) => r.cssText).join('\n'))
            } catch {}
          }
          if (cssParts.length > 0) {
            const stEl = document.createElement('style')
            stEl.textContent = cssParts.join('\n')
            target.appendChild(stEl)
          }
        }
        for (const child of Array.from(orig.shadowRoot.childNodes || [])) {
          const clonedChild = cloneNodeForSnapshot(child, state)
          if (clonedChild) target.appendChild(clonedChild)
        }
        clone.appendChild(tpl)
      }

      const clonedChildren = []
      for (const child of Array.from(orig.childNodes || [])) {
        const clonedChild = cloneNodeForSnapshot(child, state)
        if (clonedChild) {
          clonedChildren.push(clonedChild)
          clone.appendChild(clonedChild)
        }
      }

      if (state.mode === 'full') {
        const headerIdx = clonedChildren.findIndex((c) => c.nodeType === 1 && c.hasAttribute?.('data-disclosure-header'))
        if (headerIdx >= 0) {
          const bodySiblings = clonedChildren.slice(headerIdx + 1).filter((c) => c.nodeType === 1)
          if (bodySiblings.length > 0) {
            for (const b of bodySiblings) b.setAttribute('data-snap-disclosure-body', '')
          } else if (state.inThinkRow && state.reasoningByTurn) {
            const text = takeReasoningForThinkRow(state, state.currentTurn, orig.textContent)
            if (text) {
              const bodyEl = document.createElement('div')
              bodyEl.setAttribute('class', 'dsh-snap-think-body')
              bodyEl.setAttribute('data-snap-disclosure-body', '')
              bodyEl.setAttribute('hidden', '')
              bodyEl.textContent = text
              clone.appendChild(bodyEl)
            }
          }
        }
      }

      state.currentTurn = prevTurn
      state.inThinkRow = prevInThink

      if (state.mode === 'clean' && orig.getAttribute?.('data-chat-flow-kind') === 'assistant-step' && !hasVisualOrTextContent(clone)) {
        return null
      }
      return clone
    }

    function collectExternalSvgDefs(useRefs, sourceRoot) {
      if (useRefs.size === 0 || typeof document.getElementById !== 'function') return ''
      const defs = []
      for (const id of useRefs) {
        const target = document.getElementById(id)
        if (!target) continue
        if (typeof sourceRoot.contains === 'function' && sourceRoot.contains(target)) continue
        if (typeof target.outerHTML === 'string') defs.push(target.outerHTML)
      }
      if (defs.length === 0) return ''
      return `<svg aria-hidden="true" style="position:absolute;width:0;height:0;overflow:hidden">${defs.join('')}</svg>`
    }

    function serializeElementHtml(el) {
      if (!el) return ''
      if (typeof el.outerHTML === 'string') return el.outerHTML
      if (typeof XMLSerializer === 'function') return new XMLSerializer().serializeToString(el)
      return ''
    }

    function isOuterChatFlow(el) {
      if (!el || el.nodeType !== 1) return false
      if (typeof el.hasAttribute === 'function' && el.hasAttribute('data-step-process-content')) return false
      return true
    }

    function hasDirectFlowSlot(el) {
      if (!el) return false
      for (const child of Array.from(el.children || [])) {
        if (child.getAttribute?.('data-slot') === 'conversation.chat.flow') return true
      }
      return false
    }

    function resolveTurnContainer(flowEl) {
      if (!flowEl) return null
      for (const child of Array.from(flowEl.children || [])) {
        if (child.getAttribute?.('data-slot') === 'conversation.chat.flow') return child
      }
      return flowEl
    }

    function isVisibleBox(el) {
      if (!el) return false
      const rect = typeof el.getBoundingClientRect === 'function' ? el.getBoundingClientRect() : null
      if (!rect) return true
      return rect.height > 0 && rect.width > 0
    }

    function findActiveChatFlow(triggerEl) {
      if (triggerEl) {
        if (typeof triggerEl.closest === 'function') {
          const own = triggerEl.closest('[data-chat-flow]:not([data-step-process-content])')
          if (own) return own
        }
        let cur = triggerEl.parentElement ?? null
        while (cur) {
          if (cur.hasAttribute?.('data-chat-flow') && isOuterChatFlow(cur)) return cur
          cur = cur.parentElement ?? null
        }
      }
      const list = typeof document.querySelectorAll === 'function'
        ? Array.from(document.querySelectorAll('[data-chat-flow]')).filter(isOuterChatFlow)
        : []
      if (list.length === 0) {
        const single = typeof document.querySelector === 'function' ? document.querySelector('[data-chat-flow]') : null
        return isOuterChatFlow(single) ? single : null
      }
      for (let i = list.length - 1; i >= 0; i--) {
        if (hasDirectFlowSlot(list[i]) && isVisibleBox(list[i])) return list[i]
      }
      for (let i = list.length - 1; i >= 0; i--) {
        if (isVisibleBox(list[i])) return list[i]
      }
      return list[list.length - 1]
    }

    function resolveSessionTitle(ctx, sessionId) {
      const sessions = readServiceSafe(ctx, 'sessions')
      const fromList = sessions?.list?.getSnapshot?.()?.byId?.[sessionId]?.title
      if (typeof fromList === 'string' && fromList.trim() !== '') return fromList.trim()
      const crumb = typeof document.querySelector === 'function'
        ? document.querySelector('header[data-window-drag] nav[aria-label]')
        : null
      const crumbText = crumb?.textContent?.trim()
      if (crumbText) return crumbText.split(/\s*[/›>]\s*/).filter(Boolean).at(-1) || crumbText
      return sessionId || 'session'
    }

    function resolveDisplayTurnNumber(flowEl, turnId) {
      if (!flowEl || turnId === null || turnId === undefined || turnId === '') return null
      const turnContainer = resolveTurnContainer(flowEl)
      const orderedTurns = []
      const seen = new Set()
      for (const child of Array.from(turnContainer?.children || [])) {
        const t = child.getAttribute?.('data-chat-turn')
        if (t !== null && t !== undefined && t !== '' && !seen.has(t)) {
          seen.add(t)
          orderedTurns.push(t)
        }
      }
      const idx = orderedTurns.indexOf(String(turnId))
      if (idx >= 0) return idx + 1
      const num = Number(turnId)
      return Number.isFinite(num) ? num + 1 : String(turnId)
    }

    async function buildDomSnapshotHtml({
      flowEl,
      title = 'Session',
      turnId = null,
      mode = 'full',
      reasoningByTurn = null,
      locale = 'zh',
      now = new Date(),
    }) {
      if (!flowEl) throw new Error('missing [data-chat-flow] container')
      const resolvedMode = mode === 'clean' ? 'clean' : 'full'
      const text = TEXT[locale === 'en' ? 'en' : 'zh']
      const state = {
        imgPairs: [],
        useRefs: new Set(),
        mode: resolvedMode,
        reasoningByTurn,
        usedReasoning: null,
        currentTurn: turnId !== null && turnId !== undefined && turnId !== '' ? String(turnId) : '',
        inThinkRow: false,
      }
      const isSingleTurn = turnId !== null && turnId !== undefined && turnId !== ''
      const hasUnloadedHistory = !isSingleTurn && Boolean(flowEl.querySelector?.('[data-chat-history="more"]'))

      let clonedFlow
      let turnNumber = null
      if (isSingleTurn) {
        clonedFlow = flowEl.cloneNode(false)
        const turnContainer = resolveTurnContainer(flowEl)
        const clonedTarget = turnContainer !== flowEl ? turnContainer.cloneNode(false) : clonedFlow
        turnNumber = resolveDisplayTurnNumber(flowEl, turnId)
        for (const child of Array.from(turnContainer?.childNodes || [])) {
          if (child.nodeType !== 1) continue
          if (child.getAttribute?.('data-chat-turn') !== String(turnId)) continue
          const clonedChild = cloneNodeForSnapshot(child, state)
          if (clonedChild) clonedTarget.appendChild(clonedChild)
        }
        if (clonedTarget !== clonedFlow) clonedFlow.appendChild(clonedTarget)
      } else {
        clonedFlow = cloneNodeForSnapshot(flowEl, state)
      }

      if (!clonedFlow) throw new Error('failed to clone conversation DOM')
      await inlineImages(state.imgPairs)

      const css = escapeStyleText(collectPageStyles(flowEl))
      const spriteHtml = collectExternalSvgDefs(state.useRefs, flowEl)
      const flowHtml = serializeElementHtml(clonedFlow)
      const htmlAttrs = serializeElementAttrs(document.documentElement)
      const bodyAttrs = serializeElementAttrs(document.body)
      const timestamp = now.toLocaleString(locale === 'en' ? 'en-US' : 'zh-CN', { hour12: false })
      const badgeHtml = turnNumber !== null
        ? `<span class="dsh-snap-badge">${escapeHtml(text.turnBadge(turnNumber))}</span>`
        : ''
      const toolbarHtml = resolvedMode === 'full'
        ? `<span class="dsh-snap-toolbar"><button type="button" class="dsh-snap-toolbtn" data-snap-action="expand-all">${escapeHtml(text.expandAll)}</button><button type="button" class="dsh-snap-toolbtn" data-snap-action="collapse-all">${escapeHtml(text.collapseAll)}</button></span>`
        : ''
      const scriptHtml = resolvedMode === 'full'
        ? `<script>${buildOfflineDisclosureScript()}</script>`
        : ''
      const docTitle = turnNumber !== null ? `${title} · ${text.turnBadge(turnNumber)}` : title

      const html = [
        '<!doctype html>',
        `<html${htmlAttrs}>`,
        '<head>',
        '<meta charset="utf-8">',
        '<meta name="viewport" content="width=device-width, initial-scale=1">',
        `<title>${escapeHtml(docTitle)}</title>`,
        `<style>${css}</style>`,
        '</head>',
        `<body${bodyAttrs}>`,
        '<main class="dsh-snap-main">',
        '<header class="dsh-snap-header">',
        `<h1 class="dsh-snap-title">${escapeHtml(title)}</h1>`,
        badgeHtml,
        toolbarHtml,
        `<span class="dsh-snap-meta">${escapeHtml(text.exportedAt)}: ${escapeHtml(timestamp)}</span>`,
        '</header>',
        flowHtml,
        '</main>',
        spriteHtml,
        scriptHtml,
        '</body>',
        '</html>',
      ].join('\n')

      return {
        html,
        filename: buildSnapshotFilename(title, turnNumber, locale),
        hasUnloadedHistory,
      }
    }

    async function saveExport(ctx, params) {
      const text = dict()
      try {
        const flowEl = findActiveChatFlow(params.triggerEl)
        if (!flowEl) throw new Error(text.noChatContent)

        let turnId = params.turnId ?? null
        if (turnId === null && params.triggerEl && typeof params.triggerEl.closest === 'function') {
          const tail = params.triggerEl.closest('[data-turn-tail]')
          const row = params.triggerEl.closest('[data-chat-turn]')
          turnId = tail?.getAttribute?.('data-turn-tail') ?? row?.getAttribute?.('data-chat-turn') ?? null
        }

        const mode = params.mode === 'clean' ? 'clean' : 'full'
        const reasoningByTurn = mode === 'full' ? collectReasoningByTurn(ctx, params.sessionId) : null
        const title = resolveSessionTitle(ctx, params.sessionId)
        const { html, filename, hasUnloadedHistory } = await buildDomSnapshotHtml({
          flowEl,
          title,
          turnId,
          mode,
          reasoningByTurn,
          locale: localeParam(),
        })

        const blob = new Blob([html], { type: 'text/html; charset=utf-8' })
        const blobUrl = URL.createObjectURL(blob)
        const anchor = document.createElement('a')
        anchor.href = blobUrl
        anchor.download = filename
        anchor.rel = 'noopener'
        anchor.style.display = 'none'
        document.body.appendChild(anchor)
        anchor.click()
        anchor.remove()
        setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000)

        if (hasUnloadedHistory && typeof ctx.contextMenus?.notify === 'function') {
          ctx.contextMenus.notify(text.partialHistoryNote, true)
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        const notice = `${text.failed}: ${message}`
        if (typeof ctx.contextMenus?.notify === 'function') ctx.contextMenus.notify(notice, false)
        else console.error('[dsh-local-tweaks]', message)
      }
    }

    let closeActiveExportPopover = null

    function openExportPopover(anchorEl, onSelect) {
      if (closeActiveExportPopover) {
        const prevAnchor = closeActiveExportPopover.anchor
        closeActiveExportPopover.close()
        if (prevAnchor === anchorEl) return
      }

      const t = dict()
      const menu = document.createElement('div')
      menu.className = 'sfx-popover'
      menu.setAttribute('role', 'menu')

      const options = [
        { mode: 'clean', title: t.modeClean, sub: t.modeCleanDesc },
        { mode: 'full', title: t.modeFull, sub: t.modeFullDesc },
      ]

      let closed = false
      const close = () => {
        if (closed) return
        closed = true
        if (closeActiveExportPopover?.menu === menu) closeActiveExportPopover = null
        document.removeEventListener('pointerdown', onOutside, true)
        document.removeEventListener('keydown', onKeyDown, true)
        window.removeEventListener('scroll', onScroll, true)
        window.removeEventListener('resize', onScroll)
        menu.remove()
      }

      const onOutside = (e) => {
        const target = e.target
        if (menu.contains(target) || anchorEl?.contains?.(target)) return
        close()
      }
      const onKeyDown = (e) => {
        if (e.key === 'Escape') close()
      }
      const onScroll = () => close()

      for (const opt of options) {
        const btn = document.createElement('button')
        btn.type = 'button'
        btn.className = 'sfx-popover-item'
        btn.setAttribute('role', 'menuitem')
        const titleEl = document.createElement('span')
        titleEl.className = 'sfx-popover-title'
        titleEl.textContent = opt.title
        const subEl = document.createElement('span')
        subEl.className = 'sfx-popover-sub'
        subEl.textContent = opt.sub
        btn.appendChild(titleEl)
        btn.appendChild(subEl)
        btn.addEventListener('click', (e) => {
          e.stopPropagation()
          close()
          onSelect(opt.mode)
        })
        menu.appendChild(btn)
      }

      document.body.appendChild(menu)

      const anchorRect = typeof anchorEl?.getBoundingClientRect === 'function'
        ? anchorEl.getBoundingClientRect()
        : { left: 16, right: 44, top: 16, bottom: 44 }
      const menuRect = typeof menu.getBoundingClientRect === 'function'
        ? menu.getBoundingClientRect()
        : { width: 240, height: 108 }
      const vw = window.innerWidth || 1280
      const vh = window.innerHeight || 720
      const mw = menuRect.width || 240
      const mh = menuRect.height || 108

      let left = anchorRect.left
      if (left + mw > vw - 8) left = Math.max(8, anchorRect.right - mw)
      left = Math.max(8, left)

      const spaceBelow = vh - anchorRect.bottom
      const top = spaceBelow >= mh + 12 || anchorRect.top < mh + 12
        ? Math.min(vh - mh - 8, anchorRect.bottom + 6)
        : Math.max(8, anchorRect.top - mh - 6)

      menu.style.left = `${Math.round(left)}px`
      menu.style.top = `${Math.round(top)}px`

      document.addEventListener('pointerdown', onOutside, true)
      document.addEventListener('keydown', onKeyDown, true)
      window.addEventListener('scroll', onScroll, { capture: true, passive: true })
      window.addEventListener('resize', onScroll, { passive: true })

      closeActiveExportPopover = { menu, anchor: anchorEl, close }
    }

    function makeTurnAction(ctx) {
      return function TurnExportAction(props) {
        const [busy, setBusy] = React.useState(false)
        const mountedRef = React.useRef(true)
        React.useEffect(() => {
          mountedRef.current = true
          return () => { mountedRef.current = false }
        }, [])

        const sessionId = props?.sessionId
        const messageId = props?.messageId
        if (typeof sessionId !== 'string' || sessionId === '') return null
        if (typeof messageId !== 'string' || messageId === '') return null
        const text = dict()
        return h('button', {
          type: 'button',
          className: 'sfx-action',
          disabled: busy || undefined,
          title: busy ? text.busy : text.turn,
          'aria-label': busy ? text.busy : text.turn,
          'aria-haspopup': 'menu',
          onClick: (event) => {
            if (busy) return
            event?.stopPropagation?.()
            const triggerEl = event?.currentTarget ?? null
            openExportPopover(triggerEl, async (mode) => {
              if (!mountedRef.current || busy) return
              setBusy(true)
              try { await saveExport(ctx, { sessionId, messageId, triggerEl, mode }) } finally {
                if (mountedRef.current) setBusy(false)
              }
            })
          },
        }, h(DownloadIcon))
      }
    }

    function mountSessionExport(ctx) {
      const disposeStyle = mountStyle(EXPORT_STYLE_ID, EXPORT_CSS)
      const disposeIcon = ctx.slots.inject('contextMenu.icon', function* () {
        yield ctx.slots.register({ name: 'contextMenu.icon', key: 'sfx.download' }, DownloadIcon)
      })
      const disposeMenu = ctx.contextMenus.register({
        id: 'session-faithful-export.session',
        target: 'sessionHeader',
        order: 105,
        observe: () => {
          const localeService = typeof ctx.get === 'function' ? ctx.get('locale') : ctx.locale
          return localeService ? [localeService] : []
        },
        resolve: ({ sessionId }) => {
          const t = dict()
          return [{
            id: 'faithful-html',
            label: t.menu,
            icon: { key: 'sfx.download' },
            children: [
              {
                id: 'faithful-html.clean',
                label: t.modeClean,
                icon: { key: 'sfx.download' },
                run: () => saveExport(ctx, { sessionId, mode: 'clean' }),
              },
              {
                id: 'faithful-html.full',
                label: t.modeFull,
                icon: { key: 'sfx.download' },
                run: () => saveExport(ctx, { sessionId, mode: 'full' }),
              },
            ],
          }]
        },
      })
      const disposeTurn = ctx.slots.inject('conversation.chat.assistant-actions', () => ctx.slots.register({
        name: 'conversation.chat.assistant-actions',
        id: 'session-faithful-export.turn',
        order: 20,
        inject: (scope) => ({ sessionId: typeof scope === 'string' ? scope : scope?.sessionId }),
      }, makeTurnAction(ctx)))

      return () => {
        if (closeActiveExportPopover) closeActiveExportPopover.close()
        disposeTurn()
        disposeMenu()
        disposeIcon()
        disposeStyle()
      }
    }

    function removeBannerDom() {
      document.getElementById(TARKOV_BANNER_ID)?.remove()
    }

    function syncBannerDom(active, text1, text2, opacity) {
      if (!active) {
        removeBannerDom()
        return true
      }
      const anchor = typeof document.querySelector === 'function'
        ? document.querySelector('[class*="_heroWorkspaceRow"]')
        : null
      if (!anchor || !anchor.parentNode) return false

      let banner = document.getElementById(TARKOV_BANNER_ID)
      if (!banner) {
        banner = document.createElement('div')
        banner.id = TARKOV_BANNER_ID
        const icon = document.createElement('div')
        icon.className = 'tarkov-banner-icon'
        icon.textContent = '!'
        const textWrap = document.createElement('div')
        textWrap.className = 'tarkov-banner-text'
        const line1 = document.createElement('div')
        line1.className = 'tarkov-banner-line1'
        const line2 = document.createElement('div')
        line2.className = 'tarkov-banner-line2'
        textWrap.appendChild(line1)
        textWrap.appendChild(line2)
        banner.appendChild(icon)
        banner.appendChild(textWrap)
      }

      banner.style?.setProperty('--tarkov-banner-opacity', String(opacity))
      const line1El = banner.querySelector?.('.tarkov-banner-line1')
      const line2El = banner.querySelector?.('.tarkov-banner-line2')
      if (line1El) line1El.textContent = text1
      if (line2El) line2El.textContent = text2

      if (anchor.previousElementSibling !== banner) {
        anchor.parentNode.insertBefore(banner, anchor)
      }
      return true
    }

    function mountTarkovBanner(ctx, store) {
      const disposeStyle = mountStyle(TARKOV_BANNER_STYLE_ID, TARKOV_BANNER_CSS)

      function HeroBannerFrame(props) {
        const snapshot = React.useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot)
        const { tarkovBanner, tarkovBannerText1, tarkovBannerText2, tarkovBannerOpacity } = snapshot.settings
        const active = Boolean(props?.hero && tarkovBanner)

        React.useEffect(() => {
          let rafId = 0
          const placed = syncBannerDom(active, tarkovBannerText1, tarkovBannerText2, tarkovBannerOpacity)
          if (!placed && active && typeof window.requestAnimationFrame === 'function') {
            rafId = window.requestAnimationFrame(() => {
              rafId = 0
              syncBannerDom(active, tarkovBannerText1, tarkovBannerText2, tarkovBannerOpacity)
            })
          }
          return () => {
            if (rafId && typeof window.cancelAnimationFrame === 'function') {
              window.cancelAnimationFrame(rafId)
            }
            if (!active) removeBannerDom()
          }
        }, [active, tarkovBannerText1, tarkovBannerText2, tarkovBannerOpacity])

        React.useEffect(() => () => {
          removeBannerDom()
        }, [])

        return props?.children ?? null
      }

      const disposeSlot = ctx.slots.inject('conversation.hero.frame', () =>
        ctx.slots.register({
          name: 'conversation.hero.frame',
          id: 'dsh-local-tweaks.tarkov-banner',
          order: 50,
        }, HeroBannerFrame),
      )

      return () => {
        disposeSlot()
        removeBannerDom()
        disposeStyle()
      }
    }

    function createSfxPlayer(getVolume) {
      let audioCtx = null
      let disposed = false
      const bufferCache = new Map()
      const lastPlayedAt = new Map()
      const COOLDOWN_MS = 400

      const ensureContext = () => {
        if (disposed) return null
        if (audioCtx) {
          if (audioCtx.state === 'suspended' && typeof audioCtx.resume === 'function') {
            void audioCtx.resume().catch(() => {})
          }
          return audioCtx
        }
        const AudioCtx = window.AudioContext || window.webkitAudioContext || globalThis.AudioContext
        if (typeof AudioCtx !== 'function') return null
        try {
          audioCtx = new AudioCtx()
          if (audioCtx.state === 'suspended' && typeof audioCtx.resume === 'function') {
            void audioCtx.resume().catch(() => {})
          }
          return audioCtx
        } catch {
          return null
        }
      }

      const unlock = () => {
        const ctx = ensureContext()
        if (ctx && ctx.state === 'suspended' && typeof ctx.resume === 'function') {
          void ctx.resume().catch(() => {})
        }
      }

      const bindUnlock = typeof window.addEventListener === 'function'
      if (bindUnlock) {
        window.addEventListener('pointerdown', unlock, { capture: true, passive: true })
        window.addEventListener('keydown', unlock, { capture: true, passive: true })
      }

      const loadBuffer = (type, ac) => {
        if (bufferCache.has(type)) return bufferCache.get(type)
        const promise = (async () => {
          try {
            const res = await fetch(`${SFX_ROUTE}?type=${encodeURIComponent(type)}`, { method: 'GET' })
            if (res.status === 204) return { buffer: null, cacheable: true }
            if (!res.ok) return { buffer: null, cacheable: false }
            const arr = await res.arrayBuffer()
            if (disposed || !ac || typeof ac.decodeAudioData !== 'function') {
              return { buffer: null, cacheable: false }
            }
            return { buffer: await ac.decodeAudioData(arr), cacheable: true }
          } catch {
            return { buffer: null, cacheable: false }
          }
        })()
        const bufferPromise = promise.then((result) => {
          if (!result.cacheable && bufferCache.get(type) === bufferPromise) bufferCache.delete(type)
          return result.buffer
        })
        bufferCache.set(type, bufferPromise)
        return bufferPromise
      }

      const playSynthFallback = (ac, type, gainVal) => {
        try {
          const now = ac.currentTime ?? 0
          const specs =
            type === 'done'
              ? [
                  { freq: 659.25, delay: 0, dur: 0.085 },
                  { freq: 880, delay: 0.09, dur: 0.14 },
                ]
              : type === 'approval'
                ? [
                    { freq: 523.25, delay: 0, dur: 0.09 },
                    { freq: 523.25, delay: 0.14, dur: 0.09 },
                  ]
                : type === 'tool_error'
                  ? [
                      { freq: 440, delay: 0, dur: 0.065 },
                      { freq: 311.13, delay: 0.075, dur: 0.095 },
                    ]
                  : [
                      { freq: 329.63, delay: 0, dur: 0.11 },
                      { freq: 220, delay: 0.12, dur: 0.16 },
                    ]
          for (const tone of specs) {
            const osc = ac.createOscillator()
            const gain = ac.createGain()
            osc.type = type === 'error' || type === 'tool_error' ? 'triangle' : 'sine'
            osc.frequency.setValueAtTime(tone.freq, now + tone.delay)
            gain.gain.setValueAtTime(0.0001, now + tone.delay)
            gain.gain.exponentialRampToValueAtTime(Math.max(0.001, gainVal * 0.35), now + tone.delay + 0.015)
            gain.gain.exponentialRampToValueAtTime(0.0001, now + tone.delay + tone.dur)
            osc.connect(gain)
            gain.connect(ac.destination)
            osc.start(now + tone.delay)
            osc.stop(now + tone.delay + tone.dur + 0.02)
          }
        } catch {
          // Ignore Web Audio errors when output device is unavailable.
        }
      }

      const play = async (type, { force = false } = {}) => {
        if (disposed) return
        const nowMs = Date.now()
        if (!force) {
          const prevAt = lastPlayedAt.get(type) ?? 0
          if (nowMs - prevAt < COOLDOWN_MS) return
        }
        lastPlayedAt.set(type, nowMs)

        const volume = clampNumber(getVolume(), 30, 0, 100, 0)
        if (volume <= 0) return
        const gainVal = volume / 100

        const ac = ensureContext()
        if (!ac) return

        const buffer = await loadBuffer(type, ac)
        if (disposed) return

        if (buffer && typeof ac.createBufferSource === 'function') {
          try {
            const src = ac.createBufferSource()
            src.buffer = buffer
            const gain = ac.createGain()
            gain.gain.value = gainVal
            src.connect(gain)
            gain.connect(ac.destination)
            src.start(0)
            return
          } catch {
            // Fall back to synthesized tone if decoded playback fails.
          }
        }
        playSynthFallback(ac, type, gainVal)
      }

      return {
        play,
        dispose() {
          disposed = true
          bufferCache.clear()
          if (bindUnlock && typeof window.removeEventListener === 'function') {
            window.removeEventListener('pointerdown', unlock, { capture: true })
            window.removeEventListener('keydown', unlock, { capture: true })
          }
          if (audioCtx && typeof audioCtx.close === 'function') {
            void audioCtx.close().catch(() => {})
          }
          audioCtx = null
        },
      }
    }

    function readStatusEntries(ctx) {
      let svc
      try {
        svc = typeof ctx.get === 'function' ? ctx.get('uiSession.sessionStatus') : undefined
      } catch {
        svc = undefined
      }
      if (!svc) return { svc: null, entries: [] }
      const snap = typeof svc.getSnapshot === 'function' ? svc.getSnapshot() : svc
      if (snap instanceof Map) {
        return { svc, entries: Array.from(snap.entries()) }
      }
      if (snap && typeof snap === 'object') {
        return { svc, entries: Object.entries(snap) }
      }
      return { svc, entries: [] }
    }

    function isToolErrorEntry(entry) {
      const ev = entry?.event ?? entry
      if (!ev || typeof ev !== 'object') return false
      if (ev.type === 'tool/result') {
        return ev.data?.message?.isError === true || Boolean(ev.data?.error)
      }
      if (ev.type === 'tool/ptc-dispatch') {
        return ev.data?.isError === true || Boolean(ev.data?.error)
      }
      return false
    }

    function entryErrorKey(entry, index) {
      const ev = entry?.event ?? entry
      if (ev?.seq !== undefined && ev.seq !== null) return `seq:${ev.seq}`
      if (ev?.data?.message?.id) return `mid:${ev.data.message.id}`
      if (ev?.data?.message?.toolCallId) return `tcid:${ev.data.message.toolCallId}`
      if (ev?.data?.message?.source?.callId) return `cid:${ev.data.message.source.callId}`
      if (ev?.data?.subCallId) return `sub:${ev.data.subCallId}`
      return `idx:${index}`
    }

    function readServiceSafe(ctx, service) {
      try {
        return typeof ctx.get === 'function' ? ctx.get(service) : undefined
      } catch {
        return undefined
      }
    }

    const ABORT_REASONS = new Set(['aborted', 'cancelled', 'canceled', 'interrupted', 'user_abort'])

    function isStatusAborted(st) {
      if (!st || typeof st !== 'object') return false
      if (st.aborted === true || st.completionAborted === true) return true
      const reason = String(st.stopReason ?? st.completionReason ?? st.reason?.kind ?? '').toLowerCase()
      return ABORT_REASONS.has(reason)
    }

    function readLatestTurnEndKind(entries) {
      for (let i = entries.length - 1; i >= 0; i--) {
        const ev = entries[i]?.event ?? entries[i]
        if (!ev || typeof ev !== 'object') continue
        if (ev.type === 'turn/start') return null
        if (ev.type === 'turn/end') {
          return String(ev.data?.reason?.kind ?? '').toLowerCase() || 'completed'
        }
      }
      return null
    }

    function mountTarkovSfx(ctx, _store, player) {
      const prevStates = new Map()
      const eventWatchers = new Map()
      const pendingCompletionTimers = new Map()
      let seeded = false
      let unsubStatus = null

      const clearPendingCompletion = (sessionId) => {
        const timerId = pendingCompletionTimers.get(sessionId)
        if (timerId !== undefined) {
          clearTimeout(timerId)
          pendingCompletionTimers.delete(sessionId)
        }
      }

      const clearAllPendingCompletions = () => {
        for (const timerId of pendingCompletionTimers.values()) {
          clearTimeout(timerId)
        }
        pendingCompletionTimers.clear()
      }

      const detachEventWatcher = (sessionId, { finalCheck = false } = {}) => {
        const watcher = eventWatchers.get(sessionId)
        if (!watcher) return
        if (finalCheck) {
          try { watcher.check() } catch {}
        }
        watcher.awaitingTurnEnd = null
        try { watcher.dispose() } catch {}
        eventWatchers.delete(sessionId)
      }

      const clearAllEventWatchers = () => {
        clearAllPendingCompletions()
        for (const watcher of eventWatchers.values()) {
          watcher.awaitingTurnEnd = null
          try { watcher.dispose() } catch {}
        }
        eventWatchers.clear()
      }

      const resolveTurnEnd = (sessionId, kind, completionFailed) => {
        clearPendingCompletion(sessionId)
        detachEventWatcher(sessionId)
        if (ABORT_REASONS.has(kind) || kind === 'error' || completionFailed) {
          void player.play('error')
        } else {
          void player.play('done')
        }
      }

      const attachEventWatcher = (sessionId) => {
        const sessions = readServiceSafe(ctx, 'sessions')
        if (!sessions || typeof sessions.binding !== 'function') return
        let binding = null
        try { binding = sessions.binding(sessionId) || null } catch { return }
        if (!binding?.eventSource) return

        const existing = eventWatchers.get(sessionId)
        if (existing && existing.binding === binding) return
        if (existing) detachEventWatcher(sessionId)

        const seenKeys = new Set()
        let lastLen = 0
        const readEntries = () => {
          const entries = binding.eventSource.getSnapshot?.()?.entries
          return Array.isArray(entries) ? entries : []
        }

        // Seed existing entries silently so opening/attaching never replays historical tool errors.
        const initialEntries = readEntries()
        for (let i = 0; i < initialEntries.length; i++) {
          if (isToolErrorEntry(initialEntries[i])) {
            seenKeys.add(entryErrorKey(initialEntries[i], i))
          }
        }
        lastLen = initialEntries.length

        const watcher = {
          binding,
          readEntries,
          awaitingTurnEnd: null,
          check: null,
          dispose: null,
        }

        const check = () => {
          const entries = readEntries()
          const start = entries.length < lastLen ? 0 : Math.min(lastLen, entries.length)
          let triggered = false
          for (let i = start; i < entries.length; i++) {
            const entry = entries[i]
            if (!isToolErrorEntry(entry)) continue
            const key = entryErrorKey(entry, i)
            if (seenKeys.has(key)) continue
            seenKeys.add(key)
            triggered = true
          }
          lastLen = entries.length
          if (triggered) void player.play('tool_error')

          if (watcher.awaitingTurnEnd !== null) {
            const turnEndKind = readLatestTurnEndKind(entries)
            if (turnEndKind !== null) {
              const { completionFailed } = watcher.awaitingTurnEnd
              watcher.awaitingTurnEnd = null
              resolveTurnEnd(sessionId, turnEndKind, completionFailed)
            }
          }
        }

        const unsub = typeof binding.eventSource.subscribe === 'function'
          ? binding.eventSource.subscribe(check)
          : () => {}
        watcher.check = check
        watcher.dispose = () => {
          if (typeof unsub === 'function') unsub()
        }
        eventWatchers.set(sessionId, watcher)
      }

      const syncStatus = () => {
        const { entries } = readStatusEntries(ctx)
        if (!seeded) {
          prevStates.clear()
          for (const [id, st] of entries) {
            const running = st?.running === true
            const pendingKind = typeof st?.pendingInteraction?.kind === 'string' ? st.pendingInteraction.kind : ''
            prevStates.set(id, { running, pendingKind })
            if (running || pendingKind) attachEventWatcher(id)
          }
          seeded = true
          return
        }

        const seen = new Set()
        for (const [id, st] of entries) {
          seen.add(id)
          const running = st?.running === true
          const pendingKind = typeof st?.pendingInteraction?.kind === 'string' ? st.pendingInteraction.kind : ''
          const prev = prevStates.get(id)
          if (prev) {
            if (!prev.pendingKind && pendingKind) {
              void player.play('approval')
            } else if (prev.running && !running && !pendingKind) {
              clearPendingCompletion(id)
              const watcher = eventWatchers.get(id)
              const completionFailed = st?.completionFailed === true
              if (watcher) {
                try { watcher.check() } catch {}
              }
              if (isStatusAborted(st)) {
                detachEventWatcher(id)
                void player.play('error')
              } else if (watcher) {
                const turnEndKind = readLatestTurnEndKind(watcher.readEntries())
                if (turnEndKind !== null) {
                  resolveTurnEnd(id, turnEndKind, completionFailed)
                } else {
                  watcher.awaitingTurnEnd = { completionFailed }
                  const timerId = setTimeout(() => {
                    pendingCompletionTimers.delete(id)
                    const w = eventWatchers.get(id)
                    if (!w) return
                    const endKind = readLatestTurnEndKind(w.readEntries())
                    w.awaitingTurnEnd = null
                    if (endKind !== null) {
                      resolveTurnEnd(id, endKind, completionFailed)
                    } else {
                      detachEventWatcher(id)
                      void player.play(completionFailed ? 'error' : 'done')
                    }
                  }, 150)
                  pendingCompletionTimers.set(id, timerId)
                }
              } else {
                void player.play(completionFailed ? 'error' : 'done')
              }
            }
          }
          if (running || pendingKind) {
            clearPendingCompletion(id)
            const w = eventWatchers.get(id)
            if (w) w.awaitingTurnEnd = null
            attachEventWatcher(id)
          } else if (eventWatchers.has(id) && !pendingCompletionTimers.has(id)) {
            detachEventWatcher(id, { finalCheck: true })
          }
          prevStates.set(id, { running, pendingKind })
        }

        for (const id of [...prevStates.keys()]) {
          if (!seen.has(id)) prevStates.delete(id)
        }
        for (const id of [...eventWatchers.keys()]) {
          if (!seen.has(id)) {
            clearPendingCompletion(id)
            detachEventWatcher(id)
          }
        }
      }

      const bind = () => {
        if (unsubStatus) {
          try { unsubStatus() } catch {}
          unsubStatus = null
        }
        clearAllEventWatchers()
        prevStates.clear()
        seeded = false
        syncStatus()
        const { svc } = readStatusEntries(ctx)
        if (typeof svc?.subscribe === 'function') {
          unsubStatus = svc.subscribe(syncStatus)
        }
      }

      bind()
      const disposeReset = typeof ctx.on === 'function' ? ctx.on('connection/reset', bind) : null

      return () => {
        disposeReset?.()
        if (unsubStatus) {
          try { unsubStatus() } catch {}
          unsubStatus = null
        }
        clearAllEventWatchers()
        prevStates.clear()
      }
    }

    function createStore(ctx) {
      let state = {
        settings: readCachedSettings(),
        savingKey: null,
        error: null,
      }
      const listeners = new Set()
      let disposed = false
      let editSeq = 0
      let persistChain = Promise.resolve()
      let debounceTimer = null
      let pendingCommit = null

      const emit = () => {
        for (const listener of [...listeners]) listener()
      }

      const setSettings = (next) => {
        if (settingsEqual(next, state.settings)) return
        state = { ...state, settings: next }
        writeCachedSettings(next)
        emit()
      }

      const syncFromHost = async () => {
        const startSeq = editSeq
        try {
          const res = await fetch(SETTINGS_ROUTE, { method: 'GET' })
          if (!res.ok || disposed) return
          const data = await res.json()
          if (disposed || editSeq !== startSeq || state.savingKey !== null) return
          setSettings(sanitizeSettings(data, state.settings))
        } catch {
          // Keep cached settings if host is temporarily unreachable.
        }
      }

      const enqueuePersist = ({ seq, prev, next, lockKey }) => {
        persistChain = persistChain.then(async () => {
          if (disposed) return
          try {
            const res = await fetch(SETTINGS_ROUTE, {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify(next),
            })
            if (!res.ok) {
              const detail = await res.text().catch(() => '')
              throw new Error(`HTTP ${res.status}${detail ? ` ${detail}` : ''}`)
            }
            const saved = sanitizeSettings(await res.json(), next)
            if (disposed) return
            if (seq === editSeq) {
              state = { settings: saved, savingKey: null, error: null }
              writeCachedSettings(saved)
              emit()
            } else if (lockKey !== null && state.savingKey === lockKey) {
              state = { ...state, savingKey: null }
              emit()
            }
          } catch (error) {
            if (disposed) return
            const msg = error instanceof Error ? error.message : String(error)
            if (seq === editSeq) {
              state = { settings: prev, savingKey: null, error: `${dict().saveFailed}: ${msg}` }
              writeCachedSettings(prev)
              emit()
            } else {
              state = { ...state, savingKey: null, error: `${dict().saveFailed}: ${msg}` }
              emit()
            }
            if (typeof ctx.contextMenus?.notify === 'function') {
              ctx.contextMenus.notify(state.error, false)
            }
          }
        })
      }

      const flushPending = () => {
        if (debounceTimer !== null) {
          clearTimeout(debounceTimer)
          debounceTimer = null
        }
        if (pendingCommit !== null) {
          const item = pendingCommit
          pendingCommit = null
          enqueuePersist(item)
        }
      }

      const commit = (patch, { lockKey = null, debounceMs = 0 } = {}) => {
        if (lockKey !== null) {
          if (state.savingKey !== null) return
          flushPending()
        }
        const seq = ++editSeq
        const prev = pendingCommit ? pendingCommit.prev : state.settings
        const next = sanitizeSettings({ ...state.settings, ...patch }, state.settings)
        if (lockKey === null && settingsEqual(state.settings, next)) return

        state = { settings: next, savingKey: lockKey, error: null }
        writeCachedSettings(next)
        emit()

        if (debounceMs > 0 && lockKey === null) {
          pendingCommit = { seq, prev, next, lockKey: null }
          if (debounceTimer !== null) clearTimeout(debounceTimer)
          debounceTimer = setTimeout(() => {
            debounceTimer = null
            const item = pendingCommit
            pendingCommit = null
            if (item) enqueuePersist(item)
          }, debounceMs)
          return
        }

        enqueuePersist({ seq, prev, next, lockKey })
      }

      return {
        getSnapshot: () => state,
        subscribe: (listener) => {
          listeners.add(listener)
          return () => listeners.delete(listener)
        },
        syncFromHost,
        toggle: (key) => commit({ [key]: !state.settings[key] }, { lockKey: key }),
        update: (patch, opts) => commit(patch, opts),
        flush: flushPending,
        dispose: () => {
          flushPending()
          disposed = true
          listeners.clear()
        },
      }
    }

    async function copyPlainText(text) {
      if (typeof text !== 'string' || text === '') return false
      try {
        if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          await navigator.clipboard.writeText(text)
          return true
        }
      } catch {
        // Fall through to execCommand fallback.
      }
      try {
        if (typeof document === 'undefined' || typeof document.createElement !== 'function' || !document.body) {
          return false
        }
        const area = document.createElement('textarea')
        area.value = text
        area.setAttribute('readonly', '')
        area.style.position = 'fixed'
        area.style.opacity = '0'
        document.body.appendChild(area)
        area.select()
        const ok = typeof document.execCommand === 'function' ? document.execCommand('copy') : false
        area.remove()
        return Boolean(ok)
      } catch {
        return false
      }
    }

    function createSettingsSection(store, player, ctx) {
      return function LocalTweaksSettings() {
        const snapshot = React.useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot)
        const [perfState, setPerfState] = React.useState({ loading: true, data: null, error: null })
        const [copiedKind, setCopiedKind] = React.useState(null)
        const copyTimerRef = React.useRef(null)
        const aliveRef = React.useRef(true)
        const s = snapshot.settings
        const t = dict()
        const isEn = localeParam() === 'en'

        const loadPerfStatus = (isCancelled = () => false, prevData = null) => {
          setPerfState({ loading: true, data: prevData, error: null })
          fetch(PERF_PATCHES_ROUTE, { method: 'GET' })
            .then(async (res) => {
              if (!res.ok) {
                const detail = await res.text().catch(() => '')
                throw new Error(`HTTP ${res.status}${detail ? ` ${detail}` : ''}`)
              }
              return res.json()
            })
            .then((data) => {
              if (isCancelled() || !aliveRef.current) return
              setPerfState({ loading: false, data, error: null })
            })
            .catch((error) => {
              if (isCancelled() || !aliveRef.current) return
              const msg = error instanceof Error ? error.message : String(error)
              setPerfState({ loading: false, data: prevData, error: `${t.perfLoadFailed}: ${msg}` })
            })
        }

        React.useEffect(() => {
          let cancelled = false
          aliveRef.current = true
          loadPerfStatus(() => cancelled, null)
          return () => {
            cancelled = true
            aliveRef.current = false
            if (copyTimerRef.current !== null) {
              clearTimeout(copyTimerRef.current)
              copyTimerRef.current = null
            }
          }
        }, [])

        const handleCopy = async (kind, text) => {
          const ok = await copyPlainText(text)
          if (!aliveRef.current) return
          if (!ok) {
            if (typeof ctx?.contextMenus?.notify === 'function') {
              ctx.contextMenus.notify(t.perfLoadFailed, false)
            }
            return
          }
          setCopiedKind(kind)
          if (copyTimerRef.current !== null) clearTimeout(copyTimerRef.current)
          copyTimerRef.current = setTimeout(() => {
            copyTimerRef.current = null
            if (aliveRef.current) setCopiedKind(null)
          }, 2000)
        }

        const renderSwitchCard = (key, title, desc, checked, subcontrols = null) =>
          h('div', { key, className: 'dsh-lt-card' }, [
            h('div', { key: 'head', className: 'dsh-lt-card-head' }, [
              h('div', { key: 'info', className: 'dsh-lt-info' }, [
                h('div', { key: 'name-row', className: 'dsh-lt-name-row' }, [
                  h('span', { key: 'name', className: 'dsh-lt-name' }, title),
                  h('span', {
                    key: 'badge',
                    className: 'dsh-lt-badge',
                    'data-on': String(checked),
                  }, checked ? t.enabled : t.disabled),
                ]),
                h('span', { key: 'desc', className: 'dsh-lt-desc' }, desc),
              ]),
              h('button', {
                key: 'switch',
                type: 'button',
                role: 'switch',
                className: 'dsh-lt-switch',
                'aria-checked': String(checked),
                'aria-label': title,
                disabled: snapshot.savingKey !== null || undefined,
                onClick: () => void store.toggle(key),
              }, h('span', { className: 'dsh-lt-thumb' })),
            ]),
            checked && subcontrols ? h('div', { key: 'sub', className: 'dsh-lt-subcontrols' }, subcontrols) : null,
          ])

        const bannerSubcontrols = [
          h('div', { key: 'opacity-row', className: 'dsh-lt-row' }, [
            h('span', { key: 'label', className: 'dsh-lt-field-label' }, t.bannerOpacity),
            h('input', {
              key: 'slider',
              type: 'range',
              min: '0.2',
              max: '1',
              step: '0.05',
              value: String(s.tarkovBannerOpacity),
              className: 'dsh-lt-range',
              'aria-label': t.bannerOpacity,
              onChange: (e) => store.update({ tarkovBannerOpacity: Number(e.target.value) }, { debounceMs: 250 }),
            }),
            h('span', { key: 'val', className: 'dsh-lt-value' }, `${Math.round(s.tarkovBannerOpacity * 100)}%`),
          ]),
          h('div', { key: 'line1-row', className: 'dsh-lt-row' }, [
            h('span', { key: 'label', className: 'dsh-lt-field-label' }, t.bannerLine1),
            h('input', {
              key: 'input',
              type: 'text',
              value: s.tarkovBannerText1,
              className: 'dsh-lt-input',
              'aria-label': t.bannerLine1,
              onChange: (e) => store.update({ tarkovBannerText1: e.target.value }, { debounceMs: 250 }),
            }),
          ]),
          h('div', { key: 'line2-row', className: 'dsh-lt-row' }, [
            h('span', { key: 'label', className: 'dsh-lt-field-label' }, t.bannerLine2),
            h('input', {
              key: 'input',
              type: 'text',
              value: s.tarkovBannerText2,
              className: 'dsh-lt-input',
              'aria-label': t.bannerLine2,
              onChange: (e) => store.update({ tarkovBannerText2: e.target.value }, { debounceMs: 250 }),
            }),
          ]),
        ]

        const sfxSubcontrols = [
          h('div', { key: 'vol-row', className: 'dsh-lt-row' }, [
            h('span', { key: 'label', className: 'dsh-lt-field-label' }, t.sfxVolume),
            h('input', {
              key: 'slider',
              type: 'range',
              min: '0',
              max: '100',
              step: '1',
              value: String(s.tarkovSfxVolume),
              className: 'dsh-lt-range',
              'aria-label': t.sfxVolume,
              onChange: (e) => store.update({ tarkovSfxVolume: Number(e.target.value) }, { debounceMs: 250 }),
            }),
            h('span', { key: 'val', className: 'dsh-lt-value' }, `${s.tarkovSfxVolume}%`),
          ]),
          h('div', { key: 'preview-row', className: 'dsh-lt-actions' }, [
            h('button', {
              key: 'done',
              type: 'button',
              className: 'dsh-lt-btn',
              onClick: () => void player.play('done', { force: true }),
            }, t.sfxTestDone),
            h('button', {
              key: 'approval',
              type: 'button',
              className: 'dsh-lt-btn',
              onClick: () => void player.play('approval', { force: true }),
            }, t.sfxTestApproval),
            h('button', {
              key: 'tool_error',
              type: 'button',
              className: 'dsh-lt-btn',
              onClick: () => void player.play('tool_error', { force: true }),
            }, t.sfxTestToolError),
            h('button', {
              key: 'error',
              type: 'button',
              className: 'dsh-lt-btn',
              onClick: () => void player.play('error', { force: true }),
            }, t.sfxTestError),
          ]),
        ]

        const perfData = perfState.data
        const perfPlugins = Array.isArray(perfData?.plugins) ? perfData.plugins : []
        const installedPlugins = perfPlugins.filter((item) => item.status !== 'missing')
        const allPatched = installedPlugins.length > 0 && installedPlugins.every((item) => item.status === 'patched')
        const anyNeedsAttention = installedPlugins.some((item) => item.status === 'pending' || item.status === 'partial')
        const overallBadge = perfState.loading && !perfData
          ? { text: t.perfLoading, state: 'muted' }
          : perfState.error && !perfData
            ? { text: t.perfLoadFailed, state: 'warn' }
            : installedPlugins.length === 0
              ? { text: t.perfNoneInstalled, state: 'muted' }
              : anyNeedsAttention
                ? { text: t.perfNeedsAttention, state: 'warn' }
                : allPatched
                  ? { text: t.perfAllPatched, state: 'ok' }
                  : { text: t.perfNoneInstalled, state: 'muted' }

        const statusMeta = (status) => {
          if (status === 'patched') return { label: t.perfStatusPatched, state: 'ok' }
          if (status === 'pending') return { label: t.perfStatusPending, state: 'warn' }
          if (status === 'partial') return { label: t.perfStatusPartial, state: 'warn' }
          return { label: t.perfStatusMissing, state: 'muted' }
        }

        const retiredList = Array.isArray(perfData?.retired) ? perfData.retired : []
        const perfPatchCard = h('div', { key: 'perfPatches', className: 'dsh-lt-card', 'data-dsh-lt-perf-card': 'true' }, [
          h('div', { key: 'head', className: 'dsh-lt-card-head' }, [
            h('div', { key: 'info', className: 'dsh-lt-info' }, [
              h('div', { key: 'name-row', className: 'dsh-lt-name-row' }, [
                h('span', { key: 'name', className: 'dsh-lt-name' }, t.perfTitle),
                h('span', {
                  key: 'badge',
                  className: 'dsh-lt-badge',
                  'data-state': overallBadge.state,
                }, overallBadge.text),
              ]),
              h('span', { key: 'desc', className: 'dsh-lt-desc' }, t.perfDesc),
            ]),
            h('button', {
              key: 'refresh',
              type: 'button',
              className: 'dsh-lt-btn',
              disabled: perfState.loading || undefined,
              onClick: () => loadPerfStatus(() => false, perfData),
            }, perfState.loading ? t.perfLoading : t.perfRefresh),
          ]),
          h('div', { key: 'sub', className: 'dsh-lt-subcontrols' }, [
            perfState.error ? h('div', { key: 'err', className: 'dsh-lt-error' }, perfState.error) : null,
            perfPlugins.length > 0
              ? h('div', { key: 'plugins', className: 'dsh-lt-patch-list' }, perfPlugins.map((item) => {
                  const meta = statusMeta(item.status)
                  const summary = isEn ? item.summaryEn : item.summaryZh
                  return h('div', { key: item.plugin, className: 'dsh-lt-patch-item' }, [
                    h('div', { key: 'head', className: 'dsh-lt-patch-head' }, [
                      h('span', { key: 'name', className: 'dsh-lt-patch-name' }, [
                        item.plugin,
                        item.version ? h('span', { key: 'ver', className: 'dsh-lt-patch-ver' }, `@${item.version}`) : null,
                      ]),
                      h('span', {
                        key: 'badge',
                        className: 'dsh-lt-badge',
                        'data-state': meta.state,
                      }, meta.label),
                    ]),
                    summary ? h('span', { key: 'summary', className: 'dsh-lt-patch-summary' }, summary) : null,
                  ])
                }))
              : null,
            retiredList.length > 0
              ? h('div', { key: 'retired', className: 'dsh-lt-note' }, retiredList.map((item) =>
                  `${t.perfRetiredLabel}：${item.plugin} (${item.since}) — ${isEn ? item.reasonEn : item.reasonZh}`,
                ).join(' · '))
              : null,
            perfData?.command
              ? h('div', { key: 'cmd', className: 'dsh-lt-code-row' }, [
                  h('pre', { key: 'pre', className: 'dsh-lt-code' }, perfData.command),
                  h('div', { key: 'actions', className: 'dsh-lt-actions' }, [
                    h('button', {
                      key: 'copy-apply',
                      type: 'button',
                      className: 'dsh-lt-btn',
                      onClick: () => void handleCopy('apply', perfData.command),
                    }, copiedKind === 'apply' ? t.perfCopied : t.perfCopyApply),
                    perfData.checkCommand
                      ? h('button', {
                          key: 'copy-check',
                          type: 'button',
                          className: 'dsh-lt-btn',
                          onClick: () => void handleCopy('check', perfData.checkCommand),
                        }, copiedKind === 'check' ? t.perfCopied : t.perfCopyCheck)
                      : null,
                  ]),
                  h('span', { key: 'hint', className: 'dsh-lt-note' }, t.perfCloseHint),
                ])
              : null,
          ]),
        ])

        return h('div', { className: 'dsh-lt-panel' }, [
          h('div', { key: 'header', className: 'dsh-lt-header' }, [
            h('h3', { key: 'title', className: 'dsh-lt-title' }, t.settingsTitle),
            h('p', { key: 'subtitle', className: 'dsh-lt-subtitle' }, t.settingsSubtitle),
          ]),
          h('div', { key: 'list', className: 'dsh-lt-list' }, [
            renderSwitchCard('adaptiveHeader', t.adaptiveTitle, t.adaptiveDesc, s.adaptiveHeader),
            renderSwitchCard('sessionExport', t.exportTitle, t.exportDesc, s.sessionExport),
            renderSwitchCard('tarkovBanner', t.bannerTitle, t.bannerDesc, s.tarkovBanner, bannerSubcontrols),
            renderSwitchCard('tarkovSfx', t.sfxTitle, t.sfxDesc, s.tarkovSfx, sfxSubcontrols),
            perfPatchCard,
          ]),
          snapshot.error && h('div', { key: 'error', className: 'dsh-lt-error' }, snapshot.error),
        ])
      }
    }

    return {
      inject: ['slots', 'contextMenus'],
      _internals: { buildDomSnapshotHtml, buildSnapshotFilename, findActiveChatFlow },
      apply(ctx) {
        const store = createStore(ctx)
        const player = createSfxPlayer(() => store.getSnapshot().settings.tarkovSfxVolume)
        const disposeSettingsStyle = mountStyle(SETTINGS_STYLE_ID, SETTINGS_CSS)
        const disposeSection = ctx.slots.inject('settings.section', () => ctx.slots.register({
          name: 'settings.section',
          id: 'dsh-local-tweaks',
          order: 870,
          label: () => dict().settingsTitle,
        }, createSettingsSection(store, player, ctx)))

        let disposeAdaptive = null
        let disposeExport = null
        let disposeBanner = null
        let disposeSfx = null

        const reconcile = () => {
          const { adaptiveHeader, sessionExport, tarkovBanner, tarkovSfx } = store.getSnapshot().settings

          if (adaptiveHeader && disposeAdaptive === null) {
            disposeAdaptive = mountStyle(ADAPTIVE_STYLE_ID, ADAPTIVE_CSS)
          } else if (!adaptiveHeader && disposeAdaptive !== null) {
            disposeAdaptive()
            disposeAdaptive = null
          }

          if (sessionExport && disposeExport === null) {
            disposeExport = mountSessionExport(ctx)
          } else if (!sessionExport && disposeExport !== null) {
            disposeExport()
            disposeExport = null
          }

          if (tarkovBanner && disposeBanner === null) {
            disposeBanner = mountTarkovBanner(ctx, store)
          } else if (!tarkovBanner && disposeBanner !== null) {
            disposeBanner()
            disposeBanner = null
          }

          if (tarkovSfx && disposeSfx === null) {
            disposeSfx = mountTarkovSfx(ctx, store, player)
          } else if (!tarkovSfx && disposeSfx !== null) {
            disposeSfx()
            disposeSfx = null
          }
        }

        reconcile()
        const unsubscribe = store.subscribe(reconcile)
        void store.syncFromHost()

        const onReset = () => void store.syncFromHost()
        const disposeReset = typeof ctx.on === 'function' ? ctx.on('connection/reset', onReset) : null

        ctx.effect(() => () => {
          disposeReset?.()
          unsubscribe()
          disposeAdaptive?.()
          disposeExport?.()
          disposeBanner?.()
          disposeSfx?.()
          disposeSection()
          disposeSettingsStyle()
          player.dispose()
          store.dispose()
        }, 'dsh-local-tweaks: lifecycle')
      },
    }
  },
})
