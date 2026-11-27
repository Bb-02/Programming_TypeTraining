(() => {
  "use strict";

  const clips = [
    {file:"01-sigh", weight:1}, {file:"02-tsk", weight:5},
    {file:"03-nasal-exhale", weight:2}, {file:"04-no", weight:4},
    {file:"05-ouch", weight:4}, {file:"06-seen-this-before", line:true, weight:1},
    {file:"07-slippery", line:true, weight:1}, {file:"08-couple-of-minutes", line:true, weight:1}
  ];
  const gains = {off:0, soft:.48, normal:.85};
  const minute = 60000;

  function create({now = () => performance.now(), random = Math.random, audio = src => new Audio(src)} = {}) {
    let prefs = {level:"off", frequency:"occasional", lines:true};
    let current = null, count = 0, lastFile = "", ended = -Infinity, nextLineAt = null;
    let errors = [], lastCorrect = -Infinity;

    function clearErrors() {
      errors = [];
      lastCorrect = -Infinity;
    }
    function finish(play) {
      if (current !== play) return;
      current = null;
      clearTimeout(play.deadline);
      play.player.onplaying = play.player.onended = play.player.onerror = null;
      play.player.pause();
      if (play.started) {
        count++;
        lastFile = play.clip.file;
        ended = now();
        if (play.clip.line) nextLineAt = ended + 15 * minute;
      }
      clearErrors();
    }
    function stop() {
      if (current) finish(current);
      clearErrors();
    }
    function configure(value) {
      prefs = {
        level:Object.hasOwn(gains,value?.level) ? value.level : "off",
        frequency:value?.frequency === "rare" ? "rare" : "occasional",
        lines:value?.lines !== false
      };
      if (prefs.level === "off" || current?.clip.line && !prefs.lines) stop();
      else if (current) current.player.volume = gains[prefs.level];
      return {...prefs};
    }
    function select(time) {
      const line = prefs.lines && count >= 2 && time >= nextLineAt && random() < .03;
      const pool = clips.filter(clip => Boolean(clip.line) === line && clip.file !== lastFile);
      let draw = random() * pool.reduce((sum,clip) => sum + clip.weight,0);
      return pool.find(clip => (draw -= clip.weight) < 0) || pool.at(-1);
    }
    function play(clip) {
      let play;
      try {
        const player = audio("audio/candidates/" + clip.file + ".wav");
        play = {player, clip, started:false};
        current = play;
        player.volume = gains[prefs.level];
        player.onplaying = () => {
          if (current !== play) return;
          play.started = true;
          clearTimeout(play.deadline);
        };
        player.onended = player.onerror = () => finish(play);
        // A late file or unavailable output must not replay a stale joke.
        play.deadline = setTimeout(() => finish(play),650);
        player.play().catch(() => finish(play));
      } catch {
        if (play) finish(play);
      }
    }
    function observe(previous, next) {
      if (next.status !== "running") { stop(); return; }
      if (!previous || prefs.level === "off" || current) return;
      const time = now();
      if (nextLineAt === null) nextLineAt = time + 15 * minute;
      if (next.errors <= previous.errors) return;
      const rare = prefs.frequency === "rare";
      const rest = (rare ? 120000 : 60000) + Math.min(count,4)*15000;
      if (time - ended < rest || next.correct - lastCorrect < 2) return;
      lastCorrect = next.correct;
      errors = errors.filter(at => time - at <= 45000);
      errors.push(time);
      if (errors.length < 3) return;
      errors = [];
      if (random() < (rare ? .22 : .40)) play(select(time));
    }
    return {configure, observe, stop};
  }
  window.TypeReactions = {create, clips};
})();
