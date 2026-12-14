/* Offline curriculum. Each block couples the text being typed with its teaching note. */
(() => {
  "use strict";

  const languages = [
    { id: "cpp", label: "C++", extension: "cpp" },
    { id: "python", label: "Python", extension: "py" },
    { id: "java", label: "Java", extension: "java" },
    { id: "c", label: "C", extension: "c" }
  ];

  const variants = (cpp, c, python, java) => ({ cpp, c, python, java });
  const block = (title, body, cpp, c, python, java) => ({
    title, body, text: variants(cpp, c, python, java)
  });
  const common = (title, body, text) => block(title, body, text, text, text, text);
  const braces = (title, body, source, python) => block(title, body, source, source, python, source);
  const numbers = (title, body, values) => block(title, body,
    "int a[] = {" + values + "};", "int a[] = {" + values + "};",
    "a = [" + values + "]", "int[] a = {" + values + "};");
  const lesson = (id, title, description, ...blocks) => ({ id, title, description, blocks, kind: "code" });
  const keys = (id, title, description, blocks, reinforcement) => ({ id, title, description, blocks, reinforcement, kind: "keys" });
  const drillStage = (title, body, locating, consolidation) => ({ title, body, rounds: [locating, consolidation] });
  function scenario(id, title, description, opening, ...stages) {
    const rounds = opening.rounds.map(text => [common(opening.title, opening.body, text)]);
    return {...keys(id, title, description, ...rounds), stages};
  }

  const curriculum = [
    {
      id: "keyboard", title: "键位与指法", description: "从 F、J 的凸点起步，逐排熟悉字母、数字与标点，再把它们用在行程、文件名和日常留言里。",
      lessons: [
        keys("home-anchors", "F、J 与空格", "用两个食指找到凸点，再用拇指分开每组。",
          [
            common("找到两个凸点", "左食指放 F，右食指放 J。输入小写字母，每个空格敲一次空格键；换组时摸一摸两个凸点。", "f f j j fj fj jf jf fjf jfj")
          ],
          [
            common("看清哪只手重复", "把一组看完再起手。ff 或 jj 由同一根食指连敲，空格交给拇指。", "fj jff jfj ffj fjjf jffj")
          ]
        ),
        keys("home-left", "左手基准键", "把左手四指依次放在 A、S、D、F，分清相邻两指。",
          [
            common("从 F 找到 D", "左食指留在 F 的凸点旁，用中指按 D。", "fd fd df fdd"),
            common("向左找到 S 和 A", "S 用无名指，A 用小指。每次只抬需要的那根手指。", "fs sf fa af asdf"),
            common("试一个短词", "sad、fad 都以 ad 收尾，首字母由不同手指负责。", "sad fad add")
          ],
          [
            common("同一键或相邻键", "ss、dd 各用同一根手指连敲，换到 af 时再交给小指和食指。", "ss dd af sa df"),
            common("连成左手短词", "dad 里中指要回来，adds 中间的 d 要打两次。", "dad adds sass fad")
          ]
        ),
        keys("home-right", "右手基准键", "右手从 J 出发，向外找到 K、L 和英文分号。",
          [
            common("J 与 K", "右食指按 J，中指按 K。摸到凸点再开始下一组。", "jk kj jkk kjj"),
            common("L 与分号", "右无名指按 L，小指按英文分号。留意 l 和 ; 的先后。", "jl lj j; ;j l;"),
            common("四指依次落下", "每一组都以 J 起步，换一根手指收尾。", "jk jl j; jkl;")
          ],
          [
            common("从外侧回到 J", "小指、无名指和中指轮流起手，食指在最后接回 J。", ";lj lkj kjj"),
            common("连续再换指", "ll、kk 用同一根手指重复；行末用小指按分号。", "jll kkj lkl j;j;")
          ]
        ),
        keys("home-row", "基准键定位", "先找到 F 和 J 的凸点，让双手回到主键区。",
          [
            common("左手落位", "左手小指、无名指、中指、食指依次负责 A、S、D、F。每组结束让食指回到 F。", "asdf fdsa"),
            common("右手落位", "右手食指、中指、无名指、小指依次负责 J、K、L、分号。", "jkl; ;lkj"),
            common("交换左右手", "先敲左手键，再敲右手键。空格交给拇指，双手其余手指保持放松。", "fj dk sl a;")
          ],
          [
            common("隔位换手", "左手先打，再让右手接另一列的键。每组第二个键都在右手一侧。", "ak sl dj f;"),
            common("把基准键连成词", "flask 从左食指起步，交给右无名指打 l，然后回到左手输入 as。", "ask flask lad;")
          ]
        ),
        keys("home-center", "两根食指的内侧键", "左食指从 F 向内敲 G，右食指从 J 向内敲 H。",
          [
            common("同排伸指", "G 在 F 右边，H 在 J 左边。其余三指留在各自的基准键附近。", "fgf jhj fg jh"),
            common("向中央会合", "gh 由左食指交给右食指；在下一组里再换一次方向。", "gh hg fgh jhg"),
            common("熟悉常见词形", "flag 中的 g 在末尾，hash 则要用右食指敲两次 h。", "flag hash")
          ],
          [
            common("分辨内外两格", "gh 和 fj 都要交接双手，两组落点相距一格。", "gh fj hfj gjh"),
            common("在词尾回位", "dash 以右食指收尾，flags 在 g 后还要回左无名指敲 s。", "dash flags gag")
          ]
        ),
        keys("upper-ei", "上排 E 与 I", "两根中指从 D、K 向上一排，分别敲 E、I。",
          [
            common("中指上移后回位", "从 D 上探 E，从 K 上探 I。每敲完一个上排键，回到同一只手的基准键。", "ded kik de ki"),
            common("跨手接上第二键", "e 和 i 轮流出现时，一边抬指，另一边准备。", "ei ie die kid"),
            common("进入程序里的短词", "if 从右中指起手，else 中有两个 e。", "id if else")
          ],
          [
            common("在 E 和 I 间交换", "ei 中间不用停；遇到空格再把中指放回 D 和 K。", "eid iei die"),
            common("读完整个词再敲", "file 与 field 的开头都是 fi。看清 i 后是 l 还是 e，再继续输入。", "file field idle seek")
          ]
        ),
        keys("upper-ru", "上排 R 与 U", "左、右食指从 F、J 向上敲 R、U。",
          [
            common("对准上一排", "左食指往 R，右食指往 U，随后各自回到凸点。", "frf juj fr ju"),
            common("把两侧接起来", "ru 先左后右。读到 r 后就准备右手。", "ru ur fur rug"),
            common("写出熟悉的变量名", "user 以右食指起手，用左食指输入最后的 r。", "user rule")
          ],
          [
            common("遇到重复的 R", "rr 连敲时保持同一根食指，后面的 u 再交给右手。", "rru urr rude"),
            common("练出连贯的词形", "args 里的 r 和 g 都由左食指负责，留出移动时间。", "args rules sure")
          ]
        ),
        keys("upper-ty", "上排 T 与 Y", "沿两根食指的内侧斜上方找 T、Y。",
          [
            common("多伸一格", "从 F 找 T，从 J 找 Y。练完一组，用凸点确认双手位置。", "ftf jyj ft jy"),
            common("读到 Y 就换手", "ty 先左后右，try 中间的 r 仍由左食指负责。", "ty yt try yet"),
            common("连写代码中的词", "true 以左食指起步，yield 以右食指起步。", "true yield")
          ],
          [
            common("左右食指轮流起步", "开头的 y 和 t 使用不同的手指，留意下一组从哪边开始。", "yet sty tidy"),
            common("把新键放进短词", "retry 中 t 后还是左食指打 r，结尾交给右手的 y。", "retry style result")
          ]
        ),
        keys("upper-left", "上排左侧 Q 与 W", "用小指与无名指补齐上排左侧的两个键。",
          [
            common("从 A、S 向上探", "左小指从 A 到 Q，左无名指从 S 到 W。", "aqa sws aq sw"),
            common("换手输入 QU", "q 交给左小指，紧跟的 u 交给右食指。", "qu quit queue"),
            common("在循环中认出 W", "while 从 W 开始；write 的 w、r 都由左手完成。", "while write")
          ],
          [
            common("先找 Q 再写完整", "query 中 q 起手，随后右食指打 u，最后又要回到右食指打 y。", "quad query"),
            common("分清相邻的起手键", "wait 从无名指起步，quit 从小指起步。", "wait quit wire")
          ]
        ),
        keys("upper-right", "上排右侧 O 与 P", "从 L 和分号向上，用右无名指和小指敲 O、P。",
          [
            common("两个外侧手指", "L 向上是 O，分号向上是 P。保持右食指轻触 J 附近。", "lol ;p; op po"),
            common("处理重复的 O", "pool 与 loop 都有连续的 oo，用同一根无名指连敲。", "pop pool loop"),
            common("在短词中换手", "group 里的 o 与 p 之间要插入由右食指敲的 u。", "group port")
          ],
          [
            common("区分 O 开头和 P 开头", "读完一组再起手，第二组要从右小指开始。", "oil poll opal"),
            common("同一行练两个词尾", "props 以 ps 收尾；output 的两个 u 都由右食指打。", "props output")
          ]
        ),
        keys("upper-words", "上排与主键区交替", "把已学的两排组合为程序里的短词。",
          [
            common("用两只手读短词", "get 的 g 和 t 都由左食指负责；put 则从右侧开始。", "get put set"),
            common("延长一个词", "filter 在 l 后切回左手，request 从 r 过渡到 q。", "filter request"),
            common("连续写两组名称", "先看清每个词的开头和结尾，空格只敲一次。", "user role query")
          ],
          [
            common("找到下一个起手键", "先打 if 的 i，再以左中指的 e 开始 else。", "if else try"),
            common("把相同字母放进新顺序", "state 中的两个 t 由同一根食指敲；array 中的两个 r 连续出现。", "state array result")
          ]
        ),
        keys("lower-cv", "下排 C 与 V", "左中指从 D 够到 C，左食指从 F 够到 V。",
          [
            common("向下一排再回来", "敲 C 时左食指仍靠近 F；敲 V 时由食指向下移动。", "dcd fvf dc fv"),
            common("把新字母放到词首", "case 用中指起手，value 用食指起手。", "case value"),
            common("在词中伸指", "active 的 c 与 v 之间隔着两个字母，目光跟着代码往前走。", "active vector")
          ],
          [
            common("同手相邻两指", "cv 从中指交给食指；vc 则让食指先按。", "cv vc civic"),
            common("分辨常见词形", "slice 里只有一个 c，class 以两个 s 收尾。", "slice class service")
          ]
        ),
        keys("lower-zxb", "下排 Z、X 与 B", "用左小指找 Z，无名指找 X，食指向内够到 B。",
          [
            common("从左侧基准位下探", "从 A 到 Z，从 S 到 X；两次伸指都留在左手侧。", "aza sxs az sx"),
            common("让食指到 B", "B 比 V 更靠键盘中央。用左食指敲完，再把指尖带回 F。", "fbf vb box"),
            common("短词里找落点", "size 只敲一次 z；byte 以左食指的 b 起手。", "size byte exact")
          ],
          [
            common("区分 Z 与 X", "两键相邻，分别用小指和无名指，敲完回到 A、S。", "zx xz zero exit"),
            common("把 B 接到其他手指", "buffer 中的 ff 用左食指重复敲；box 末尾的 x 用无名指。", "buffer box bytes")
          ]
        ),
        keys("lower-nm", "下排 N 与 M", "右食指从 J 向下，分别练习靠中央的 N 和靠右的 M。",
          [
            common("辨认两个落点", "N 和 M 都由右食指负责。用每组之间的空格回到 J。", "jnj jmj nm mn"),
            common("同一指连续移动", "min 中 i 由中指敲，m 和 n 分别让食指换一个落点。", "min name main"),
            common("读出完整名称", "index 中的 n 用右食指，末尾的 x 要切回左无名指。", "index enum")
          ],
          [
            common("看清谁先谁后", "mn 与 nm 都由右食指完成。用凸点重新定位再写下组。", "mn nm man noun"),
            common("练习变量名称", "minimum 里右食指反复换位，让每个字母都有一次清楚的落键。", "minimum number map")
          ]
        ),
        keys("lower-punctuation", "下排逗号、句点和斜杠", "用右中指打逗号、无名指打句点、小指打正斜杠。",
          [
            common("从基准位找标点", "K、L、分号三键的下排依次是逗号、句点、斜杠。保持英文半角。", "k,k l.l ;/; ,./"),
            common("分隔与扩展名", "x 和 y 之间写一个逗号。点号后直接跟文件扩展名。", "x,y log.csv"),
            common("读一条简短路径", "目录名后用正斜杠，文件名后用点号。", "src/main.c")
          ],
          [
            common("同一行切换三个标点", "先用逗号分开两个名字，再在下个词中打出路径。", "a,b test/io"),
            common("换一种文件路径", "lib 后接斜杠，sort 和 py 之间用英文句点。", "lib/sort.py a.java")
          ]
        ),
        keys("number-left", "数字行 1 到 5", "左侧四根手指上探数字行，食指兼顾 4、5。",
          [
            common("先练 1、2、3", "左小指、无名指、中指依次上探，各自回到 A、S、D。", "a1a s2s d3d"),
            common("食指上探两个数字", "4、5 都归左食指。5 更靠内侧，敲完后回 F 定位。", "f4f f5f 45 54"),
            common("把数字接到名称后", "变量名后紧接数字，整组写完再输入空格。", "row1 row2 col3 id45")
          ],
          [
            common("变换数字顺序", "读完每组再落指，14 和 25 都从外侧指交给食指。", "14 25 31 453"),
            common("在新的名称里定位", "连续的两个数字也要分别敲下。", "step3 part24 id51")
          ]
        ),
        keys("number-right", "数字行 6 到 0", "右食指负责 6、7，随后用中指、无名指、小指完成 8、9、0。",
          [
            common("食指与中指", "右食指分别上探 6 和 7，右中指从 K 向上找 8。", "j6j j7j k8k"),
            common("靠右的 9 和 0", "从 L 用无名指敲 9，从分号用小指敲 0。", "l9l ;0; 90 67"),
            common("两边的数字连写", "按数字本身决定哪只手落下，短词后直接接数字。", "port80 id64 row19")
          ],
          [
            common("分散在两边的数字", "68 要从右食指交给中指，97 则由无名指起步。", "68 97 20 506"),
            common("用数字标记容量", "留意 buf16 中的 1 与 6 由不同的手负责。", "buf16 size90 page48")
          ]
        ),
        keys("shift-keys", "双手配合 Shift", "用一侧手指输入字母，另一侧小指按住 Shift。",
          [
            common("左侧字母大写", "S、T、F 都在键盘左侧。用右手小指按 Shift，在输入每个大写字母后松开。", "Ss Tt Ff"),
            common("右侧字母大写", "J、K、L 交给右手。用左手小指配合 Shift，然后回到基准键。", "Jj Kk Ll"),
            common("代码里的大小写", "在驼峰命名中只把需要区分单词的位置大写，注意 maxValue 中间的 V。", "String maxValue Node")
          ],
          [
            common("交替使用两侧 Shift", "A 用右小指按 Shift；K 用左小指按 Shift，打完大写马上松开。", "Aa Kk Ww Mm"),
            common("只在词边界大写", "rowCount 的 C 用右侧 Shift；isOpen 的 O 则用左侧 Shift。", "rowCount isOpen NodeId")
          ]
        ),
        keys("symbol-pairs", "括号与引号", "在英文半角状态下配对输入编程标点。",
          [
            common("三种括号", "按美式 QWERTY 布局，圆括号用 Shift 配合 9、0，花括号用 Shift 配合方括号键。", "() [] {}"),
            common("引号切换", "英文单引号和双引号共享一个键。使用双引号时，左手小指按 Shift。", "'a' \"a\""),
            common("包住表达式", "先敲开括号，写完索引或参数，再敲闭括号。注意嵌套时的闭合顺序。", "a[i] f(x) f(a[i])")
          ],
          [
            common("分清方括号和花括号", "索引不用 Shift。花括号要用左小指按 Shift，右小指依次打两个方括号键。", "v[j] {x} v[i]"),
            common("括号里放一个字符", "先打圆括号，再输入引号；参数结束时按相反的层次闭合。", "put(\"x\") get('y')")
          ]
        ),
        keys("operator-keys", "运算符连打", "练习竞赛代码里最容易漏掉一个字符的运算符。",
          [
            common("比较符号", "用相同节奏把两个字符敲完整。等号由右手小指负责。", "== != <= >="),
            common("更新变量", "先输入运算符再输入等号。运算符之间各有一个空格。", "+= -= *= /="),
            common("连成表达式", "先看清 <= 与 == 的区别。用拇指控制符号两侧的空格。", "i <= n   a != b   x == y")
          ],
          [
            common("比较和更新分开读", "== 用两个等号，!= 先敲感叹号再敲等号。每个比较符两边各留一个空格。", "a == b n != m"),
            common("交替写两种更新", "第一组增加 2，第二组减少 3。复合赋值的两个符号紧挨着。", "x += 2 y -= 3")
          ]
        ),
        keys("string-keys", "拆解 string", "把六个字母拆成动作组，再匀速连成一个词。",
          [
            common("逐键定位", "s 左无名指，t、r 左食指，i 右中指，n 右食指，g 左食指。字母之间的空格给双手留出定位时间。", "s t r i n g"),
            common("连接字母对", "st 由左手完成，ri 交接到右手，ng 再回到左手。每一对都尽量均匀。", "st ri ng"),
            common("连贯输入", "把前面三组连接起来。第二遍保持相同节奏，打完再看速度。", "string string")
          ],
          [
            common("练习交接处", "str 的三个字母都由左手开始处理；遇到 i 时让右中指接过去。", "str stri ing ring"),
            common("从短词扩展到完整词", "先写 ring，再写含同一结尾的 string。名字 strings 还需要左无名指收尾。", "ring string strings")
          ]
        ),
        scenario("mixed-tickets", "票面上的字母和编号", "把票面上的车次、站台和座位抄进一条行程记录。",
          drillStage("认车次", "车次开头是大写字母。敲完字母就松开 Shift，再打同组的数字。",
            "G12 D308 G17 D830", "G604 D913 G406 D319"),
          drillStage("对站台", "站台编号有时先写字母，有时先写数字。字母和数字之间紧挨着。",
            "Gate A3, Gate B12, Gate C7.", "Gate 2A, Gate 11B, Gate 3C."),
          drillStage("找座位", "Car 后面是车厢号，Seat 或 Seats 后面是带字母的座位号。遇到并排座位就用斜杠隔开。",
            "Car 04, Seat 12A. Car 08, Seat 6F.", "Seats 7C/7D (Car 11), Seat 15D (Car 02)."),
          drillStage("抄一张票", "把车次、上车口和座位放在一行。逗号后空一格再接下一项。",
            "Train G17, Gate B12, Car 04, Seat 12A.", "D319 (Gate 3C), Car 11, Seats 7C/7D.")
        ),
        scenario("mixed-schedule", "日期、时间与预约", "录入预约时间，把日期和地点连成一条日历提醒。",
          drillStage("录入时间", "冒号和分号共用一个键。左手按住 Shift，右小指敲分号键，松开 Shift 再输分钟。",
            "Mon 09:05 Tue 14:20 Fri 08:45", "Wed 07:50 Thu 16:05 Sat 10:30"),
          drillStage("录入日期", "连字符把年月日分成三组。月和日开头的零也要保留。",
            "2026-04-09 2026-10-16 2026-12-03", "2027-01-06 2027-08-12 2027-11-27"),
          drillStage("写下时间段", "两个时刻用连字符相连，每个时刻里又有一个冒号。",
            "Gym 08:30-09:15. Lab 14:00-15:00.", "Pool 07:45-08:30. Art 16:15-17:00."),
          drillStage("填好预约", "先认出日期、时刻和房间号这三项，再按显示的顺序输入。标点都用英文半角。",
            "Meet on 2026-04-09 at 09:05, Room 2B.", "Room 7C (2027-11-27), 10:30-11:15.")
        ),
        scenario("mixed-files", "文件名与版本号", "给照片和文档命名，再写出它们所在的文件夹。",
          drillStage("分隔名称", "下划线和连字符共用一个键。输入下划线时按住左 Shift，随后松开再输数字。",
            "Day_01 Day_02 Trip-03 Trip-04", "Day_12 Day_21 Walk-06 Walk-16"),
          drillStage("保留后缀", "文件名中间用下划线，后缀前用句点。文件名里没有空格。",
            "Lake_01.jpg Lake_02.jpg Map_3.pdf", "Park_07.jpg Park_08.jpg Route_2.pdf"),
          drillStage("区分版本", "在 v 后输入版本号，两个数字之间的句点与后缀前的句点都要敲。",
            "Plan_v1.0.txt Plan_v1.2.txt", "Notes_v2.1.txt Notes_v2.4.txt"),
          drillStage("找到文件", "从文件夹接着打斜杠和文件名。看清每段首字母的大小写。",
            "Trips/Day_01/Lake_02.jpg Docs/Plan_v1.2.txt", "Walks/2027-06/Park_08.jpg Docs/Day_12/Notes_v2.4.txt")
        ),
        scenario("mixed-contact", "邮箱与联系信息", "在一条简短的留言里准确写出收件人和邮箱。",
          drillStage("找到邮箱分隔符", "美式键盘上按住右 Shift，用左无名指敲 2 得到 @。输入域名时松开 Shift。",
            "amy@example.org li@example.org", "sam@example.org jo@example.org"),
          drillStage("名字带上编号", "名字里的句点和编号都在 @ 前。完整输入地址再按空格。",
            "amy.chen7@example.org li.wu2@example.org", "sam.li8@example.org jo.lin6@team.example.org"),
          drillStage("区分联系人", "姓名的首字母要大写。括号里的房间号和姓名之间有一个空格。",
            "Amy Chen (2B), Li Wu (5A).", "Sam Li (4D), Jo Lin (7C)."),
          drillStage("留下联系方式", "先读出姓名、邮箱和房间号各占哪一段。地址中的句点紧连前后字母。",
            "For Amy: amy.chen7@example.org, Room 2B.", "For Jo Lin (7C): jo.lin6@team.example.org.")
        ),
        scenario("mixed-handoff", "综合实战 · 活动交接", "把活动的时间、地点、资料和联系人连成一份交接便签。",
          drillStage("确认活动时间", "日期里的数字用连字符分开，时刻里的数字用冒号分开。打完一项再看下一项。",
            "Art Fair: 2026-05-16 at 09:00. Room 2B.", "Book Swap (5C), 2027-06-12, 14:30-16:00."),
          drillStage("核对领取信息", "看清每件物品的字母编号和数量。带连字符的编号中间没有空格。",
            "Box A-12 holds 8 pens. Box B-07 holds 3 maps.", "Boxes C-04/D-18: 6 books, 2 signs."),
          drillStage("交代文件位置", "文件夹的斜杠、文件名的下划线和版本号的句点要连续切换。",
            "Print Fair/Day_01/Map_v1.2.pdf (2 copies).", "Print Books/Day_02/List_v2.1.pdf (3 copies)."),
          drillStage("写下交接留言", "把时间和邮箱写进同一句留言。核对小时、分钟和收件人名字末尾的数字。",
            "At 16:45, send the count to amy7@example.org.", "By 16:15, email List_v2.1.pdf to jo6@example.org.")
        )
      ]
    },
    {
      id: "syntax", title: "基础语法", description: "把单个键位连接为变量、分支、循环和函数。",
      lessons: [
        lesson("variables", "变量与赋值", "给起点、步长和结果命名，用变量描述一次移动。",
          block("设定起点", "变量名 start 全部使用小写。赋值符号两侧各留一个空格。",
            "int start = 3;", "int start = 3;", "start = 3", "int start = 3;"),
          block("移动一步", "先保存步长 step，再相加得到 5。输入相似的 start 和 step 时看清末尾字母。",
            "int step = 2;\nint next = start + step;", "int step = 2;\nint next = start + step;", "step = 2\nnext_pos = start + step", "int step = 2;\nint next = start + step;")
        ),
        lesson("integer-math", "整数与取余", "用商和余数把 75 分钟拆成 1 小时 15 分钟。",
          block("记录时长", "数字键输入 75。hour 和 minute 对应小时和分钟。",
            "int total = 75;", "int total = 75;", "total = 75", "int total = 75;"),
          block("计算整小时", variants("两个 int 相除得到整数商。", "两个 int 相除得到整数商。", "Python 用双斜杠 // 对非负整数取整除结果。", "两个 int 相除得到整数商。"),
            "int hour = total / 60;", "int hour = total / 60;", "hour = total // 60", "int hour = total / 60;"),
          block("得到余数", "百分号表示取余。用右手 Shift 配合左手的 5 键输入 %。",
            "int minute = total % 60;", "int minute = total % 60;", "minute = total % 60", "int minute = total % 60;")
        ),
        lesson("if-else", "条件分支", "比较两个数，并把较大的数写入 best。",
          block("准备比较", "先放好两个参与比较的数字，再准备保存结果的变量。",
            "int a = 4, b = 7;\nint best;", "int a = 4, b = 7;\nint best;", "a, b = 4, 7", "int a = 4, b = 7;\nint best;"),
          block("命中条件", "从左向右读 a > b。分支体向内缩进四个空格。",
            "if (a > b) {\n    best = a;", "if (a > b) {\n    best = a;", "if a > b:\n    best = a", "if (a > b) {\n    best = a;"),
          block("处理另一支", "当 a 大于 b 的条件不成立，就选择 b。本例的 best 等于 7。",
            "} else {\n    best = b;\n}", "} else {\n    best = b;\n}", "else:\n    best = b", "} else {\n    best = b;\n}")
        ),
        lesson("for-count", "计数循环", "从 1 数到 5，把每次出现的数加进 total。",
          block("清零", "循环累加前给 total 一个确定的起点。",
            "int total = 0;", "int total = 0;", "total = 0", "int total = 0;"),
          block("确定范围", variants("循环头依次写初值、条件与更新。<= 让 5 也参与累加。", "循环头依次写初值、条件与更新。<= 让 5 也参与累加。", "range(1, 6) 包含 1 到 5，右端点 6 不参与。", "循环头依次写初值、条件与更新。<= 让 5 也参与累加。"),
            "for (int i = 1; i <= 5; i++) {", "for (int i = 1; i <= 5; i++) {", "for i in range(1, 6):", "for (int i = 1; i <= 5; i++) {"),
          block("累加当前值", "每一轮把 i 加进 total。五轮之后合计为 15。",
            "    total += i;\n}", "    total += i;\n}", "    total += i", "    total += i;\n}")
        ),
        lesson("while-digits", "条件循环", "反复去掉末位，数一数正整数 123 有几位。",
          block("设置变量", "n 保存尚未处理的数字。digits 从零开始计数。",
            "int n = 123, digits = 0;", "int n = 123, digits = 0;", "n, digits = 123, 0", "int n = 123, digits = 0;"),
          block("重复到零", "只要 n 大于零，就计入一位。while 的 w 由左手无名指输入。",
            "while (n > 0) {\n    digits++;", "while (n > 0) {\n    digits++;", "while n > 0:\n    digits += 1", "while (n > 0) {\n    digits++;"),
          block("缩小问题", "整除 10 依次得到 12、1、0，循环结束时 digits 为 3。",
            "    n /= 10;\n}", "    n /= 10;\n}", "    n //= 10", "    n /= 10;\n}")
        ),
        lesson("function-square", "参数与返回", "把平方计算写成可以重复调用的函数。",
          block("命名函数", "square 的开头是 s、q。参数 x 接收每次调用时传入的数。",
            "int square(int x) {", "int square(int x) {", "def square(x):", "static int square(int x) {"),
          block("返回乘积", "return 把计算结果交回调用者。输入 square(5) 时，这个函数返回 25。",
            "    return x * x;\n}", "    return x * x;\n}", "    return x * x", "    return x * x;\n}")
        )
      ]
    },
    {
      id: "sequences", title: "字符串与数组", description: "练习索引、切片和遍历，把边界写准确。",
      lessons: [
        lesson("string-basics", "字符串基础", "用字符串变量保存一段问候，再把它拼接并输出。跟随亮起的键位逐字输入。",
          block("声明字符串", variants(
            "std::string 是 C++ 标准库的字符串类型。s 用左手无名指，t、r 用左手食指，i 用右手中指，n 用右手食指，g 用左手食指。",
            "char word[32] 预留 32 个字节。双引号括起初始文本，末尾自动补上结束符。",
            "变量名 word 后面输入空格、等号、空格，再用一对英文双引号写下 hello。",
            "String 的首字母需要大写。右手小指按 Shift，左手无名指敲 S，松开 Shift 再继续。"),
          'std::string word = "hello";', 'char word[32] = "hello";', 'word = "hello"', 'String word = "hello";'),
          block("保存后半句", "引号内的前导空格也是字符串的一部分。用拇指输入空格，再继续敲 world。",
            'std::string suffix = " world";', 'char suffix[] = " world";', 'suffix = " world"', 'String suffix = " world";'),
          braces("加入中文注释", "用英文输入注释标记和空格，再切到中文输入“拼接字符串”。确认候选词后换行，回到英文输入。",
            "\n// 拼接字符串", "\n# 拼接字符串"),
          block("拼接字符串", variants("连续输入 + 和 =，把 suffix 加到 word 末尾。", "strcat 把 suffix 追加到 word。上面预留的数组容量足够容纳结果和结束符。",
            "输入 +=，让 word 保存拼接后的字符串。", "输入 +=，让 word 引用拼接后的字符串。"),
            "word += suffix;", "strcat(word, suffix);", "word += suffix", "word += suffix;"),
          block("输出问候", variants("两个小于号组成输出运算符。最后的反斜杠和字母 n 表示换行。本片段使用 <string> 和 <iostream>。",
            "puts 会在输出后换行。本片段用到 <string.h> 和 <stdio.h>。", "函数名 print 后紧跟圆括号。把 word 作为参数，输出 hello world。",
            "System 和 String 一样以大写字母开头。两个英文句点把调用连接起来。"),
            "std::cout << word << '\\n';", "puts(word);", "print(word)", "System.out.println(word);")
        ),
        lesson("array-index", "读取索引", "从一个三元素序列取出第一个和最后一个数。",
          numbers("建立序列", "三个元素按输入顺序排列，逗号后各留一个空格。", "8, 5, 3"),
          braces("读取两端", "索引从 0 开始。长度为 3 的序列，最后一个有效索引是 2。",
            "int first = a[0];\nint last = a[2];", "first = a[0]\nlast = a[2]")
        ),
        lesson("array-update", "原地更新", "用下标访问中间位置，让该元素增加 2。",
          numbers("初始化数据", "下标 1 对应第二个元素，当前值为 5。", "8, 5, 3"),
          braces("选择位置", "用变量 pos 保存下标。敲方括号时保持右手放松。", "int pos = 1;", "pos = 1"),
          braces("修改元素", "更新后元素从 5 变成 7。顺序输入右方括号、空格与复合赋值符号。",
            "a[pos] += 2;", "a[pos] += 2")
        ),
        lesson("array-sum", "遍历求和", "访问每一个元素，把 2、4、6、8 相加。",
          numbers("准备四个数", "确认所有元素都在同一组括号内，再换行。", "2, 4, 6, 8"),
          braces("设累加器", "从 total = 0 开始，避免把先前的值带入结果。", "int total = 0;", "total = 0"),
          block("遍历并相加", "每轮只累加一个元素，遍历完成时 total 等于 20。",
            "for (int value : a) {\n    total += value;\n}", "for (int i = 0; i < 4; i++) {\n    total += a[i];\n}",
            "for value in a:\n    total += value", "for (int value : a) {\n    total += value;\n}")
        ),
        lesson("word-length", "字符串长度", "对单词 code 求长度，再读取最后一个字符。",
          block("保存单词", "引号内是四个 ASCII 字母。",
            'std::string word = "code";', 'char word[] = "code";', 'word = "code"', 'String word = "code";'),
          block("取得长度", variants("size() 返回字符数量。使用 auto 让编译器推导返回类型。", "strlen 在首个结束符前停止，返回 size_t。使用 <string.h>。", "用 len(word) 返回字符串的字符数量。", "字符串调用 length()，记得输入圆括号。"),
            "auto n = word.size();", "size_t n = strlen(word);", "n = len(word)", "int n = word.length();"),
          block("定位末尾", "对于这个非空单词，长度减一得到最后一个字符的索引，取到字母 e。",
            "char last = word[n - 1];", "char last = word[n - 1];", "last = word[n - 1]", "char last = word.charAt(n - 1);")
        ),
        lesson("count-letter", "统计字符", "数一数 banana 里字母 a 出现了几次。",
          block("写下目标文本", "先建立字符串并把 hits 清零。这个例子遍历六个英文字母。",
            'std::string word = "banana";\nint hits = 0;', 'char word[] = "banana";\nint hits = 0;', 'word = "banana"\nhits = 0', 'String word = "banana";\nint hits = 0;'),
          block("逐字符检查", "比较时用两个等号，然后输入字母 a 两侧的英文引号。",
            "for (char ch : word) {\n    if (ch == 'a') {", "for (int i = 0; word[i] != '\\0'; i++) {\n    if (word[i] == 'a') {",
            'for ch in word:\n    if ch == "a":', "for (char ch : word.toCharArray()) {\n    if (ch == 'a') {"),
          braces("计入匹配", "条件命中一次就增加一。循环结束时 hits 为 3。", "        hits++;\n    }\n}", "        hits += 1")
        ),
        lesson("substring", "提取子串", "从 coding 的下标 1 开始保留三个字符，得到 odi。",
          block("给定原串", "从左到右数，下标 1、2、3 依次是 o、d、i。",
            'std::string word = "coding";', 'char word[] = "coding";', 'word = "coding"', 'String word = "coding";'),
          block("选择范围", variants("substr 的参数分别是起点和长度。第二个参数 3 表示复制三个字符。",
            "把容量为 4 的目标数组清零，再从 word + 1 复制三个字节。末字节仍为结束符。使用 <string.h>。",
            "切片采用左闭右开区间。1:4 保留下标 1、2、3。", "substring 的两个参数是起点和排除的终点。substring(1, 4) 保留下标 1、2、3。"),
            "auto part = word.substr(1, 3);", "char part[4] = {0};\nmemcpy(part, word + 1, 3);", "part = word[1:4]", "String part = word.substring(1, 4);")
        )
      ]
    },
    {
      id: "bubble", title: "冒泡排序拆解", description: "从一对相邻元素开始，一步步写出完整的冒泡排序。",
      lessons: [
        lesson("bubble-neighbors", "定位相邻元素", "给定数组和下标 j，找到需要比较的一对数字。",
          numbers("准备无序数据", "从四个小整数开始。冒泡排序每次只检查相邻的两个位置。", "5, 2, 4, 1"),
          braces("定位左边", "从下标 0 开始。left 暂存值 5。", "int j = 0;\nint left = a[j];", "j = 0\nleft = a[j]"),
          braces("定位右边", "右邻居的下标是 j + 1，取出的值为 2。注意加号在方括号内。", "int right = a[j + 1];", "right = a[j + 1]")
        ),
        lesson("bubble-compare", "判断逆序", "升序排列时，左边比右边大就需要交换。",
          numbers("准备一个逆序对", "这两个元素为 5 和 2，左边更大。", "5, 2"),
          braces("指定比较起点", "这次只比较下标 0 和下标 1。", "int j = 0;", "j = 0"),
          block("检查方向", "把 a[j] 写在大于号左边，两边相等时无需交换。C 的整型比较结果为 0 或 1。",
            "bool reversed = a[j] > a[j + 1];", "int reversed = a[j] > a[j + 1];", "reversed_pair = a[j] > a[j + 1]", "boolean reversed = a[j] > a[j + 1];")
        ),
        lesson("bubble-swap", "三步交换", "先暂存左值，再向左移动右值，最后把暂存值放回右边。",
          numbers("准备两个位置", "接下来把 5 和 2 的位置交换。", "5, 2"),
          braces("保留左值", "temp 暂存左值 5。这个副本让下一次赋值可以覆盖原位置。", "int temp = a[0];", "temp = a[0]"),
          braces("移入右值", "把右值 2 放到左边。此时两个位置暂时都是 2。", "a[0] = a[1];", "a[0] = a[1]"),
          braces("放回暂存值", "将 temp 中的 5 放入右边，交换后的顺序为 2、5。", "a[1] = temp;", "a[1] = temp")
        ),
        lesson("bubble-pass", "完成一趟冒泡", "让下标向右移动，反复比较相邻数字，把最大值送到末尾。",
          numbers("准备一趟扫描", "四个元素需要比较三对相邻位置。", "5, 2, 4, 1"),
          braces("控制右边界", "j 的取值依次为 0、1、2。这保证右邻居 j + 1 最大为 3。",
            "for (int j = 0; j < 3; j++) {", "for j in range(3):"),
          braces("选中逆序对", "只有左值大于右值时才执行下一组交换语句。",
            "    if (a[j] > a[j + 1]) {", "    if a[j] > a[j + 1]:"),
          block("移动最大值", "本趟结束后，数组依次为 2、4、1、5，最大值 5 已到达末尾。",
            "        std::swap(a[j], a[j + 1]);\n    }\n}", "        int t = a[j];\n        a[j] = a[j + 1];\n        a[j + 1] = t;\n    }\n}",
            "        a[j], a[j + 1] = a[j + 1], a[j]", "        int t = a[j];\n        a[j] = a[j + 1];\n        a[j + 1] = t;\n    }\n}")
        ),
        lesson("bubble-bound", "缩小循环边界", "模拟各趟的比较次数，练习两个循环的起点与终点。",
          braces("设置计数器", "四个元素最多需要三趟。从零记录比较次数。",
            "int n = 4, checks = 0;", "n, checks = 4, 0"),
          braces("逐趟缩短", "end 依次取 3、2、1，每轮结束位置左移一格。",
            "for (int end = n - 1; end > 0; end--) {", "for end in range(n - 1, 0, -1):"),
          braces("统计比较", "每趟让 j 从 0 走到 end - 1。三趟一共进行 3 + 2 + 1 次比较。",
            "    for (int j = 0; j < end; j++) {\n        checks++;\n    }\n}", "    for j in range(end):\n        checks += 1")
        ),
        lesson("bubble-sort", "冒泡排序语句连打", "交替练习排序中常用的语句。",
          numbers("写入输入", "目标是把这四个元素排成 1、2、4、5。", "5, 2, 4, 1"),
          block("安排排序轮次", "end 标出当前待排区间的最后一个位置。每趟完成后，下次少检查一个元素。",
            "for (int end = 3; end > 0; end--) {", "for (int end = 3; end > 0; end--) {", "for end in range(len(a) - 1, 0, -1):", "for (int end = a.length - 1; end > 0; end--) {"),
          braces("访问相邻元素", "第二层循环让 j 小于 end，使 j + 1 始终有效。比较左值是否更大。",
            "    for (int j = 0; j < end; j++) {\n        if (a[j] > a[j + 1]) {", "    for j in range(end):\n        if a[j] > a[j + 1]:"),
          block("交换并结束本轮", "交换把较大值向右推一格。写完循环后，在脑中过一遍三趟的结果。",
            "            std::swap(a[j], a[j + 1]);\n        }\n    }\n}", "            int t = a[j];\n            a[j] = a[j + 1];\n            a[j + 1] = t;\n        }\n    }\n}",
            "            a[j], a[j + 1] = a[j + 1], a[j]", "            int t = a[j];\n            a[j] = a[j + 1];\n            a[j + 1] = t;\n        }\n    }\n}")
        )
      ]
    },
    {
      id: "algorithms", title: "常见算法", description: "用查找、前缀和、双指针和排序练习更长的代码段。",
      lessons: [
        lesson("linear-search", "顺序查找", "在三个元素中寻找目标，把首次匹配的位置记下来。",
          numbers("给出数据", "从左到右搜索数值 7，数组中有两次匹配。", "2, 7, 7"),
          braces("记录初始状态", "先用 -1 表示尚未找到。只有匹配时才覆盖 pos。",
            "int pos = -1;", "pos = -1"),
          braces("扫描到首次匹配", "找到目标时把下标赋给 pos，随后 break 退出循环。本例得到 1。",
            "for (int i = 0; i < 3; i++) {\n    if (a[i] == 7) {\n        pos = i;\n        break;\n    }\n}",
            "for i in range(len(a)):\n    if a[i] == 7:\n        pos = i\n        break")
        ),
        lesson("prefix-sum", "前缀和", "用前缀和一次计算连续区间的总和。",
          numbers("给出原序列", "三个数的所有前缀和（含空前缀）将是 0、3、4、8。", "3, 1, 4"),
          block("预留首项", "比原数组多留一个位置。p[0] 为零，表示尚未加入任何元素。",
            "int p[4] = {0};", "int p[4] = {0};", "p = [0] * 4", "int[] p = new int[4];"),
          braces("递推前缀", "p[i + 1] 比 p[i] 多包含原数组的第 i 项。",
            "for (int i = 0; i < 3; i++) {\n    p[i + 1] = p[i] + a[i];\n}", "for i in range(3):\n    p[i + 1] = p[i] + a[i]"),
          braces("查询区间", "区间 [1, 3) 的和为 p[3] - p[1]，也就是 1 + 4。",
            "int sum = p[3] - p[1];", "total = p[3] - p[1]")
        ),
        lesson("two-pointers", "双指针反转", "从两端向中间移动，交换数组的首尾元素。",
          numbers("准备序列", "练习把四个数的顺序反过来。", "1, 2, 3, 4"),
          braces("设置双指针", "left 指向开头，right 指向末尾。当两个下标相遇或交错时结束。",
            "int left = 0, right = 3;\nwhile (left < right) {", "left, right = 0, len(a) - 1\nwhile left < right:"),
          block("交换两端", "将当前两端的值放到彼此的位置。",
            "    std::swap(a[left], a[right]);", "    int t = a[left];\n    a[left] = a[right];\n    a[right] = t;",
            "    a[left], a[right] = a[right], a[left]", "    int t = a[left];\n    a[left] = a[right];\n    a[right] = t;"),
          braces("向内收缩", "左端右移，右端左移。最终数组为 4、3、2、1。",
            "    left++;\n    right--;\n}", "    left += 1\n    right -= 1")
        ),
        lesson("lower-bound", "二分查找边界", "在有序数组中寻找第一个大于或等于 4 的位置。",
          numbers("使用有序输入", "数组已按升序排列。目标是找到两个 4 中靠左的那个。", "1, 4, 4, 9"),
          braces("初始化半开区间", "lo 可取，hi 不可取。初始 hi 等于数组长度 4。",
            "int lo = 0, hi = 4;\nwhile (lo < hi) {", "lo, hi = 0, len(a)\nwhile lo < hi:"),
          braces("分割搜索区间", "先算差再加到 lo 上。若中点值小于 4，连同中点一起排除。",
            "    int mid = lo + (hi - lo) / 2;\n    if (a[mid] < 4) {\n        lo = mid + 1;",
            "    mid = lo + (hi - lo) // 2\n    if a[mid] < 4:\n        lo = mid + 1"),
          braces("保留左端候选", "其余情况把 hi 移到 mid。循环退出时 lo 为 1。",
            "    } else {\n        hi = mid;\n    }\n}", "    else:\n        hi = mid")
        ),
        lesson("euclid", "辗转相除", "用欧几里得算法求 48 与 18 的最大公约数。",
          braces("写入初值", "用 a、b 保存两个正整数。循环一直进行到余数变为零。",
            "int a = 48, b = 18;\nwhile (b != 0) {", "a, b = 48, 18\nwhile b != 0:"),
          braces("计算余数", "百分号取余。第一轮 48 除以 18 的余数是 12。",
            "    int r = a % b;", "    r = a % b"),
          braces("滚动替换", "依次把旧 b 和余数放回 a、b。各轮结束时的 b 为 12、6、0，最终 a 为 6。",
            "    a = b;\n    b = r;\n}", "    a = b\n    b = r")
        ),
        lesson("insertion-sort", "插入排序", "从第二项开始，每次把当前值插入有序前缀。",
          numbers("准备输入", "首个元素本身已经有序，从下标 1 开始处理。", "4, 3, 1"),
          braces("暂存待插入值", "value 在移动其余元素时保留原来的值。j 是可以写入的位置。",
            "for (int i = 1; i < 3; i++) {\n    int value = a[i], j = i;", "for i in range(1, len(a)):\n    value, j = a[i], i"),
          braces("向右移动较大项", "先检查 j 大于零，再读取 a[j - 1]。每次右移都会空出一个新位置。",
            "    while (j > 0 && a[j - 1] > value) {\n        a[j] = a[j - 1];\n        j--;\n    }",
            "    while j > 0 and a[j - 1] > value:\n        a[j] = a[j - 1]\n        j -= 1"),
          braces("填入空位", "把 value 写到最终位置。循环全部完成后得到 1、3、4。", "    a[j] = value;\n}", "    a[j] = value")
        )
      ]
    },
    {
      id: "comments", title: "中英混合输入", description: "交替输入语法、中文注释与算法说明，练习切换后的第一键。",
      lessons: [
        lesson("comment-switch", "第一次切换输入法", "从英文注释符切到中文，提交候选词后回到代码。",
          braces("输入中文注释", "用英文状态敲注释符和空格。用当前输入法的中英切换键，输入“记录总数”并确认候选词。",
            "// 记录总数", "# 记录总数"),
          braces("回到英文", "换行后切回英文半角，观察第一个字母是否直接上屏。",
            "int total = 0;", "total = 0")
        ),
        lesson("inline-comment", "行末注释", "在一行内先写变量，再切换到中文输入补充说明。",
          braces("在行尾说明含义", "先完整输入赋值语句，空一格再写注释。只在中文内容开始时切换输入状态。",
            "int left = 0; // 左端点", "left = 0  # 左端点"),
          braces("重复切换", "新行回到英文，完成 right 的赋值后，再输入“右端点”。",
            "int right = 8; // 右端点", "right = 8  # 右端点")
        ),
        lesson("halfwidth", "全角与半角", "区分注释里的中文标点与表达式里的英文标点。",
          braces("写中文标点", "“先取余数，再继续。”中间是中文逗号，结尾是中文句号。",
            "// 先取余数，再继续。", "# 先取余数，再继续。"),
          braces("写英文符号", "切回英文半角，再输入等号与百分号。这条语句计算出的 rest 为 2。",
            "int rest = 17 % 5;", "rest = 17 % 5")
        ),
        lesson("mixed-identifier", "注释中的变量名", "在同一行中文说明中插入英文变量名，再继续写代码。",
          braces("插入英文标识符", "依次输入中文“让”、英文 i、中文“指向末尾”。i 两侧各有一个半角空格。",
            "// 让 i 指向末尾", "# 让 i 指向末尾"),
          braces("落实下标", "已知长度为 5，最后一个有效下标是 4。完成中文候选词后切回英文。",
            "int n = 5;\nint i = n - 1;", "n = 5\ni = n - 1"),
          braces("标记移动方向", "用一行注释交代意图，再让 i 左移一个位置。",
            "// 向左移动\ni--;", "# 向左移动\ni -= 1")
        ),
        lesson("comment-loop", "为循环写注释", "用两段注释解释初值与循环范围。",
          braces("说明初值", "中文说明后切回英文，给累加器设置初值。",
            "// 从零开始累加\nint sum = 0;", "# 从零开始累加\ntotal = 0"),
          braces("中文夹带数字", "“累加”后是半角空格、1、空格、“到”、空格、3。分组看清再敲。",
            "// 累加 1 到 3", "# 累加 1 到 3"),
          braces("写出循环", "按代码缩进完成循环，得到累计值 6。",
            "for (int i = 1; i <= 3; i++) {\n    sum += i;\n}", "for i in range(1, 4):\n    total += i")
        ),
        lesson("annotated-bubble", "带注释的冒泡排序", "在完整排序中自然切换中英文，说明每趟循环和交换的作用。",
          numbers("给出输入", "本例对三个整数排序。", "3, 1, 2"),
          braces("标出外层任务", "用中文解释“每趟确定一个最大值”，再切回英文输入循环头。",
            "// 每趟确定一个最大值\nfor (int end = 2; end > 0; end--) {", "# 每趟确定一个最大值\nfor end in range(2, 0, -1):"),
          braces("进入内层", "在缩进之后写下“交换逆序对”。注释的缩进和下一行的条件保持一致。",
            "    for (int j = 0; j < end; j++) {\n        // 交换逆序对\n        if (a[j] > a[j + 1]) {",
            "    for j in range(end):\n        # 交换逆序对\n        if a[j] > a[j + 1]:"),
          block("完成交换", "输入交换语句，最后核对所有下标和缩进。排序结果为 1、2、3。",
            "            std::swap(a[j], a[j + 1]);\n        }\n    }\n}", "            int t = a[j];\n            a[j] = a[j + 1];\n            a[j + 1] = t;\n        }\n    }\n}",
            "            a[j], a[j + 1] = a[j + 1], a[j]", "            int t = a[j];\n            a[j] = a[j + 1];\n            a[j + 1] = t;\n        }\n    }\n}")
        )
      ]
    }
  ];

  // Each row teaches one motion, with separate material for the locating and
  // consolidation rounds. The opening stage comes from the original lesson.
  const drillStages = {
    "home-anchors": [
      drillStage("辨认连续的同一键", "先看一组里有几个相同的字母。ff 由左食指连敲两次，jj 由右食指连敲两次。", "ff jj ffj jjf jff fjj ff jj", "jj ff jffj fjjf jjf fff jjj"),
      drillStage("听节奏换手", "从每组首字母认出起手的食指。左右交替时让下一根食指提前靠近自己的凸点。", "fjf jfj fjfj jfjf ffjj jjff", "jfjf fjfj jffj fjjf jfj fjf"),
      drillStage("把一组连起来", "先读完整组，再一口气打完。组内不加空格，遇到间隔再让拇指落下。", "fjff jfjf jjfj ffjf fjjff jffjj", "jffjf fjfjj ffjfj jjfjf fjjf jffj")
    ],
    "home-left": [
      drillStage("由内向外再回来", "F 到 D、S、A 依次换食指、中指、无名指、小指。顺序反过来时也用同一组手指。", "fds dsa asd sdf fdsa asdf", "afd dfs saf fsa asdf fdsa"),
      drillStage("分辨叠字母", "先看清重复的是 d、s 还是 f，同一根手指轻敲两次，再交给下一根。", "add sass fads dads fadd sass", "adds sass dada fads dads adds"),
      drillStage("用左手读短词", "把起手指留给不同的首字母。每个词只在末尾空一格。", "sad fad dad ads fads sass adds", "dad fad as sad ads adds fads")
    ],
    "home-right": [
      drillStage("小指接住分号", "从不同的手指移交给右小指，再由食指回到 J。分号是一个独立按键。", "j; k; l; ;j ;k ;l jk; kl;", ";k ;l ;j k; l; j; lk; kj;"),
      drillStage("读准重复键", "kk 和 ll 分别由中指和无名指连敲。J 和分号出现时再换指。", "jkk jll kkj llj kll; jkk;", "llk kkl jkk; llj; kjj lkk"),
      drillStage("让四指轮流起手", "有些组由外侧的小指起手。先读首键再打整组，空格交给拇指。", "jkl; ;lkj lk;j kjl; ;jkl lkj;", "kl;j ;jlk lj;k j;lk ;klj kjl;")
    ],
    "home-row": [
      drillStage("成对交换左右手", "先左后右，再试先右后左。两个指尖可以在空格前后分别预备。", "fj jf dk kd sl ls a; ;a", "f; ;f aj ja sk ks dl ld"),
      drillStage("在四个键间交接", "读出每组里由哪只手开始。右边碰到分号时用小指。", "fjdk skla jadf f;da skdj", "alks jfds kafka sljd dak;"),
      drillStage("从两键连成词", "保持单词内部的节奏；末尾有分号就先敲分号再空格。", "ask lad flask; fall salad; all", "flask; add; falls sad; salad lad;")
    ],
    "home-center": [
      drillStage("伸向中央再回位", "G 和 F 共用左食指，H 和 J 共用右食指。打完内侧键再寻找凸点。", "fgf ghg jhj hgh fgg jhh", "gfg hjh ghg hgh ggff hhjj"),
      drillStage("食指接力", "gh 与 hg 把动作交给另一只手。重复同一个字母则保持同一根食指。", "fgh jhg ghfj hgjf fggh jhhg", "ghhg hggf hjfg jghf ghjh fghg"),
      drillStage("在名称里找到内侧键", "读到 g 就让左食指向内，读到 h 就让右食指向内。", "flag hash glass half shag flash", "dash flags shall ash gash flash")
    ],
    "upper-ei": [
      drillStage("分别找 E 和 I", "左中指从 D 向上找 E，右中指从 K 向上找 I。先短距离往返。", "ded ede kik iki de ik ed ki", "ede iki dee kii ed ik de ki"),
      drillStage("在上下两排间交替", "读到 e、i 后看紧跟的是上排还是主键区，再换回相应的手指。", "id if die lid fed hid isle", "ie ei kid gel side life hide"),
      drillStage("把新键带入完整单词", "注意词中两个中指何时交接。读通一组后再按空格。", "seed idle field file else glide", "seek slide filed ideal shelf idea")
    ],
    "upper-ru": [
      drillStage("两根食指向上探", "从 F 敲 R，从 J 敲 U。注意同一只手返回基准位的动作。", "frf juj rfr uju fr ju ru ur", "rfr uju frr juu ur ru rf uj"),
      drillStage("由一侧起手", "先读第一个字母，再跟着词形换手；遇到 rr 或 ss 时只需要同指连敲。", "rug fur sure rush user rules", "rude urge rural users glass"),
      drillStage("看清词根与词尾", "逐个输入短名称，保留复数末尾的 s。遇到 r 或 u 时找准上一排。", "user users rule rules flag flags", "gear gears field fields user rule")
    ],
    "upper-ty": [
      drillStage("斜向伸指再返回", "T 和 Y 靠中央。左食指和右食指分别从自己的凸点上探。", "ftf jyj tft yjy ty yt fty jyt", "tft yjy fft jjy yt ty yft tjy"),
      drillStage("区分相邻的上排键", "t 和 r 都交给左食指，y 和 u 都交给右食指，换键时先看方向。", "try yet stay tray tidy rusty", "yet try duty trust stray tidy"),
      drillStage("在词尾换手", "先读完词尾，再处理 t 或 y。词与词之间让拇指打空格。", "test tests style retry yield true", "retry result state trusty styles")
    ],
    "upper-left": [
      drillStage("从主排找到 Q 和 W", "A 到 Q 用小指，S 到 W 用无名指。一个字母一落键。", "aqa sws qaq wsw aq sw qu we", "qaq wsw aqq sww qu wa qw wq"),
      drillStage("准备 Q 后面的 U", "q 交给左小指，u 交给右食指。遇到 w 起手时改用无名指。", "quit quite quest wait west", "quid query queue wise wear"),
      drillStage("在名称里接续", "queue 里的 ue 出现两次，write 从 w 开始；读准词尾再换组。", "queue query write while wrist", "quiet quest writes where width")
    ],
    "upper-right": [
      drillStage("从主排伸到 O、P", "右无名指从 L 找 O，右小指从分号找 P，两根手指轮流起手。", "lol ;p; olo p;p op po oop", "olo p;p loo ;pp po op pop"),
      drillStage("遇到两个相同字母", "oo 用右无名指连敲，pp 则由小指完成。词内不用按空格。", "loop pool spool apple upper", "pool loops prop appear poppy"),
      drillStage("把词组成名称组", "从不同的首字母开始。看清末尾的 p、t 或 s 再进入下一组。", "port ports group groups output", "props output report reports loop")
    ],
    "upper-words": [
      drillStage("短词之间换手", "看到下一组前先打完上一组的末键。用空格把连续的动作分开。", "get put set let hit read write", "try if else use sort skip wait"),
      drillStage("识别同一个词干", "读到结尾再决定有没有 s。复数名称末尾多一次左无名指击键。", "user users role roles key keys", "file files group groups row rows"),
      drillStage("组合已学名称", "先读一个完整词，再开始敲它。注意 query 和 result 的起手指。", "request query filter result output", "style width height query target")
    ],
    "lower-cv": [
      drillStage("沿左手两条键列往返", "C 和 D 共用中指，V 和 F 共用食指。V 比 C 靠近键盘中央。", "dcd fvf cdc vfv cv vc cvc", "cdc vfv dcc fvv vc cv vcv"),
      drillStage("让 C 与 V 轮流起手", "看清是中指先下探还是食指先下探。敲完后准备后一键。", "case cast copy void vote value", "core cost city view vast valid"),
      drillStage("在词内重新定位", "有的名称由上排转向下排。先找 c 或 v 所在的位置再连打。", "service active vector device slice", "scalar scope voice class validate")
    ],
    "lower-zxb": [
      drillStage("向左下方定位", "用小指打 Z、无名指打 X；遇到 B 时由左食指向中央够一格。", "aza sxs fbf zx xz vb bv bz", "zaz xsx bfb az sx fb xb bx"),
      drillStage("改变新键的位置", "z、x、b 会出现在词首、词中或词尾。每组先找出这些字母。", "zero size axis exit box byte", "lazy zip extra text bias box"),
      drillStage("输入完整词形", "byte 和 bytes 末尾不同。x 后面有无字母也会改变换指时机。", "bytes exact box boxes fuzzy extra", "buffer bytes proxy execute zebra")
    ],
    "lower-nm": [
      drillStage("同一食指找两个落点", "N 偏向中央，M 更靠右。隔一组摸一下 J，确认右手的落点。", "jnj jmj njn mjm nm mn nn mm", "njn mjm jnn jmm mn nm mm nn"),
      drillStage("在元音两侧换位", "m 和 n 都由右食指敲。相隔一个元音时先看清下一次伸指方向。", "min man men main moon name", "menu mint noon memo mine mean"),
      drillStage("认出代码里的名称", "先读名称再打。minimum 里 m 与 n 多次交替，末尾仍是 m。", "minimum maximum index enum number", "name names count amount minimum")
    ],
    "lower-punctuation": [
      drillStage("分辨标点和主排位置", "逗号与 K 共用中指，句点与 L 共用无名指，斜杠与分号共用小指。", "k,k l.l ;/; ,., ./, /./", "l.l ;/; k,k .,. /,/ ./,"),
      drillStage("读出分隔位置", "把逗号两边看作两个名字。扩展名的点号和路径斜杠都不留空格。", "x,y row,col main.c log.csv", "a,b left,right file.py app.c"),
      drillStage("连写带目录的文件名", "每个路径先用斜杠连接目录，再由句点连接扩展名。", "src/io.c lib/read.py data/log.csv", "bin/app.c src/map.py test/log.txt")
    ],
    "number-left": [
      drillStage("从小指走到食指", "1、2、3 依次用左小指、无名指、中指。4 和 5 都用左食指。", "a1 s2 d3 f4 f5 12 23 34 45", "f5 f4 d3 s2 a1 54 43 32 21"),
      drillStage("改变数字的次序", "同一食指在 4 和 5 之间移动。其他数字可以交给各自的手指预备。", "14 25 31 42 53 145 352 451", "51 24 13 35 42 254 513 435"),
      drillStage("读完整个编号", "名称末尾直接接数字；只有编号与编号之间用空格分开。", "row12 row34 col5 id14 line25", "step12 part35 row4 id52 col41")
    ],
    "number-right": [
      drillStage("从中央找到两端", "6 和 7 共用右食指，8、9、0 依次用中指、无名指、小指。", "j6 j7 k8 l9 ;0 67 78 89 90", "j7 j6 k8 ;0 l9 76 87 98 09"),
      drillStage("读出跨手数字组", "把两到三个数字作为一组。留意从左手数字切到右手数字的位置。", "16 27 38 49 50 128 256 640", "60 79 08 91 76 512 480 960"),
      drillStage("把数值连到名称后", "名称的最后一个字母后直接上探数字行，再由拇指分开下一组。", "port80 page10 buf64 limit128", "page96 size48 port8080 row72")
    ],
    "shift-keys": [
      drillStage("轮换两侧的 Shift", "每一对先敲大写再松开 Shift 敲小写。由字母所在手的另一只小指按 Shift。", "Aa Dd Ff Gg Hh Jj Kk Pp", "Qq Ww Rr Tt Yy Uu Ii Oo"),
      drillStage("把大写放在词中", "看到新单词的开头才按 Shift。大写字母之后立刻松开，再打小写。", "rowCount filePath hasValue", "maxWidth nodeId userName"),
      drillStage("改变词边界的位置", "留意名称是一开始就大写，还是第一个词过后才大写。", "UserId userId FileName fileName", "NodeKey nodeKey RowSize rowSize")
    ],
    "symbol-pairs": [
      drillStage("配对后再向内阅读", "先读外面是哪种括号，按开、闭次序输入；不要漏掉引号的另一半。", "() [] {} (a) [b] {c} 'x' \"y\"", "[] {} () [i] {n} (v) \"k\" 'q'"),
      drillStage("把索引放进参数", "先打函数名和圆括号，再输入内层索引，最后由内向外闭合。", "get(a[i]) put(b[j]) len(row)", "set(v[k]) read(a[n]) sum(xs)"),
      drillStage("交替写索引和引号", "比较三个参数的形式。引号在圆括号之内，方括号紧跟数组名。", "put('a') put(\"b\") get(row[i])", "get(\"x\") set('y') put(col[j])")
    ],
    "operator-keys": [
      drillStage("符号按固定次序成对", "先读第一个符号，再确认第二个是否是等号。两字符之间不空格。", "== != <= >= += -= *= /= ==", ">= <= != == /= *= -= += !="),
      drillStage("比较两个操作数", "左右名称与比较符之间各有一个空格。一个比较写完再进入下一组。", "row <= end low >= min x != y", "a >= b left <= right n == m"),
      drillStage("在更新和判断间切换", "比较符与复合赋值都由两个字符组成。留心前一个字符发生了什么变化。", "sum += x i -= 1 x *= 2 i == n", "n /= 2 k += 1 y -= x k != max")
    ],
    "string-keys": [
      drillStage("找到左右手的交接点", "str 的三个字母由左手完成，遇到 i 时右中指接手，g 再返回左手。", "str ing stri ring sting string", "st ri ng str ing ring strings"),
      drillStage("改变单词的起止位置", "看清是整个 string，还是只出现 ring。复数词的最后一个 s 也要打。", "ring string strings substring", "strings substring ring string"),
      drillStage("连接成实际名称", "把已经熟悉的 string 放进一个更长的名称，单词边界处留意大小写。", "stringValue stringSize readString", "stringList stringKey inputString")
    ]
  };

  const codeExtensions = {
    variables: block("多走一步再求距离", "沿用同一个步长再向前走一次，从终点减去起点得到移动距离 4。",
      "int end = next + step;\nint distance = end - start;", "int end = next + step;\nint distance = end - start;",
      "end = next_pos + step\ndistance = end - start", "int end = next + step;\nint distance = end - start;"),
    "integer-math": braces("还原分钟数", "把整小时乘以 60，再加上余下的分钟。核对 reconstructed 是否等于最初的 75。",
      "int reconstructed = hour * 60 + minute;", "reconstructed = hour * 60 + minute"),
    "for-count": block("用公式核对循环", "1 到 5 的和也可以用首尾配对得到。最后用两个等号与循环结果比较。",
      "int expected = 5 * (1 + 5) / 2;\nbool matches = total == expected;",
      "int expected = 5 * (1 + 5) / 2;\nint matches = total == expected;",
      "expected = 5 * (1 + 5) // 2\nmatches = total == expected",
      "int expected = 5 * (1 + 5) / 2;\nboolean matches = total == expected;"),
    "function-square": block("在另一个函数中调用", "分别计算两个参数的平方，再将两个返回值相加。传入 3 和 4 时，总和是 25。",
      "int squared_sum(int a, int b) {\n    return square(a) + square(b);\n}",
      "int squared_sum(int a, int b) {\n    return square(a) + square(b);\n}",
      "def squared_sum(a, b):\n    return square(a) + square(b)",
      "static int squaredSum(int a, int b) {\n    return square(a) + square(b);\n}"),
    "array-index": braces("补读中间一项", "数组还有下标 1。取出中间的 5，再把首、中、末三项加起来，得到 16。",
      "int middle = a[1];\nint total = first + middle + last;", "middle = a[1]\ntotal = first + middle + last"),
    "array-update": braces("读回并撤销更新", "先保存更新后的值 7，再对同一下标减去 2。最后数组里的元素恢复为 5。",
      "int updated = a[pos];\na[pos] -= 2;\nint original = a[pos];",
      "updated = a[pos]\na[pos] -= 2\noriginal = a[pos]"),
    "word-length": block("比较首尾字符", "取出首字符 c，再比较它与末字符 e。注意比较用两个等号。",
      "char first = word[0];\nbool same = first == last;", "char first = word[0];\nint same = first == last;",
      "first = word[0]\nsame = first == last", "char first = word.charAt(0);\nboolean same = first == last;"),
    substring: block("再取末尾两个字符", "尾部的下标是 4、5，结果为 ng。注意区分长度和右端点。",
      "auto ending = word.substr(4, 2);", "char ending[3] = {0};\nmemcpy(ending, word + 4, 2);",
      "ending = word[4:6]\nassert ending == \"ng\"", "String ending = word.substring(4, 6);"),
    "bubble-compare": block("换成相等的一对", "让右值等于左值，再用同一条件比较一次。相等的元素无需交换。",
      "a[j + 1] = a[j];\nreversed = a[j] > a[j + 1];", "a[j + 1] = a[j];\nreversed = a[j] > a[j + 1];",
      "a[j + 1] = a[j]\nreversed_pair = a[j] > a[j + 1]", "a[j + 1] = a[j];\nreversed = a[j] > a[j + 1];"),
    "bubble-swap": block("核对交换结果", "再次访问两个下标，确认左值小于等于右值。写全比较符号的两个字符。",
      "bool ordered = a[0] <= a[1];", "int ordered = a[0] <= a[1];", "ordered = a[0] <= a[1]", "boolean ordered = a[0] <= a[1];"),
    "comment-switch": braces("再经历一次中英交接", "先用中文说明每轮增量，确认候选词，再用英文写出三轮的合计。total 最终为 6。",
      "// 每轮增加两个\nint step = 2;\nint rounds = 3;\ntotal += step * rounds;",
      "# 每轮增加两个\nstep = 2\nrounds = 3\ntotal += step * rounds"),
    "inline-comment": braces("解释区间长度", "端点的差是 8。先用英文输入表达式，在同一行切成中文，说明区间为何不加一。",
      "int width = right - left; // 不含右端点", "width = right - left  # 不含右端点"),
    halfwidth: braces("把余数用回表达式", "先输入中文逗号和句号，下一行换回英文。把 17 减去余数之后得到 15。",
      "// 减去余数，得到整倍数。\nint multiple = 17 - rest;", "# 减去余数，得到整倍数。\nmultiple = 17 - rest"),
    "mixed-identifier": braces("让标识符回到注释里", "用中文解释英文变量 i，再换到英文减去 i 的当前位置，得到向左移动的步数 1。",
      "// 记录 i 移动的步数\nint moved = n - 1 - i;", "# 记录 i 移动的步数\nmoved = n - 1 - i")
  };

  const units = curriculum.map(({ id, title, description, lessons }) => ({
    id, title, description, lessons: lessons.map(({ id, title }) => ({ id, title }))
  }));
  const lessonsById = new Map(curriculum.flatMap(unit => unit.lessons.map(item => [item.id, item])));
  function practiceVariant(languageId, lessonId, round = 1) {
    const item = lessonsById.get(lessonId);
    // Every physical drill has the same text for all languages. "keyboard" is
    // its current home; existing language-specific bookmarks still resolve.
    if (languageId === "keyboard" && item?.kind === "keys") languageId = "cpp";
    const language = languages.find(entry => entry.id === languageId);
    if (!item || !language) return null;
    const blocks = round === 1 ? item.blocks : round === 2 ? item.reinforcement : null;
    if (!blocks) return null;
    const lines = [];
    const steps = blocks.map(part => {
      const from = lines.length + 1;
      lines.push(...part.text[languageId].split("\n"));
      return {
        from, to: lines.length, title: part.title,
        body: typeof part.body === "string" ? part.body : part.body[languageId]
      };
    });
    const legacyText = lines.join("\n");
    const result = {
      id: item.id, title: item.title, description: item.description, kind: item.kind,
      round, roundTitle: item.kind === "keys" ? (round === 1 ? "定位练习" : "巩固练习") : "",
      filename: item.id.replace(/-/g, "_") + "." + (item.kind === "keys" ? "txt" : language.extension),
      code: legacyText, steps
    };
    if (item.kind === "keys") {
      result.legacyText = legacyText;
      result.code = legacyText.replace(/\n/g, " ");
      result.stages = [{ start: 0, title: steps[0].title, body: item.description + " " + steps[0].body }];
      for (const stage of item.stages || drillStages[item.id]) {
        const start = result.code.length + 1;
        result.code += " " + stage.rounds[round - 1];
        result.stages.push({ start, title: stage.title, body: stage.body });
      }
      result.steps = [{ from: 1, to: 1, title: steps[0].title, body: steps[0].body }];
    } else if (Object.hasOwn(codeExtensions, item.id)) {
      const extra = codeExtensions[item.id];
      const addition = extra.text[languageId];
      result.legacyText = legacyText;
      result.code += "\n" + addition;
      steps.push({ from: lines.length + 1, to: lines.length + addition.split("\n").length,
        title: extra.title, body: extra.body });
    }
    return result;
  }

  function getLesson(languageId, lessonId) {
    return practiceVariant(languageId, lessonId, 1);
  }

  window.TypeCourses = { languages, units, getLesson, practiceVariant };
})();
