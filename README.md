# Typecraft · 编程打字训练

Typecraft 是一款离线编程打字训练应用。代码以虚字显示，随输入逐字显色。光标、键盘和手指同步指向下一个字符。打错后先退格纠正，完成后可以抽出刚才的易错代码行再练一遍。

![Typecraft 工作台，代码下方显示对应键位与手指](docs/workbench.png)

## 启动

- **Windows 桌面版**　下载并双击 [Typecraft.exe](https://github.com/Bb-02/Programming_TypeTraining/raw/refs/heads/main/Typecraft.exe)。这是内嵌全部课程和界面的 x64 单文件程序，使用 .NET Framework 4.8 和 Microsoft Edge WebView2 运行时。首次启动会将资源解包到当前用户的本地应用目录。
- **浏览器版**　下载并解压整个仓库，用现代浏览器打开根目录的 [index.html](index.html)。让 HTML、脚本和样式保持在同一目录。这个入口同样可离线使用。

两个入口分别在本机保存成绩和未完成的练习。桌面版将 WebView2 配置与学习数据保存在 `%LOCALAPPDATA%\Typecraft\Profile`。再次打开会回到上次的课程，点击代码继续，离开窗口的时间不计入成绩。

## 学什么

学习路径有 **8 个单元、48 门课**。每门课都可以选择 C、C++、Python 或 Java。

| 单元 | 输入练习 |
| --- | --- |
| 键位与指法 | 从 F、J 基准键出发，将 `string` 拆为单键和字母对，再连打完整单词。练习另一只手配合 Shift、引号和括号。 |
| 基础语法 | 变量、整数运算、条件、循环和返回值。 |
| 字符串与数组 | 下标、遍历和字符串操作。 |
| 冒泡排序拆解 | 从相邻比较、交换和一趟扫描，练到完整排序。 |
| 常见算法 | 用短片段练习算法里的下标、边界、条件和更新。 |
| 中英混合输入 | 输入代码、切换系统输入法写中文注释、确认候选词，再切回英文半角。 |
| 变量与命名 | 区分局部下标与业务名称，写清计数和单位，练习布尔谓词、集合、函数名和重命名。 |
| 开发场景 | 校验、正常返回、失败处理、缺省配置、释放资源，再把几种操作组合起来。Java 练异常，C 练错误返回值。 |

课程库还有 **239 个语言词条练习**。选一个词，可以依次练拆字、连打和代码片段。例如 Java 的 `throw` 和 `throws` 分别有独立入口。词条会标明上下文关键字、软关键字、字面量、保留未用词等分类。

| 版本 | 词条数 |
| --- | ---: |
| C11 | 44 |
| C++17 | 86 |
| Java SE 17 | 70 |
| Python 3.12 | 39 |

## 一次练习怎么进行

1. 选择语言和课程，在编辑器中输入第一个字符开始计时。键盘以美式 QWERTY 布局示范指法。
2. 照着光标处的虚字跟打。已输入部分以语法颜色显示，当前目标遇到空格会显示 `·`，换行显示 `↵`。打错后按 Backspace 修正，行首按 Tab 可输入最多四个待练的缩进空格。
3. 中文拼音组词期间保留候选状态，确认上屏后计入输入。切换键使用系统输入法自己的设置。
4. 点击编辑器右上角展开图标进入专注视图，保留代码与指法图。Esc 退出专注，在常规编辑器中按 Esc 可暂停或继续。
5. 完成后查看 WPM、准确率、退格次数和易错字符。选择「复练易错片段」可回到含这些字符的原课代码行。

代码框顶栏可以选择 VS Code Dark+、IntelliJ IDEA Darcula、Monokai 或 GitHub Light 风格的配色。切换时保留当前输入，重新打开后沿用上次选择。

每 5 个保留在代码中的正确字符折算为 1 个标准词。准确率按全部输入统计。退格能修正代码，也会留下回退记录。完整成绩、关键字和复练记录均可在「训练记录」按语言查看。

## 构建和验证

网页直接运行源码。Windows 构建脚本使用系统 .NET Framework C# 编译器和固定版本的 Microsoft.Web.WebView2 SDK（1.0.1661.34）。已有对应的 Visual Studio SDK 或 NuGet 缓存时，可直接构建。也可以通过 `-WebView2Sdk` 指定已解包的 SDK 目录。SDK 声明随程序分发，见 [desktop/licenses](desktop/licenses)。

```powershell
.\build-desktop.ps1
node --test tests/engine.test.cjs tests/catalog.test.cjs
node tests/app-smoke.cjs
powershell.exe -NoProfile -STA -File .\desktop\verify-desktop.ps1
```

浏览器验收使用独立临时配置，以本地文件方式启动 Chrome 或 Edge，检查练习、纠错、选课、复练和重开后的记录。桌面验收启动真实的 WinForms 与 WebView2 窗口，检查打包后的内容能否加载。

课程设计的依据、同类产品的取舍，以及命名视频中可核实的片段，记录在[阶段评审](docs/design-review.md)中。
