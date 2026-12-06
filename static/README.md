# 月亮棋静态版

React、TypeScript 和 Vite。银月之庭在 `#/`，银月茶会在 `#/tea-party`，月轨推演在 `#/lunar-orbit`。使用 Node 24，在仓库根目录运行：

```sh
cd static
npm ci
npm run dev
```

生产构建为 `npm run build`，输出在 `static/dist/`。用 `npm run preview` 可本地查看。打包时将 dist 的**内容**放入压缩包根目录，入口为 index.html。Bilibili Toy 和 Render Static 使用同一组相对路径文件。独立静态站配置示例为 [render-static.example.yaml](render-static.example.yaml)。构建从仓库根目录开始，因为视觉样式、图标、翻译和规则模块来自共享源码。Hash 路由无需服务端路径重写。

游戏状态由落子序列重建。主题、语言和已看指南使用 localStorage，两个游戏模式在 sessionStorage 独立保存设置和棋谱。首访需要加载完整包。在 HTTPS 或 localhost 环境，service worker 安装成功后可离线刷新和调用 Hard worker。宿主如果禁用 service worker，可在已加载页面继续对局，离线重开取决于宿主资源缓存。棋局可独立运行。Toy 容器安全区是唯一的 SDK 用途。

## 验证

在仓库根目录执行：

```sh
uv sync --locked
uv run pytest -q
AI_MEMO_CAPACITY=300000 PYTHONPATH=backend uv run python scripts/check_engine.py
uv run python scripts/check_table.py > /tmp/moon-reference.jsonl
MOON_BENCH_TABLE=/tmp/moon-table.gz node scripts/benchmark_table.mjs /tmp/moon-reference.jsonl
cd static
npm ci
npm run build
npx playwright install chromium
MOON_BENCH_TABLE=/tmp/moon-table.gz npm test
```

系统已有 Chromium 时可以设置 CHROMIUM_PATH。浏览器测试用静态 HTTP 文件服务从 /dist/ 子目录进入生产包。覆盖深链、两种宽度、断网刷新、关闭 API、先后手、提示、14 手平局、胜线、悔棋、取消与确认新局、语言、主题、键盘指南、触摸 iframe 和 worker。CI 分开运行静态版与原 Python/Vue 测试。

## 棋力与启动成本

原始离线求解程序可追溯到 `c00f9be:scripts/solve_moon_chess.py`。以空棋盘为根，只沿合法落子展开，三连和第 14 手结束后停止。按“已下手数、行棋方的有序位置队列、对手的有序位置队列”去重，得到 **126,730** 个可达非终局。同一组占位若棋龄不同，下一枚消失的位置可能不同。互换阵营名字不改变搜索；当前行动方总在第一队列。Hard 对胜局取最快，对败局取最慢，平局到固定的第 14 手，并列取较小格号。空盘最优为第 1 格，双方最优时第 14 手平局。

逐个比对独立 Python 求解程序与 TS 生成、gzip 压缩、解压后读取的表，所有状态的胜和负、终局距离、首选格均一致。另用当前 Python 后端比较 20 局完整轨迹与 220 个决策点，包括双方先手、棋子编号、消失记录、Easy 五组固定随机输入、Medium 选择及 Hard 全部候选。

一次本地桌面 Chromium 测量（同机静态服务器、无公网传输）：

| 方案 | 附加资源 | 冷启动至首步 | 已热交互 |
| --- | ---: | ---: | ---: |
| 实时 Worker 穷举 | 1.21 kB JS，未压缩 | 463 ms | 0.30 ms 同局面消息往返 |
| 有序键和最优结果的 JSON 表 | 405,722 B gzip | 169 ms，含请求、解压、建表、查首步 | 批量读取下一局面，均值低于 0.001 ms |

生产包采用实时 Worker。实测表的本地首步更快，但增加约 396 KiB 压缩下载，且每行只存最优选择。实时搜索在后台执行，直接返回全部候选的结果与距离；每个游戏页复用一次搜索的缓存。数据表测速使用内存支持的本地测试响应，耗时会随设备和宿主资源传输改变；记录的数字仅用于该表示和这台机器。

## Toy 真机验收

