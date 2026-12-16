<div align="center">

<img src="assets/mark.svg" width="72" alt="">

# Typecraft

**写代码，少按几次退格。**

免费的 Windows 离线打字练习软件。从找准 F 和 J，到一口气敲完一行代码。也可以用 30 秒，和上一次的自己比一场。

[**下载 Windows 安装版 · x64**](https://github.com/Bb-02/Programming_TypeTraining/releases/latest/download/Typecraft-Setup-x64.exe)　·　[免安装版](https://github.com/Bb-02/Programming_TypeTraining/releases/latest/download/Typecraft.exe)　·　[练习手册](docs/guide.md)　·　[反馈问题](https://github.com/Bb-02/Programming_TypeTraining/issues)　·　[参与开发](docs/development.md)

</div>

![跟打 std::sort 时，右手无名指移到 9，左手小指同时按住 Shift，准备输入左括号](docs/screenshots/cpp-sort.png)

你已经知道这道题怎么写了。可刚敲完 `std::sort`，手指就停在了左括号前。低头找键，抬头看屏幕，又发现刚才少打了一个冒号。

**Typecraft 就是从这些小停顿开始的。** 屏幕上的手影告诉你下一键用哪根手指。打完一轮，它还会帮你找出那些总要回头改的地方。

## 第一次打开，选一件想练的事

安装后从桌面打开 **Typecraft**，无需注册。课程、字体和音效都在程序里。选好主题后可以先翻目录，开始输入才计时。

| 你想练什么 | 从这里开始 |
| --- | --- |
| 还得低头找键 | **键盘基础 → F、J 与空格**。摸到两个凸点，跟着手影交替敲击。 |
| 刚学编程 | **编程练习 → 选语言 → 第 1 章**。从第一句输出开始，逐句复打，再连起来写。 |
| 刷题时总卡在同一行 | 在选课页按 <kbd>/</kbd>，搜 `sort`、`stack` 或你经常写错的语句。 |
| 想练日常输入 | **中文练习 / 英文练习**。从一张词表、一段对话或一篇故事开始。 |
| 想测测手速 | 点大厅下方的 **打字测速**，选中文或英文，试一局 30 秒。 |

![练习大厅里，四个课程入口下方是打字测速横幅](docs/screenshots/practice-hall.png)

## 把一行常写的代码练到顺手

想练排序，打开 C++ 的 `sort`，第一句就是这行。

```cpp
std::sort(scores.begin(), scores.end());
```

先把这行敲熟，再换成逆序迭代器 `rbegin()` 和 `rend()`。想知道代码放在哪里用，可以展开运行样例。练习时只需跟打眼前的语句。

| 语言 | 章节练习 | 你会敲到的代码 |
| --- | ---: | --- |
| C | 97 节 | 从 `printf` 到指针、链表和文件读写，最后给成绩单排序 |
| C++ | 109 节 | 从输入流到 STL、Lambda 和智能指针，最后做词频排行榜 |
| Java | 96 节 | 从控制台到集合、异常和 Stream，最后合并订单 |
| Python | 99 节 | 从列表到生成器、CSV 和 JSON，最后分析访问日志 |

四门语言共 **401 节代码练习**，另有 **239 个词条**可单练。只想分清 `throw` 和 `throws`？两个词各有一节。编辑器可切换 VS Code Dark+、IntelliJ IDEA Darcula、Monokai 和 GitHub Light 配色。

## 也有不写代码的日子

**26 节键盘基础**从双手定位练到日期、邮箱、文件名和版本号。每课两轮，第二轮会换一份材料。熟悉键位后，关掉手影试试。

| [跟着手影找键](docs/screenshots/home-row.png) | [跟着节奏打完《陋室铭》](docs/screenshots/chinese-classic.png) |
| :---: | :---: |
| ![左手中指移到 D 键](docs/screenshots/home-row.png) | ![中文输入法跟打古文](docs/screenshots/chinese-classic.png) |

中文和英文各有 **10 张词表、640 个词、8 组场景**。每课 64 个词，每行 8 个。中文可以从「起床、穿衣、刷牙」一路打到「关灯、躺下、睡觉」。英文从 *is*、*be* 这样的短词练起，再试试 *stopped* 和 *running* 里的双写字母。

想读点有情节的，可以从英文短篇 *The Spare Key* 开始，也可以看看《暂且收押》里的县太爷，胡子怎么就掉到了状纸上。

## 这次能追上 30 秒前的自己吗？

从大厅下方进入 **打字测速**。选中文或英文，时长有 15、30、60、120 秒。开始输入才计时，最后三秒会有轻声提醒，打开击键音就能听到。

**点「重打原题」，和自己赛一场。** 同一组词，同样的时间。上次第 10 秒卡住的那个词，这次一口气打完了？把鼠标移到曲线上，看看在哪一秒反超。想换一组词，按 <kbd>Enter</kbd> 就能再来一局。

起步快，最后十秒总慢下来？在「训练记录 → 打字测速」展开「查看分析」，对比前、中、后段的速度，挑出反复打错的词直接巩固。[查看测速分析示例](docs/screenshots/typing-test-analysis.png)

![英文 30 秒重打原题，实线为本局，虚线为原局。第 13 秒领先 10 WPM，最终从 43 提升到 50 WPM（演示数据）](docs/screenshots/typing-test-result.png)

## 今天比上次少改了几个字？

打开「训练记录 → 课程练习」，把这次的速度、准确率和退格次数，跟自己之前练同一课时比一比。某个键或单词在多次练习里反复出错、打得慢，点 **巩固** 就能回到含有它的原文片段。换到难章后速度下降，单凭这一点不会让你重练。

![训练记录示例，点击 counts 旁的巩固可以重新练习相关语句。图中使用演示数据](docs/screenshots/course-analysis.png)

练完一轮，手可以继续留在键盘上。按 <kbd>Enter</kbd> 接着练，<kbd>R</kbd> 再来一次，<kbd>F</kbd> 复练易错片段。练到一半按 <kbd>Alt</kbd> + <kbd>M</kbd> 可以换课。

<details>
<summary><b>还有个偶尔会开口的旁白</b></summary>

删掉一个错字，原地又敲错一遍。有时会听到一句 *“Well, that didn’t work.”*

下次一遍打对，他也会夸你。刷新同课个人纪录时，还有机会听到几声掌声。击键音和人声默认关闭，可以在「设置 → 声音」分别试听、调音量和选择人声频率。

</details>

## 下载与使用

- **[安装版](https://github.com/Bb-02/Programming_TypeTraining/releases/latest/download/Typecraft-Setup-x64.exe)** 会创建桌面和开始菜单快捷方式。想先试一试，也可以直接运行 **[免安装版](https://github.com/Bb-02/Programming_TypeTraining/releases/latest/download/Typecraft.exe)**。两种版本选一个即可。
- **系统要求**　64 位 Windows、.NET Framework 4.8 和 [Microsoft Edge WebView2 运行时](https://developer.microsoft.com/microsoft-edge/webview2/)。练代码无需安装编译器，程序不会执行你输入的代码。
- **进度留在这台电脑上。** 未完成的练习可从上次的位置继续。成绩、偏好和能力分析保存在本地，无需联网练习。
- **已有旧版？** 打开「设置 → 应用更新 → 检查更新」，查看改动后点「下载并更新」。练习中会等本轮结束再重启，原来的快捷方式可以继续使用。自动检查默认关闭。[查看设置页](docs/screenshots/app-settings.png)

## 一起改进 Typecraft

如果有一行代码你每次写都要退格，欢迎[把它告诉我们](https://github.com/Bb-02/Programming_TypeTraining/issues/new)。附上语言、想练的片段和容易卡住的地方就好。请先去掉私人信息和项目里的密钥。

设置页也可以直接提交 Issue。遇到更新问题，请附上原版本、Windows 版本和卡住的步骤。用得顺手的话，欢迎给仓库点个 **Star**，让更多刚学编程的人找到它。

[开发与构建](docs/development.md) · [课程与快捷键](docs/guide.md) · [设计记录](docs/design-review.md)

项目代码采用 [MIT 许可](LICENSE)。[字体](assets/fonts/README.md)、[录音](assets/audio/README.md)和 [WebView2](desktop/licenses/Microsoft.Web.WebView2-1.0.1661.34/) 的来源与许可分别列出。
