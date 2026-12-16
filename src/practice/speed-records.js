(() => {
  "use strict";

  const { labels, seconds, challenges, eventFor } = TypeSpeedTest;
  const unit = (scope, challenge) => challenge === "streak" ? chars(scope) : scope === "zh" ? "字/分" : "WPM";
  const chars = scope => scope === "zh" ? "字" : "字符";
  const rate = (scope, count, time) => Math.round(count * (scope === "zh" ? 60 : 12) / time);
  const natural = n => Number.isSafeInteger(n) && n >= 0;
  // English expansion affects replay only. Its speed history is continuous.
  const groupLevel = r => !r.challenge && r.scope === "zh" ? (r.level ?? 0) : 0;
  const recordKey = (scope, duration, level = 0) => "speed.record." + scope + "." + duration +
    (scope === "zh" && typeof duration === "number" && level ? "." + level : "");

  function valid(r) {
    if (!r || r.lessonId || typeof r.scope !== "string" || !Object.hasOwn(labels, r.scope)) return false;
    if (r.challenge !== undefined) {
      if (typeof r.challenge !== "string" || !Object.hasOwn(challenges, r.challenge) ||
          r.duration !== challenges[r.challenge].duration || r.level !== 0 || r.slot == null) return false;
    } else if (!seconds.includes(r.duration)) return false;
    const streak = r.challenge === "streak";
    return (
      (r.level === undefined || (natural(r.level) && r.level < TypeSpeedTest.levels.length)) &&
      (r.slot == null ? !r.level : natural(r.slot) && r.slot < 4) &&
      typeof r.finishedAt === "string" && Number.isFinite(Date.parse(r.finishedAt)) &&
      [r.count, r.attempts, r.errors, r.backspaces, r.seed, r.deckId].every(natural) &&
      r.attempts > 0 && r.errors + r.count <= r.attempts && r.backspaces <= r.attempts &&
      Array.isArray(r.counts) && r.counts.length === r.duration &&
      (streak ? natural(r.elapsedMs) && r.errors === 1 && r.score === r.count :
        r.counts.at(-1) === r.count && r.score === rate(r.scope, r.count, r.duration)) &&
      r.counts.every(n => natural(n) && n <= r.attempts) &&
      r.accuracy === Math.round(100 * (r.attempts - r.errors) / r.attempts));
  }

  // Counts can decrease when a previously correct character is erased.
  function fastest(r) {
    let gain = 0;
    for (let i = 4; i < r.counts.length; i++) {
      gain = Math.max(gain, r.counts[i] - (r.counts[i - 5] ?? 0));
    }
    return rate(r.scope, gain, 5);
  }

  function celebration(result, old, first) {
    if (!result || result.challenge || result.score <= 0) return null;
    if (first) return "first";
    if (!old || result.score <= old.best) return null;
    const gain = result.score - old.best;
    const minimum = result.scope === "zh" ? 10 : 5;
    return gain >= minimum && gain * 100 >= old.best * 15 ? "confetti" : "applause";
  }

  // Only call with one group, newest first. Use net retained characters for
  // each third, not the cumulative speeds displayed by the live graph.
  function analyze(items) {
    const [latest, previous] = items;
    const recent = items.slice(0, 5);
    const seconds = latest.duration / 3;
    const thirds = recent.map(r => [0, 1, 2].map(i =>
      r.counts[(i + 1) * seconds - 1] - (r.counts[i * seconds - 1] ?? 0)));
    const pace = [0, 1, 2].map(i => rate(latest.scope,
      thirds.reduce((sum, row) => sum + row[i], 0), seconds * recent.length));
    // Ignore tiny samples and changes of only a couple of characters.
    let faster = 0, slower = 0;
    for (const [start,,end] of thirds) {
      if (start < 5 || Math.abs(end - start) < Math.max(3, start * .2)) continue;
      if (end > start) faster++;
      else slower++;
    }
    const needed = Math.max(3, Math.ceil(recent.length * .8));
    const shift = faster >= needed ? faster : slower >= needed ? -slower : 0;
    const metrics = previous ? [
      ["速度", previous.score, latest.score, unit(latest.scope)],
      ["准确率", previous.accuracy, latest.accuracy, "%"],
      ["退格", previous.backspaces, latest.backspaces, "次"]
    ] : [];
    const findings = TypeInsights.weaknesses(items, r => r.scope, true);
    return {pace, shift, rounds:recent.length, metrics, findings};
  }

  function accuracyOf(rows) {
    const attempts = rows.reduce((sum, r) => sum + r.attempts, 0);
    const errors = rows.reduce((sum, r) => sum + r.errors, 0);
    return attempts ? Math.round(100 * (attempts - errors) / attempts) : null;
  }
  const average = list => Math.round(list.reduce((a, b) => a + b, 0) / list.length);

  // Rows arrive newest first. Map insertion order ranks groups by last use.
  function summarize(rows) {
    let ms = 0;
    const groups = new Map();
    for (const r of rows) {
      ms += r.challenge === "streak" ? r.elapsedMs : r.duration * 1000;
      const key = recordKey(r.scope, eventFor(r), r.level);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(r);
    }
    const stats = Array.from(groups.values(), items => {
      const {scope, duration, challenge} = items[0];
      const level = groupLevel(items[0]);
      const recent = items.slice(0, 10).map(r => r.score);
      return {
        scope, duration, challenge, level, total:items.length, recent, mean:average(recent), sample:items.slice(0, 20),
        change:recent.length === 10 ? average(recent.slice(0, 5)) - average(recent.slice(5)) : null
      };
    });
    return {ms, stats, accuracy:accuracyOf(rows)};
  }

  function overview(rows) {
    const result = [];
    for (const scope of Object.keys(labels)) {
      const recent = rows.filter(r => r.scope === scope && !r.challenge).slice(0, 20);
      if (!recent.length) continue;
      const {stats, accuracy} = summarize(recent);
      const attempts = recent.reduce((sum, r) => sum + r.attempts, 0);
      const erased = recent.reduce((sum, r) => sum + r.backspaces, 0);
      const summary = {scope, rounds:recent.length, accuracy, perHundred:Math.round(1000 * erased / attempts) / 10};

      // Compare equal blocks in the most frequently tested condition only.
      const main = stats.reduce((a, b) => a.total >= b.total ? a : b);
      const n = Math.min(5, Math.floor(main.total / 2));
      if (n >= 3) {
        const before = main.sample.slice(n, 2 * n), after = main.sample.slice(0, n);
        const mean = list => average(list.map(r => r.score));
        summary.progress = {duration:main.duration, level:main.level, size:n, metrics:[
          ["均速", mean(before), mean(after), unit(scope)],
          ["准确率", accuracyOf(before), accuracyOf(after), "%"]
        ]};
      }

      // Only surface a weakness here if the same issue recurs at different test lengths.
      const findings = TypeInsights.weaknesses(recent, r => r.scope, true);
      for (const finding of findings) {
        const field = finding.reason === "slow" ? "slow" : "misses";
        const affected = recent.filter(r => r.insights?.version === 1 &&
          r.insights[finding.kind]?.[finding.target]?.[field] > 0);
        const durations = new Set(affected.map(r => r.duration));
        if (durations.size < 2) continue;
        summary.common = {...finding, durations:[...durations].sort((a, b) => a - b)};
        break;
      }
      result.push(summary);
    }
    return result;
  }

  function create({read, write, onError, includeChallenges = TypeSpeedTest.challengesEnabled}) {
    const store = TypePracticeStore.create("speed", onError);
    const rows = [];
    const known = new Set();
    function refresh() {
      for (const item of store.records(known)) {
        known.add(item.id);
        if ((includeChallenges || !item.challenge) && valid(item)) rows.push(item);
      }
      rows.sort((a,b) => Date.parse(b.finishedAt) - Date.parse(a.finishedAt));
    }
    refresh();

    function select(scope = "all", event = 0, level) {
      return rows.filter(r => (scope === "all" || r.scope === scope) && (!event || eventFor(r) === event) &&
        (level === undefined || r.scope === "en" || groupLevel(r) === level));
    }
    function completed(scope) {
      return rows.filter(r => r.scope === scope && !r.challenge).length;
    }
    const unlockedLevel = () => TypeSpeedTest.levelFor("zh", completed("zh"));
    // v1.12 only saved two numbers. Keep its PB but never invent dated attempts.
    function personal(scope, event, level = 0) {
      const old = read(recordKey(scope, event, level), {});
      const legacy = natural(old.best) && natural(old.last) ? old : null;
      const list = select(scope, event, level);
      if (!list.length) return legacy;
      return {best:list.reduce((n,r) => Math.max(n, r.score), legacy?.best || 0), last:list[0].score};
    }
    function hasResult() {
      if (rows.some(r => !r.challenge && r.score > 0)) return true;
      // Older installs can have personal bests without individual rounds.
      return Object.keys(labels).some(scope => seconds.some(time => personal(scope, time)?.best > 0));
    }
    function save(scope, duration, draw, result, opponent) {
      if (!includeChallenges && draw.challenge) return null;
      if (!result.done || (draw.challenge !== "streak" && result.ms !== duration * 1000) || !result.attempts) return null;
      const {score, accuracy, counts, count, attempts, errors, backspaces} = result;
      const item = {scope, duration, score, accuracy, count, attempts, errors, backspaces, counts:counts.slice(), insights:result.insights,
        challenge:draw.challenge, elapsedMs:Math.round(result.ms), level:draw.level, slot:draw.slot, seed:draw.seed, deckId:draw.deckId, opponentId:opponent?.id, finishedAt:new Date().toISOString()};
      if (!valid(item)) return null;
      const best = Math.max(personal(scope, eventFor(item), draw.level)?.best || 0, score);
      const record = store.saveResult(item);
      rows.unshift(record);
      known.add(record.id);
      write(recordKey(scope, eventFor(item), draw.level), {best, last:score});
      return record;
    }
    return {select, completed, unlockedLevel, personal, hasResult, save, refresh, prefix:store.recordsPrefix};
  }
  window.TypeSpeedRecords = {create, valid, summarize, analyze, overview, rate, fastest, chars, unit, celebration};
})();
