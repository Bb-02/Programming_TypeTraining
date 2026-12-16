(() => {
  "use strict";

  const catalog = window.TypeCatalog;
  const articles = window.TypeArticles;
  const programming = TypeProgrammingMaterial.createAdapter(catalog.keywords);
  const programs = catalog.languages.map(item => item.id);
  const labels = { keyboard:"键盘基础", zh:"中文练习", en:"英文练习",
    ...Object.fromEntries(catalog.languages.map(item => [item.id, item.label])) };
  const scopes = Object.keys(labels);
  const isArticle = scope => scope === "zh" || scope === "en";
  const modeFor = scope => ({ keyboard:"keyboard", zh:"chinese", en:"english" })[scope] || "programming";
  const scopeFor = (mode, program) => ({ keyboard:"keyboard", chinese:"zh", english:"en", programming:program })[mode] || "keyboard";
  function recordScope(record) {
    const original = typeof record.lessonId === "string" ? record.lessonId.split("~") : null;
    const id = original?.[0] === "review" ? original[1] : record.lessonId;
    return catalog.foundationIds.has(id) ? "keyboard" : record.language;
  }
  function unitsFor(scope) {
    return isArticle(scope) ? articles.groups(scope) : catalog.unitsFor(scope);
  }
  function speedDrill(scope, id) {
    if (!isArticle(scope)) return null;
    const [, , kind, target] = id.split("~");
    const words = TypeRegularWords[scope].flat();
    const byKey = kind === "keys";
    if (byKey ? scope !== "en" || !/^[a-z ]$/.test(target) :
        kind !== "words" || !words.includes(target)) return null;
    // Generate a stable sheet from the local dictionary so history and drafts
    // can reopen it even after the original timed round is gone.
    const pool = byKey && target !== " " ? words.filter(w => w.includes(target)) :
      words.filter(w => w !== target && w.length <= (scope === "zh" ? 2 : 5));
    if (!pool.length) return null;
    const rows = Array.from({length:3}, (_, i) => Array.from({length:6}, (_, j) =>
      !byKey && j % 3 === 0 ? target : pool[(i * 6 + j) % pool.length]).join(" "));
    return articles.wordList(scope, id, "巩固 · " + TypeInsights.keyName(target), "练习测速中反复出错或停顿的内容。", rows);
  }
  function getLesson(scope, id, round = 1, version = 4) {
    if (typeof id !== "string") return null;
    if (id.startsWith("focus~speed~")) return speedDrill(scope, id);
    if (id.startsWith("focus~")) {
      const drill = window.TypeInsights.makeDrill(scope, id, getLesson);
      const edition = id.match(/~v([34])$/);
      if (!drill || !edition || isArticle(scope)) return drill;
      const lines = [...new Set(drill.code.split("\n"))];
      return {id, originalId:drill.originalId, title:drill.title, description:drill.description,
        filename:drill.filename, ...window.TypeStatementDrills.practiceLines(lines, Number(edition[1]))};
    }
    return isArticle(scope) ? articles.getLesson(scope, id) : catalog.getLesson(scope, id, round, version);
  }
  function canResumeWithRows(lesson, saved) {
    // Total correct keystrokes bound the farthest cursor, even after backspacing.
    return saved.correct < lesson.text.indexOf("\n") && saved.text === lesson.targetWords.join(" ");
  }
  function lessonForDraft(scope, id, round, saved) {
    let current = getLesson(scope, id, round);
    if (current?.format === "wordlist" && saved && saved.text !== current.text) {
      if (!TypeEngine.validCheckpoint(saved.text, saved)) return current;
      // Pick the original vocabulary first, then validate its exact separators below.
      const original = current.originalSheet;
      if (original && saved.text.replace(/[ \n]/g, "") === original.targetWords.join("")) {
        current = {...original, previousEdition:true};
        if (saved.text === current.text) return current;
      }
      const words = current.targetWords;
      const singleLine = words.join(" ");
      if (canResumeWithRows(current, saved)) return current;
      const legacy = scope === "zh" ? words.join("") : null;
      let omitted = singleLine.length - saved.text.length;
      if (saved.text === legacy) {
        // A separator is needed only at boundaries the learner has not yet passed.
        omitted = 0;
        let boundary = words[0].length;
        while (omitted < words.length - 1 && boundary < saved.index) {
          omitted++;
          boundary += words[omitted].length;
        }
      }
      if (omitted < 0 || omitted >= words.length || (scope !== "zh" && omitted !== 0)) return current;
      const text = words.slice(0, omitted).join("") + words.slice(omitted).join(" ");
      // A resaved transition must match this exact word sheet and gap pattern.
      if (saved.text !== legacy && text !== saved.text) return current;
      const body = scope === "zh" ? "确认候选词后，按原文中的空格分词。" : "逐词跟打，词与词之间输入一个空格。";
      return {...current, text, characterCount:[...text].length, paragraphCount:1, previousEdition:true,
        materialVersion:scope === "zh" && omitted === 0 ? 2 : 1,
        steps:[{from:1, to:1, title:"连续跟打", body}]};
    }
    if (current?.statementDrill && saved && saved.text !== current.code) {
      for (let edition = current.materialVersion - 1; edition >= 2; edition--) {
        const previous = getLesson(scope, id, round, edition);
        if (previous && compatibleDraft(previous, saved)) return {...previous, previousEdition:true};
      }
    }
    return current;
  }
  function progress(records, scope) {
    if (!isArticle(scope)) return catalog.learningProgress(records, scope);
    return {completed:new Set(records.filter(r => r.language === scope && articles.getLesson(scope,r.lessonId)).map(r => r.lessonId)), rounds:{}};
  }
  function materialFor(lesson, scope) {
    if (isArticle(scope)) return lesson;
    return programming.fromLesson(lesson, scope);
  }
  function compatibleDraft(lesson, saved) {
    if (lesson.kind !== "article") return TypeProgrammingMaterial.compatibleDraft(lesson, saved);
    if (TypeEngine.validCheckpoint(lesson.text, saved)) return saved;
    if (lesson.format === "wordlist" && saved && canResumeWithRows(lesson, saved) && TypeEngine.validCheckpoint(saved.text, saved)) {
      return {...saved, text:lesson.text};
    }
    if (lesson.format !== "wordlist" || lesson.locale !== "zh" || !saved ||
        saved.text !== lesson.targetWords.join("") || !TypeEngine.validCheckpoint(saved.text, saved) ||
        !lesson.text.startsWith(saved.text.slice(0, saved.index))) return null;
    const draft = {...saved, text:lesson.text};
    if (lesson.text[saved.index] !== " " || !saved.wrong) return draft;

    // The v1.5 error buffer may already contain the new separator and the next word.
    let matched = 0;
    for (const char of saved.wrong) {
      const normalized = char === "　" && lesson.acceptFullWidthSpace ? " " : char;
      if (!lesson.text.startsWith(normalized, saved.index + matched)) break;
      matched += char.length;
    }
    if (!matched) return draft;
    const oldTarget = String.fromCodePoint(saved.text.codePointAt(saved.index));
    const buffered = [...saved.wrong].length;
    const misses = {...saved.misses};
    if (!(misses[oldTarget] >= buffered)) return draft;
    const wrong = saved.wrong.slice(matched);
    const index = saved.index + matched;
    // A draft cannot represent a completed result. Leave that buffer available for correction.
    if (index === lesson.text.length && !wrong) return draft;
    const remaining = [...wrong].length;
    const accepted = buffered - remaining;
    misses[oldTarget] -= buffered;
    if (!misses[oldTarget]) delete misses[oldTarget];
    if (remaining && index < lesson.text.length) {
      const target = String.fromCodePoint(lesson.text.codePointAt(index));
      misses[target] = (misses[target] || 0) + remaining;
    }
    return {...draft, index, wrong, correct:saved.correct + accepted, errors:saved.errors - accepted, misses};
  }
  function createStores(onWriteError) {
    const stores = new Map(["programming", "keyboard", "articles"].map(id => [id, TypePracticeStore.create(id, onWriteError)]));
    const forScope = scope => stores.get(isArticle(scope) ? "articles" : scope === "keyboard" ? "keyboard" : "programming");
    return { all:[...stores.values()], forScope };
  }
  function importKeyboardDrafts(stores, imported) {
    const shared = stores.forScope("keyboard");
    const changed = { ...imported };
    let updated = false;
    for (const lang of programs) {
      for (const {id, value} of stores.forScope(lang).drafts(lang)) {
        const round = id.endsWith("@2") ? 2 : 1;
        const lessonId = round === 2 ? id.slice(0, -2) : id;
        if (recordScope({lessonId, language:lang}) !== "keyboard") continue;
        const stamp = Number(value.savedAt) || 0;
        const key = lang + "." + id;
        if (changed[key] === stamp) continue;
        const lesson = getLesson("keyboard", lessonId, round);
        const draft = lesson && compatibleDraft(lesson, value);
        if (!draft) continue;
        const existing = shared.readDraft("keyboard", id);
        if ((!existing || stamp > (Number(existing.savedAt) || 0)) && !shared.saveDraft("keyboard", id, draft)) continue;
        changed[key] = stamp;
        updated = true;
      }
    }
    return updated ? changed : null;
  }
  window.TypeActivities = { labels, scopes, programs, isArticle, modeFor, scopeFor, recordScope, unitsFor, getLesson,
    progress, materialFor, compatibleDraft, lessonForDraft, createStores, importKeyboardDrafts };
})();
