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

To capture only part of it, click **Excerpts** in the preview. Select paragraphs in any order, or highlight a few words and click **Add selection**. Click **Generate** to preview excerpts in reading order. **Reselect** takes you back to your choices. Use **Full message** to include the entire message. **Back** restores the previous preview and discards temporary picker edits.

Enable **Select in chat** to mark paragraphs in the latest reply. Tap its text or an empty part of the chat to show or hide the checkboxes while keeping your selections. The quick bar stays centered above the composer. Its camera previews the selected paragraphs, or opens the picker if none are selected. **Back** from that picker opens a full-message preview. **Select all paragraphs** works while the checkboxes are hidden, and the eraser clears the selection. **Reselect** reveals your checkboxes, and closing a generated preview clears and hides them.

**Hide bottom quick bar** hides the bar while leaving selection in chat available. Both switches default to off and are saved independently in the current browser. The browser also remembers the excerpt layout width. A new full-message capture starts at its original width.

| Option | Choices | Default |
| --- | --- | --- |
| Format | JPEG / WebP / PNG | JPEG |
| Scale | 1× / 1.5× / 2× / 3× | 2× |
| Quality | 50–100 (JPEG and WebP) | 90 |
| Background | Theme / Wallpaper / Templates | Theme |
| Layout width | Slider / Phone (420 CSS px) / Original | Original |
| Auto split | On / Off, per capture | On |
| Top running head | On / Off | On |
| Mask user name | On / Off | Off |

On desktop, the Gallery Editorial layout puts the scrollable preview on the left and export controls on the right. Click **Save image** to download. For multiple images, **Save ZIP** bundles them together.

On screens up to 768px wide, **Options** opens the bottom sheet. Tap **Collapse** or outside the sheet to return to the full preview. Use **Save image** for a single image. For multiple images, **Save all** downloads the complete set and **Save selected** opens a grid of numbered thumbnails. All thumbnails start selected. Use **Select all**, **Clear**, or tap individual images, then check the displayed order and choose **Save in order**. Downloads always start in image-number order, 500 ms apart. Your browser may ask to allow multiple downloads. On iPhone and iPad, saving opens the system share sheet, where you can save all the images to Photos at once.

**Templates** offers six built-in paper backgrounds. Text and quoted dialogue switch to colors that suit the paper, while solid panels and code blocks keep their own.

**Top running head** leaves room at the top of the image for the character's name, plus page numbers when there are several images.

**Mask user name** covers your persona name with a fixed-width block in one of six styles. You can add nicknames for the current character or for all chats. The name is also removed from file names.

For a long message, JPEG at 2× is usually around 1 MB; WebP is about half that; PNG is several times larger.

### Good to know

- **Wallpaper** fills the whole image, including its blur. On a long message the wallpaper is enlarged to cover it, so you see part of it rather than exactly what was behind the message on screen. Older Safari versions draw it without blur.
- **Excerpts and width changes** reflow text. Complex panels may look different. Choose **Full message** and **Original** to preserve the layout.
- **Auto split** aims for pages about 2.5 times as tall as they are wide, preferring gaps between paragraphs and keeping lines intact. Turn it off to split only at browser limits. If a large panel cannot fit safely, the extension tries a lower scale and warns if it still cannot export.
- **Multiple images** have filenames numbered in reading order (`Name #12-01.jpg`, `Name #12-02.jpg`, …).
- **Check masked images before sharing.** Masking can miss a name that is split by formatting, drawn inside a picture, or added by a card's CSS.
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

只想截一部分时，在预览里点 **选段**。可以勾选不连续的段落，也可以划选几句话后点 **加入选区**。点 **生成图片** 按正文顺序预览，点 **重新选段** 返回调整。想截全部内容时直接点 **整楼截图**。点 **返回** 会回到进入选段前的预览，放弃这次的临时改动。

