(() => {
  "use strict";

  // A paragraph break is one Enter. Visual line wrapping is handled by the reader.
  function article(locale, id, title, description, paragraphs) {
    const text = paragraphs.map(paragraph => paragraph.text).join("\n");
    return {
      kind: "article", format: "passage", locale, id, title, description, text,
      paragraphCount: paragraphs.length,
      characterCount: Array.from(text.replace(/\n/g, "")).length,
      wordCount: locale === "en" ? text.match(/\S+/g).length : null,
      steps: paragraphs.map(({ title, body }, i) => ({ from: i + 1, to: i + 1, title, body }))
    };
  }

  const passages = [
    article("zh", "rain-on-the-platform", "雨后的站台", "一张旧车票，在列车到站前有了新的去处。", [
      {
        text: "雨停以后，站台上只剩屋檐还在滴水。候车的人都望着铁轨，一个孩子却盯着长椅底下的小水洼。",
        title: "从第一句话起步",
        body: "可以一次输入一个词，选定候选词后再继续。跟着原文使用中文逗号和句号。"
      },
      {
        text: "他从口袋里摸出一张旧车票，沿着折痕叠成小船。母亲把伞尖往旁边挪了挪，给船让出一小块水面。",
        title: "跟着句子换气",
        body: "按自己的节奏组词。屏幕上的自动折行可以直接接着打，到了段末的 ↵ 再按回车。"
      },
      {
        text: "列车进站时，风先到了。小船摇了两下，慢慢靠上长椅的一条腿。“它比我们先到站。”孩子说完，牵着母亲的手上了车。",
        title: "写下孩子的话",
        body: "直接引语使用中文双引号，句号在右引号里面。最后一个句号输入正确后，整篇练习就完成了。"
      }
    ]),
    article("en", "the-spare-key", "The Spare Key", "一把系着红线的钥匙，打开了花园尽头的一扇门。", [
      {
        text: "I found a brass key in the drawer of my father's desk. A piece of red thread ran through its handle. For years I had thought it opened the front door.",
        title: "把句子连起来",
        body: "英文单词之间留一个半角空格。father's 中的撇号用英文单引号键输入。"
      },
      {
        text: "One Sunday I took it out to the garden shed. The lock turned on the first try. On a shelf sat a wooden bird with one blue wing and a little tin of paint.",
        title: "留意句首的大写",
        body: "星期名称 Sunday 和每句的第一个字母都要大写。自然折行时接着输入，到段末再按 Enter。"
      },
      {
        text: "The paint had dried to a thin blue skin. On Monday, I carried the bird to the paint shop and asked them to match its wing.",
        title: "收好逗号和句号",
        body: "Monday 后依次输入英文逗号和一个空格。输入 wing 后的句号即可完成全文。"
      }
    ]),
    article("zh", "half-a-bunch", "半把小葱", "菜场对话 · 练中文问号和成对的引号。", [
      {
        text: "早上买菜，我想给面条添一点绿。菜摊上，小葱用红皮筋扎成一把。我问：“一个人吃，能买半把吗？”",
        title: "把问题说完整",
        body: "打到“半把吗”时再选词。问号和右引号也各占一个位置。"
      },
      {
        text: "摊主把皮筋解开，拣了三根细葱递给我。“够了，”她说，“切的时候留一截白的，插在水里。”我伸手掏钱，她指了指秤盘旁边滚落的土豆。",
        title: "一句话分两次说",
        body: "留意“够了”后面的逗号，它在右引号里面。"
      },
      {
        text: "我替她把土豆一只只捡回筐里。第二个星期天，我路过菜摊，把手机里的照片给她看。窗台上一只缺口的茶杯，杯口冒出三根嫩尖。她看了半天，说：“你这半把，吃得可真慢。”",
        title: "跟着人物停顿",
        body: "最后一句有两个短停顿。可以在逗号处换气，再接着打。"
      }
    ]),
    article("zh", "a-line-on-the-glass", "杯壁上的水线", "动手观察 · 练顺序词、顿号和相近的词组。", [
      {
        text: "找一个直筒杯、一张窄纸条，再找一支铅笔。往杯里倒半杯水，把纸条竖着贴在杯壁上。先别画线，猜一猜水面会落在纸条的什么位置。",
        title: "列出手边的物件",
        body: "“直筒杯”和“窄纸条”之间用顿号。后面读到“再找”时换成逗号。"
      },
      {
        text: "我坐在桌边画了第一道线。妹妹站起来看，说我画高了。她也画了一道。我把椅子推给她，她坐到我的位置，盯着纸条笑了起来。杯里的水一点也没少，两道线却差着半个指头。",
        title: "注意相近的字",
        body: "“坐在”和“位置”都适合整词输入。选词后扫一眼当前字，再接下一组。"
      },
      {
        text: "最后我们轮流蹲下来，让眼睛和水面一样高。这回两个人都点在了同一个地方。妹妹在纸条背面写下日期，又添了一行小字：量水之前，先把自己的眼睛放好。",
        title: "用冒号引出原话",
        body: "“一行小字”后面是中文冒号。接下来直接输入正文。"
      }
    ]),
    article("zh", "letter-from-the-ferry", "渡口来信", "一封家书 · 练称呼、换段和长句。", [
      {
        text: "阿禾：",
        title: "写信的开头",
        body: "称呼后输入中文冒号，按一次回车另起一段。"
      },
      {
        text: "你寄来的围巾收到了。这里还用不上，早班船的窗户都开着。我坐在靠岸的一边，看见有人用一根长竹竿，把卡在石缝里的一只蓝拖鞋挑了起来。",
        title: "读半句再动手",
        body: "一句里有好几个动作。可以按“用一根长竹竿”“卡在石缝里”这样的小组往前打。"
      },
      {
        text: "你走的时候问，河对面那盏红灯坏了没有。我今天特意坐了末班船。天还亮着，它一直没动静。等船拐过弯，我正低头收票，忽然有人拍了拍我的胳膊。卖票的大姐指给我看，树枝中间，一点红光正慢慢地亮起来。",
        title: "跟上较长的一段",
        body: "看清“胳膊”和“树枝”的候选词。屏幕自动折行时继续输入即可。"
      },
      {
        text: "回家后我把围巾搭在椅背上，才发现两头长短不齐。短的那一头，正好够打个结。下次来信，告诉我你那边第一场雪是什么样子。",
        title: "把几个短句连起来",
        body: "留意“两头”和“那一头”的区别，最后用句号收住这封信。"
      }
    ]),
    article("zh", "the-last-sound", "字幕里的最后一个字", "幕后手记 · 练书名号、括号和较长段落。", [
      {
        text: "放映前一天，我们给短片《楼上楼下》补字幕。片子里没几句对白，最费时间的倒是一个空镜头。画面上，走廊里摆着一双胶鞋。画面外，传来很轻的两下响声。",
        title: "给片名加书名号",
        body: "《楼上楼下》两侧分别是左、右书名号，片名打完再收右边。"
      },
      {
        text: "小杜写的是“敲门声”，我听着像有人弹了两下指甲。我们把那几秒钟来来回回放了十来遍，直到隔壁剪片子的人探过头来：“你们倒是给人家开门啊！”",
        title: "从叙述转到对白",
        body: "“探过头来”后依次是冒号和左引号，感叹号在右引号以内。"
      },
      {
        text: "我们只好打电话问收音师。他在另一头翻了半天本子，说那天根本没人敲门。楼上的裁缝收了工，把顶针放在窗台上。金属顶针滚了一圈，碰到窗框，又轻轻碰了一下。",
        title: "让动作按顺序发生",
        body: "“顶针”“窗台”“窗框”反复出现。先把词打稳，再缩短词与词之间的停顿。"
      },
      {
        text: "最后留下的字幕很短：（顶针滚动，轻碰两下）。第二天放映到这里，坐在我前排的姑娘也低下头，朝自己的脚边看了一眼。我把手里的节目单卷起来，忍住了笑。",
        title: "收好括号再结束句子",
        body: "括号内有一个逗号。这句的句号在右括号外面。"
      }
    ]),
    article("en", "two-seats", "Two Seats", "日常速写 · 练短句、大写和单词间的空格。", [
      {
        text: "The bus was almost full. A man had put his hat on the last empty seat. When I reached his row, he picked up the hat and held it in both hands.",
        title: "先找短句的节奏",
        body: "每句从大写字母开始。句号后留一个半角空格，再打下一个词。"
      },
      {
        text: "I sat down. At the next stop a woman got on with a small boy. I stood up to let him sit. He climbed onto the seat, took one look at the man, and pointed at the hat.",
        title: "留意容易漏掉的小词",
        body: "on、at、up 和 to 都很短。看完一个小词和后面的空格，再看下一个词。"
      },
      {
        text: "The man put it on the boy. It went right over his eyes. For three stops I rode beside a very short hat with two red shoes.",
        title: "把句首大写带进节奏",
        body: "For three stops 是新句的开头。末尾 shoes 后只输入句号。"
      }
    ]),
    article("en", "toast-for-two", "Toast for Two", "厨房便条 · 练英文撇号、清单和逗号。", [
      {
        text: "Sam, there's bread in the blue tin. Cut two thick slices and put them under the grill. Stay in the kitchen. The last time I walked away to find my glasses, we had cereal instead.",
        title: "从称呼接到正文",
        body: "Sam 后面先打逗号，再留一个空格。there's 用英文直撇号。"
      },
      {
        text: "While the bread turns brown, set out the butter, the jam, and two small plates. Your aunt likes her butter spread right up to the corners. She checks the last bite.",
        title: "按清单逐项输入",
        body: "butter、jam 和 plates 是三个物件，原文的英文逗号后都有空格。"
      },
      {
        text: "Don't put the kettle on yet. Listen for the garden gate. It sticks halfway, so she'll give it a second push. That's when you make the tea.",
        title: "在词中间打撇号",
        body: "Don't、she'll 和 That's 都只在词内按一次英文单引号键，前后紧接字母。"
      }
    ]),
    article("en", "a-map-of-shadows", "A Map of Shadows", "观察笔记 · 在英文句子里输入时间、数字和方位。", [
      {
        text: "At 9:15 on Saturday, I drew a chalk line around the shadow of our garden chair. My brother stood in the doorway with his arms folded. He wanted to know how I planned to keep the chair still all day.",
        title: "给观察记下时间",
        body: "9:15 中间是半角冒号。Saturday 的首字母大写。"
      },
      {
        text: "We put a stone on the seat and went inside for breakfast. At 12:30 the stone was exactly where we had left it. The shadow, however, had slipped free of my chalk line and tucked itself under the chair.",
        title: "跟着插入语停一下",
        body: "however 两边都有逗号。留意它前后的空格。"
      },
      {
        text: "By late afternoon we had drawn three outlines. My brother fetched a piece of green chalk and added a tail to each one. On Monday the rain washed away the chair legs first. For another hour, three pale green cats lay across the yard.",
        title: "留心复数词尾",
        body: "从 three outlines 到 three pale green cats，复数词尾的 s 也算一次输入。"
      }
    ]),
    article("en", "late-shipping-forecast", "The Late Forecast", "电台短篇 · 综合练习直接引语、连字符和长段落。", [
      {
        text: "At the little radio station above the harbor, we kept a spare microphone in a biscuit tin. Salt found its way into everything else. One wet Thursday, halfway through the late forecast, our main microphone began to sound like a boot full of gravel.",
        title: "从长句里找到小词组",
        body: "above the harbor 和 halfway through 都可以整组阅读，再逐词输入。"
      },
      {
        text: "I held up a hand. Across the desk, June read the next line to herself while I reached for the tin. Someone had filled it with biscuits. Under the lid was a note in pencil: \"Try the cupboard by the stairs.\"",
        title: "打出纸条上的原句",
        body: "pencil 后输入半角冒号和空格。引语两端使用键盘上的英文直双引号。"
      },
      {
        text: "The cupboard held six raincoats, a one-eyed teddy bear, and a microphone with a bright red bow tied to its cable. I ran back upstairs. June plugged it in, took a breath, and said, \"Light winds overnight.\" She sounded as though nothing at all had happened.",
        title: "用连字符接起形容词",
        body: "one-eyed 中间是一个半角连字符，两边都没有空格。引语里的句号放在右引号前。"
      },
      {
        text: "The next morning a fisherman brought us a fresh tin of biscuits. He said he always listened on his way home. He had heard the whole forecast, every word of it, including the part where somebody on the stairs had asked a bear to move over.",
        title: "保持最后一段的节奏",
        body: "every word of it 前后各有一个逗号。长句里的短词也按原来的节奏输入。"
      }
    ])
  ];

  function vocabulary(locale, id, title, description, words, phrases, firstUse, secondUse) {
    const chinese = locale === "zh";
    const groups = [
      { title:"认准这组词", text:words.join(chinese ? "、" : " "),
        body:chinese ? "按屏幕上的词逐个选词上屏。词与词之间输入中文顿号。" : "每两个词之间按一次空格，到行尾按 Enter。" },
      { title:"连成常用搭配", text:phrases.join(chinese ? "，" : ", "),
        body:chinese ? "把熟悉的词连成短语，在中文逗号处停一下，再输入下一组。" : "把搭配连起来输入。相邻搭配之间有一个英文逗号和一个空格。" },
      { title:"把词放进句子", text:firstUse,
        body:chinese ? "可以按意思分词输入，确认候选词后接着打。" : "在句子里认出刚才的词，注意句首的大写字母。" },
      { title:"换个语境再用一次", text:secondUse,
        body:chinese ? "跟打最后一组，留意熟悉的词在新句子里的位置。" : "跟打最后一组，留意熟悉的词和前后单词之间的空格。" }
    ];
    return { ...article(locale, id, title, description, groups), format:"vocabulary", targetWords:words };
  }

  const scenarios = [
    vocabulary("zh", "zh-words-transit", "乘车与换乘", "从进站到出站，练出行时常用的双字词。",
      ["入口", "车票", "站台", "车厢", "换乘", "出口", "方向", "终点"],
      ["找到入口", "出示车票", "走上站台", "进入车厢", "换乘地铁", "寻找出口", "确认方向", "到达终点"],
      "我在入口收好车票，走上站台，在第一节车厢旁等你。",
      "这趟车的终点在城北。先确认方向，到下一站换乘，离南边的出口更近。"),
    vocabulary("zh", "zh-words-kitchen", "厨房里的动作", "把洗、切、盛等动作连成一顿饭的准备过程。",
      ["清洗", "沥干", "切片", "搅拌", "加热", "翻面", "调味", "装盘"],
      ["清洗青菜", "沥干水分", "土豆切片", "轻轻搅拌", "小火加热", "用铲子翻面", "加盐调味", "出锅装盘"],
      "土豆清洗后沥干水分，切片下锅。等一面变黄，再轻轻翻面。",
      "小锅加热时慢慢搅拌汤汁，尝过味道再调味，等土豆装盘后浇上去。"),
    vocabulary("zh", "zh-words-weather", "看懂天气预报", "练习描述天色、风向和气温变化的词。",
      ["清晨", "多云", "阵雨", "雷声", "风向", "气温", "湿度", "傍晚"],
      ["清晨出门", "多云转晴", "局部阵雨", "远处的雷声", "观察风向", "记录气温", "湿度上升", "傍晚回家"],
      "清晨的预报说今天多云。中午传来雷声，一场阵雨把路面洗得发亮。",
      "傍晚我又记了一次气温和湿度。爷爷看着阳台上飘动的布条，说风向也变了。"),
    vocabulary("zh", "zh-words-files", "整理电脑文件", "选准常用操作词，写出整理文件的过程。",
      ["新建", "文件夹", "复制", "粘贴", "重命名", "保存", "撤销", "备份"],
      ["新建目录", "打开文件夹", "复制照片", "粘贴到桌面", "批量重命名", "保存修改", "撤销操作", "保留备份"],
      "先新建一个文件夹，把照片复制过来，再粘贴刚才选中的几份笔记。",
      "给笔记重命名以后记得保存。要是改错了，可以先撤销，再去备份里找原件。"),
    vocabulary("zh", "zh-words-parcel", "收发一件包裹", "练习地址、签收和退换货消息里的常见词。",
      ["包裹", "地址", "邮编", "寄件", "运费", "单号", "签收", "退货"],
      ["打包包裹", "核对地址", "填写邮编", "预约寄件", "预付运费", "保留单号", "本人签收", "申请退货"],
      "寄件前我又核对了一遍地址和邮编，把写好的标签贴在包裹侧面。",
      "店员把运费和单号写在收据上。她说签收后可以凭这张收据申请退货。"),
    vocabulary("zh", "zh-words-calendar", "约时间与改计划", "用时间和安排相关的词练习工作消息。",
      ["日程", "预约", "推迟", "提前", "取消", "确认", "空档", "提醒"],
      ["查看日程", "预约场地", "推迟见面", "提前通知", "取消聚会", "确认时间", "留个空档", "设置提醒"],
      "我打开日程，发现周五下午有个空档，就发消息预约了楼下的场地。",
      "请提前确认人数。打算推迟或取消的话，记得给大家发个提醒。"),
    vocabulary("zh", "zh-words-homophones", "同音词挑字", "在不同的搭配里区分读音相同的常用词。",
      ["公式", "公示", "期中", "其中", "权利", "权力", "工夫", "功夫"],
      ["代入公式", "张榜公示", "期中考试", "其中一题", "维护权利", "行使权力", "抽点工夫", "功夫电影"],
      "期中考试的答案已经公示，其中一道题只要代入公式就能算出来。",
      "我抽了点工夫写影评。这部功夫电影讲的是普通人的权利，以及谁有权力替他们做决定。"),
    vocabulary("zh", "zh-words-directions", "给朋友指路", "在连续输入中分清方向、距离和地点。",
      ["路口", "直行", "左转", "右转", "对面", "附近", "斜坡", "尽头"],
      ["穿过路口", "沿河直行", "靠边左转", "下桥右转", "马路对面", "车站附近", "走上斜坡", "来到尽头"],
      "出了车站先直行，到第二个路口左转。我就在书店对面的树下等你。",
      "附近还有一条近路。下桥后右转，走上斜坡，巷子尽头就是书店。"),
    vocabulary("en", "en-words-station", "At the Station", "在常见出行词和站内短语里练习空格。",
      ["ticket", "station", "platform", "train", "track", "seat", "gate", "exit"],
      ["return ticket", "next station", "empty platform", "early train", "track number", "window seat", "south gate", "main exit"],
      "Keep your ticket until you leave the station. Our train is waiting beside the long platform.",
      "Check the track number at the gate. I saved you a seat near the exit."),
    vocabulary("en", "en-words-desk", "On the Desk", "把桌面物品的名称连成常用搭配。",
      ["paper", "pencil", "eraser", "folder", "stamp", "clip", "note", "label"],
      ["plain paper", "sharp pencil", "small eraser", "blue folder", "postage stamp", "metal clip", "short note", "address label"],
      "Take a sheet of paper from the folder. Write a note in pencil and leave room for the address label.",
      "The stamp is under the metal clip. If the address looks wrong, use the eraser before you send it."),
    vocabulary("en", "en-words-weather", "A Change in the Weather", "用描述天气的词练相似字母和词尾。",
      ["cloud", "wind", "rain", "storm", "shade", "frost", "breeze", "fog"],
      ["dark cloud", "strong wind", "light rain", "summer storm", "cool shade", "early frost", "gentle breeze", "thick fog"],
      "A single cloud grew dark in the afternoon. The wind picked up, and a little rain soon became a storm.",
      "In spring, frost still forms in the shade. A warm breeze usually clears the fog by noon."),
    vocabulary("en", "en-words-kitchen", "From Bowl to Plate", "在食谱短语里练动词和词间空格。",
      ["wash", "slice", "peel", "stir", "pour", "heat", "taste", "serve"],
      ["wash the carrots", "slice the bread", "peel a potato", "stir the soup", "pour some milk", "heat the oil", "taste the sauce", "serve dinner"],
      "First wash the carrots and peel the potato. Then slice them thinly and heat the oil in a deep pan.",
      "Next pour in the milk and stir the soup slowly. Ask a friend to taste it before you serve dinner."),
    vocabulary("en", "en-words-files", "Files and Folders", "用常见电脑操作词写出整理文件的顺序。",
      ["open", "save", "copy", "paste", "rename", "close", "undo", "move"],
      ["open a folder", "save a draft", "copy the title", "paste the text", "rename a file", "close the window", "undo a change", "move the photo"],
      "First open the letter, copy the address, and paste it into the form. Remember to save your draft.",
      "You can rename the file and move it into the folder. To undo the last change, press the arrow before you close the window."),
    vocabulary("en", "en-words-contractions", "Everyday Contractions", "练习八个常用缩写里的英文直撇号。",
      ["I'm", "you're", "it's", "we're", "don't", "can't", "we'll", "I'll"],
      ["I'm ready", "you're early", "it's cold", "we're here", "don't wait", "can't stay", "we'll see", "I'll call"],
      "I'm glad you're early. Since it's cold and we're both here, let's wait inside.",
      "If I can't find a table, I'll call you. Please don't leave yet. I'm sure we'll think of something."),
    vocabulary("en", "en-words-spellings", "One Letter Apart", "对照拼写相近的词，在句子中把词尾打稳。",
      ["quiet", "quite", "later", "latter", "lose", "loose", "than", "then"],
      ["quiet street", "quite close", "later today", "the latter choice", "lose a key", "loose change", "more than once", "just then"],
      "The street was quiet and the shop was quite close. Of the two buses, I took the latter and arrived later than planned.",
      "Keep the loose change in your pocket so you won't lose it. Pay the driver first, then find a seat."),
    vocabulary("en", "en-words-calendar", "Making Time", "在日程消息中反复练习时间与安排的拼写。",
      ["early", "late", "today", "tomorrow", "confirm", "cancel", "plan", "remind"],
      ["early start", "late lunch", "free today", "until tomorrow", "confirm a time", "cancel a meeting", "plan ahead", "remind a friend"],
      "Let's plan the trip today and confirm the time tomorrow. An early train would give us time for a late lunch.",
      "Please remind me to call the station. If the last train is full, we can cancel the booking.")
  ];

  function wordList(locale, id, title, description, rows) {
    const targetWords = rows.join(" ").split(" ");
    const chinese = locale === "zh";
    const spacing = chinese ? "确认候选词后，遇到 · 再敲一次空格。" : "词间的 · 表示一个空格。";
    const lines = rows.map((text, i) => ({
      text, title:`第 ${i + 1} 行`,
      body:spacing + (i === rows.length - 1 ? "打完最后一个词即完成。" : "看到行尾的 ↵ 时按回车。")
    }));
    return {...article(locale, id, title, description, lines),
      format:"wordlist", targetWords, wordCount:targetWords.length, materialVersion:chinese ? 3 : 2,
      ...(chinese ? {acceptFullWidthSpace:true} : {})};
  }

  // A resumed Chinese draft may have an unspaced prefix from its original edition.
  // Read each separator from the actual exercise so cursor and word highlights agree.
  function wordStarts(material) {
    let offset = 0;
    return material.targetWords.map(word => {
      const start = offset;
      offset += word.length;
      if (material.text[offset] === " " || material.text[offset] === "\n") offset++;
      return start;
    });
  }

  // Preserve the first six rows in order for old drafts and v1.13 speed replays.
  function expandedWordList(locale, id, title, description, rows) {
    const originalSheet = wordList(locale, id, title, description, rows.slice(0, 6));
    return {...wordList(locale, id, title, description, rows), originalSheet};
  }

  const wordLists = [
    expandedWordList("zh", "zh-list-basic", "常用双音词（一）", "从日常听到的两个字的词开始，熟悉连续选词的节奏。", [
      "天空 钥匙 出发 朋友 颜色 米饭 安静 课本",
      "清晨 蓝色 发现 门口 认真 苹果 草地 温暖",
      "雨伞 光线 讨论 洗手 声音 抽屉 早饭 风景",
      "明天 铅笔 走路 笑容 公园 回答 方便 衣服",
      "花园 照片 休息 故事 漂亮 早晚 城市 出现",
      "窗户 帽子 打开 心情 旁边 河流 记住 时候",
      "月亮 书包 喝水 客厅 开心 路口 远方 太阳",
      "桌子 傍晚 小雨 厨房 散步 音乐 关心 家人"
    ]),
    expandedWordList("zh", "zh-list-everyday", "常用双音词（二）", "在人、事物和动作之间切换，练习更多声母和韵母。", [
      "桥梁 顺序 倾听 窗帘 勤快 选择 街道 翅膀",
      "旋转 演员 附近 围巾 观察 稻田 银行 珍惜",
      "努力 市场 亲切 照顾 晴朗 邮局 轮船 辨认",
      "剪刀 需要 尺寸 耐心 储存 风筝 准备 树梢",
      "列车 折叠 朗读 茶壶 凉爽 光滑 缘分 整齐",
      "铃声 山谷 拍摄 落叶 打算 勇敢 约定 熟悉",
      "信封 行程 舞台 修理 广场 通知 杂志 轻松",
      "种子 邻居 假期 整理 乘客 礼物 同意 消息"
    ]),
    expandedWordList("zh", "zh-list-three", "常用三字词", "把三个音节连起来，逐个输入物品、地点和人物的名称。", [
      "自行车 图书馆 拉拉队 矿泉水 旅行箱 红绿灯 志愿者 售票员",
      "电风扇 羽毛球 望远镜 休息室 三明治 指南针 班主任 防晒霜",
      "纪念品 身份证 倒计时 咖啡馆 萤火虫 口香糖 方向盘 报刊亭",
      "草稿纸 记事本 播音员 加油站 放大镜 彩虹桥 博物馆 蒲公英",
      "停车场 数据线 游乐园 裁判员 收音机 冰淇淋 天文台 保温杯",
      "目的地 圆珠笔 充电器 降落伞 自动门 纪录片 调色板 网球拍",
      "斑马线 洗衣机 运动员 照相机 地铁站 电影院 出租车 服务员",
      "塑料袋 救护车 背包客 橡皮擦 电梯间 工程师 洗手间 篮球场"
    ]),
    expandedWordList("zh", "zh-list-four", "常见四字词语", "完整输入四个字，再看下一个词。", [
      "春暖花开 全力以赴 井井有条 一目了然 千家万户 轻而易举 平易近人 四面八方",
      "名副其实 恍然大悟 各抒己见 三思而行 兴致勃勃 持之以恒 时不我待 油然而生",
      "日积月累 与众不同 精益求精 风和日丽 迎刃而解 和睦相处 大显身手 心平气和",
      "脚踏实地 津津有味 自然而然 络绎不绝 小心翼翼 相辅相成 山清水秀 尽善尽美",
      "聚精会神 实事求是 举一反三 井然有序 专心致志 欢声笑语 念念不忘 水到渠成",
      "引人入胜 各有所长 迫不及待 见多识广 胸有成竹 物尽其用 不约而同 如愿以偿",
      "一心一意 天长地久 有说有笑 一路平安 多种多样 急中生智 一帆风顺 五湖四海",
      "不分上下 说到做到 一举两得 千言万语 恰到好处 自由自在 风平浪静 满载而归"
    ]),
    expandedWordList("zh", "zh-list-sounds", "同音与近音", "相邻的两个词读音相同或相近，选词时看清字形。", [
      "注视 注释 及时 即时 时事 实事 纪录 记录",
      "经历 精力 事务 事物 交代 胶带 反映 反应",
      "心声 新生 质疑 置疑 节制 截至 形势 形式",
      "必需 必须 清净 清静 演示 掩饰 提名 题名",
      "部署 部属 行李 行礼 事迹 试剂 权利 权力",
      "功课 攻克 生效 生肖 适应 试映 粗心 初心",
      "工夫 功夫 公式 公事 做客 作客 期中 其中",
      "报到 报道 建议 简易 包含 包涵 意义 异议"
    ]),
    expandedWordList("zh", "zh-list-mixed", "不同词长混合", "在短词、三字词和四字词语之间交替。", [
      "白云 路线图 专注 五颜六色 久违 放映厅 翻阅 不知不觉",
      "加快 玻璃窗 默契 大街小巷 木盒 便利店 拥抱 千变万化",
      "黄昏 风向标 明亮 循序渐进 枝头 候车厅 妥当 无边无际",
      "迟早 饮水机 竹笛 千姿百态 配合 显微镜 阅览 取长补短",
      "扉页 放大器 涟漪 寥寥无几 充沛 分界线 青翠 细水长流",
      "踏青 测量仪 倒影 目不转睛 拐角 练习册 崭新 不慌不忙",
      "出门 明信片 海边 一路顺风 等待 行李箱 到达 近在眼前",
      "周末 音乐会 合唱 不由自主 掌声 观众席 回味 意犹未尽"
    ]),
    wordList("zh", "zh-list-actions", "日常动作", "从起床到睡前，连打一天里常做的事。", [
      "起床 穿衣 刷牙 洗脸 梳头 开窗 叠被 换鞋",
      "烧水 淘米 洗菜 切菜 炒菜 做饭 吃饭 洗碗",
      "下楼 骑车 步行 等车 上车 换乘 下车 进站",
      "上班 签到 开会 发言 提问 交流 沟通 汇报",
      "阅读 预习 听课 复习 背诵 默写 检查 修改",
      "打球 跑步 跳绳 游泳 热身 伸展 弯腰 转身",
      "买菜 付款 取件 回家 扫地 拖地 擦桌 晾衣",
      "看书 听歌 画画 聊天 洗澡 关灯 躺下 睡觉"
    ]),
    wordList("zh", "zh-list-time-place", "时间与方位", "成对输入表示时间和位置的词，留意相似的词尾。", [
      "今天 昨天 前天 后天 本周 上周 下周 周一",
      "早上 上午 中午 下午 晚上 夜里 半夜 凌晨",
      "今年 去年 明年 后年 年初 年底 月初 月末",
      "刚才 现在 以后 以前 最近 将来 过去 未来",
      "前面 后面 左边 右边 上方 下方 里面 外面",
      "东边 西边 南边 北边 东南 西北 东北 西南",
      "楼上 楼下 屋里 屋外 门前 门后 山上 山下",
      "中间 两侧 对面 隔壁 周围 四周 远处 眼前"
    ]),
    wordList("zh", "zh-list-home", "家里的三字词", "从客厅走到厨房，练习整词输入常用物件的名字。", [
      "电视机 遥控器 茶叶罐 沙发套 垃圾桶 落地灯 加湿器 饮料瓶",
      "电饭锅 微波炉 热水壶 电磁炉 洗碗机 榨汁机 平底锅 电冰箱",
      "洗洁精 保鲜膜 保鲜袋 调味料 洗菜篮 玻璃杯 水果刀 开瓶器",
      "毛巾架 洗发水 沐浴露 吹风机 热水器 洗手液 牙刷杯 肥皂盒",
      "洗衣液 晾衣架 收纳盒 吸尘器 螺丝刀 工具箱 手电筒 垃圾袋",
      "双人床 床头柜 枕头套 衣帽架 穿衣镜 化妆台 抽纸盒 小闹钟",
      "写字台 笔记本 打印机 显示器 摄像头 耳机线 鼠标垫 路由器",
      "充电宝 插线板 计算器 订书机 回形针 文件夹 双面胶 便利贴"
    ]),
    wordList("zh", "zh-list-phrases", "生活四字短语", "练习消息、出行提示和生活通知里常见的四字短语。", [
      "节日快乐 好久不见 最近好吗 生日快乐 新年快乐 明天再见 晚安好梦 保持联系",
      "收到消息 稍等一下 马上回来 有空再约 下次再聊 回头再说 没有关系 不用客气",
      "确认时间 提前出发 按时到达 注意安全 小心台阶 请勿靠近 保持距离 排队等候",
      "乘车路线 进站安检 刷卡乘车 到站提醒 换乘通道 自助购票 末班列车 失物招领",
      "营业时间 欢迎光临 今日特价 商品详情 库存充足 确认订单 在线支付 申请退款",
      "快递单号 收货地址 联系方式 配送时间 免费送货 当天发货 快递已到 记得取件",
      "天气预报 多云转晴 局部地区 阵雨天气 气温下降 注意保暖 记得带伞 出行顺利",
      "公共场所 保持安静 请勿吸烟 随手关门 节约用水 爱护环境 垃圾分类 文明出行"
    ]),
    expandedWordList("en", "en-list-short", "常用短词", "用三到五个字母的常见词练习基本拼写。", [
      "day run cup see map ask red sky",
      "bag wet sit top new key big fox",
      "home door warm kind look milk road keep",
      "hand open jump leaf soft book hill turn",
      "light plant clean break chair sleep green reach",
      "black thing house apple start brown lunch fresh",
      "sun bed pen air hat bike swim time",
      "cold town rain walk food small paper smile"
    ]),
    expandedWordList("en", "en-list-everyday", "日常单词", "在熟悉的名词、动词和形容词之间连续切换。", [
      "market table forest travel pocket garden smooth choose",
      "quiet letter coffee corner window borrow bottle narrow",
      "dream river yellow manage gentle thread shovel water",
      "bread gather summer repair middle follow bridge purple",
      "cloud mirror basket bright winter cover silver answer",
      "sugar remind wooden lesson arrive signal empty dinner",
      "morning school station jacket pencil kitchen friend hungry",
      "street ticket cloudy office family picture helpful evening"
    ]),
    expandedWordList("en", "en-list-actions", "常用动词", "把表示动作的词连起来打，留意每个词的开头和结尾。", [
      "accept search carry allow notice agree decide explain",
      "build compare stretch listen repeat return imagine deliver",
      "visit suggest change prepare finish believe collect protect",
      "read share climb forget knock draw select avoid",
      "offer discover improve measure prefer invite print settle",
      "describe arrange handle connect attend watch create discuss",
      "learn write explore organize push pull send save",
      "check wash throw catch bring close drive wait"
    ]),
    expandedWordList("en", "en-list-spelling", "相近拼写", "每次比较相邻两个词，留意多出的字母、词尾或字母顺序。", [
      "form from trail trial angel angle dairy diary",
      "quite quit breath breathe chose chosen affect effect",
      "adapt adopt lose loose later latter desert dessert",
      "cloth clothes plain plane sight site piece peace",
      "where were sense since price prize hard hardly",
      "sample simple advice advise coast toast habit habitat",
      "then than hear here bear bare through though",
      "weather whether beside besides past passed aloud allowed"
    ]),
    expandedWordList("en", "en-list-long", "较长的单词", "连续输入较长的常用词，练习双写字母和常见词尾。", [
      "different together important umbrella afternoon tomorrow mountain backpack",
      "question calendar customer remember friendly movement beautiful sandwich",
      "language shoulder exercise hospital complete notebook separate furniture",
      "available beginning necessary attention yesterday passenger community decision",
      "equipment comfortable conversation direction ordinary favorite photograph delicious",
      "excellent experience knowledge restaurant vegetable temperature adventure successful",
      "breakfast shopping computer apartment telephone invitation bathroom newspaper",
      "information playground dictionary education understand opportunity interesting university"
    ]),
    expandedWordList("en", "en-list-mixed", "长短词混合", "从短词切换到更长的拼写，再回到下一个短词。", [
      "dew balance shelf library jumpy tradition soap natural",
      "oak history glove character glow landscape fork handwriting",
      "jam patience sweep bicycle wool portable coin refreshment",
      "ink distance straw confident rice account twin thunderstorm",
      "elm serious peach consider lift triangle drop wonderful",
      "ash powerful burst neighborhood lock alphabet snow possible",
      "bus vacation stop departure seat destination park entrance",
      "tea lemonade fruit chocolate dish cinnamon salt ingredient"
    ]),
    wordList("en", "en-list-frequent", "高频小词", "用一到四个字母的常用词练习短促的空格节奏。", [
      "a I is be of as to on",
      "at if it so by or up in",
      "do an go we me am my us",
      "he she his her him its they them",
      "the this that what who how why when",
      "and but for with into over out off",
      "can will may must has have had did",
      "was are been not all any some each"
    ]),
    wordList("en", "en-list-past", "动词过去式", "先练习加 ed、改写词尾和双写辅音，再试试不规则变化。", [
      "asked looked walked helped talked played called worked",
      "opened cleaned watched needed started wanted waited visited",
      "liked loved lived moved saved used smiled closed",
      "tried cried carried studied copied worried hurried replied",
      "stopped planned dropped stepped skipped nodded grabbed clapped",
      "went came saw made took gave wrote spoke",
      "found knew ate drank slept sat stood ran",
      "bought brought thought taught caught heard left felt"
    ]),
    wordList("en", "en-list-adverbs", "常用副词", "从时间和频率开始，再练习以 ly 结尾的副词。", [
      "now soon already still just again yet finally",
      "always often usually sometimes rarely never daily once",
      "outside inside away nearby forward back upstairs downstairs",
      "very really almost even also only too enough",
      "slowly quickly carefully easily quietly clearly deeply loudly",
      "happily gently safely calmly politely patiently seriously kindly",
      "suddenly recently early directly exactly nearly especially probably",
      "simply completely actually certainly mostly immediately absolutely regularly"
    ]),
    wordList("en", "en-list-ing", "动词的 ing 形式", "留意添加 ing 前哪些词要去掉 e，哪些要双写末尾字母。", [
      "reading talking asking walking working playing sleeping waiting",
      "looking cooking cleaning washing helping learning listening watching",
      "drawing painting snowing raining growing falling meeting singing",
      "writing making taking giving using moving coming leaving",
      "driving riding dancing living smiling closing choosing changing",
      "running sitting getting putting letting winning planning swimming",
      "stopping cutting jogging skipping dropping grabbing chatting stepping",
      "trying studying flying carrying enjoying paying staying lying"
    ])
  ];

  function readingSelection(entries) {
    return entries.map(({id, title, description, paragraphs, ...credit}) =>
      ({...article("zh", id, title, description, paragraphs), ...credit}));
  }
  const readingChapters = [
    {id:"classics", title:"古文选读", description:"从短铭读到游记。选一篇，跟着原文的句读和段落打完全文。",
      nextLabel:"进入下一篇古文", lessons:readingSelection(window.TypeChineseClassics)},
    {id:"fiction", title:"小说片段", description:"每篇讲一个完整的小场景。展开试读，从想知道后续的那一篇开始。",
      nextLabel:"进入下一篇小说", lessons:readingSelection(window.TypeChineseFiction)}
  ];
  const catalog = [...wordLists, ...scenarios, ...passages, ...readingChapters.flatMap(chapter => chapter.lessons)];

  const list = (locale, format) => catalog.filter(item =>
    (locale === undefined || item.locale === locale) && (format === undefined || item.format === format));
  const getLesson = (locale, id) => catalog.find(article =>
    article.locale === locale && (id === undefined || article.id === id)) || null;
  function groups(locale) {
    const chinese = locale === "zh";
    return [
      {id:"wordlists", title:"词汇连打", nextLabel:"进入下一张词表", description:"每行八个词，词间按空格，看到行尾的 ↵ 时按回车。",
        lessons:list(locale, "wordlist")},
      {id:"vocabulary", title:"场景练习", nextLabel:"进入下一个场景", description:chinese ? "从出行、厨房或工作消息中挑一个场景，把相关词语从搭配练到句子。" : "从车站、厨房或办公桌等场景中挑一组词，在搭配和句子里练拼写。",
        lessons:list(locale, "vocabulary")},
      {id:"articles", title:chinese ? "中文短篇" : "英文短篇",
        description:chinese ? "逐段跟打原创短篇，练习中文组词、标点和换段。" : "逐段跟打原创短篇，练习大小写、空格和英文标点。",
        lessons:passages.filter(item => item.locale === locale)},
      ...(chinese ? readingChapters : [])
    ];
  }
  window.TypeArticles = { list, getLesson, groups, wordStarts, wordList };
})();
