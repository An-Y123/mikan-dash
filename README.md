# 橘猫快跑 · Mikan Dash

一款零依赖、可离线运行的卡通像素风 2D 横版跑酷小游戏。玩家操控围青绿围巾的橘猫「阿橘」，在日落前穿过青草坡、风车谷和晚霞岭，收集小鱼干并冲到终点鸟居。

- 纯 HTML + CSS + 原生 JavaScript，使用 Canvas 2D 渲染，逻辑分辨率 480×270，整数像素放大
- 无构建步骤、无第三方运行时依赖、无外链资源，双击 `index.html` 即可游玩
- 全部像素素材在运行时程序化绘制，支持键盘与手机触屏

![开始界面](preview/start.png)

## 1. 快速开始

**方式一：直接打开（推荐）**

双击 `index.html`，或在浏览器地址栏打开：

```
file:///D:/一些智能体项目小摸索/index.html
```

已验证 `file://` 下脚本、像素字体、Canvas、localStorage 均可正常工作。

**方式二：本地静态服务**

```powershell
cd D:\一些智能体项目小摸索
python -m http.server 8765 --bind 127.0.0.1
```

浏览器访问 `http://127.0.0.1:8765/`。

> 运行环境：支持 Canvas 2D、WebAudio、ES2017+ 的现代浏览器（Edge / Chrome / Firefox / Safari）。首次点击「开始跑酷」后才会初始化 WebAudio。

## 2. 玩法设计

### 2.1 目标与流程

从起点出发，在一条长 5520px 的横版赛道上前进，途中收集 15 条小鱼干、点亮 6 个灯笼存档点，最终抵达终点鸟居。全程只有 3 颗爱心，爱心归零即失败，抵达终点即通关。

| 阶段 | 位置 | 主要玩法 |
| --- | --- | --- |
| 第一段 · 青草坡 | x 0–1840 | 基础奔跑与跳跃、第一条小鱼干、尖刺、第一个深坑、第一只煤球怪、二段跳、红蘑菇弹上高台 |
| 第二段 · 风车谷 | x 1840–3620 | 连续尖刺与煤球怪、移动平台跨越深谷、红蘑菇高台奖励路线 |
| 第三段 · 晚霞岭 | x 3620–5520 | 阶梯平台连续攀爬、高空小鱼干、踏板石、终点前尖刺，冲线鸟居 |

### 2.2 操作

| 操作 | 键盘 | 触屏 |
| --- | --- | --- |
| 左右移动 | `A` / `D` 或 `←` / `→` | 左下方向键 |
| 跳跃 / 二段跳 | `空格` / `W` / `↑` / `K` | 右下「跳」按钮 |
| 暂停 / 继续 | `P` / `Esc` | 右上暂停按钮 |
| 重新开始 | `R` | 暂停或结算面板按钮 |
| 静音切换 | `M` | 顶栏「音效 开/关」 |
| 菜单确认 | `Enter` / `空格` | 点击按钮 |

跳跃手感包含四项辅助：

- **可变跳跃高度**：按住跳跃键跳得更高，提前松开时上升速度被截断到 `-250`，形成小跳
- **土狼时间**：离开平台边缘后 0.1 秒内仍可起跳
- **跳跃缓冲**：落地前 0.12 秒内按下跳跃，落地瞬间自动起跳
- **二段跳**：空中可再跳一次，并触发一次小空翻与光环特效

### 2.3 血量、伤害与胜负

- **生命值**：初始 3 颗爱心，HUD 左上角实时显示
- **受伤来源**：碰到尖刺、从侧面碰到煤球怪、掉进深坑，各扣 1 颗爱心并计入「受击次数」
- **受伤反馈**：侧面受伤会向反方向击退并弹起，获得 1.35 秒无敌闪烁；掉坑不会直接失败，而是扣 1 心后从最近点亮的灯笼重生，并获得 1.1 秒无敌
- **存档点**：赛道上有 6 盏灯笼（x = 690 / 1710 / 2670 / 3680 / 4310 / 5190），经过即点亮并成为重生点；HUD 进度条同步显示刻度
- **击败敌人**：从上方踩中煤球怪可将其击败并弹起（按住跳跃键弹得更高），不会扣血
- **红蘑菇弹簧**：踩中顶部会以更高初速度弹射，用于登上高台拿取高处小鱼干
- **失败**：爱心降到 0，进入失败结算，可按 `Enter` 立即重开
- **胜利**：角色越过终点鸟居的触发线（x = 5380），进入通关结算

