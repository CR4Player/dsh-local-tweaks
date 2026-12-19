# 本地增强合集（Local Tweaks）

将本地常用的 DSH 增强功能合并为一个轻量插件，在 **设置 → 本地增强** 中提供独立开关与参数调节，修改后无需重启即可实时生效。

## 包含功能

1. **顶栏自适应宽度（`adaptiveHeader`）**
   - 让会话标题栏的面包屑导航自适应吸收多余宽度，使标题充分利用左侧空间，操作控件对齐右侧。
2. **通用所见即所得 HTML 导出（`sessionExport`）**
   - 通过前端 DOM 快照导出单文件离线 HTML，兼容 `dsh-genui-a2ui`、ECharts 图表、Mermaid、公式及任意 UI 插件。
   - 顶栏 `⋯` 二级子菜单与每轮「导出本轮」悬浮菜单均提供「仅输入与回复」与「完整记录（可折叠）」双模式；完整模式自动补全未展开思考正文并支持离线三层展开/折叠。
3. **新会话警告横幅（`tarkovBanner`）**
   - 通过原生 `conversation.hero.frame` 插槽在空会话页渲染塔科夫风格警告横幅（零 `MutationObserver` / 零定时器），支持调整透明度与两行文案。
4. **任务状态提示音（`tarkovSfx`）**
   - 基于原生 `uiSession.sessionStatus` 与 `eventSource` 订阅（零轮询），支持任务完成、待审核、工具失败以及任务失败/手动终止音效，提供音量调节与试听。

## 开关配置

开关与参数持久化保存在宿主 `plugin-data/dsh-local-tweaks/settings.json` 中，切换后立即生效。
