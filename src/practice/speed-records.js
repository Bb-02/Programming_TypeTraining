(() => {
  "use strict";

  const { labels, seconds } = TypeSpeedTest;
  const unit = scope => scope === "zh" ? "字/分" : "WPM";
  const chars = scope => scope === "zh" ? "字" : "字符";
  const rate = (scope, count, time) => Math.round(count * (scope === "zh" ? 60 : 12) / time);
  const natural = n => Number.isSafeInteger(n) && n >= 0;
  const recordKey = (scope, duration) => "speed.record." + scope + "." + duration;

  function valid(r) {
    return r && !r.lessonId && typeof r.scope === "string" && Object.hasOwn(labels, r.scope) && seconds.includes(r.duration) &&
      typeof r.finishedAt === "string" && Number.isFinite(Date.parse(r.finishedAt)) &&
      [r.count, r.attempts, r.errors, r.backspaces, r.seed, r.deckId].every(natural) &&
      r.attempts > 0 && r.errors + r.count <= r.attempts && r.backspaces <= r.attempts &&
      Array.isArray(r.counts) && r.counts.length === r.duration && r.counts.at(-1) === r.count &&
      r.counts.every(n => natural(n) && n <= r.attempts) &&
      r.score === rate(r.scope, r.count, r.duration) &&
      r.accuracy === Math.round(100 * (r.attempts - r.errors) / r.attempts);
  }

  // Counts can decrease when a previously correct character is erased.
  function fastest(r) {
    let gain = 0;
    for (let i = 4; i < r.counts.length; i++) {
      gain = Math.max(gain, r.counts[i] - (r.counts[i - 5] ?? 0));
    }
    return rate(r.scope, gain, 5);
  }

  function summarize(rows) {
    let errors = 0, attempts = 0, ms = 0;
    const groups = new Map();
    for (const r of rows) {
      ms += r.duration * 1000;
      errors += r.errors;
      attempts += r.attempts;
      const key = recordKey(r.scope, r.duration);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(r);
    }
    const stats = Array.from(groups.values(), items => {
      const {scope, duration} = items[0];
      const recent = items.slice(0, 10).map(r => r.score);
      const average = list => Math.round(list.reduce((a, b) => a + b, 0) / list.length);
      return {
        scope, duration, total:items.length, recent, mean:average(recent),
        change:recent.length === 10 ? average(recent.slice(0, 5)) - average(recent.slice(5)) : null
      };
    });
    return {ms, stats, accuracy:attempts ? Math.round(100 * (attempts - errors) / attempts) : null};
  }

  function create({read, write, onError}) {
    const store = TypePracticeStore.create("speed", onError);
    const rows = [];
    const known = new Set();
    function refresh() {
      for (const item of store.records(known)) {
        known.add(item.id);
        if (valid(item)) rows.push(item);
      }
      rows.sort((a,b) => Date.parse(b.finishedAt) - Date.parse(a.finishedAt));
    }
    refresh();

    function select(scope = "all", duration = 0) {
      return rows.filter(r => (scope === "all" || r.scope === scope) && (!duration || r.duration === duration));
    }
    // v1.12 only saved two numbers. Keep its PB but never invent dated attempts.
    function personal(scope, duration) {
      const old = read(recordKey(scope, duration), {});
      const legacy = natural(old.best) && natural(old.last) ? old : null;
      const list = select(scope, duration);
      if (!list.length) return legacy;
      return {best:list.reduce((n,r) => Math.max(n, r.score), legacy?.best || 0), last:list[0].score};
    }
    function save(scope, duration, draw, result, opponent) {
      if (!result.done || result.ms !== duration * 1000 || !result.attempts) return null;
      const {score, accuracy, counts, count, attempts, errors, backspaces} = result;
      const item = {scope, duration, score, accuracy, count, attempts, errors, backspaces, counts:counts.slice(),
        seed:draw.seed, deckId:draw.deckId, opponentId:opponent?.id, finishedAt:new Date().toISOString()};
      if (!valid(item)) return null;
      const best = Math.max(personal(scope, duration)?.best || 0, score);
      const record = store.saveResult(item);
      rows.unshift(record);
      known.add(record.id);
      write(recordKey(scope, duration), {best, last:score});
      return record;
    }
    return {select, personal, save, refresh, prefix:store.recordsPrefix};
  }
  window.TypeSpeedRecords = {create, valid, summarize, rate, fastest, chars, unit};
})();