### 2.4 评价与最佳纪录

通关评价由三项条件组成，每满足一项得 1 颗星：

1. 成功通关：★
2. 收集全部 15 条小鱼干：★
3. 全程无伤（受击次数为 0）：★

| 星级 | 评级 | 称号 |
| --- | --- | --- |
| 3 星 | S | 传说橘猫 |
| 2 星 | A | 跑酷达人 |
| 1 星 | B | 新晋小猫 |

最佳纪录保存在 `localStorage` 的 `mikan-dash-best-v1` 键中：星级更高者优先，星级相同时用时更短者优先。开始界面会显示最佳用时、小鱼干数量与星级。静音状态保存在 `mikan-muted` 键中。

### 2.5 手感参数

参数集中在 `js/config.js` 的 `Mikan.CONFIG`，便于调整：

| 参数 | 值 | 说明 |
| --- | --- | --- |
| `RUN_SPEED` | 128 px/s | 最大水平速度 |
| `GRAVITY` | 1050 px/s² | 重力加速度 |
| `JUMP_VELOCITY` | -356 px/s | 一段跳初速度（约 60px 高） |
| `DOUBLE_JUMP_VELOCITY` | -326 px/s | 二段跳初速度 |
| `JUMP_CUT_VELOCITY` | -250 px/s | 松开跳跃键后的上升速度上限 |
| `BOUNCE_VELOCITY` | -474 px/s | 红蘑菇弹射初速度 |
| `STOMP_VELOCITY` | -286 px/s | 踩败敌人后的弹起速度 |
| `COYOTE_TIME` | 0.1 s | 土狼时间 |
| `JUMP_BUFFER` | 0.12 s | 跳跃缓冲 |
| `INVULN_TIME` | 1.35 s | 受击后的无敌时间 |
| `MAX_HEARTS` | 3 | 初始爱心数 |
| `FALL_Y` | 288 | 判定掉坑的 y 阈值 |

## 3. 核心代码结构

### 3.1 模块与加载顺序

项目采用经典 `<script>` + 全局命名空间 `window.Mikan`，没有模块打包，因此可直接通过 `file://` 打开。

```
index.html
  └─ styles.css
  └─ js/config.js    配置、调色板、关卡数据、通用工具
  └─ js/assets.js    程序化像素素材生成（离屏 Canvas）
  └─ js/audio.js     WebAudio 合成音效与循环 BGM
  └─ js/input.js     键盘与触屏输入、按键消费
  └─ js/game.js      游戏状态机、物理、碰撞、关卡交互、Canvas 渲染
  └─ js/main.js      DOM 界面、HUD、遮罩、主循环、localStorage 纪录
```

| 文件 | 职责 |
| --- | --- |
| `index.html` | 页面结构：顶栏、Canvas 舞台、HUD、区域横幅、轻提示、触屏按键、开始/暂停/结算遮罩 |
| `styles.css` | 视觉系统与响应式布局：深蓝舞台、像素描边、扫描线、HUD、弹窗、1366/1024/手机横屏适配 |
| `js/config.js` | `Mikan.CONFIG` 手感参数、`Mikan.PALETTE` 调色板、`Mikan.LEVEL` 关卡数据、`Mikan.util` 工具函数 |
| `js/assets.js` | `Mikan.buildAssets()`：生成猫、敌人、小鱼干、场景道具、视差背景等离屏 Canvas 素材 |
| `js/audio.js` | `Mikan.AudioEngine`：13 个合成音效 + 122 BPM、8 小节循环 BGM |
| `js/input.js` | `Mikan.Input`：键盘映射、虚拟按键、`consume()` 一次性消费、失焦清空 |
| `js/game.js` | `Mikan.Game`：`title / playing / paused / won / lost` 状态机、固定步长物理、碰撞与交互、全部绘制 |
| `js/main.js` | 初始化、按钮与快捷键、HUD 同步、区域横幅与 toast、结算面板、最佳纪录、rAF 主循环、调试入口 `Mikan.app` |

