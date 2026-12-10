# 自由之路 · 当前开发入口

目前优先完成 **鹈鹕骑行的微信小游戏横屏移植**，以原版 3D 场景、骑行规则、动作、HUD 和左右车道方向为参考。活动代码在 [pelican-wx/](pelican-wx/)，原版验收表见 [REFERENCE.md](pelican-wx/REFERENCE.md)。

- [PRD](PRD.md) 与 [ERD](ERD.md) 首段记录当前范围，其余内容为旧迭代历史。
- `game/` 的旧凤鸣谷灰盒不是本轮试玩或验收入口。原提交保留供回退。
- 本轮仅本地测试。生成包、依赖和工具缓存不提交，不绑定 AppID、不上传、不发布。

## 版本管理

- 现阶段只维护 `main` 上的 `pelican-wx/`，不提前创建空平台分支。
- 将来实际开始移植时，各平台使用独立目录，短期开发可在 `platform/weixin`、`platform/steam`、`platform/html`、`platform/xiaohongshu` 等分支进行，再合并经验证的改动；不长期保留四套互不合并的完整代码。可用 `git worktree` 分开各自的工作目录。
