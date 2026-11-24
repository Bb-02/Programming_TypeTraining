# 编程打字训练的阶段评审

## 第一阶段 · 能否看懂下一键

在 C++ 首课输入 `std::str` 后，代码光标指向 `i`，下方键盘与右手中指同步亮起。换到 Java 的 `String`，首键同时提示左手无名指和右侧 Shift。熟悉课程后可以进入专注视图，留下编辑器、键盘与双手图。这个操作顺序参考了 TypingClub 的逐键指姿提示和 Monkeytype 的原位输入反馈。[TypingClub](https://www.typingclub.com/) · [Monkeytype 官方项目](https://github.com/monkeytypegame/monkeytype#about)

## 第二阶段 · 一次打错能练回什么

在 C++ 首课把目标 `s` 打成 `x`，退格纠正并完成全课。成绩页分别保留准确率、错误次数与退格次数。点击「复练易错片段」后，实际得到原课短行 `word += suffix;`，可以在 `suffix` 中重新练这个字母。复练最多选取本次三个易错目标。keybr 的逐键统计启发了选题方式，typing.io 的代码符号与退格练习启发了素材和指标的选择。[keybr 官方项目](https://github.com/aradzie/keybr.com#keybrcom-is-not-just-a-typing-test) · [typing.io](https://typing.io/)

## 第三阶段 · 从算法片段转入开发情境

「变量与命名」从短循环的 `i` 过渡到需要明确单位的变量。例如 Python 练习用 `timeout_ms - elapsed_ms` 求剩余毫秒数。「开发场景」让学员输入参数校验、正常计算和调用处处理失败的代码，最后组合接口检查上传文件。

参考视频由「今天晚放学」改编自 CodeAesthetic。核对依据是 B 站公开进度条预览画面里的中文字幕和示例代码，播放器公开字幕列表为空，本次未完整观看视频。可直接跳到以下片段核对。

- 缩写表把 `database → db` 列为常见用法，把 `address → add` 标为容易歧义。作者对一律禁用缩写持保留意见。[缩写与上下文，1 分 24 秒](https://www.bilibili.com/video/BV1mF411D7Qd/?t=84)
- 延时参数从 `delay` 改成 `delaySeconds`，随后展示可以表达时长的类型。[单位与类型，2 分 30 秒](https://www.bilibili.com/video/BV1mF411D7Qd/?t=150)
- 货车示例用 `Truck` 与 `TrailerTruck` 说明基类和具体子类的命名。随后的示例把 `Utils` 中的操作分回有明确职责的对象。[货车命名，4 分 12 秒](https://www.bilibili.com/video/BV1mF411D7Qd/?t=252) · [拆分 Utils，4 分 42 秒](https://www.bilibili.com/video/BV1mF411D7Qd/?t=282)

## 布局复测

使用本地 HTML 和断网的 Chromium，按 CSS 视口尺寸测量。首次检查时，1344 × 614 桌面窗口的键盘底边位于第 696 像素。收紧矮窗口布局后，同一处降到第 586 像素，五排键与双手都能看全。1258 × 566 的专注视图中，键盘底边降至第 504 像素。

390 × 844 手机视口按单列排列，教学指引和键盘可以向下滚动查看。切换专注视图后，编辑器、键盘、双手均在首屏，双手图底边位于第 803 像素。两种视图均无整页横向滚动。
