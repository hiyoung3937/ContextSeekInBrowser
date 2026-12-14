# ContextSeek Chrome 应用商店上架文案

## 基本信息

- 商品名称：ContextSeek
- 简短说明：选中文字后，通过右键菜单在你配置的网站中快速搜索。
- 主要语言：中文（简体）
- 建议类别：效率工具

## 详细说明

ContextSeek 让“选中文字再搜索”变得更直接。只需在网页中选中内容并点击右键，即可使用自己配置的网站开始搜索，无需反复复制、切换标签页和粘贴。

主要功能：

- 自定义搜索网站和搜索网址
- 使用 `{query}` 精确指定搜索词插入位置
- 单个网站时直接打开搜索结果
- 多个网站时显示清晰的选择页面
- 可选 iframe 或临时窗口截图预览，默认关闭
- 自动适配浅色和深色主题
- 导出与导入网站设置存档

ContextSeek 不提供固定的网站目录。你可以按照自己的工作、学习或研究习惯添加搜索引擎、文档站、知识库以及其他支持网址搜索的网站。

网址示例：

`https://www.google.com/search?q={query}`

`https://www.bing.com/search?q={query}`

隐私说明：网站配置保存在 Chrome 同步存储中。搜索内容仅在你主动点击右键搜索后写入所选网站的网址。可选的截图预览会在当前浏览器会话中缓存约 30 分钟，不会上传给 ContextSeek 开发者。

## 英文简短说明

Search selected text on your custom websites directly from the context menu.

## 英文详细说明

ContextSeek makes searching selected text faster. Select text on any webpage, open the context menu, and search with one or more websites that you configure—without repeatedly copying, switching tabs, and pasting.

Key features:

- Add your own search websites and URL templates
- Use `{query}` to control where selected text is inserted
- Open results directly when one website is configured
- Choose from a clean destination page when multiple websites are configured
- Optional iframe or temporary-window screenshot previews, disabled by default
- Automatic light and dark theme support
- Export and import your website settings

Your website settings are stored with Chrome storage. Selected text is added to a search URL only after you explicitly choose the ContextSeek context-menu command. Optional screenshot previews are cached only for the current browser session and are not uploaded to the ContextSeek developer.

## 图片上传顺序

1. `generated/screenshot-01-context-search.png`：选中文字并使用右键搜索
2. `generated/screenshot-02-custom-sites.png`：配置自定义搜索网站
3. `generated/screenshot-03-multi-site.png`：从多个搜索入口中选择
4. `generated/screenshot-04-preview-modes.png`：选择网址预览方式
5. `generated/screenshot-05-backup.png`：导出和导入设置存档

宣传图片：

- 必需小型宣传图：`generated/promo-small-440x280.png`
- 可选横幅宣传图：`generated/promo-marquee-1400x560.png`
- 商店图标：`generated/store-icon-128.png`（128×128，主体 96×96，四周透明边距 16 像素）

## 单一用途说明

ContextSeek 的单一用途是：让用户通过浏览器右键菜单，把当前选中的文字发送到用户自行配置的搜索网站进行查询。

## 权限用途说明

- `contextMenus`：在用户选中文字后显示 ContextSeek 搜索入口。
- `storage`：保存搜索网站、预览偏好和当前会话的截图缓存。
- `tabs`：打开搜索结果；用户启用截图预览时，创建临时标签页或窗口并获取可见页面截图。
- `favicon`：在多网站选择页显示目标网站图标。
- `scripting`：截图预览前隐藏滚动条，改善截图效果。
- `<all_urls>`：允许用户配置任意 HTTPS/HTTP 搜索网站，并在用户主动启用预览时读取或截图对应页面。

## 隐私实践表单建议

请按最终发布版本的真实行为填写。基于当前代码，可以使用以下表述：

- 开发者不会收集或接收个人数据。
- 用户选中的文字只在用户主动执行搜索时写入目标搜索网站的网址；目标网站会按照其自身隐私政策处理查询。
- 网站名称、网址模板和预览偏好保存在 Chrome 存储中。
- 截图预览只在本机当前浏览器会话中缓存约 30 分钟。
- 数据不会出售，也不会用于广告、信用评估或与扩展单一用途无关的目的。

如果商店表单把“发送到用户选择的第三方搜索网站”视为数据传输，请如实勾选与“网站内容”或“用户活动”最接近的类别，并说明该传输由用户主动触发、仅用于完成搜索。

## 发布前仍需填写

- 开发者/发布者名称
- 支持邮箱
- 官方网站 URL：可使用 `https://github.com/hiyoung3937/ContextSeekInBrowser`
- 支持页面 URL：可使用 `https://github.com/hiyoung3937/ContextSeekInBrowser/issues`
- 隐私政策公开 URL：提交本文件后，可使用 GitHub 上公开可访问的 `store-assets/privacy-policy.zh-CN.md` 页面
- 分发国家/地区
- 是否公开发布或先进行受信任测试
