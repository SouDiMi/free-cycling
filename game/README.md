# 自由之路 · M2-B 试玩灰盒

一名原创 3D 骑手、一辆车、一条 400 米路线。风鸣谷从草坡出发，经过石壁弯道，在越过坡顶后看到断环，终点可以停留。灰盒用于验收动作、手感和观景，不代表成品美术。

## 在 Windows 上打开

已构建时，在本目录双击 `Play-Windows.cmd`。需要 Node.js；脚本只在本机打开临时的浏览器试玩地址，关闭命令窗口即可结束。该入口是 Windows 浏览器试玩，不是 Steam 或 Windows 原生可执行文件。

- `W`／↑：踩踏；`A` / `D` 或 ←／→：转向。
- `S`／↓：刹车；`C`：切镜；`V`：默认巡航；`P`：暂停；`R`：重新开始。
- 「默认巡航」首次开启；需手动起步，关闭巡航再松开踩踏会靠惯性滑行。刹停后不会被巡航自动带走。

## 工程与本地构建

用 Cocos Creator 3.8.8 打开本目录，入口是 `assets/Main.scene`。Windows 浏览器选择 Web Desktop；微信小游戏选择 WeChat Mini Game，使用 `build-config/wechatgame.json` 的横屏设置。

```powershell
& $creator --project "$PWD" --build "platform=web-desktop;debug=false"
& $creator --project "$PWD" --build "platform=wechatgame;configPath=$PWD\build-config\wechatgame.json"
minigame-helper preview start --project "$PWD\build\wechatgame"
```

`$creator` 是本机 `CocosCreator.exe` 的路径。微信本地预览、微信手机真机验证、Steam 发布是不同阶段；预览不自动上传。项目不依赖 AppID 测试共享骑行逻辑。正式真机联调使用项目负责人授权的 AppID 与设备。

## 回归测试

在仓库根目录执行：

```powershell
node --test game/tests/riding.test.mjs game/tests/route.test.mjs game/tests/press-gate.test.mjs
```

测试覆盖巡航默认值、刹车优先、滑行与复踩、人车模拟边界、路线高程与揭景。Node 测试不能替代真实渲染、触屏或原生构建验收。具体实现与实测记录见 [ERD](../ERD.md)。

### Windows 原生包（本轮未通过）

本机 Cocos 原生构建尚缺 Visual Studio 2022 C++ 工具链和 Windows SDK。等工具链可用后，在 Cocos Creator 3.8.8 中选 Windows x64，也可用以下命令生成工程并编译；这两个命令在本轮未验证成功：

```powershell
$env:CMAKE_GENERATOR = "Visual Studio 17 2022"
& $creator --project "$PWD" --build "configPath=$PWD\build-config\windows.json;outputName=windows-vs2022"
& $creator --project "$PWD" --build "configPath=$PWD\build-config\windows.json;outputName=windows-vs2022;stage=make"
```

本轮不要用 `build/windows` 下的中间文件当作可执行包，日常试玩用上面的 `Play-Windows.cmd`。首次启动若没有浏览器包，请先构建 Web Desktop。
