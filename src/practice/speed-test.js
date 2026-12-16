(() => {
  "use strict";

  const seconds = [15, 30, 60, 120];
  const labels = { en:"英文", zh:"中文" };
  const levels = ["基础", "拓展", "进阶", "高级"];
  const thresholds = { zh:[0,10,30,60], en:[0,15,40,80] };
  const levelFor = (scope, completed) => thresholds[scope].findLastIndex(min => completed >= min);
  // Every shuffled block has 20 words. English changes gently, Chinese is opt-in.
  const mixes = {
    en:[[20], [18,2], [16,3,1], [14,3,2,1]],
    zh:[[20], [12,8], [8,5,7], [5,4,5,6]]
  };

  const challenges = {
    daily: {name:"每日挑战", duration:60, mix:[15,5], hint:"60 秒 · 同一天，同语言，同一组词"},
    streak: {name:"极限模式", duration:0, mix:[16,4], hint:"不限时 · 第一次输错即结束"},
    endurance: {name:"耐力模式", duration:300, mix:[15,5], hint:"5 分钟 · 看看最后一分钟能否保持速度"},
    hard: {name:"难词挑战", duration:60, mix:[9,11], hint:"60 秒 · 长词与易错词"}
  };
  // Keep special modes and their saved results dormant until they are ready.
  const challengesEnabled = false;
  const availableChallenges = challengesEnabled ? challenges : {};
  const eventFor = r => r.challenge || r.duration;
  function dateSeed(date = new Date()) {
    return date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate();
  }

  function restore({scope, seed, level = 0, slot = null, deckId, challenge}) {
    const draw = source(scope, seed, level, slot, challenge);
    if (draw.deckId === deckId) return draw;
    if (challenge) return null;
    // Earlier builds used the full word lists and the same proportions in both languages.
    const oldMix = [[20], [15,5], [12,5,3], [10,5,3,2]];
    const old = source(scope, seed, level, slot, undefined, oldMix[level]);
    return old.deckId === deckId ? old : null;
  }

  function source(scope, seed, level = 0, slot = 0, challenge, oldMix) {
    if (!Object.hasOwn(labels, scope)) throw new RangeError("Unknown speed language");
    if (challenge === "daily") {
      seed ??= dateSeed();
      slot = seed % 4;
    }
    seed ??= Math.floor(Math.random() * 4294967296);
    if (challenge) level = 0;
    const mix = oldMix ?? challenges[challenge]?.mix ?? mixes[scope][level];
    const bank = oldMix ? TypeSpeedWords : challenge === "hard" ? TypeChallengeWords : TypeRegularWords;
    // v1.13 replays use the original course wordlist, shuffle order and fingerprint.
    const legacy = slot === null;
    const pools = legacy
      ? [TypeArticles.list(scope, "wordlist").flatMap(item => item.originalSheet?.targetWords ?? [])]
      : bank[scope].slice(0, mix.length);
    const fingerprint = legacy ? pools[0].join("\n") : JSON.stringify([mix, pools]);
    let hash = 2166136261;
    for (const char of fingerprint) hash = Math.imul(hash ^ char.codePointAt(0), 16777619);
    let state = seed;
    function shuffle(deck) {
      for (let i = deck.length - 1; i > 0; --i) {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
        const j = Math.floor(state / 4294967296 * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
      }
      return deck;
    }
    function bag(pool) {
      // Rotate the opening quarter between rounds. Long tests still use the full pool.
      const deck = legacy ? pool : [
        ...shuffle(pool.filter((_, i) => i % 4 !== slot)),
        ...shuffle(pool.filter((_, i) => i % 4 === slot))
      ];
      let left = legacy ? 0 : deck.length, last;
      return () => {
        if (!left) {
          shuffle(deck);
          left = deck.length;
          if (deck[left - 1] === last) [deck[left - 1], deck[0]] = [deck[0], last];
        }
        last = deck[--left];
        return last;
      };
    }
    const bags = pools.map(bag);
    const order = mix.flatMap((count, i) => Array(count).fill(i));
    let remaining = 0;
    function draw() {
      if (bags.length === 1) return bags[0]() + " ";
      if (!remaining) remaining = shuffle(order).length;
      return bags[order[--remaining]]() + " ";
    }
    return Object.assign(draw, {seed, deckId:hash >>> 0, level, slot, challenge});
  }

  // One uninterrupted deadline, even across focus changes and delayed timer callbacks.
  // Accuracy includes corrected mistakes. Speed counts only retained matches.
  function create({scope, duration, draw = source(scope), now = () => performance.now()}) {
    const target = [], hits = [], samples = [], counts = [];
    let started = null, attempts = 0, errors = 0, count = 0, backspaces = 0;
    const chinese = scope === "zh";
    const tracker = draw.challenge ? null : TypeInsights.tracker(target, null, true, chinese);
    const streak = draw.challenge === "streak";
    const limit = streak ? Infinity : duration * 1000;
    let stoppedAt = null;
    function fill() {
      while (target.length < hits.length + 400) target.push(...draw());
    }
    fill();
    function rate(ms) { return Math.round(count * (chinese ? 60000 : 12000) / Math.max(1000, ms)); }
    function elapsed() {
      const ms = started === null ? 0 : Math.min(limit, (stoppedAt ?? now()) - started);
      if (streak) return ms;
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
    function insert(value, direct = true) {
      if (!value || stoppedAt !== null) return;
      start();
      if (elapsed() >= limit) return;
      const timestamp = now();
      for (const char of value) {
        const i = hits.length;
        const match = target[i] === char || (chinese && target[i] === " " && char === "\u3000");
        tracker?.observe(i, match, timestamp, direct && value.length === 1);
        hits.push(match);
        if (!match) errors++;
        else if (credit(i)) count++;
        attempts++;
        if (streak && !match) {
          stoppedAt = now();
          break;
        }
        fill();
      }
    }
    function erase() {
      tracker?.interrupt();
      if (stoppedAt !== null || elapsed() >= limit || !hits.length) return;
      if (hits.pop() && credit(hits.length)) count--;
      backspaces++;
    }
    function snapshot() {
      const ms = elapsed();
      const done = stoppedAt !== null || ms === limit;
      return {
        running:started !== null && !done, done, ms,
        remaining:streak ? 0 : Math.ceil((limit - ms) / 1000), samples, counts,
        score:streak ? count : rate(ms), cpm:Math.round(count * 60000 / Math.max(1000, ms)),
        accuracy:attempts ? Math.round(100 * (attempts - errors) / attempts) : 100,
        count, attempts, errors, backspaces,
        insights:done && attempts ? tracker?.finish() : undefined
      };
    }
    return { target, hits, start, insert, erase, snapshot, interrupt:() => tracker?.interrupt() };
  }
  window.TypeSpeedTest = { create, source, restore, challenges, challengesEnabled, availableChallenges, eventFor, dateSeed, seconds, labels, levels, thresholds, levelFor };
})();
