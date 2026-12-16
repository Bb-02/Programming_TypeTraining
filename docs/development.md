# 开发与构建

[项目首页](../README.md) · [练习手册](guide.md) · [设计记录](design-review.md)

Typecraft 的 Windows 外壳用 C# 和 WinForms 编写。WebView2 加载随程序分发的静态界面。课程、输入判断、成绩和声音都在本地运行。

## 先跑起来

改界面或课程时，在仓库根目录用 Chrome 或 Edge 打开 [index.html](../index.html) 即可。无需安装 npm 包或启动服务。这个入口使用浏览器自己的存储，不能直接读取 Windows 版的成绩。窗口标题栏和应用更新只在桌面环境启用。

要验收桌面版，使用 64 位 Windows、.NET Framework 4.8 和 WebView2 Runtime。在仓库根目录打开 PowerShell。构建脚本会查找 NuGet 缓存和 Visual Studio 2022 中的 Microsoft.Web.WebView2 1.0.1661.34。

```powershell
.\build-desktop.ps1
```

找不到 SDK 时，下载并解包 [Microsoft.Web.WebView2 1.0.1661.34](https://www.nuget.org/packages/Microsoft.Web.WebView2/1.0.1661.34)，指定含有 `lib` 和 `runtimes` 的目录。

```powershell
.\build-desktop.ps1 -WebView2Sdk 'D:\SDK\Microsoft.Web.WebView2'
```

构建会替换根目录下的 `Typecraft.exe` 并重新生成 `desktop/release.json`。请先关闭正在使用这个文件的窗口。日常贡献只提交相关源码与测试即可。

## 去哪里改

| 目录 | 主要内容 |
| --- | --- |
| [src/app.js](../src/app.js) | 组装应用、页面切换、练习会话与成绩展示 |
| [src/content](../src/content/) | 键盘课程、章节组织和目录查询 |
| [src/content/programming](../src/content/programming/) | 四门语言的课程、逐句复打、开发场景与关键字 |
| [src/content/reading](../src/content/reading/) | 中英文词表、场景、文章、古文和原创小说 |
| [src/practice](../src/practice/) | 跟打引擎、活动适配、草稿、计分和薄弱点分析 |
| [src/ui](../src/ui/) | 大厅、选课、工作台、手影、结算、设置和桌面交互 |
| [src/styles](../src/styles/) | 基础样式、字体和各页面样式 |
| [src/audio](../src/audio/) · [assets](../assets/) | 击键和角色反馈逻辑、内嵌击键样本、录音、字库与图标 |
| [desktop](../desktop/) | Windows 窗口、资源解包、更新、发行信息和桌面验收 |
| [tests](../tests/) | Node.js 单元测试与离线界面测试 |

测速相关代码按职责分开。[词库](../src/content/reading/speed-words.js)提供材料，[计时与输入](../src/practice/speed-test.js)处理单局，[测速记录](../src/practice/speed-records.js)保存成绩并统计趋势。[测速页面](../src/ui/speed.js)和[结算与历史详情](../src/ui/speed-report.js)共用[测速样式](../src/styles/speed.css)。

### 新增一节课

1. 先找到相近的练习。编程课可参考 [C++ 章节](../src/content/programming/curriculum-cpp.js) 和 [逐句跟打](../src/content/programming/statement-drills.js)，阅读材料可参考 [中英文练习](../src/content/reading/articles.js)。
2. 为新内容分配唯一 ID。已发布的 ID 与本地成绩、草稿关联。调整旧材料时，在 [活动层](../src/practice/activities.js) 和 [编程适配器](../src/practice/programming-material.js) 检查旧版续练路径。
3. 新的脚本和样式在 [index.html](../index.html) 中声明，保留依赖顺序和离线相对路径。打包脚本从这里收集资源。新增字体或录音时，更新 [构建清单](../build-desktop.ps1) 和对应来源说明。
4. 检查输入、纠错、结算和中途退出再进入。课程数量有意变动时，一并核对首页介绍和测试中的统计值。

### 扩展练习类型

[跟打引擎](../src/practice/engine.js) 通过 `bind(field)` 绑定输入框，`start({ text })` 开始一段材料。进度快照、击键反馈与结算由 `onChange`、`onFeedback`、`onComplete` 分开处理。可复用[原文视图](../src/ui/editor-view.js)或提供独立画面。

[TypePracticeStore.create(activityId)](../src/practice/practice-store.js) 按活动划分记录空间。编程沿用早期键名，键盘和阅读使用各自的前缀。桌面版沿用同一个虚拟站点和 `%LOCALAPPDATA%\Typecraft\Profile` 目录，改动时注意升级兼容性。

## 验证

本次使用 Node.js 22 和 Windows PowerShell 5.1。下面的命令按顺序检查核心逻辑、跟打流程、大厅导航和已构建的 Windows 程序。

```powershell
node --test tests/*.test.cjs
node tests/app-smoke.cjs
node tests/hub-smoke.cjs
powershell.exe -NoProfile -STA -File .\desktop\verify-desktop.ps1
```

界面测试使用临时浏览器配置。桌面测试解包当前程序，在临时目录中验证本地资源、标题栏、更新校验和损坏元数据恢复。更新用例使用测试程序，不向用户的安装目录写入。系统输入法的候选框位置、真实音量和多屏缩放还需人工检查。

## 发布 Windows 更新

1. 同步修改 [程序集版本](../desktop/Program.cs) 和 [应用清单](../desktop/app.manifest)。在 [release-notes.txt](../desktop/release-notes.txt) 写给用户看的变化。
2. 重新构建并执行上述验收。确认 [release.json](../desktop/release.json) 的版本、字节数与 SHA-256 对应根目录中的程序。
3. 在同一个提交里发布源码、程序和发行信息。为该提交创建 `v主版本.次版本.修订号` 形式的标签，将分支和标签一起推送。
4. 从对应标签下载程序，再次核实散列值。已发布的标签保持不变。应用内更新通过标签读取 `desktop/release.json` 和 `Typecraft.exe`，推送正式标签后用户即可检测到新版。
5. 用 [NSIS 3](https://nsis.sourceforge.io/Download) 制作安装版。在仓库根目录运行 `./build-installer.ps1`，若编译器不在 PATH 中，加上 `-MakeNSIS 'C:\Program Files (x86)\NSIS\makensis.exe'`。脚本会检查程序集版本、大小及 SHA-256，再生成发行文件。
6. 在没有安装 Typecraft 的 Windows 测试账户中验证安装、快捷方式、重复安装和卸载。为同一标签创建 GitHub Release，上传 `dist` 中的 `Typecraft-Setup-x64.exe`、`Typecraft.exe` 和 `SHA256SUMS.txt`。保留这三个文件名，发布为最新正式版后，匿名下载两个程序并校验散列。README 的下载入口依赖这些名称。

[更新通道](../desktop/UpdateChannel.cs) 默认指向 Bb-02/Programming_TypeTraining。[设置页](../src/ui/settings.js)的仓库和反馈链接也使用这个地址。桌面版只允许用户主动打开仓库首页和新建 Issue 页面。独立发行的分支应同步调整仓库地址、存储位置和测试预期，避免与原版共用更新目录。

## 授权与素材

[项目许可](../LICENSE) · [录音来源、触发规则与响度](../assets/audio/README.md) · [字库授权与子集构建](../assets/fonts/README.md) · [WebView2 许可和声明](../desktop/licenses/Microsoft.Web.WebView2-1.0.1661.34/)
