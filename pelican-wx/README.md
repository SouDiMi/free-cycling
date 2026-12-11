# 鹈鹕骑行 · 微信横屏对照版

这是当前的本地测试入口。工程使用固定上游版本的程序化 3D 场景和骑行模拟，用微信原生画布及触控入口运行；`src/hud.js` 用画布重建原版界面。不开网页 WebView，不把上游源码拷进仓库。

## 当前电脑上试玩

从 `pelican-wx` 目录运行：

```powershell
minigame-helper preview start --project "$PWD\dist" --workspace "$PWD"
```

在同一台电脑用浏览器打开命令回执里的本机地址，再点「开始骑行」。本地模拟器仅用于预览，不代表微信手机真机或平台审核。

- 左侧两个圆键是道路左／右变道。切到侧拍或电影镜头，画面移动方向会随视角变化，但道路左右不反。
- 右侧为踩踏、制动、跳跃、特技和铃；顶部点选五机位，设置可手动换挡，及开关音乐、暂停。原版自动巡航与自动换挡逻辑仍在，本轮精简设置面板没有对应的完整参数项。
- 截图在支持时导出本地 PNG 并打开图片预览；分享仅在点击时请求微信分享面板，不会自动发送。模拟器结果不替代正式 AppID 的手机实测。浏览器全屏和外链不移植。

## 从源代码重建

```powershell
node build.mjs
```

此命令从本地原版检出获取固定提交，并打包至 `dist`。现有电脑已备好参考仓库。换电脑时，先把公开上游检出到固定版本并把 `PELICAN_UPSTREAM` 指向该目录，再安装本项目声明的版本化 Node 构建依赖。构建脚本会核对提交号，不加载线上网页。

上游来源、边界和依赖许可见 [THIRD_PARTY_NOTICES.txt](THIRD_PARTY_NOTICES.txt)，完整验收项见 [REFERENCE.md](REFERENCE.md)。生成包不上 Git，不做公开分发、微信 AppID 绑定或上线。


## 人类旅行者原型（独立分支）

当前分支默认构建人类版，旧版仍可从主分支 `0bb36fb` 打开。想在原型目录生成原版作对照时，在 PowerShell 中运行：

```powershell
$env:FREE_CYCLING_RIDER = 'pelican'
node build.mjs
Copy-Item dist/game.js "$env:TEMP/free-cycling-pelican-ab.js"
Remove-Item Env:FREE_CYCLING_RIDER
node build.mjs
```

用于回归的 `tests/rider-ab.cjs` 接收人类和鹈鹕两个 JS 包路径。在 Windows 上用 Microsoft Edge 运行，设置 `HUMAN_TEST_PLAYWRIGHT` 指向项目已用的 `playwright-core` 路径。

```powershell
node tests/rider-ab.cjs dist/game.js "$env:TEMP/free-cycling-pelican-ab.js"
```

此对照检验固定输入下的骑行状态和锚点；微信手机实际表现不在此测试范围内。


### Blender 衣物版

默认 `node build.mjs` 构建已确认衣物的 Blender 角色版本。程序化人类版仍可通过 `FREE_CYCLING_RIDER=human` 生成，鹈鹕版用 `pelican`。两者不依赖新资产。

`assets/rider.wxpack` 包含 GLB、缩小后的 RGBA 纹理以及衣摆/发束的三组混合形状，支持离线读取。网页或微信模拟器验证通过不代表手机真机已验收。


### 云潮断谷预览

在 `prototype/cloud-gorge` 上，`node build.mjs` 默认构建云潮断谷；设置 `FREE_CYCLING_ROUTE=coast` 可在原型目录重建海岸场景。海岸独立工作副本不受这个目录构建影响。峡谷版的动作与 UI 布局不变，先验景观构图；手机帧率未实测。

### 出峡景观打磨

峡口放开左侧云海，右侧保留近岩作取景框。验收时以默认跟随镜头沿路骑出峡口，不以手摆机位作为主视角。

桥下云面使用程序生成的高低起伏和距离雾，不含额外贴图包；对照机位为石拱桥段，回看云海与远山的层次。

峡口和石拱桥添加局部体积云。以跟随及侧拍观察遮挡和视差；不含新素材包。
