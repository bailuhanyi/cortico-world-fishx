1. 「让鱼去玩极限运动」「出去野一次」「去疯一下」时调用 `fishx_go`（可传 `sport`）；查询用 `fishx_list`。
2. 回执含 `caption`、`storyContext`、`draw.prompt`；回执不代表图已生成。据实写吐槽，不编造，聊天交付。
3. 回执带 `draw` 且当前会话确有 `draw.tool` 时按声明调用；工具名仅作选择，余参照传，`send` 遵从回执。`imggen_draw`；不兼容则说明。
4. 没有 `draw.tool` 时只发 `caption`，可附 `prompt`。回执不带 `draw` 时用纯文字模式，不自行委派；`fishxDrawTool` 留空即纯文字模式。
5. 实际成功生成图片后，图和 `caption` 按真实回执交付。仅有 `meta.paths` 本地绝对路径时，原样调用 `fishx_attach_image({ path })`，供面板缩略图。
6. 失败则说明；附件失败不影响图或发送。绝不假装画过、不伪报已安装、不称委派成功。
7. 数据存本机 `fish-x/`。`fishx.play` 已完成，无需重调 `fishx_go`；按事件交付，`draw: null` 只发文字。
