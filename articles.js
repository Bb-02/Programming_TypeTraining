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
    ])
  ];

  const list = locale => catalog.filter(article => locale === undefined || article.locale === locale);
  const getLesson = (locale, id) => catalog.find(article =>
    article.locale === locale && (id === undefined || article.id === id)) || null;
  window.TypeArticles = { list, getLesson };
})();
