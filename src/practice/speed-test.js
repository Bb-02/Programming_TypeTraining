(() => {
  "use strict";

  const seconds = [15, 30, 60, 120];
  const labels = { en:"英文", zh:"中文", cpp:"C++", python:"Python", java:"Java", c:"C" };

  // Draw one shuffled deck at a time. Keep the test independent of course order.
  function source(scope, seed = Math.floor(Math.random() * 4294967296)) {
    const words = scope === "zh" || scope === "en";
    const values = words
      ? TypeArticles.list(scope, "wordlist").flatMap(item => item.targetWords)
      : TypeCatalog.unitsFor(scope).flatMap(unit => unit.lessons)
        .flatMap(item => TypeCatalog.getLesson(scope, item.id).phrases)
        .filter(line => /^[ -~]{5,50}$/.test(line));
    const deck = [...new Set(values)];
    // Seed + deck fingerprint reproduce the same prompt without saving typed text.
    let hash = 2166136261;
    for (const char of deck.join("\n")) hash = Math.imul(hash ^ char.codePointAt(0), 16777619);
    let left = 0, last, state = seed;
    function draw() {
      if (!left) {
        for (let i = deck.length - 1; i > 0; --i) {
          state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
          const j = Math.floor(state / 4294967296 * (i + 1));
          [deck[i], deck[j]] = [deck[j], deck[i]];
        }
        left = deck.length;
        if (deck[left - 1] === last) [deck[left - 1], deck[0]] = [deck[0], last];
      }
      last = deck[--left];
      return last + (words ? " " : "\n");
    }
    return Object.assign(draw, {seed, deckId:hash >>> 0});
  }

  // One uninterrupted deadline, even across focus changes and delayed timer callbacks.
  // Accuracy includes corrected mistakes. Speed counts only retained matches.
  function create({scope, duration, draw = source(scope), now = () => performance.now()}) {
    const target = [], hits = [], samples = [], counts = [];
    let started = null, attempts = 0, errors = 0, count = 0, backspaces = 0;
    const chinese = scope === "zh";
    const limit = duration * 1000;
    function fill() {
      while (target.length < hits.length + 400) target.push(...draw());
    }
    fill();
    function rate(ms) { return Math.round(count * (chinese ? 60000 : 12000) / Math.max(1000, ms)); }
    function elapsed() {
      const ms = started === null ? 0 : Math.min(limit, now() - started);
      while ((samples.length + 1) * 1000 <= ms) {
        counts.push(count);
        samples.push(rate((samples.length + 1) * 1000));
      }
      return ms;
    }
    function start() {
      if (started === null) started = now();
    }
    function credit(i) { return !chinese || target[i] !== " "; }
    function insert(value) {
      if (!value) return;
      start();
      if (elapsed() >= limit) return;
      for (const char of value) {
        const i = hits.length;
        const match = target[i] === char || (chinese && target[i] === " " && char === "\u3000");
        hits.push(match);
        if (!match) errors++;
        else if (credit(i)) count++;
        attempts++;
        fill();
      }
    }
    function erase() {
      if (elapsed() >= limit || !hits.length) return;
      if (hits.pop() && credit(hits.length)) count--;
      backspaces++;
    }
    function snapshot() {
      const ms = elapsed();
      return {
        running:started !== null && ms < limit, done:ms === limit, ms,
        remaining:Math.ceil((limit - ms) / 1000), samples, counts,
        score:rate(ms), cpm:Math.round(count * 60000 / Math.max(1000, ms)),
        accuracy:attempts ? Math.round(100 * (attempts - errors) / attempts) : 100,
        count, attempts, errors, backspaces
      };
    }
    return { target, hits, start, insert, erase, snapshot };
  }
  window.TypeSpeedTest = { create, source, seconds, labels };
})();
