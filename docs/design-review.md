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

## 第四阶段 · 让输入的位置稳定下来

用 C++ 首课做了一次对照。输入到 `hello` 的第二个 `l`，连续误敲 `xyz`，再逐字退格。旧版将错字插在目标前面，目标向右挪了约 29.1 个 CSS 像素。新版在独立浮层中显示同样的错误，原行、目标和后续字符的位置变化均为 0 像素。跟打的视线可以一直留在原来的字位。这一取舍参考了 Monkeytype 的原位输入反馈。[Monkeytype 官方项目](https://github.com/monkeytypegame/monkeytype#about)

光标的视觉移动与实际输入落点分别处理。同一行相邻按键采用 65 毫秒的短过渡，下一次按键可直接改变目的地。换行、大幅跳转、恢复草稿时立即定位，输入法始终跟着实际字位。这样既能看出短距离的方向，也能立即输入新行。VS Code 单独处理光标动画和周边可视行，Fluent 与 Carbon 的动效规范强调让反馈时长与任务、移动距离相称。[VS Code 编辑器选项](https://github.com/microsoft/vscode/blob/main/src/vs/editor/common/config/editorOptions.ts) · [Fluent 2 动效](https://fluent2.microsoft.design/motion) · [Carbon 动效](https://carbondesignsystem.com/elements/motion/overview/)

写算法时常常需要发现错误、退格、重敲，因此保留「退格纠错」作为默认值。针对初学指法，添加「原位重试」：例如本该输入 `t` 却敲了 `r`，可以放回正确的手指直接输入 `t`。下一个字位在正确输入后才开放，前一次错误留在成绩里。两种方式共用同一段代码和准确率口径，方便比较自己需要多少实际回退。[typing.io 对编程符号和退格的说明](https://typing.io/)

真实 Chromium 验收覆盖连续击键、反向退格、切行、手动暂停、切换纠错方式与减少动效，并通过浏览器输入法接口检查拼音预编辑、撤销和中文提交。该检查覆盖浏览器接收输入法事件的行为，第三方 Windows 输入法候选窗的外观取决于具体输入法。

## 第五阶段 · 字形、阅读顺序与输入焦点

在 Windows 上读取 Chromium 实际用于绘制每个字形的字体。旧版的标题使用微软雅黑，说明夹用 Segoe UI，等宽代码里的中文注释回退到新宋体。新版把 Noto Sans SC 与 JetBrains Mono 的可变字重子集随包提供，实测中文标题、说明和注释命中同一套黑体，拉丁代码和键帽命中同一套等宽字体。代码中关闭连字，两个等号仍然对应两个跟打位置。选用 JetBrains Mono 也考虑到了小写 l、大写 I、数字 1 的字形区分。[JetBrains Mono 字形说明](https://www.jetbrains.com/lp/mono/) · [固定字体来源与构建方式](../fonts/README.md)

工作台以课程内容为标题，速度、准确率、进度和用时放在同一行。普通窄屏先展示代码和双手，课程笔记随后出现。打开目录时，续练行显示先前所在的源码行；显式选择续练会把输入焦点交还编辑器。输入错误尚未删除时，同样可以回到原处按退格。空训练记录提供当前语言的练习入口，有成绩后再出现汇总和按日期排序的列表。

在本地文件入口读取各主题的前景与实际背景色，以相对亮度计算待输入虚字的对比度。默认主题活动行从上一版本的 4.61 提高到 5.62。下面的数值只描述虚字。回归测试对普通行与活动行分别要求至少 5∶1。[W3C 普通文字对比度及测量说明](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)

| 编辑器主题 | 普通行 | 活动行 |
| --- | ---: | ---: |
| VS Code Dark+ | 6.60∶1 | 5.62∶1 |
| IDEA Darcula | 6.00∶1 | 5.25∶1 |
| Monokai | 6.34∶1 | 5.24∶1 |
| GitHub Light | 5.89∶1 | 5.37∶1 |

实测覆盖 320 像素宽页面、390 × 844 窄屏、1344 × 614 矮窗口和高像素密度工作台。390 × 844 视口的常规模式可以完整看到键盘与双手。放大字号，输入多行 Java 异常练习至第 125 个字符时，编辑器横向滚动，整页仍保持 390 像素宽。模拟系统强制颜色后，错字目标有虚线边框，打对的字符用字重区分，目标手指与对侧 Shift 配有不同的标记。手机抽屉另测了 Tab 循环、Esc 关闭及焦点回到菜单按钮。
