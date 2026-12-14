(() => {
  "use strict";
  const core = window.TypeCourses;
  const development = window.TypeDevelopment;
  const keywords = window.TypeKeywords;
  const programs = window.TypeProgrammingCourses;
  const languageIds = new Set(core.languages.map(item => item.id));
  const keyboardUnit = core.units.find(unit => unit.id === "keyboard");
  const foundationIds = new Set(keyboardUnit.lessons.map(item => item.id));
  const stlUnit = programs.units.find(unit => unit.id === "stl");
  const sourceUnits = new Map([...core.units, ...development.units].map(unit => [unit.id, unit]));
  function combine(id, title, description, parts) {
    const sections = parts.map(([sourceId, name]) => {
      const lessons = sourceUnits.get(sourceId).lessons;
      return {start:lessons[0].id, title:name};
    });
    return {id, title, description, sections, lessons:parts.flatMap(([sourceId]) => sourceUnits.get(sourceId).lessons)};
  }
  const algorithms = combine("algorithms", "查找、累计与排序", "挑一种解题写法跟打。想把比较和交换练顺，可以单独展开冒泡练习。", [
    ["algorithms", "查找、前缀和与双指针"], ["bubble", "相邻比较与交换 · 冒泡专项"]
  ]);
  const writing = combine("naming", "写名称与中文注释", "练习有含义的变量名、函数名，再切换输入法写一句中文注释。", [
    ["naming", "给变量和函数命名"], ["comments", "写注释，再切回代码"]
  ]);
  const developmentUnit = {...sourceUnits.get("development"), title:"处理校验、错误与资源"};
  const stl = {...stlUnit, title:"调用 C++ 标准库（STL）", description:"用容器存取数据，在区间里查找、排序和求和。展开一组，预览要敲的写法。", sections:[
    {start:"stl-vector", title:"vector · 保存、遍历和查找"},
    {start:"stl-sort", title:"sort 与 set · 排序、边界和去重"},
    {start:"stl-map", title:"map · 计数、遍历、查询和清空"},
    {start:"stl-hash", title:"unordered_map · 按键查库存"},
    {start:"stl-queue", title:"queue 与优先队列 · 取出任务"},
    {start:"stl-stack", title:"stack 与 deque · 撤销、配对和双端操作"},
    {start:"stl-extrema", title:"区间运算 · 找极值与求和"},
    {start:"stl-ranks", title:"组合练习 · 为分数排名"}
  ]};
  const shared = new Map([stl, algorithms, writing, developmentUnit].map(unit => [unit.id, unit]));
  const published = new Map([...sourceUnits.values(), ...programs.units]
    .flatMap(unit => unit.lessons.map(item => [item.id, item])));
  const snippets = new Map();
  const indent = (source, spaces) => source.split("\n").map(line => " ".repeat(spaces) + line).join("\n");
  const tracks = new Map([["keyboard", [keyboardUnit]]]);
  for (const language of languageIds) {
    const chapters = programs.curricula[language].map(chapter => {
      if (typeof chapter === "string") return shared.get(chapter);
      const project = chapter.assemble?.(chapter.lessons.map(item => item.source), indent);
      const lessons = chapter.lessons.map(item => {
        if (typeof item === "string") return published.get(item);
        const {id, title, source, previewAt} = item;
        const phrases = source.split("\n").map(line => line.trim()).filter(line => line && !/^[{};]+$/.test(line));
        const preview = phrases.find(line => previewAt && line.includes(previewAt)) || phrases[0];
        snippets.set(id, {id, title, language, filename:programs.filenames[language], description:title,
          reference:project || source, project:Boolean(project), phrases, preview});
        return {id, title};
      });
      const unit = {id:chapter.id, title:chapter.title, description:chapter.description, lessons};
      if (unit.id === "sequences") {
        unit.sections = [
          {start:lessons[0].id, title:language === "python" ? "列表、切片与元组" : "数组与遍历"},
          {start:"string-basics", title:"字符串与字段提取"}
        ];
      }
      return unit;
    });
    tracks.set(language, chapters);
  }
  const units = [...tracks.values()].flat();
  const unitsFor = language => tracks.get(language) || [];
  const paths = new Map([...tracks].map(([language, chapters]) =>
    [language, chapters.flatMap(unit => unit.lessons)]));
  const availableIds = new Map([...paths].map(([language, lessons]) =>
    [language, new Set(lessons.map(lesson => lesson.id))]));
  const minAccuracy = 90;
  const requiredRounds = 2;
  function qualifies(record) {
    return Number.isSafeInteger(record.correct) && Number.isSafeInteger(record.attempts) && record.attempts > 0
      ? record.correct * 100 >= minAccuracy * record.attempts : record.accuracy >= minAccuracy;
  }
  function learningProgress(records, language) {
    const completed = new Set();
    const earned = new Map();
    const visibleIds = availableIds.get(language);
    for (const record of records) {
      if (!visibleIds?.has(record.lessonId)) continue;
      if (language !== "keyboard") {
        if (record.language === language) completed.add(record.lessonId);
        continue;
      }
      if (record.language !== "keyboard" && !languageIds.has(record.language)) continue;
      if (!qualifies(record)) continue;
      const credit = record.round === 2 ? 2 : 1; // Older records were all made on the first text.
      earned.set(record.lessonId, (earned.get(record.lessonId) || 0) | credit);
    }
    const rounds = {};
    for (const [id, mask] of earned) {
      rounds[id] = mask === 3 ? 2 : mask === 1 ? 1 : 0;
      if (mask === 3) completed.add(id);
    }
    return { completed, rounds };
  }
  function nextGuided(language, id, completed = new Set()) {
    const path = paths.get(language) || [];
    const index = path.findIndex(lesson => lesson.id === id);
    if (index < 0) return path.find(lesson => !completed.has(lesson.id)) || null;
    if (language === "keyboard" && !completed.has(id)) return path[index];
    for (let offset = 1; offset < path.length; offset++) {
      const next = path[(index + offset) % path.length];
      if (!completed.has(next.id)) return next;
    }
    return null;
  }
  const labels = { "\n": "换行", "\t": "Tab", " ": "空格" };
  const stageIndex = (lesson, offset) => lesson.stages?.findLastIndex(stage => offset >= stage.start) ?? -1;
  function stageText(lesson, index) {
    return lesson.code.slice(lesson.stages[index].start, lesson.stages[index + 1]?.start).trimEnd();
  }

  function originalLesson(language, id) {
    if (language === "keyboard") return foundationIds.has(id) ? core.getLesson(language, id) : null;
    return programs.getLesson(language, id) || core.getLesson(language, id) ||
      development.getLesson(language, id) || keywords.getLesson(language, id);
  }

  // The lesson and Unicode code points in this id reproduce a review after reopening.
  function reviewId(record) {
    const originalId = record.lessonId.startsWith("review~") ? record.lessonId.split("~")[1] : record.lessonId;
    const missed = Object.entries(record.misses || {})
      .filter(([key, count]) => [...key].length === 1 && Number.isFinite(count) && count > 0)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([key]) => key.codePointAt(0).toString(16));
    const isSecondRound = record.round === 2 || record.lessonId.split("~")[3] === "2";
    const version = record.lessonId.match(/~v[234]$/)?.[0] ||
      ([2, 3, 4].includes(record.materialVersion) ? "~v" + record.materialVersion : "");
    return missed.length ? ["review", originalId, missed.join("-")].join("~") + (isSecondRound ? "~2" : "") + version : null;
  }

  function reviewLesson(language, id) {
    const [, originalId, encoded, round] = id.split("~");
    if (!encoded || !/^[0-9a-f]{1,6}(-[0-9a-f]{1,6}){0,2}$/.test(encoded)) return null;
    const edition = id.match(/~v([34])$/);
    const original = edition ? getLesson(language, originalId, 1, Number(edition[1])) :
      round === "2" && foundationIds.has(originalId) ?
      core.practiceVariant(language, originalId, 2) : originalLesson(language, originalId);
    if (!original) return null;
    const codes = encoded.split("-").map(value => parseInt(value, 16));
    if (codes.some(code => code > 0x10ffff)) return null;
    const revised = id.endsWith("~v2");
    // Existing review ids must still resolve to the exact text of their saved drafts.
    const source = revised ? original.code : original.legacyText || original.code;
    const keys = codes.map(code => String.fromCodePoint(code)).filter(key => source.includes(key));
    if (!keys.length) return null;
    const stages = revised && original.stages;
    const lines = stages ? stages.map((_, i) => stageText(original, i)) : source.split("\n");
    const chosen = new Set();
    keys.forEach(key => {
      if (key === "\n") {
        chosen.add(0);
        if (lines.length > 1) chosen.add(1);
        return;
      }
      const candidates = lines.map((text, line) => ({text, line}))
        .filter(({text}) => text.includes(key))
        .sort((a, b) => a.text.length - b.text.length);
      if (candidates.length) chosen.add(candidates[0].line);
    });
    const selected = [...chosen].sort((a, b) => a - b);
    const codeStart = original.firstCodeLine ? selected.findIndex(line => line + 1 >= original.firstCodeLine) : -1;
    const keyNames = keys.map(key => labels[key] || key).join("、");
    const fragments = selected.map(line => lines[line]);
    if (original.statementDrill) {
      return {id, originalId, filename:original.filename, title:"易错片段 · " + original.title,
        description:"重练包含 " + keyNames + " 的写法。",
        ...window.TypeStatementDrills.practiceLines([...new Set(fragments)], original.materialVersion)};
    }
    if (stages) {
      let start = 0;
      const notes = selected.map((section, i) => {
        const stage = { start, title:stages[section].title, body:stages[section].body };
        start += fragments[i].length + 1;
        return stage;
      });
      return {
        id, originalId, title:"易错片段 · " + original.title, kind:"keys", filename:original.filename,
        description:"重练包含 " + keyNames + " 的指法组合。", code:fragments.join(" "), stages:notes,
        steps:[{ from:1, to:1, title:notes[0].title, body:notes[0].body }]
      };
    }
    return {
      id, originalId, title: "易错片段 · " + original.title, kind: original.kind,
      firstCodeLine: codeStart >= 0 ? codeStart + 1 : undefined,
      description: "回到刚才的代码行，重练 " + keyNames + "。",
      filename: original.filename,
      code: fragments.join("\n"),
      steps: selected.map((line, i) => ({
        from: i + 1, to: i + 1, title: "原课第 " + (line + 1) + " 行",
        body: "本轮针对 " + keyNames + "。按原行输入，经过这些字符时，确认目标手指落位再击键。"
      }))
    };
  }

  function getLesson(language, id, round = 1, version = 4) {
    if (typeof id !== "string" || !tracks.has(language)) return null;
    if (round === 2 && foundationIds.has(id)) return core.practiceVariant(language, id, round);
    if (id.startsWith("review~")) return reviewLesson(language, id);
    const snippet = snippets.get(id);
    if (snippet) {
      if (snippet.language !== language) return null;
      return {...snippet, ...window.TypeStatementDrills.practiceLines(snippet.phrases, 4), preview:snippet.preview};
    }
    const original = originalLesson(language, id);
    if (!original || version < 3 || foundationIds.has(id)) return original;
    return window.TypeStatementDrills.fromLesson(original, language, version);
  }
  window.TypeCatalog = { languages: core.languages, units, unitsFor, nextGuided, getLesson, reviewId, keywords: keywords.list,
    foundationIds, minAccuracy, requiredRounds, qualifies, learningProgress, stageIndex, stageText };
})();