### 3.2 主循环与数据流

```
rAF 回调
  ├─ 累加 dt（单帧上限 0.1 s），按固定 STEP = 1/120 s 执行 game.update(STEP)（单帧最多 24 步）
  ├─ 仅当本帧执行过 update 时调用 input.endFrame()，清除一次性按键
  └─ game.render(ctx) 将当前状态绘制到 480×270 Canvas
```

`main.js` 负责把游戏状态映射到 DOM：

- `game.getHud()` 提供生命、小鱼干、时间、进度
- 回调 `onCheckpoint / onRespawn / onZone / onFinish` 驱动 toast、区域横幅与结算遮罩
- `game` 只关心模拟与 Canvas；遮罩、按钮、HUD 全部由 `main.js` 管理

### 3.3 核心机制实现位置

| 机制 | 位置（`js/game.js`） | 说明 |
| --- | --- | --- |
| 状态切换 | `start / pause / resume / toTitle / win / lose` | 暂停只冻结模拟，不销毁进度 |
| 移动与跳跃 | `updatePlayer` | 加速度/摩擦趋近目标速度；`input.consume('jump')` 写入跳跃缓冲，避免同一帧多步重复触发二段跳 |
| 水平与垂直碰撞 | `resolveX` + `updatePlayer` 内 `testSolids` | 先解水平再解垂直；地面与悬空平台共用同一套实心矩形，移动平台作为动态实心体参与承载 |
| 移动平台 | `updateMovers` | 以 `baseX + k * range` 往返，`k` 为三角波；玩家站在平台上时随平台位移 |
| 弹簧蘑菇 | `updatePads`（实际弹射在 `updatePlayer`） | 下落时踩中顶部触发弹射，并播放压缩动画 |
| 煤球怪 | `updateEnemies` + `updatePlayer` 碰撞段 | 在 `[min, max]` 区间巡逻；从上方踩中击败，否则造成伤害 |
| 拾取与存档 | `checkPickups` | 小鱼干用矩形重叠判定；灯笼进入范围即点亮并更新重生点；按 x 触发区域切换 |
| 伤害与重生 | `damage / onFall / respawn` | 扣心、击退、无敌；掉坑回最近灯笼；爱心归零调用 `lose()` |
| 通关 | `win` | 计算星级、评级、称号，延迟 0.65 秒后由 `main.js` 弹出结算 |
| 镜头与绘制 | `updateCamera / render / draw*` | 镜头平滑跟随并限制在世界范围内；按天空、远山、中景、近景、深谷雾气、场景、角色、粒子顺序绘制 |

### 3.4 关卡数据与扩展

关卡完全由 `js/config.js` 的 `Mikan.LEVEL` 描述，无需改动 `game.js`：

- `grounds`：实心地面块（x、宽度、顶部 y）
- `platforms`：悬空草地平台（x、y、宽度，厚度固定 12）
- `movers`：移动平台（基准位置、行程、速度、相位）
- `spikes` / `enemies` / `pads` / `fish` / `checkpoints` / `finish`：机关、敌人、弹簧、收集物、存档点与终点
- `zones`：三个区域的名称、横幅文案与进入 x 坐标
- `decor`：不参与碰撞的树、灌木、路牌

新增一段关卡时，在 `grounds` 增加地面、在 `fish` 增加收集物，并把 `width` 与 `finish.x / triggerX` 向右扩展即可。`main.js` 的进度条刻度会根据 `LEVEL.checkpoints` 与 `finish.triggerX` 自动生成。

### 3.5 调试入口

`window.Mikan.app` 暴露了 `game`、`input`、`audio` 以及 `startRun / restartRun / pauseGame / resumeGame / goTitle / showResult`，方便在控制台检查状态或编写自动化测试。例如：

```js
Mikan.app.game.getHud();
Mikan.app.game.player.x = 2230;
```

## 4. 基础素材方案

### 4.1 程序化像素素材

项目不包含任何位图角色/场景文件。`js/assets.js` 在启动时用离屏 Canvas 逐像素绘制全部素材，保存为 `Mikan.assets`，游戏循环只做 `drawImage`，因此没有运行时逐帧生成的开销。

