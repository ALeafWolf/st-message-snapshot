# Message Snapshot

[English](#english) · [中文](#中文)

## English

A SillyTavern extension that saves a full chat message or selected excerpts as images.

- **Full message at original width.** Regex edits and hidden text, panels added by character cards or scripts, TavernHelper frames, and whether each collapsible is open or closed all appear in the image just as they do on screen.
- **Matches your theme.** Colors, fonts and message boxes come from your current SillyTavern theme.
- **Only the message.** The name line, buttons, swipe arrows and timers are left out.

### Install

In SillyTavern, open **Extensions** (the cubes icon) → **Install extension**, enter

```
https://github.com/ALeafWolf/st-message-snapshot
```

and reload the page. To update later, use the update button in the extension manager.

### Use

Open a message's **…** menu and click the **camera**. A preview of the whole message opens.

To capture only part of it, click **Excerpts** in the preview. Select paragraphs in any order, or highlight a few words and click **Add selection**. Click **Generate** to preview excerpts in reading order. **Reselect** takes you back to your choices. Use **Full message** to include the entire message. If you mostly share excerpts, tick **Open this first from the camera** in the picker so the camera opens it directly.

To mark paragraphs as you read, enable **Select in chat (latest reply)** in the picker, then close it. Use the camera by the input box to preview the checked paragraphs and the eraser to clear them. If the Auto Rewrite toolbar is present, both buttons appear there instead. Closing a successful preview clears the checks. **Reselect** keeps them. The toggle and the excerpt layout width are saved in this browser; a full message always starts at its original width.

| Option | Choices | Default |
| --- | --- | --- |
| Format | JPEG / WebP / PNG | JPEG |
| Scale | 1× / 1.5× / 2× / 3× | 2× |
| Quality | 50–100 (JPEG and WebP) | 90 |
| Background | Theme / Wallpaper / Transparent (PNG and WebP only) | Theme |
| Layout width | Slider / Phone (420 CSS px) / Original | Original |
| Auto split | On / Off, per capture | On |

The preview shows the image size and file size as you change settings, and your choices are remembered. Then **Save**, **Copy**, or **Share** (the system share sheet — on iPhone / iPad this is how you save to Photos).

For a long message, JPEG at 2× is usually around 1 MB; WebP is about half that; PNG is several times larger.

### Good to know

- **Copy is always PNG.** Browsers only accept PNG images on the clipboard; scale and background still follow your settings.
- **Wallpaper** fills the whole image, including its blur. On a long message the wallpaper is enlarged to cover it, so you see part of it rather than exactly what was behind the message on screen. Older Safari versions draw it without blur.
- **Excerpts and width changes** reflow text. Complex panels may look different. Choose **Full message** and **Original** to preserve the layout.
- **Auto split** aims for pages about 2.5 times as tall as they are wide, preferring gaps between paragraphs and keeping lines intact. Turn it off to split only at browser limits. If a large panel cannot fit safely, the extension tries a lower scale and warns if it still cannot export.
- **Multiple images** are numbered in reading order (`Name #12-01.jpg`, `Name #12-02.jpg`, …). **Save** downloads them individually and **Save ZIP** bundles them together. Copy is available for a single image only.
- **Safari can't export WebP**; it falls back to PNG or JPEG and the preview tells you.
- Images in a message that are hosted on other sites may come out blank if that site doesn't allow it.

The interface follows SillyTavern's language: Simplified Chinese, Traditional Chinese, or English.

## 中文

酒馆（SillyTavern）扩展，可以把一楼消息的全部内容或选中的片段存成图片。

- **原宽截整楼时所见即所得。** regex 改写或隐藏的内容、角色卡和脚本加进来的面板、酒馆助手的界面、折叠块是开是关，都和屏幕上一致。
- **跟着主题走。** 颜色、字体、消息框都用你当前的酒馆主题。
- **只截这一楼的内容。** 名字行、按钮、swipe 箭头、计时这些界面零件不进图。

### 安装

酒馆里打开 **扩展**（方块图标）→ **安装扩展**，填入

```
https://github.com/ALeafWolf/st-message-snapshot
```

然后刷新页面。以后更新在扩展管理里点更新即可。

### 使用

点开某一楼的 **…** 菜单，点 **相机**，弹出整楼的预览。

只想截一部分时，在预览里点 **选段**。可以勾选不连续的段落，也可以划选几句话后点 **加入选区**。点 **生成图片** 按正文顺序预览，点 **重新选段** 返回调整。想截全部内容时直接点 **整楼截图**。常截片段的话，在选段窗口勾上 **点相机时先选段**，以后点相机直接进选段。

想边看边选，可以在选段窗口打开 **边读边选（最新回复）**，然后关闭窗口。阅读最新回复时直接勾选段落，点输入框旁的相机预览，点橡皮擦清空勾选。如果有「重写正文」工具栏，这两个按钮会放在该行末尾。预览生成后关闭会清空勾选，点 **重新选段** 会保留勾选。开关和选段的排版宽度会保存在当前浏览器；整楼截图总从原宽开始。

| 选项 | 取值 | 默认 |
| --- | --- | --- |
| 格式 | JPEG / WebP / PNG | JPEG |
| 清晰度 | 1× / 1.5× / 2× / 3× | 2× |
| 质量 | 50–100（JPEG、WebP） | 90 |
| 底色 | 主题 / 壁纸 / 透明（仅 PNG、WebP） | 主题 |
| 排版宽度 | 滑杆 / 手机阅读（420 CSS 像素）/ 原宽 | 原宽 |
| 自动分图 | 开 / 关，每次截图可调 | 开 |

调的时候预览会显示图片尺寸和文件大小，选过的设置会记住。然后 **保存**、**复制** 或 **分享**（调系统分享面板，iPhone / iPad 存相册走这里）。

一楼长消息用 JPEG 2× 一般在 1 MB 左右，WebP 约一半，PNG 会大好几倍。

### 说明

- **复制出来总是 PNG。** 浏览器的剪贴板只收 PNG；清晰度和底色仍按你的设置。
- **壁纸** 会铺满整张图，连模糊效果一起。长消息会把壁纸放大铺满，看到的是壁纸的一部分，不是屏幕上那一屏的背景。旧版 Safari 画出来不带模糊。
- **选段或调整宽度** 会重新排版，复杂面板可能与原楼不同。要保留原样，选择 **整楼截图** 和 **原宽**。
- **自动分图** 以图片宽度的约 2.5 倍为目标高度，优先在段落间留白处分图，避开文字行。关闭后只在超过浏览器限制时分图。遇到无法安全分割的超大面板，会尝试降低倍率，仍放不下时会提示。
- **多张图片** 按阅读顺序编号（`角色名 #12-01.jpg`、`角色名 #12-02.jpg`……）。**保存** 会逐张下载，**打包下载** 会生成一个 ZIP 文件。只有单张图片可以复制。
- **Safari 导不出 WebP**，会自动改用 PNG 或 JPEG，预览里有提示。
- 消息里引用的外站图片，如果对方网站不允许，截出来可能是空白。

界面语言跟着酒馆走：简体中文、繁体中文或英文。

---

Built on [snapdom](https://github.com/zumerlab/snapdom) (MIT). Maintainer notes: [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).
