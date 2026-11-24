(() => {
  "use strict";
  const core = window.TypeCourses;
  const development = window.TypeDevelopment;
  const keywords = window.TypeKeywords;
  const units = [...core.units, ...development.units];
  const labels = { "\n": "换行", "\t": "Tab", " ": "空格" };

  function originalLesson(language, id) {
    return core.getLesson(language, id) || development.getLesson(language, id) || keywords.getLesson(language, id);
  }

  // The lesson and Unicode code points in this id reproduce a review after reopening.
  function reviewId(record) {
    const originalId = record.lessonId.startsWith("review~") ? record.lessonId.split("~")[1] : record.lessonId;
    const missed = Object.entries(record.misses || {})
      .filter(([key, count]) => [...key].length === 1 && Number.isFinite(count) && count > 0)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([key]) => key.codePointAt(0).toString(16));
    return missed.length ? ["review", originalId, missed.join("-")].join("~") : null;
  }

  function reviewLesson(language, id) {
    const [, originalId, encoded] = id.split("~");
    if (!encoded || !/^[0-9a-f]{1,6}(-[0-9a-f]{1,6}){0,2}$/.test(encoded)) return null;
    const original = originalLesson(language, originalId);
    if (!original) return null;
    const codes = encoded.split("-").map(value => parseInt(value, 16));
    if (codes.some(code => code > 0x10ffff)) return null;
    const keys = codes.map(code => String.fromCodePoint(code)).filter(key => original.code.includes(key));
    if (!keys.length) return null;
    const lines = original.code.split("\n");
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
    const keyNames = keys.map(key => labels[key] || key).join("、");
    return {
      id, originalId, title: "易错片段 · " + original.title, kind: original.kind,
      description: "回到刚才的代码行，重练 " + keyNames + "。",
      filename: original.filename,
      code: selected.map(line => lines[line]).join("\n"),
      steps: selected.map((line, i) => ({
        from: i + 1, to: i + 1, title: "原课第 " + (line + 1) + " 行",
        body: "本轮针对 " + keyNames + "。按原行输入，经过这些字符时，确认目标手指落位再击键。"
      }))
    };
  }

  function getLesson(language, id) {
    if (typeof id !== "string" || !core.languages.some(entry => entry.id === language)) return null;
    return id.startsWith("review~") ? reviewLesson(language, id) : originalLesson(language, id);
  }
  window.TypeCatalog = { languages: core.languages, units, getLesson, reviewId, keywords: keywords.list };
})();
