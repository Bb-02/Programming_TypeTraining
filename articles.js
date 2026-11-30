(() => {
  "use strict";

  // A paragraph break is one Enter. Visual line wrapping is handled by the reader.
  function article(locale, id, title, description, paragraphs) {
    const text = paragraphs.map(paragraph => paragraph.text).join("\n");
    return {
      kind: "article", locale, id, title, description, text,
      paragraphCount: paragraphs.length,
      characterCount: Array.from(text.replace(/\n/g, "")).length,
      wordCount: locale === "en" ? text.match(/\S+/g).length : null,
      steps: paragraphs.map(({ title, body }, i) => ({ from: i + 1, to: i + 1, title, body }))
    };
  }

  const catalog = [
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

  const list = locale => catalog.filter(article => locale === undefined || article.locale === locale);
  const getLesson = (locale, id) => catalog.find(article =>
    article.locale === locale && (id === undefined || article.id === id)) || null;
  window.TypeArticles = { list, getLesson };
})();
