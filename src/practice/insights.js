(() => {
  "use strict";

  const median = values => {
    const a = values.slice().sort((x, y) => x - y);
    const mid = Math.floor(a.length / 2);
    return (a[mid] + a[Math.floor((a.length - 1) / 2)]) / 2;
  };
  const wordPattern = /[A-Za-z_][A-Za-z_0-9]*(?:'[A-Za-z]+)*/g;
  const directKey = /^[ -~\n]$/;
  const ordinary = r => !/^(focus|review)~/.test(r.lessonId);

  // One first attempt per target position. -1 is a miss, 0 an untimed hit.
  // A draft stores positions only; completed records retain aggregate counts.
  function tracker(text, saved, includeWords = true, chinese = false) {
    const samples = [];
    if (Array.isArray(saved)) {
      for (let i = 0; i < Math.min(saved.length, text.length); i++) {
        const n = saved[i];
        if (Number.isInteger(n) && (n === -1 || n === 0 || n >= 25 && n <= 2000)) samples[i] = n;
      }
    }
    let last = null;
    function observe(index, correct, now, timed = true) {
      if ((!chinese && !directKey.test(text[index])) || samples[index] != null) { last = null; return; }
      if (!timed || chinese) {
        samples[index] = correct ? 0 : -1;
        last = null;
        return;
      }
      const delta = last === null ? 0 : Math.round(now - last);
      samples[index] = !correct ? -1 : delta >= 25 && delta <= 2000 ? delta : 0;
      last = correct ? now : null;
    }
    function finish() {
      const intervals = samples.filter(n => n > 0);
      const pace = intervals.length >= 12 ? median(intervals) : Infinity;
      const limit = Math.max(pace * 1.6, pace + 100);
      const keys = new Map(), words = new Map();
      function add(map, target, missed, time) {
        const row = map.get(target) || {seen:0, misses:0, timed:0, slow:0};
        row.seen++;
        if (missed) row.misses++;
        if (time > 0 && Number.isFinite(limit)) { row.timed++; if (time >= limit) row.slow++; }
        map.set(target, row);
      }
      if (!chinese) samples.forEach((n, i) => { if (n != null) add(keys, text[i], n < 0, n); });
      // Timed tests grow their target as the player types. Keep the full last word
      // for the completeness check without storing the player's input.
      const source = Array.isArray(text) ? text.join("") : text;
      const pattern = chinese ? /[\u4e00-\u9fff]+/g : wordPattern;
      for (const {0:word, index} of includeWords ? source.matchAll(pattern) : []) {
        if (index >= samples.length) break;
        if (word.length < 2 || word.length > 48) continue;
        const values = Array.from({length:word.length}, (_, i) => samples[index + i]);
        if (values.some(n => n == null)) continue;
        const missed = values.includes(-1);
        const inside = values.slice(1);
        add(words, word, missed, !missed && inside.every(n => n > 0) ? median(inside) : 0);
      }
      return {version:1, keys:Object.fromEntries(keys), words:Object.fromEntries(words)};
    }
    return {observe, interrupt:() => { last = null; }, checkpoint:() => samples.slice(), finish};
  }

  function samePractice(r, latest, scopeOf) {
    return r !== latest && r?.lessonId === latest.lessonId && scopeOf(r) === scopeOf(latest) &&
      (r.round || 1) === (latest.round || 1) &&
      (r.materialVersion || 1) === (latest.materialVersion || 1) &&
      (r.characters == null || latest.characters == null || r.characters === latest.characters) &&
      (r.cpm != null) === (latest.cpm != null) && (!r.correctionMode || !latest.correctionMode || r.correctionMode === latest.correctionMode);
  }

  function compare(latest, past, scopeOf) {
    if (!ordinary(latest)) return null;
    const same = past.filter(r => samePractice(r, latest, scopeOf)).slice(0, 3);
    if (!same.length) return null;
    const metrics = [
      ["速度", r => r.cpm ?? r.wpm, latest.cpm != null ? "字/分" : "WPM"],
      ["准确率", r => r.accuracy, "%"], ["退格", r => r.backspaces, "次"]
    ];
    const values = metrics.map(([label, get, unit]) => ({label, unit, before:median(same.map(get)), now:get(latest)}));
    const [speed, accuracy, back] = values;
    const accuracyGain = accuracy.now - accuracy.before;
    speed.improved = speed.now - speed.before >= Math.max(3, speed.before * 0.1) && accuracyGain >= -1;
    accuracy.improved = accuracyGain >= 2;
    back.improved = back.before - back.now >= 2 && accuracyGain >= -1 &&
      latest.correctionMode && same.every(r => r.correctionMode === latest.correctionMode);
    const gain = accuracy.improved ? "准确率提高了 " + accuracyGain + " 个百分点" :
      back.improved ? "少按了 " + (back.before - back.now) + " 次退格" :
      speed.improved ? "速度提高了 " + (speed.now - speed.before) + " " + speed.unit : "";
    return {latest, count:same.length, metrics:values, gain};
  }

  function scoreAccuracy(record) {
    if (!Number.isFinite(record.accuracy) || record.accuracy < 0 || record.accuracy > 100) return NaN;
    const {correct, attempts} = record;
    if (correct == null && attempts == null) return record.accuracy;
    if (!Number.isSafeInteger(correct) || !Number.isSafeInteger(attempts) ||
        attempts <= 0 || correct < 0 || correct > attempts) return NaN;
    return 100 * correct / attempts;
  }

  function isPersonalBest(latest, past, scopeOf) {
    if (typeof latest?.lessonId !== "string" || !latest.lessonId || !ordinary(latest) ||
        !Array.isArray(past) || typeof scopeOf !== "function" || !scopeOf(latest)) return false;
    const speed = latest.cpm ?? latest.wpm;
    const accuracy = scoreAccuracy(latest);
    if (!Number.isFinite(speed) || speed <= 0 || !(accuracy >= 90)) return false;
    let fastest = -1, bestAccuracy = 0;
    for (const previous of past) {
      if (!samePractice(previous, latest, scopeOf) || (latest.id != null && previous.id === latest.id)) continue;
      const previousSpeed = previous.cpm ?? previous.wpm;
      const previousAccuracy = scoreAccuracy(previous);
      if (!Number.isFinite(previousSpeed) || previousSpeed < 0 || !Number.isFinite(previousAccuracy)) continue;
      if (previousSpeed >= speed) return false;
      if (previousSpeed > fastest) {
        fastest = previousSpeed;
        bestAccuracy = previousAccuracy;
      } else if (previousSpeed === fastest) bestAccuracy = Math.max(bestAccuracy, previousAccuracy);
    }
    return fastest >= 0 && accuracy >= bestAccuracy;
  }

  // Input records are newest first. Keep evidence separate across activities and languages.
  function weaknesses(records, scopeOf, speed = false) {
    const totals = new Map(), used = new Map();
    for (const record of records.filter(ordinary)) {
      const scope = scopeOf(record);
      if (scope === "zh" && !speed) continue;
      if ((used.get(scope) || 0) >= 20) continue;
      used.set(scope, (used.get(scope) || 0) + 1);
      const fresh = record.insights?.version === 1;
      for (const kind of ["keys", "words"]) {
        if ((kind === "words" && scope === "keyboard") || (kind === "keys" && scope === "zh")) continue;
        const rows = fresh ? record.insights[kind] : kind === "keys" ? record.misses : null;
        const validWord = scope === "zh" ? /^[\u4e00-\u9fff]{2,12}$/ : /^[A-Za-z_][A-Za-z_0-9']{1,47}$/;
        for (const [target, row] of Object.entries(rows || {})) {
          if (kind === "keys" ? !directKey.test(target) : !validWord.test(target)) continue;
          const key = JSON.stringify([scope, kind, target]);
          const entry = totals.get(key) || {scope, kind, target, record, seen:0, misses:0, timed:0, slow:0,
            missSessions:0, slowSessions:0, legacyMisses:0, legacySessions:0};
          if (fresh) {
            if (!row || !["seen","misses","timed","slow"].every(k => Number.isSafeInteger(row[k]) && row[k] >= 0) ||
                row.misses > row.seen || row.timed > row.seen || row.slow > row.timed) continue;
            for (const k of ["seen","misses","timed","slow"]) entry[k] += row[k];
            if (row.misses) entry.missSessions++;
            if (row.slow) entry.slowSessions++;
          } else if (Number.isSafeInteger(row) && row > 0) {
            entry.legacyMisses += row;
            entry.legacySessions++;
          }
          totals.set(key, entry);
        }
      }
    }
    const findings = [];
    for (const e of totals.values()) {
      const min = e.kind === "keys" ? 6 : 3;
      if (e.missSessions >= 2 && e.misses >= 3 && e.seen >= min && e.misses / e.seen >= 0.12)
        findings.push({...e, reason:"miss", weight:e.misses / e.seen});
      else if (e.legacySessions >= 3 && e.legacyMisses >= 4)
        findings.push({...e, reason:"legacy", weight:0});
      if (e.slowSessions >= 2 && e.timed >= min && e.slow / e.timed >= 0.6)
        findings.push({...e, reason:"slow", weight:e.slow / e.timed});
    }
    return findings.sort((a,b) => b.weight - a.weight || b.seen - a.seen);
  }

  function focusId(record, kind, target) {
    const id = ["focus", record.lessonId, record.round || 1, kind, encodeURIComponent(target).replace(/~/g,"%7E")].join("~");
    return id + ([3, 4].includes(record.materialVersion) ? "~v" + record.materialVersion : "");
  }
  function makeDrill(scope, id, lookup) {
    const parts = id.split("~");
    if (!(parts.length === 5 || parts.length === 6 && /^v[34]$/.test(parts[5])) ||
        !/^[\w-]+$/.test(parts[1]) || !/^[12]$/.test(parts[2])) return null;
    const [,base,round,kind,encoded] = parts;
    let target;
    try { target = decodeURIComponent(encoded); } catch { return null; }
    if (kind === "keys" ? !directKey.test(target) : kind !== "words" || !/^[A-Za-z_][A-Za-z_0-9']{1,47}$/.test(target)) return null;
    const original = lookup(scope,base,Number(round),parts[5] ? Number(parts[5].slice(1)) : 2);
    if (!original) return null;
    const source = original.code ?? original.text;
    if (!source.includes(target)) return null;
    let fragments = [];
    if (target === "\n") fragments = source.split("\n").filter(Boolean).slice(0, 3);
    else if (scope === "en" || scope === "keyboard") {
      const tokens = [...source.matchAll(/\S+/g)];
      for (let i = 0; i < tokens.length && fragments.length < 3; i++) {
        const token = tokens[i][0];
        if (target !== " " && !(kind === "keys" ? token.includes(target) : [...token.matchAll(wordPattern)].some(m => m[0] === target))) continue;
        const phrase = tokens.slice(Math.max(0,i-2),i+3).map(m => m[0]).join(" ");
        if (!fragments.includes(phrase)) fragments.push(phrase);
      }
    } else {
      fragments = [...new Set(source.split("\n").filter(line => kind === "keys" ? line.includes(target) :
        [...line.matchAll(wordPattern)].some(m => m[0] === target)))].slice(0, 3);
    }
    if (!fragments.length) return null;
    const article = original.kind === "article";
    const wordlist = original.format === "wordlist";
    const joiner = (wordlist || scope === "keyboard") && target !== "\n" ? " " : "\n";
    let text = fragments.join(joiner);
    if (text.length < 70) text = Array(Math.min(4,Math.ceil(70 / Math.max(1,text.length)))).fill(text).join(joiner);
    const name = keyName(target);
    return {id, originalId:base, title:"巩固 · " + name, description:"重练《" + original.title + "》中的片段。",
      kind:article ? "article" : original.kind === "keys" ? "keys" : "code", format:original.format,
      ...(wordlist ? {targetWords:text.split(/\s+/)} : {}),
      filename:original.filename, code:text, text, locale:scope,
      paragraphCount:text.split("\n").length, characterCount:Array.from(text.replace(/\n/g,"")).length, wordCount:text.split(/\s+/).length,
      steps:[{from:1,to:text.split("\n").length,title:"练稳「" + name + "」",body:"按原文跟打，先保持准确，再让前后几个键连起来。"}]};
  }
  function chapterReview(latest, previous, chapter) {
    if (!chapter || chapter.lessons.at(-1)?.id !== latest.lessonId || latest.accuracy >= 90 ||
        !previous || previous.lessonId === latest.lessonId || previous.accuracy >= 90 ||
        !chapter.lessons.some(l => l.id === previous.lessonId)) return null;
    const gap = Date.parse(latest.finishedAt) - Date.parse(previous.finishedAt);
    if (!Number.isFinite(gap) || gap < 0 || gap > 7 * 86400000) return null;
    const repeated = weaknesses([latest, previous], r => r.language);
    return repeated.find(e => e.reason === "miss") || null;
  }
  const keyName = key => key === " " ? "空格" : key === "\n" ? "回车" : key;
  window.TypeInsights = {tracker, compare, isPersonalBest, weaknesses, focusId, makeDrill, keyName, ordinary, chapterReview};
})();