| 素材 | 尺寸 | 帧数 / 变体 | 说明 |
| --- | --- | --- | --- |
| 橘猫阿橘 | 24×24 | 待机 6、奔跑 6、跳跃 1、下落 1、受伤 1、欢呼 3 | 橘色皮毛、奶油肚皮、青绿围巾；含眨眼、摆尾、迈步、空翻与受击表情 |
| 煤球怪 | 20×16 | 4 | 深紫煤球身体、黄色眼睛、小角与小脚，四帧摇摆巡逻 |
| 小鱼干 | 14×10 | 4 | 金黄色鱼身与摆动鱼尾，四帧浮动 |
| 树 | 54×72 / 54×78 | 3 种配色 | 绿树、秋色树、青绿树，含果实与高光 |
| 灌木 | 32×18 | 2 种配色 | 绿色与青绿色 |
| 路牌 | 28×32 | 1 | 木质路牌，带像素箭头 |
| 灯笼存档点 | 28×56 | 未点亮 / 点亮 | 点亮后灯笼发光并带暖色光晕 |
| 红蘑菇 | 26×18 | 1（含压缩动画） | 珊瑚红伞盖、奶油斑点，弹射时纵向压缩 |
| 终点鸟居 | 86×106 | 1 | 珊瑚红鸟居、青绿横梁、小鱼干绘马与方格地面 |
| 尖刺 | 16×12 | 1（按宽度平铺） | 浅灰尖刺，带深色描边 |
| 天空 | 480×270 | 1 | 7 段渐变 + 4×4 Bayer 抖动，形成像素条带；附带高处星点 |
| 视差层 | 480px 可平铺 | 远山 / 中景 / 近景 | 远山、风车与房屋、近景草坡，按不同速度横向循环 |
| 太阳与云 | 56×56 等 | 太阳 1 + 云 3 种 | 复古横条落日；云朵缓慢漂移 |

运行时还叠加了动态元素：太阳光晕、旋转风车、飘动云层、萤火虫、奔跑扬尘、落地烟尘、跳跃光环、受伤爆裂粒子、通关彩纸与深谷雾气带。粒子系统由 `spawnDust / spawnBurst / spawnRing / spawnConfetti / updateParticles` 统一管理。

### 4.2 调色板

`Mikan.PALETTE` 定义主色：深紫描边 `#2b1f38`、奶油白 `#fff4d6`、珊瑚红 `#ff6b5e`、金黄 `#ffd166`、橘色 `#f59a3c`、青绿 `#2fb7a5`，以及草绿、泥土和天空渐变。整体方向是「暖色夕阳 + 青绿山野 + 橘猫」。

### 4.3 字体

- 像素中文字体：**Fusion Pixel 12px Proportional zh_hans**
- 授权：SIL Open Font License 1.1（见 `assets/fonts/OFL.txt`）
- 本地文件：`assets/fonts/fusion-pixel-12px-zh_hans.woff2`（约 680 KB），CSS 中通过 `@font-face` 注册为 `MikanPixel`
- 运行时不请求任何外部字体或 CDN

### 4.4 音频

`js/audio.js` 使用 WebAudio 实时合成，无音频文件：

- 音效 13 个：`jump`、`double`、`collect`、`stomp`、`bounce`、`hurt`、`fall`、`checkpoint`、`zone`、`click`、`pause`、`win`、`lose`
- 背景音乐：122 BPM、8 小节循环，和弦进行为 `C – Am – F – G × 2`，由方波旋律、三角波贝斯与噪声打击组成
- 静音通过主增益归零实现，并持久化到 `localStorage`

### 4.5 替换为手绘 PNG 图集的方案

如需换成美术手绘素材，只需替换 `js/assets.js` 的产出，不改动玩法代码：

