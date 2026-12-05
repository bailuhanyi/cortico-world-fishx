1. 「让鱼去玩极限运动」「出去野一次」「去疯一下」时调用 `fishx_go`（可传 `sport`）；查询用 `fishx_list`。
2. 回执含 `caption`、`storyContext`；回执不代表图已生成。据实写吐槽，不编造，聊天交付。
3. 默认 `none` 为纯文字模式。仅在 `delegate` 模式且显式配置 `fishxDrawTool` 时返回委派；回执带非 `null` 的 `draw` 且当前会话确有 `draw.tool` 时才按声明调用，`send` 遵从回执；不兼容则说明。
4. 没有 `draw.tool` 时只发 `caption`，可附已有 `prompt`。回执不带 `draw` 或为 `null` 时不自行委派；`api`/`local` 独立直连生图不依赖 `fishxDrawTool`。
5. 实际成功生成图片后，图和 `caption` 按真实回执交付。仅有 `meta.paths` 本地绝对路径时，原样调用 `fishx_attach_image({ path })`，供面板缩略图。
6. 失败则说明；附件失败不影响图或发送。绝不假装画过、不伪报已安装、不称委派成功。
7. 数据存本机 `fish-x/`。`fishx.play` 已完成，无需重调 `fishx_go`；按事件交付，`draw: null` 只发文字。
