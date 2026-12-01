(() => {
  "use strict";

  // Per-recording gain at the normal setting, measured against the actual keyboard preview.
  // See audio/candidates/README.md for the reference signal and measurement windows.
  const clips = [
    {file:"01-sigh", weight:1, gain:.187}, {file:"02-tsk", weight:5, gain:.437},
    {file:"03-nasal-exhale", weight:2, gain:.129}, {file:"04-no", weight:4, gain:.269},
    {file:"05-ouch", weight:4, gain:.237}, {file:"06-no-alt", line:true, weight:1, gain:.247},
    {file:"07-yes", line:true, weight:1, gain:.165}, {file:"08-gameover", line:true, weight:1, gain:.215}
  ];
  // Use the same relative volume steps as the keyboard (0.12, 0.25, 0.44).
  const gains = {off:0, soft:.48, normal:1, loud:1.76};
  const minute = 60000;
  const burstSeconds = 45;
  const restStep = 15;
  const maxSteps = 3;
  const frequencies = {
    rare:{minSeconds:135, percent:22},
    occasional:{minSeconds:75, percent:40},
    frequent:{minSeconds:45, percent:60}
  };

  function create({now = () => performance.now(), random = Math.random, audio = src => new Audio(src),
    onVoiceActive = () => {}} = {}) {
    let prefs = {level:"off", frequency:"occasional", lines:true};
    let current = null, count = 0, lastFile = "", ended = -Infinity, nextLineAt = null;
    let errors = [], lastCorrect = -Infinity;

    function clearErrors() {
      errors = [];
      lastCorrect = -Infinity;
    }
    function setAudible(play, audible) {
      if (play.audible === audible) return;
      play.audible = audible;
      onVoiceActive(audible);
    }
    function finish(play) {
      if (current !== play) return;
      current = null;
      clearTimeout(play.deadline);
      const player = play.player;
      player.onplaying = player.onended = player.onerror = player.onabort = player.onemptied = null;
      player.onpause = player.onwaiting = player.onstalled = null;
      setAudible(play, false);
      player.pause();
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
    function setVolume(play) {
      const level = play.preview && prefs.level === "off" ? "soft" : prefs.level;
      play.player.volume = play.clip.gain * gains[level];
    }
    function configure(value) {
      const wasMuted = prefs.level === "off";
      prefs = {
        level:Object.hasOwn(gains,value?.level) ? value.level : "off",
        frequency:Object.hasOwn(frequencies, value?.frequency) ? value.frequency : "occasional",
        lines:value?.lines !== false
      };
      if (prefs.level === "off" && !wasMuted) stop();
      else if (current?.preview) setVolume(current);
      else if (prefs.level === "off" || current?.clip.line && !prefs.lines) stop();
      else if (current) setVolume(current);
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
        play = {player, clip, preview, started:false, audible:false, deadline:null};
        current = play;
        setVolume(play);
        player.onplaying = () => {
          if (current !== play) return;
          play.started = true;
          clearTimeout(play.deadline);
          play.deadline = null;
          setAudible(play, true);
        };
        function waitForPlayback() {
          if (current !== play) return;
          setAudible(play, false);
          // Discard a late start or interrupted line before it becomes a stale joke.
          if (play.deadline === null) play.deadline = setTimeout(() => finish(play),650);
        }
        player.onpause = player.onwaiting = waitForPlayback;
        player.onstalled = () => { if (player.readyState < 3) waitForPlayback(); };
        player.onended = player.onerror = player.onabort = player.onemptied = () => finish(play);
        waitForPlayback();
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
