# 角色反应与击键录音

桌面程序离线播放五条人声和一段短掌声。设置中的「长叹与简短肯定」使用 01、07；「含英文对白与掌声」也可播放下面的三句台词和结算掌声。三句台词由 Sadiquecat 在同一场录音中贴近麦克风录制。在完整模式下连续点「试听」，可以依次听到三句。

| 录音 | 触发场景 | 原录音与作者（CC0） |
| --- | --- | --- |
| [01 · 长叹](01-sigh.wav) | 打错并重复犯同样的错时的无词反应 | [Joseph Sardin · Sigh by the mouth](https://bigsoundbank.com/sigh-by-the-mouth-s1405.html) |
| [07 · 简短肯定](07-yes.wav) | 后来再次遇到同一个词，一次打对 | [Brandon Song · Voice Clip Pack，yes1.wav](https://opengameart.org/content/voice-clip-pack-male-adventurer-rpg) |
| [Interesting.](interesting.wav) | 同一个词下一次出现时，又在同一处敲错成同一个字符 | [Sadiquecat · Thinking](https://freesound.org/people/Sadiquecat/sounds/818212/) |
| [Well, that didn’t work.](didnt-work.wav) | 刚删掉一个错字，在同一处又敲回这个错字 | [Sadiquecat · Well that didnt work](https://freesound.org/people/Sadiquecat/sounds/818219/) |
| [That’s how it’s done.](well-done.wav) | 先前出错的词再次出现，这次一遍打完 | [Sadiquecat · Victory](https://freesound.org/people/Sadiquecat/sounds/818217/) |
| [稀落的掌声](applause.wav) | 刷新同课个人速度纪录，准确率至少 90% 且达到此前最快成绩的准确率 | [TurboFool · Light, slow uncomfortable clapping](https://freesound.org/people/TurboFool/sounds/561020/) |

## 触发与间隔

练习中的对白按当前轮次中实际逐键输入的英文词和代码标识符识别。同一机会只抽取一次，连续退格、单纯打得慢、输入法组词或一次提交多个字符均不会单独触发对白。短声可替代刚播过的同一台词。成绩页对照同一活动、课程、轮次、材料和计速单位的可比成绩，常规练习首次完成或追平纪录时使用普通收尾。掌声与同一轮最后一词的肯定共用一次播放机会。

| 档位 | 存储值 | 遇到相应情境时的播放概率 | 首次播完后的间隔 | 最长间隔 |
| --- | --- | ---: | ---: | ---: |
| 低 | `rare` | 22% | 135 秒 | 180 秒 |
| 中等 | `occasional` | 40% | 75 秒 | 120 秒 |
| 高 | `frequent` | 60% | 45 秒 | 90 秒 |

两种调侃在错字出现后留出 320 毫秒，再播放选中的录音。换课、暂停或结算会取消尚未开口的反应。间隔从上一条自动播放的录音结束时起算，每多播一次延长 15 秒，最多延长三次。退出练习或关闭人声会停止播放。手动试听独立于自动播放计数。

## 剪辑与响度

轻按机械键取自 bigmonmulgrew 的立体声录音，选取约 0.145–0.332 秒的一次按下和松开，转为单声道并做 68 Hz 高通。44.1 kHz 的 PCM 内置于 [键盘样本](../../src/audio/keyboard-sample.js)，练习与设置试听共用这个样本。掌声选用原录音约 0.910–2.067 秒的一小段。三句对白保留原有语速和语调，首尾做了短淡化。[机械键原录音（CC0）](https://freesound.org/people/bigmonmulgrew/sounds/378083/)

响度校准以中档连续三击为基准。按 44.1 kHz 渲染，在 0、130、310 毫秒处落键，经过 K 加权后比较最响的 400 毫秒和 100 毫秒窗口，并检查采样峰值。新对白在最长窗口内约比键盘低 2 dB，掌声低 3 dB。试听与自动播放共用素材增益。

人声实际播放时，键盘增益平滑降到当前档位的 0.63 倍（约 −4 dB），进场时间常数为 25 毫秒。播放结束或中断后按 90 毫秒时间常数恢复。掌声只用于独立收尾。
