(() => {
  "use strict";

  const clips = [
    {file:"01-sigh", weight:1}, {file:"02-tsk", weight:5},
    {file:"03-nasal-exhale", weight:2}, {file:"04-no", weight:4},
    {file:"05-ouch", weight:4}, {file:"06-no-alt", line:true, weight:1},
    {file:"07-yes", line:true, weight:1}, {file:"08-gameover", line:true, weight:1}
  ];
  const gains = {off:0, soft:.34, normal:.64, loud:1};
  const minute = 60000;
  const burstSeconds = 45;
  const restStep = 15;
  const maxSteps = 3;
  function frequency(minSeconds, percent) {
    return {minSeconds, percent, label:"至少 " + minSeconds + " 秒",
      description:burstSeconds + " 秒内错 3 次，有 " + percent + "% 的机会播放。两次误输之间需打对 2 个字符，连续退格不计。" +
        "人声播完先间隔 " + minSeconds + " 秒，每多播一次延长 " + restStep + " 秒，最多 " + (minSeconds + restStep * maxSteps) + " 秒。"};
  }
  const frequencies = {occasional:frequency(75, 40), rare:frequency(135, 22)};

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
      if (play.preview) return;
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
      const wasMuted = prefs.level === "off";
      prefs = {
        level:Object.hasOwn(gains,value?.level) ? value.level : "off",
        frequency:value?.frequency === "rare" ? "rare" : "occasional",
        lines:value?.lines !== false
      };
      if (prefs.level === "off" && !wasMuted) stop();
      else if (current?.preview) {
        current.player.volume = gains[prefs.level === "off" ? "soft" : prefs.level];
      } else if (prefs.level === "off" || current?.clip.line && !prefs.lines) stop();
      else if (current) current.player.volume = gains[prefs.level];
      return {...prefs};
    }
    function select(time) {
      const line = prefs.lines && count >= 2 && time >= nextLineAt && random() < .03;
      const pool = clips.filter(clip => Boolean(clip.line) === line && clip.file !== lastFile);
      let draw = random() * pool.reduce((sum,clip) => sum + clip.weight,0);
      return pool.find(clip => (draw -= clip.weight) < 0) || pool.at(-1);
    }
    function play(clip, preview = false) {
      let play;
      try {
        const player = audio("audio/candidates/" + clip.file + ".wav");
        play = {player, clip, preview, started:false};
        current = play;
        player.volume = gains[preview && prefs.level === "off" ? "soft" : prefs.level];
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
    function preview() {
      if (current) finish(current);
      play(clips[2], true);
    }
    function observe(previous, next) {
      if (next.status !== "running") { stop(); return; }
      if (!previous || prefs.level === "off" || current) return;
      const time = now();
      if (nextLineAt === null) nextLineAt = time + 15 * minute;
      if (next.errors <= previous.errors) return;
      const rule = frequencies[prefs.frequency];
      const steps = Math.min(Math.max(0, count - 1), maxSteps);
      const rest = (rule.minSeconds + steps * restStep) * 1000;
      if (time - ended < rest || next.correct - lastCorrect < 2) return;
      lastCorrect = next.correct;
      errors = errors.filter(at => time - at <= burstSeconds * 1000);
      errors.push(time);
      if (errors.length < 3) return;
      errors = [];
      if (random() < rule.percent / 100) play(select(time));
    }
    return {configure, observe, stop, preview};
  }
  window.TypeReactions = {create, clips, frequencies};
})();
