# 离线字库

界面、中文注释与课程说明使用 Noto Sans SC。代码、键帽和等宽数字使用 JetBrains Mono。两个 WOFF2 文件随网页版和 Windows 版分发。按键按独立字符绘制，保留原本的字重变化。

两款字体均来自 [Google Fonts 的固定提交](https://github.com/google/fonts/tree/06bfe0d62a98375cb09c942fa18e68bd32cff057/ofl)，分别随附 [Noto Sans SC 许可](OFL-NotoSansSC.txt)与 [JetBrains Mono 许可](OFL-JetBrainsMono.txt)。

维护课程时，可使用 Python、FontTools 4.60.1 与 Brotli 1.1.0 更新字集。下载该提交中的 [Noto Sans SC 源字体](https://raw.githubusercontent.com/google/fonts/06bfe0d62a98375cb09c942fa18e68bd32cff057/ofl/notosanssc/NotoSansSC%5Bwght%5D.ttf) 和 [JetBrains Mono 源字体](https://raw.githubusercontent.com/google/fonts/06bfe0d62a98375cb09c942fa18e68bd32cff057/ofl/jetbrainsmono/JetBrainsMono%5Bwght%5D.ttf)，然后运行：

```sh
python assets/fonts/build-subsets.py path/to/noto.ttf path/to/jetbrains.ttf
```

脚本核对原文件 SHA-256 后，从应用和课程源码收集显示的字符，并保留基本 ASCII。输入字库以外的内容时，系统字体会补足字形。日常启动、测试与桌面打包均直接读取仓库中的字体文件。