当前覆盖 Chromium 的桌面、窄屏以及禁用 service worker 的触摸 iframe 模拟。真机验收应在 Bilibili Android 和 iOS 客户端分别导入同一份包，检查资源前缀、首次与再次打开、前后台恢复、系统返回、弹窗焦点、触摸落子、Hard 首步及实际离线缓存。记录客户端版本、机型、worker/CSP 行为和首次可操作时间。

### Android 与 iOS 预览操作

1. 在 PC Chrome 打开 B 站创作中心的 Toy 入口。有发布权限的创作者自行登录后，先查看当前版本的预览入口、可见范围和上传提示。官方介绍将上传、提交审核和上线列为独立步骤。官方 FAQ 提及上传后的预览页面，同时将仅作者可见的免审调试版本列为规划；公开资料未确认临时上传的留存范围或跨端私有预览机制。若界面仅提供提审或发布，停止在该步。
2. 若后台明确提供私有真机预览，按其提示在 Android 与 iOS 的哔哩哔哩客户端分别打开同一构建。首次进入月轨推演，关闭指南，依次点 1、4、2、5、3。确认顶部一行三子连线、蓝绿色辉光完整，线端不裁切；悔棋后胜线消失。切换主题及横竖屏，再重复一局。
3. 在银月茶会选困难和旅行者后手，记录首次应手耗时。后台切回后检查棋盘，已加载后断网测试落子与刷新，区分宿主缓存与网页缓存。记录系统、客户端版本、包校验值和结果。

来源：[Toy 平台介绍](https://www.bilibili.com/toy/publish) · [官方开发者 FAQ 第 16、19 项](https://www.bilibili.com/opus/1241171666570051585)

### Toy 宿主安全区

在 B 站 Toy 路径或 B 站内嵌窗口中，大厅与棋盘使用同一滚动容器。顶部避开胶囊，滚动区延伸到游戏 iframe 底边，底部安全区作为内容末尾留白，让最后一项可以滚到宿主栏上方。弹窗单独限制在安全区内。浏览器后台模拟器可能没有容器状态接口；小屏预览会先预留顶部 88、底部 96 CSS px，并叠加系统刘海安全区（同一侧取较大值）。末卡和棋谱统一保留 20 CSS px 的页面尾距。无触点、支持鼠标悬停的桌面内嵌预览使用浏览器可见性跟踪检查 iframe 底边；浏览器确认底边可见，或实际鼠标移动抵达游戏底边时解除底部预留。窗口改变尺寸会重新判断，SDK 回调始终优先。触屏设备、没有可见性跟踪的浏览器和未知遮挡均保持保守预留，SDK 实际回调优先。ZIP 入口标题和 Toy 内页面名称为「月亮棋模拟器」，独立站仍使用各路由的本地化标题。独立静态站与普通本地浏览保持原有布局。

官方 FAQ 确认 B 站 App 9.9 起提供容器读取与监听能力，完整 SDK 文档位于需权限的创作后台。适配采用 1.7.0 接口约定：在宿主中检测 `window.toy.isSupport("onContainerChange")`，订阅首次完整状态及后续变化，按 `safeArea.top/right/bottom/left` 的 CSS 像素边距更新布局，卸载时取消订阅。仅在识别出的 B 站 App Toy 环境中异步尝试加载官方 SDK，网页模拟器缺失能力、离线或加载失败时使用预留量。游戏本身不等待 SDK，不监听窗口消息。SDK 的 CDN 地址由平台维护；此处固定的是调用契约。公开核验依据为[官方 FAQ 的容器说明](https://www.bilibili.com/opus/1241171666570051585)和[固定版本的公开接入记录](https://github.com/Mr-Salticidae/zombie-world/blob/7c89e412313d71b176de84bc3e2f7a5fabd286ce/README.md)。

审查新版时，在首页点语言、主题和指南，进入两个游戏页，滚动到最后一项再返回顶部；确认按钮中心没有被顶端胶囊或底栏挡住，指南与新局确认框可滚动关闭。原包在创作后台手机模拟器中已复现遮挡，Hard 后手可正常应手。新版遮挡回归使用本地跨源 iframe 模拟；B 站后台回测和真实 Android/iOS 客户端验收仍待进行。
