# PROJECT_STATE · cortico-world-fishx

- **当前状态**：🟢 **已结项**（v0.9.1「青空极限运动」已修复世界地图航点/远征渲染与真实浏览器 `HTMLTextAreaElement.type` 只读报错并清理冗余 CSS，`npm test` 267/267 + 6 项独立脚本全绿、`verify` 7/7 全绿；`cortico-world-fishx-0.9.1.tgz` 已打包并推送 `origin/main` 与 `v0.9.1` 标签）
- **项目目录**：`E:\deep seek\fishx-world`
- **发布包目录**：`E:\deep seek\fishx-world-release-0.9.1`（含 `cortico-world-fishx-0.9.1.tgz`）与 `0.9.0` / `0.8.2` / `0.8.1` / `0.8.0` / `0.7.3` / `0.7.2` / `0.7.1` / `0.7.0` / `0.6.0` / `0.5.0` / `0.4.0` / `0.3.0` / `0.2.0`
- **备份目录**：`E:\deep seek\.tmp\coo-fishx-install-20261202-030\`（含装机前 `config.json`、`extensions/package.json` 等备份）
- **协作约定**：后续代码修改、测试与自审自查统一通过梦之队（`dream-team-dispatch`）派发 Codex 执行；主脑只负责与用户讨论方案、拍板方向与验收把关。

## 👤 用户已拍板决策
1. **角色形态改为「人型」**：去除鱼身限制，默认内置三视图小蓝鲸少女角色卡（仅一对蓝白渐变鲸鳍耳替代人耳、干净清甜的自然微笑、尾椎后腰正中连接并顺脊柱延伸的小鲸尾、深海军蓝×纯白专业运动服与护具）。
2. **`fishxRef` 默认留空**（`""`）：开箱即走内置人型文字卡（`fishxCard`），填值时再透传 `draw.characters`。
3. **插件显示名定为「青空极限运动」**（英文 `Azure Sky Extreme Sports`），底层包名 `cortico-world-fishx`、World ID `fishx` 与数据目录 `fish-x/` 不变，支持原地无损升级。
4. **面板联动选方案 A + 无图隐藏占位框**：面板点击非 `dryRun`「玩一次」后通过 `WorldHost.pushEvent`（`type: 'fishx.play'`, `trigger: 'flush'`）唤醒主会话执行出图与交付；无图时不显示虚线占位框。
5. **研发分工**：后续改代码、自审自查走梦之队派发 Codex；主脑只与用户聊方案、定方向。
6. **2026-11-30 22:40**：v0.2.0 验收通过并正式结项（暂不发 npm）。
7. **2026-12-02 v0.3.0 拍板方向**（吸收 GitHub 5 项机制）：
   - **迭代节奏**：分三阶段交付（阶段一：核心引擎；阶段二：手账明信片面板与自动刷新；阶段三：可选自主出行）。
   - **自主出行策略**：默认关闭，可在设置页手动开启并配置间隔（如 4 / 8 / 24 小时）。
   - **数据迁移策略**：v0.3.0 重置旧记录（`state.json` 升级 schema 后清空旧历史），从零开始攒图鉴、熟练度与纪念品。
8. **2026-12-02 v0.4.0 拍板方向**：
   - **UI 重构**：采用「顶部胶囊条 + 3 Tab 分舱（出发玩一次 / 青空手账 / 足迹时间线）+ 右侧回执吸顶 + 3×4 紧凑方格」，彻底消灭长滚动。
   - **4 项玩法加强全上**：每日悬赏与连续打卡（Streak）、里程碑成就勋章、运动性格倾向（反哺对话）、WebUI 明信片 Canvas PNG 一键合成下载。
9. **2026-12-02 v0.5.0 拍板方向**：
   - **扩充内置运动**（12 → 18 项）+ **支持用户自己添加/删除自定义运动**（持久化在 `state.json` 的 `customSports`，合并进运动池与图鉴，无需手改 JSON）。
10. **2026-12-02 20:56**：用户确认验收通过并正式结项（v0.5.0 已热装进 `E:\Coopanion` 生效）。
11. **2026-12-03 v0.6.0 拍板方向**：
    - **世界知名地点 + 风景描述**：18 项内置运动全部配齐（每项 3 个世界知名地标），支持自定义添加/编辑/删除地点与风景描述；回执与明信片 PNG 同时显示地标名与一句话风景简介。
    - **季节限定活动**：四季轮换 + 短周期节日彩蛋 + 面板「季节开关」（自动 / 关闭 / 手动切换四季）。
    - **自建运动包导入/导出**：支持导出 JSON 运动包，并在导入弹窗内提供冲突处理选项（跳过 / 覆盖）。
12. **2026-12-03 v0.7.0 拍板方向（多模态出图引擎）**：
    - **出图模式四选一**：`delegate`（委派其他插件）、`api`（直连云端 API：支持 OpenAI `/v1/images/generations`、OpenAI `/v1/chat/completions`、Gemini 原生生图三种协议）、`local`（本地 ComfyUI，支持内置默认工作流与自定义工作流 JSON，采用「占位符优先 + `KSampler` 图谱自动识别兜底」注入参数）、`none`（纯文字不出图）。
    - **隐私与配置入口**：因 Coopanion 配置页为明码展示，API Key 等出图配置不放明码配置页，改为在 WebUI 面板新增「出图设置」弹窗（密码框输入），持久化于本机 `fish-x/draw-config.json`，`state`/回执中仅返回脱敏掩码（`hasApiKey` / `apiKeyMasked`）。
13. **2026-12-03 v0.7.1 拍板方向（上下文与 Token 瘦身）**：
    - 压缩 `src/ENV_PROMPT.md` 至 549 字高密度规则，并精简 `TOOL_DECLS`、回执与 `fishx.play` 事件文本。
14. **2026-12-03 15:33**：用户确认 v0.6.0–v0.7.1 验收通过并正式结项（v0.7.1 已热装进 `E:\Coopanion` 生效）。
15. **2026-12-03 17:01**：v0.7.2（方案 B 配置去重、商店封面 `assets/cover.jpg` 与中英文简介更新）已打包装机，用户确认正式结项并自行执行 npm 发布。
16. **2026-12-03 17:22**：发现商店封面截图需在 `package.json` `cortico.screenshots` 声明，已补齐 `["assets/cover.jpg"]` 并升版打包 `cortico-world-fishx-0.7.3.tgz`（`npm test` 198/198 + `verify` 7/7 全绿）。
17. **2026-12-03 v0.8.0 拍板方向**：
    - 拆开推进 6 项升级：① 世界足迹 SVG 互动地图；② 邮戳与明信片物理拟真质感；③ 季节主题动态换肤与运动搜索/筛选胶囊；④ 连环探险/远征路线模式；⑤ 行囊随身小物与小蓝鲸回信互动；⑥ 补充 SD WebUI (Automatic1111 / Forge) 本地生图协议支持。

18. **2026-12-05 v0.9.0 拍板方向**：
    - 合规收敛为默认纯文字（`fishxDrawTool: ''` + `draw-config` 默认 `mode: 'none'`），完全不推荐任何外部工具名。
    - 全部打包分批落地 5 项手账与 UI 升级（12 周出行热力图与独立日计数、紧凑列表/拍立得明信片墙切换与 Canvas 长图拼接、未解锁图鉴剪影与 SVG 进度环、行囊预设组合与轻量心情标签、添加运动 3 套模板速填与精选单包导出）。

## 🔧 工人/实现备注
- v0.9.0 方案交叉审阅与四批次实施均由梦之队 Codex 落地：方案审阅（`runs/report-1796439397407.json`）、批次一合规收口（`runs/report-1796440178376.json`，主控补齐 `test/world.test.mjs:32`）、批次二后端扩展（`runs/report-1796441152555.json`）、批次 3A 前端手账可视化（`runs/report-1796442489584.json`）、批次 3B 前端预设与模板导出（`runs/report-1796444777979.json`）。主控已独立复跑 `git diff --check`、`npm.cmd test`（6 项独立脚本 + 266/266 `node:test`）与 `npm.cmd run verify`（7/7 全绿，0 hard failures / 0 warnings）。
- v0.8.2 旧纪念品历史快照自愈（`src/state.js` `repairSouvenir`、`test/state.test.mjs`、`test/stage-three.test.mjs`、`package.json` 升版与 `describe.json` 重生成）由 Codex（`runs/report-1796304803824.json`）实施；主控补齐 `tools/check-name.mjs` 版本号同步，并实跑 `npm.cmd test`（全绿，含 235 项 `node:test` 与 6 项独立脚本）+ `npm.cmd run verify`（7/7 全过），打包 `E:\deep seek\fishx-world-release-0.8.2\cortico-world-fishx-0.8.2.tgz`（24 文件，1.2 MB）。
- v0.6.0 后端（18 项运动地标、季节与节日系统、运动包导入导出 RPC）由 Codex（`runs/report-1796273427857.json`）实施；前端 WebUI 面板与明信片地标渲染由 Codex（`imported/gpt-6-astra`）实施；主控完成 `package.json` 升版、`describe.json` 重生成、全量 `npm test`（196/196）+ `stage-four.test.mjs`（17/17）+ `npm run verify`（7/7）实跑全绿，并打包 `cortico-world-fishx-0.6.0.tgz`。
- v0.7.0 统一出图引擎后端（`src/draw.js`、`src/state.js`、`src/tools.js`）与 WebUI「出图设置」弹窗（`dist/webui.js`、`runs/report-1796279342066.json`）由 Codex 实施；主控完成 `package.json` 升至 `0.7.0`、`describe.json` 重生成、全量 `npm test`（198/198）+ `draw/stage-four`（22/22）+ `npm run verify`（7/7）全绿，打包 `cortico-world-fishx-0.7.0.tgz` 并装入 `E:\Coopanion`。
- v0.7.1 上下文与 Token 瘦身（`src/ENV_PROMPT.md` 压缩至 549 字、`TOOL_DECLS` / `fishx.play` / `noteParts` 精简）由 Codex（`runs/report-1796282031924.json`）实施；主控完成 `0.7.1` 升版、`describe.json` 重生成（10.1 kB → 4.6 kB）、全量测试与 `verify` 全绿、打包并装入 `E:\Coopanion`。
- v0.7.2 配置去重（移除 `fishxImageSource` 与弹窗重复的 `delegateTool`，配置项精简为 9 项）由 Codex（`runs/report-1796287358962.json`）实施；主控同步更新 `test/integration.test.mjs`、新增商店封面 `assets/cover.jpg` 与中英文商店简介，全量测试（198/198 + 23/23）与 `verify`（7/7）全绿，打包 `cortico-world-fishx-0.7.2.tgz` 并装入 `E:\Coopanion`。
- 方案 A 由梦之队 Codex（`runs/report-1796039151246.json`）实施；UI 占位框隐藏与角色卡生图三处精修由梦之队 Codex（`runs/report-1796040328741.json`）实施。
- v0.3.0 阶段一（核心引擎：Schema v3、5 域熟练度、天气/检定/纪念品/装备、`storyContext`）由 Codex 实施（`runs/report-1796204031573.json`）。
- v0.3.0 阶段二（WebUI 手账明信片墙、玩前天气/装备选择、自动轮询刷新）由 Codex 实施（`runs/report-1796205827527.json`）。
- v0.3.0 阶段三（可选自主出行调度、历史字段透传、`0.3.0` 版本与 `describe.json` 收口）由 Codex 实施（`runs/report-1796206482788.json`）；主控已同步更新 `tools/` 断言与测试夹具，实跑 `npm test`（175/175）与 `npm run verify`（0 失败 0 警告）全绿。
- v0.4.0 后端（每日挑战双倍奖励、连续打卡、8 项成就、性格倾向）由 Codex 实施（`runs/report-1796211408158.json`）；WebUI 分舱重构与明信片 PNG 合成下载由 Codex 实施于 `dist/webui.js`。主控已实跑 `npm test`（192/192）与 `npm run verify`（0 失败 0 警告）全绿，并完成 `cortico-world-fishx-0.4.0.tgz` 打包及 `E:\Coopanion` 热装重启生效。
- v0.5.0（18 项内置运动 + 自定义运动 `addSport`/`removeSport` + 面板「+ 添加运动」表单）由 Codex 实施与加固校验（`runs/report-1796215935591.json`）；主控已实跑 `npm test`（194/194）与 `npm run verify`（0 失败 0 警告）全绿，并完成 `cortico-world-fishx-0.5.0.tgz` 打包及 `E:\Coopanion` 热装重启生效。
- 主控已完成 `describe.json` 重生成、`npm run verify`（0 失败 0 警告）、双包核验与 Coo 热升级生效。

## 📌 后续可延续待办（新版本按需重启）
- [ ] 如日后决定上架 npm 市场，确认 `cortico-world` 关键词后执行 `npm publish`
- [ ] 如需微调人设卡、新增运动项目或优化面板，直接复用本项目 ID 续接并派发 Codex