1. 保持 `Mikan.assets` 的数据结构不变：`cat.{idle,run,jump,fall,hurt,cheer}`、`enemy[]`、`fish[]`、`trees[]`、`bushes[]`、`sign`、`checkpoint.{off,on}`、`mushroom`、`gate`、`spike`、`backdrop.{sky,far,mid,near,sun,clouds}`，每个元素为可直接 `drawImage` 的 Canvas 或 Image。
2. 将 `Mikan.buildAssets()` 改为加载一张或多张 PNG 图集，按帧矩形切到离屏 Canvas 后填入相同字段；注意保持画布尺寸（猫 24×24、敌人 20×16、鱼 14×10 等）和原点约定。
3. 视差层保持 480px 宽且左右可无缝平铺；天空保持 480×270。
4. 像素风建议继续使用 `imageSmoothingEnabled = false` 与 `image-rendering: pixelated`，避免放大后发糊。

## 5. 验证结果

验证环境：Windows + 无头 Microsoft Edge（通过 CDP 驱动真实键盘与触屏事件），本地静态服务与 `file://` 两种方式。验证脚本为临时产物，已在交付前清理，仅保留 `preview/` 下的截图。

### 5.1 机制回归（22 项全部通过）

覆盖：开始游戏、向右移动、收集第一条小鱼干、一段跳、二段跳、落地重置、检查点激活、掉坑扣血并回存档点、尖刺伤害与击退、血量归零失败结算、失败后 `Enter` 重开、弹簧蘑菇、踩头击败煤球怪、移动平台承载、暂停与恢复、静音切换、到达终点通关、三星 S 评价、最佳纪录写入 `localStorage`、通关后 `Enter` 重开。

结果：`22/22 passed`，控制台无 JS 错误。

### 5.2 全关自动通关

用脚本化输入完整跑通整关（非传送）：

- 结果：`won`，x = 5375，剩余爱心 3，小鱼干 12/15，受击 0，击败煤球怪 1，点亮存档点 6/6
- 用时约 42.6 秒，评价 A（2 星：通关 + 无伤）
- 控制台无 JS 错误

说明：自动脚本不追求全收集，因此漏掉 3 条需要绕路/二段跳的小鱼干；手动游玩可拿满 15 条达成 S 评价。

### 5.3 场景、协议与适配（9 项全部通过）

- 1440×900 场景渲染无报错
- `file://` 直接打开：状态正常、像素字体加载成功、无 JS 错误
- 1366×768 与 1024×768：开始界面内容完整落在舞台与视口内，无滚动溢出
- 844×390 手机横屏：开始界面完整显示；触屏方向键与跳跃键正常显示并可驱动移动与起跳
- 手机端运行无报错

![风车谷移动平台](preview/gameplay.png)

![晚霞岭阶梯](preview/stairs.png)

![通关结算](preview/win.png)

![手机横屏](preview/mobile.png)

## 6. 目录结构

```
一些智能体项目小摸索/
├─ index.html                  页面入口
├─ styles.css                  视觉与响应式样式
├─ README.md                   本文档
├─ js/
│  ├─ config.js                参数、调色板、关卡数据
│  ├─ assets.js                程序化像素素材
│  ├─ audio.js                 WebAudio 音效与 BGM
│  ├─ input.js                 键盘与虚拟输入
│  ├─ game.js                  玩法核心与渲染
│  └─ main.js                  UI、主循环、纪录
├─ assets/
│  ├─ favicon.svg              像素猫头图标
│  └─ fonts/
│     ├─ fusion-pixel-12px-zh_hans.woff2
│     └─ OFL.txt               字体授权
└─ preview/                    README 预览截图
```

> 本地曾从 C 盘迁移保留的 `_downloads/`（字体压缩包与 pip 缓存）不属于游戏代码，已通过 `.gitignore` 排除，不会上传到 GitHub。

## 7. 下载与缓存说明

- 游戏运行只依赖项目内的本地文件，不会在运行时下载任何内容，也不会写入 C 盘。
- 制作过程中曾下载的字体压缩包、以及一次被中断的 pip 操作产生的缓存文件，已全部从 C 盘移动到本地的 `_downloads/` 下保留；运行时使用的是已解压到 `assets/fonts/` 的字体文件，`_downloads/` 可直接删除而不影响游戏，也不会被提交到 Git 仓库。
- 浏览器自动化验证使用的 Edge 临时配置目录同样放在 D 盘（`_downloads/edge-profile`），验证完成后已清理。
