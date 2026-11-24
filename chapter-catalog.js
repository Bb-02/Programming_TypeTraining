(() => {
  "use strict";

  // Chapter boundaries use existing lesson IDs. Progress, materials and both
  // rounds of a lesson therefore keep the same identity across releases.
  const keyboardSections = new Map([
    ["home-anchors", {id:"home-row", title:"基准键与双手定位", description:"从 F、J 的凸点找到双手的位置，练习八个基准键，再向内侧移动食指。"}],
    ["upper-ei", {id:"upper-row", title:"上排字母", description:"从 E 和 I 开始向上伸指，逐步练到整排字母，再回到基准键。"}],
    ["lower-cv", {id:"lower-row", title:"下排字母与标点", description:"向下找到 C、V，再练两手分区和右侧的逗号、句点、斜杠。"}],
    ["number-left", {id:"number-shift", title:"数字与 Shift", description:"分左右手练习数字行，再用另一只手按住 Shift，输入大写字母。"}],
    ["symbol-pairs", {id:"symbols-words", title:"符号与连打", description:"从成对的括号、引号练到运算符，最后把六个字母连成 string。"}]
  ]);
  const keyboard = [];
  for (const lesson of window.TypeCatalog.unitsFor("keyboard")[0].lessons) {
    const section = keyboardSections.get(lesson.id);
    if (section) keyboard.push({...section, lessons:[]});
    keyboard[keyboard.length - 1].lessons.push(lesson);
  }

  function forScope(scope) {
    if (scope === "keyboard") return keyboard;
    if (scope === "zh" || scope === "en") {
      const chinese = scope === "zh";
      return [{id:"articles", title:chinese ? "中文短篇" : "英文短篇",
        description:chinese ? "逐段跟打原创短篇，练习中文组词、标点和换段。" : "逐段跟打原创短篇，练习单词间的空格、大小写和英文标点。",
        lessons:window.TypeArticles.list(scope)}];
    }
    return window.TypeCatalog.unitsFor(scope);
  }

  window.TypeChapters = {forScope};
})();
