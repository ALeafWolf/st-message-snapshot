# 开发笔记

给维护者看的：怎么截、为什么这么截、踩过的坑、还没验证的。使用说明在仓库根的 README。

[English development notes](#english-development-notes)

## 结构

- `index.js` 负责按钮注入、截图、合成、编码、预览、界面文字和下载。
- `fragments.js` 负责读取可见段落、划选区间和选段重排。整楼原宽沿用原截取路径，其他情况在临时 Shadow DOM 中用文本节点和计算样式重建内容，媒体单独绘制。截图结束移除临时节点。
- `reading.js` 在开启边读边选时监听最新回复，把勾选层放在 `.mes_block` 外。无边框便捷条挂在 `#send_form` 上方，内有相机、全选、橡皮擦和提示。只在当前页面保留勾选状态。
- `slices.js`：长楼分张的坐标计算（量行缝、定切点），不碰画布。
- `style.css` 用酒馆主题变量（`--SmartTheme*`）调和暮光画廊的暗房底色、发丝线和月白按钮。P1 选段与导出弹窗共用视觉变量。
- `lib/snapdom.mjs`：[snapdom](https://github.com/zumerlab/snapdom) 3.3.4 的 ESM 构建，原样放进仓库，不走 CDN；许可证在 `lib/LICENSE-snapdom`。
- `docs/snap-proto.js`：最早的控制台原型，留作对照。
- 主题常用 `input[type="range"]{…!important}` 改所有滑块和勾选框。弹窗里的这些控件在 `style.css` 末尾的 `@layer message-snapshot` 里用 `!important` 固定：同为 `!important` 时，层内的规则胜过层外的，与选择器长短无关。加新控件时一并写进去。

## 预览、便捷条和保存

- 楼层相机直接出整楼预览。P1 从预览的「选段」进入，或由没有勾选段落时的便捷条相机进入。P1「返回」恢复进入时的选区、自动分图状态和排版宽度。直接进入 P1 时，「返回」打开整楼预览。
- 桌面端使用双栏。宽度不超过 768px 时改为全画幅预览，复用控制栏作为「功能和参数」底部抽屉。弹窗遮罩显式声明全视口尺寸（`100vw/100vh` 与 `100dvw/100dvh`）以兼容把 `body` 放在 `transform` 零高度 `html` 下的移动壳 App，并从顶部保底安全区（`max(60px, env(safe-area-inset-top) + 16px)`）下方以圆角卡片展开，避开水滴屏、挖孔屏与灵动岛。有效底色为透明时才在预览展台显示淡棋盘格。分图编号在图片上方独立排版。
- `messageSnapshot.reading` 和 `messageSnapshot.hideDock` 各自在当前浏览器的 `localStorage` 里保存，缺省均为关闭。切换两者不会重新生成预览。勾选框固定在正文左侧，窄边距下自动微缩防压字；全选会同步重算当前最新回复的勾选框位置，再勾选所有可选段落，保留勾选框的显隐状态。
- 每批分图按原图索引命名，`File.lastModified` 按完整分图索引递增，每张相差 1 秒。手机「逐张存」的缩略图复用结果对象 URL。勾选集合只记录索引，保存时遍历原结果按序取出勾选项。逐张和全部保存共用同一下载队列，间隔 500 毫秒并显示进度。ZIP 只在桌面多图预览中提供。

## 截取

- 截取对象是 `.mes_block`。`exclude` + `excludeMode: "remove"` 去掉楼层界面零件：名字行、按钮、swipe、计时、token 计数、思维链块上的按钮（`CHROME` 常量）。其余凡是屏幕上看得见的都截。
- 正文里预设或卡自带的折叠块（如梦鲸「思考」）照截，不按预设特判：别的卡不一定用同一个预设。
- 截的是实时 DOM，所以 regex 改写、卡脚本插入的节点、`<details>` 开合、同源 iframe 内容都自带；不重跑 regex。
- snapdom 内联计算样式，以祖先为前提的选择器（如 `#chat.<线> .xxx::before`）照样生效。换成「克隆到别处再套样式表」的库会丢。

## 合成

snapdom 出透明底原图，按倍率缓存（换格式、质量、底色只重新合成和编码，换清晰度才重截），再画到加了 16px 边距的画布上：

- **主题**：`#000` → `--SmartThemeBlurTintColor` → 楼层各祖先（含 body）的非透明背景色，从外到内。
- **壁纸**：屏幕上的叠法是 body 底色（画布传播，在壁纸下面）→ `#bg1` 上的壁纸 → 楼层祖先底色 → 楼层自己的半透明底色。酒馆的壁纸模糊是 `#bg1` 元素自身的 `filter: blur(3px)`，不是 backdrop-filter，所以能在画布上照原样复现：读壁纸元素的 `filter`，px 值乘倍率后给 `ctx.filter`；四周多铺两倍模糊半径，免得边缘把透明吸进来发暗。`#bg_custom`（聊天专属背景）优先，视频取当前帧，按 `background-size`（cover / contain）和 `background-position`（百分比；px 取居中）铺满整张图。
- **透明**：不垫底。JPEG 下不可选（选项置灰，设置里仍记着，切回 PNG / WebP 恢复）。

## 模版配色与打码

- 模版有两条配色路径。`isPlainProse()` 判定为纯文字时只截一次色度图，换模版在画布上染色。有底色、阴影、媒体、控件或彩色 emoji 时，色度图会把它们一起染成文字色，所以改走 `applyTemplateTheme()`，换模版要重截。
- `applyTemplateTheme()` 不改自带底色的面板里的文字：`markPanels()` 在截取期间给不透明度 0.5 以上的元素加 `data-mss-panel`，截完移除。底色更淡的面板照样换成模版文字色。
- 打码在截取期间把名字换成固定宽度的占位，包括同源 iframe。SVG 文字里放不了 HTML，直接换成 `✦ ✦ ✦`。文件名里的名字换成 `User`。
- 打码块只画占位看得见的部分，按滚动容器和 iframe 视口裁切。重排时表格、iframe 先单独画成画布，打码块位置按比例记在 `canvas.mssMasks` 上。
- 占位在页面上时，边读边选不重算勾选框，否则换掉的文本节点会让勾选丢失。
- 角色改名会换头像文件名，`CHARACTER_RENAMED` 时把「仅当前角色」的称呼移到新键。
- 打不到的：被行内标签拆开的名字、图片里的字、伪元素文字。

## 编码与平台限制

- 单张画布上限：Safari / iOS 1600 万像素、单边 16000；安卓 3200 万像素、单边 16000（猜的起点，见下面「分张」的自检）；桌面 1.2 亿像素、单边 32000。高度超限优先分张，没有安全切点时降倍率重试。
- `toBlob` 遇到不会编码的格式会悄悄给 PNG（Safari 的 WebP），按 `blob.type` 认出来，换成 PNG（要透明时）或 JPEG 并提示。

## 倍率

图上每个 CSS 像素占几个像素 ＝ 所选清晰度 × `devicePixelRatio`，封顶 3（所选本身更高就按所选）。传给 snapdom 的是 `scale: 这个数, dpr: 1`。

snapdom 的 `dpr` 默认取 `devicePixelRatio`，0.3.0 没传，于是手机上「2×」实际是 6×，而上限是按 2× 算的：长楼的画布比预想大九倍，snapdom 再悄悄把它整体缩到单边 32767（控制台有 `[SnapDOM] … is larger than a canvas allows; scaled down`）。桌面 Chromium 画得出这张图，安卓 WebView 画不全，用户看到的就是「长楼被截断」。

## 分张

自动分图把图片宽度的 2.5 倍作为目标高度。关闭后只受画布上限约束。

- **量**：`Range.getClientRects()` 取每个文本节点的行框，量两份：完整高度的（首选），和上下各让出 15% 的（`TEXT_INSET`，后备）。中文字体的行框常比行距还高，相邻行贴着或重叠，只有完整高度那份时一整段会并成一块、找不到缝。再加上图片、SVG、表单控件这类切不得的整块；同源 iframe 钻进去量，跨域的整个算一块。量的时候把界面零件（`CHROME`）在页面上也 `display: none`，截完恢复：克隆里它们是被删掉的，不这样量出来的坐标会整体偏一个名字行。
- **切**：尽量均分，在目标位置附近优先选择较宽的空隙。先只在完整行框之间的空隙取整数切点；放不下又没有这种切点时，`planSlices` 返回 `null`，调用方改用让出 15% 的那份再切（切口可能擦到字形上下沿的空白，但不降清晰度），还是 `null` 才降倍率或提示用户。
- **截**：只克隆一次，每张用 snapdom 的 `toCanvas({ crop })` 取（改的是 SVG 的 viewBox，每张是独立的小图）。原图总像素不超过 4000 万才缓存，再大每次重画。
- **自检**：浏览器画不动太高的图时不报错，只是底部留空。每张画完拿量好的行位置去对：靠下的几行字所在位置全透明，就把单张边长上限对半降、记进 `localStorage`（`messageSnapshot.sideCap`）后重来，最低降到 2000；到底了还是空就在提示里说「底部可能没画全」。楼层自己有不透明底色时判不出来，按画全了算。

## 选段与分图回归检查

- 用 Node.js 22.7+ 在仓库根目录运行 `node --test`，覆盖分图规划和真实 Chromium 界面。浏览器不在常见安装路径时用 `CHROME_BIN` 指定。已隔离的测试环境中如果 Chromium 自身的沙箱无法启动，可为当前命令设置 `MSS_CHROME_NO_SANDBOX=1`。
- Chromium 用例覆盖桌面参数切换、背景、边读边选及便捷条，以及手机抽屉、缩略图勾选和顺序保存。测试在浏览器的下载入口记录触发顺序、时间间隔与 `File.lastModified`。
- 用含引文、换行、折叠块和图片的消息勾选第一、第三段，追加半句，确认预览中没有第二段或折叠的正文。返回后重新选择整楼和原宽，核对原布局。
- 开启边读边选，关闭弹窗，滚到最新回复中间，勾选两段并预览。检查重新选段、清空和关闭后的勾选状态、聊天滚动位置及输入框上方工具条的位置。
- 手机宽度下用长文生成多张 PNG，核对切点和顺序。关闭自动分图后对照整图检查是否重复或遗漏。

## 界面文字

自带三份字典（en / zh-cn / zh-tw），按 `getCurrentLocale()` 选：`zh` 开头里带 tw / hk / mo / hant 的用繁体，其余中文用简体，别的语言用英文。

字典独立于酒馆的 `addLocaleData`，因为同名条目会保留酒馆已有的译法。

加字符串时三份字典都要加，键和 `{占位}` 要一致。

## 踩过的坑

- **`<q>` 引号重复**：酒馆把 `q::before/::after` 的 content 设成 `""`，snapdom 不复制空 content，克隆里浏览器默认的 open-quote 回来了，出现 `“"If …"”`。修法：`afterClone` 插件往克隆里加 `q::before,q::after{content:none!important}`。

## 原型验证（2026-10-26，Theo 会话 #22 楼，桌面 Chrome，flat 聊天样式）

| 验证项 | 结果 |
| --- | --- |
| 卡 CSS 伪元素画的标题（`VESTIARIUM · 圣器室`，选择器以 `#chat.<线>` 为前提） | 截到，纸纹、蜡印都在 |
| 梦鲸「梦境选项」（同源 iframe，在 `.mes_text` 里） | 截到，iframe 内样式完整 |
| `.mes_text` 之后由卡脚本 `after()` 插入的 `<details>`（SIGVALD） | 收起、展开都截到，SVG 完整 |
| 壁纸底色 | 壁纸铺满、3px 模糊复现，楼层半透明底色压在上面 |
| 2× 输出 | 2141×4694，约 1.6 s |

同一楼（SIGVALD 收起）的体积：

| 设置 | 尺寸 | 大小 |
| --- | --- | --- |
| JPEG 90 2× | 2141×3561 | 1.1 MB |
| WebP 90 2× | 2141×3561 | 614 KB |
| WebP 80 2× | 2141×3561 | 465 KB |
| WebP 80 1× | 1070×1780 | 203 KB |
| PNG 2× | 2141×3561 | 3.8 MB |
| PNG 3× | 3212×5342 | 7.1 MB |

JPEG 80 与 WebP 80 在 2× 下放大对比，文字边缘都干净。

## 待修

- **梦鲸「梦境行旅」面板里的文字被排成竖列**（2026-11-24，用户实测，桌面 Chrome）：面板上半那段总结在某一行之后被截断，剩下的字一列一个字往下排，几列叠在「自由探索」的问题和 A/B/C 选项上；每列开头是一个带圆角描边的高亮字。面板别的部分（标题栏、选项框、输入框）和同一楼的正文都正常。还没查原因。先怀疑：高亮字是行内元素加了描边，克隆后所在的容器宽度塌成一个字宽（`inline-block`、`width:fit-content`、`contain`，或者面板逐字出现的动画在克隆时停在半路），或者那段文字放在 `max-height`＋`overflow` 的滚动区里（见下面「未验证」的内部滚动区）。复现：开梦鲸预设、正文末尾带梦境行旅面板的一楼直接截；对照原页面和 snapdom 克隆里那段文字所在元素的计算样式。
- 同一次实测顺带验证：卡里画进 Shadow DOM 的组件（宿主 `:host{all:initial;display:contents}`，样式用 `adoptedStyleSheets`）截得完整，样式没丢。

## 未验证

- iPad / Safari：分张、foreignObject 首次绘制图片空白、WebP 回退。
- 安卓 WebView（柏宝阁）：分张与自检只在桌面无头 Chrome 里用「高于 N 像素的部分清空」模拟过；真机上的上限是多少、`crop` 分段是否真能画全，都没验证。
- 各平台的实际多文件下载许可、下载目录和移动端保存体验。
- 实际酒馆主题中的显示与交互。自动化使用独立聊天夹具和 Chromium 手机视口。
- 聊天专属背景 `#bg_custom`、视频壁纸。
- 消息里的外链图片（CORS）。
- bubble / document 聊天样式。
- 内部滚动区（`max-height` + `overflow`）。

## English development notes

- Desktop uses a two-column preview. At 768px and below, the same settings move into the **Options** sheet, while `.mss-overlay` declares explicit `100dvw`/`100dvh` dimensions (for mobile WebViews with transformed zero-height `html`) and clears top cutouts/Dynamic Island with a `60px` minimum top safe area. The preview shows the checkerboard only for an effective transparent background. Split-page captions sit above the images. The excerpt picker shares the Gallery Editorial theme.
- The message camera opens the full preview. The quick-bar camera opens the excerpt picker when no paragraphs are checked. **Back** in the picker restores the previous preview and settings, or opens the full preview if the picker was opened directly.
- Checkboxes always stay on the left gutter (scaling down smoothly on tight mobile gutters). **Select in chat** and **Hide bottom quick bar** persist independently in `localStorage` and leave the current preview image intact. Select-all refreshes the available paragraph marks synchronously and preserves checkbox visibility.
- Every result is a numbered `File` with a `lastModified` value 1 second later than the previous image. The mobile picker reuses the preview URLs and uses the original result order for the download queue. The queue triggers each download 500 ms apart and shows progress. ZIP is available on desktop when there are multiple images.
- Templates recolor a single chroma capture only when `isPlainProse()` finds nothing but text. Anything with backgrounds, media, controls or color emoji uses `applyTemplateTheme()`, which leaves text on solid panels (`markPanels()`) alone.
- Masking swaps names for fixed-width slots during capture, including in same-origin iframes and media drawn ahead of a reflow. SVG text gets plain symbols, and file names use `User`. Names split across inline tags, text inside images and pseudo-element text are not masked.
- Run `node --test` with Node.js 22.7+ and Chromium. Set `CHROME_BIN` for a nonstandard install. The tests cover slicing, preview controls, touch input, dock state, the mobile sheet and the order of download triggers. Device-specific download permissions and behavior require verification on those devices.
