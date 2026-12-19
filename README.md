# dsh-local-tweaks

DeepSeek Harness（DSH）本地增强合集插件，在 **设置 → 本地增强** 中提供 4 个可独立开关、即时生效的轻量功能模块，并附带第三方插件幂等性能优化补丁脚本。

## 功能特性

1. **顶栏自适应宽度（`adaptiveHeader`）**
   - 让会话标题栏的面包屑导航自适应吸收剩余宽度，充分利用左侧标题空间，右侧操作控件自动靠右对齐。

2. **通用所见即所得 HTML 导出（`sessionExport`）**
   - 采用前端 DOM 快照机制导出单文件离线 HTML，**不绑定特定 UI 插件**，兼容 `dsh-genui-a2ui`、ECharts `<canvas>` 图表（自动转为高清 PNG `<img>`）、Mermaid、公式及任意其他渲染插件。
   - **双入口、双模式**：
     - 顶栏 `⋯` → **导出为原样 HTML**（原生二级子菜单，导出整段已加载会话）
     - 每轮操作栏「导出本轮」按钮（悬浮菜单，精准导出单轮）
     - **仅输入与回复**：保留用户提问、正文回复与 `turn-tail` 的 A2UI 图表/卡片，剔除思考与工具过程，不注入脚本。
     - **完整记录（可折叠）**：保留全部过程记录，自动从事件流回填尚未展开的思考正文（默认折叠），内嵌零依赖原生 JS 实现三层离线展开/折叠与顶部「全部展开 / 全部折叠」快捷按钮。
   - 自动内联页面样式、主题属性、CSS 变量与图片 Base64，冻结表单当前状态并剔除操作按钮与运行指示噪音。

3. **新会话警告横幅（`tarkovBanner`）**
   - 通过 DSH 原生 `conversation.hero.frame` 插槽在空会话页渲染塔科夫风格 Beta 警告横幅，**零 `MutationObserver`、零定时器**。
   - 支持调节背景透明度（`20%–100%`）及实时编辑两行横幅文案。

4. **任务状态提示音（`tarkovSfx`）**
   - 订阅 DSH 原生 `uiSession.sessionStatus` 与运行中会话的 `eventSource` 事件流（**零轮询**），支持四种音效：
     - `done`：任务正常完成
     - `approval`：等待用户审核 / 确认
     - `tool_error`：对话进行中单次工具调用失败
     - `error`：任务失败或手动终止（`aborted`）
   - 宿主路由 `GET /api/local-tweaks.sfx` 查找顺序：
     1. `~/.dsh/dsh-tarkov/prefs.json` 中的 `sfx.sounds.<type>.dataUrl`
     2. `~/.dsh/dsh-tarkov/sounds/<type>.m4a`
     3. 插件内置 `assets/sfx/<type>.m4a`（`approval` / `error` / `tool_error`）
     4. `node_modules/dsh-theme-tarkov/assets/sfx/<type>.m4a`
     5. 无文件时前端 Web Audio 合成提示音兜底
   - 设置面板提供音量滑块（`0–100%`）与四项试听按钮。

## 第三方插件性能补丁脚本

内置幂等补丁脚本 `scripts/patch-third-party-perf.mjs`，用于在关闭 DSH 后为以下常用第三方插件的渲染/定时器热点打补丁（支持 `--check`、`--restore` 与自动刷新过期 `.dsh-perf-orig.bak` 备份）：

- `@michengai/dsh-archive-manager`：3 处全局 `scroll`/`resize` 监听改为 `{ passive: true }` + `requestAnimationFrame` 合帧（结构化正则匹配，不依赖混淆变量名）。
- `dsh-prompt`：两处 `300–350ms` `setInterval` 放宽为 `2500ms` 并跳过隐藏页。
- `dsh-purge`：两处 `MutationObserver` 增加 `150ms` 节流并放宽兜底定时器至 `3000ms`、主题监听移除 `"style"` 过滤并合帧、`tick` 放宽至 `1500ms`。

```bash
npm run patch:perf
# 仅检查补丁状态
node scripts/patch-third-party-perf.mjs --check
# 从备份还原
node scripts/patch-third-party-perf.mjs --restore
```

## 安装

```bash
# 从 GitHub 安装
dsh plugin --profile desktop add github:CR4Player/dsh-local-tweaks

# 或本地软链开发
dsh plugin --profile desktop add link:./dsh-local-tweaks
```

## 测试

```bash
npm test
```

## 致谢与许可

- 本仓库代码以 [MIT License](./LICENSE) 开源。
- `assets/sfx/` 下的默认音效（`approval.m4a`、`error.m4a`、`tool_error.m4a`）提取自 `dsh-theme-tarkov@0.4.1`，版权及许可归原项目所有。