打开 **边读边选** 后关闭预览，轻点最新回复正文或聊天区空白，可显示或隐藏左侧勾选框，隐藏时保留勾选。便捷条始终居中显示在输入框上方。点便捷条相机可预览已勾选的段落，未勾选时进入选段窗口，此时点 **返回** 会打开整楼预览。勾选框藏起来时也能用 **全选整楼**，橡皮擦可清空勾选。点 **重新选段** 会显示并保留勾选，生成预览后关闭窗口会清空并隐藏勾选框。

打开 **隐藏下方菜单便捷按钮** 可收起整条便捷条，仍可轻点正文选段。两个开关默认关闭，分别保存在当前浏览器。选段的排版宽度也会保存在当前浏览器，每次新截整楼从原宽开始。

| 选项 | 取值 | 默认 |
| --- | --- | --- |
| 格式 | JPEG / WebP / PNG | JPEG |
| 清晰度 | 1× / 1.5× / 2× / 3× | 2× |
| 质量 | 50–100（JPEG、WebP） | 90 |
| 底色 | 主题 / 壁纸 / 模版 | 主题 |
| 排版宽度 | 滑杆 / 手机（420 CSS 像素）/ 原宽 | 原宽 |
| 自动分图 | 开 / 关，每次截图可调 | 开 |
| 顶部书眉留白 | 开 / 关 | 开 |
| 名字打码 | 开 / 关 | 关 |

桌面端的「暮光画廊」左侧是可滚动的预览，右侧是导出参数。点 **保存图片** 下载，多张分图时还可 **打包 ZIP**。预览会显示图片尺寸和文件大小。

屏幕宽度不超过 768px 时，点 **功能和参数** 可展开底部抽屉，点 **收起** 或上方遮罩返回全画幅预览。单张点 **保存图片**。多张可点 **全部保存**，或点 **逐张存** 打开编号缩略图。默认全选，可以点 **全选**、**清空** 或逐张勾选。确认保存顺序后点 **按序保存**，按原图序号升序逐张发起下载，间隔 500 毫秒。浏览器可能会询问是否允许连续下载多个文件。iPhone 和 iPad 上保存时会打开系统分享菜单，可以一次把全部图片存进相册。

**模版** 内置 6 套底纸。正文和对话引号会换成适合底纸的颜色，自带底色的面板和代码块保留原来的颜色。

**顶部书眉留白** 在图片顶部留出一段空间，显示角色名，多张分图时还有页码。

**名字打码** 用固定宽度的色块盖住你当前的人设名，有 6 种样式。可以添加其他称呼，只对当前角色或对全部聊天生效。文件名里的名字也会去掉。

一楼长消息用 JPEG 2× 一般在 1 MB 左右，WebP 约一半，PNG 会大好几倍。

### 说明

- **壁纸** 会铺满整张图，连模糊效果一起。长消息会把壁纸放大铺满，看到的是壁纸的一部分，不是屏幕上那一屏的背景。旧版 Safari 画出来不带模糊。
- **选段或调整宽度** 会重新排版，复杂面板可能与原楼不同。要保留原样，选择 **整楼截图** 和 **原宽**。
- **自动分图** 以图片宽度的约 2.5 倍为目标高度，优先在段落间留白处分图，避开文字行。关闭后只在超过浏览器限制时分图。遇到无法安全分割的超大面板，会尝试降低倍率，仍放不下时会提示。
- **多张图片** 的文件名按阅读顺序编号（`角色名 #12-01.jpg`、`角色名 #12-02.jpg`……）。
- **打码后请先看一眼再分享。** 名字被加粗等格式拆开、画在图片里，或由卡的 CSS 显示时，可能打不到。
- **Safari 导不出 WebP**，会自动改用 PNG 或 JPEG，预览里有提示。
- 消息里引用的外站图片，如果对方网站不允许，截出来可能是空白。

界面语言跟着酒馆走：简体中文、繁体中文或英文。

---

Built on [snapdom](https://github.com/zumerlab/snapdom) (MIT). Maintainer notes: [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).
