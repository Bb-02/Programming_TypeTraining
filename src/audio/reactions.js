(() => {
  "use strict";

  // Per-recording gain at the normal setting, measured against the actual keyboard preview.
  // See assets/audio/README.md for the reference signal and measurement windows.
  const cues = {
    sigh:{file:"01-sigh", gain:.187}, yes:{file:"07-yes", gain:.165},
    interesting:{file:"interesting", gain:.25, extended:true},
    retry:{file:"didnt-work", gain:.25, extended:true},
    recovered:{file:"well-done", gain:.25, extended:true},
    applause:{file:"applause", gain:.25, extended:true},
    cheer:{file:"cheer", gain:.093, extended:true},
    poppers:{file:"poppers", gain:.11, extended:true},
    celebration:{file:"celebration", gain:.106, extended:true}
  };
  // Use the same relative volume steps as the keyboard (0.12, 0.25, 0.44).
  const gains = {off:0, soft:.48, normal:1, loud:1.76};
  const restStep = 15;
  const maxSteps = 3;
  const frequencies = {
    rare:{minSeconds:135, percent:22},
    occasional:{minSeconds:75, percent:40},
    frequent:{minSeconds:45, percent:60}
  };

  function wordAt(text, index) {
    if (index < 0 || index >= text.length || !/[A-Za-z0-9_]/.test(text[index])) return null;
    let start = index, end = index + 1;
    while (start > 0 && /[A-Za-z0-9_]/.test(text[start - 1])) start--;
    while (end < text.length && /[A-Za-z0-9_]/.test(text[end])) end++;
    const word = text.slice(start, end);
    return /^[A-Za-z_][A-Za-z_0-9]{1,47}$/.test(word) ? {word, start, end} : null;
  }

  function create({now = () => performance.now(), random = Math.random, audio = src => new Audio(src),
    onVoiceActive = () => {}} = {}) {
    let prefs = {level:"off", frequency:"occasional", lines:true};
    let current = null, pending = null, count = 0, lastClip = null, ended = -Infinity, previewIndex = 0;
    let directMiss = null, erasedMiss = null, cleanSince = Infinity, frontier = 0;
    let awaitingResult = false, finalPraise = false;
    let lastRecordClip = null;
    const missedWords = new Map(), firstTypoAt = new Map(), offered = new Set();

    function clearRound() {
      missedWords.clear();
      firstTypoAt.clear();
      offered.clear();
      directMiss = erasedMiss = null;
      cleanSince = Infinity;
      frontier = 0;
      awaitingResult = finalPraise = false;
    }
    function setAudible(play, audible) {
      if (play.audible === audible) return;
      play.audible = audible;
      if (!play.record && play.clip !== cues.applause) onVoiceActive(audible);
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
      if (play.preview || play.record) return;
      if (play.started) {
        count++;
        lastClip = play.clip;
        ended = now();
      }
    }
    function stop() {
      cancelPending();
      if (current) finish(current);
      clearRound();
    }
    function cancelPending() {
      if (pending) clearTimeout(pending.timer);
      pending = null;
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
      if ((!prefs.lines && (current?.clip.extended || pending?.clip.extended)) || (prefs.level === "off" && !wasMuted)) stop();
      else if (current?.preview) setVolume(current);
      else if (prefs.level === "off") stop();
      else if (current) setVolume(current);
      return {...prefs};
    }
    function tryCue(cue) {
      if (!cue || current || pending || prefs.level === "off") return;
      const rule = frequencies[prefs.frequency];
      const steps = Math.min(Math.max(0, count - 1), maxSteps);
      if (now() - ended < (rule.minSeconds + steps * restStep) * 1000 || random() >= rule.percent / 100) return;
      const delayed = cue === cues.interesting || cue === cues.retry;
      if (cue !== cues.applause && (!prefs.lines || cue === lastClip)) {
        cue = cue === cues.recovered ? cues.yes : cues.sigh;
      }
      if (delayed) {
        const reaction = {clip:cue};
        pending = reaction;
        reaction.timer = setTimeout(() => {
          if (pending !== reaction) return;
          pending = null;
          play(cue);
        }, 320);
      } else play(cue);
    }
    function play(clip, {preview = false, record = false} = {}) {
      let play;
      try {
        const player = audio("assets/audio/" + clip.file + ".wav");
        play = {player, clip, preview, record, started:false, audible:false, deadline:null};
        current = play;
        setVolume(play);
        player.onplaying = () => {
          if (current !== play) return;
          play.started = true;
          if (play.record) lastRecordClip = clip;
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
      cancelPending();
      if (current) finish(current);
      const lines = [cues.interesting, cues.retry, cues.recovered];
      play(prefs.lines ? lines[previewIndex++ % lines.length] : cues.sigh, {preview:true});
    }
    // One sound per result. Leave at least one ordinary applause between cheers.
    function celebrateRecord(reward) {
      if (!prefs.lines || prefs.level === "off" || current || pending) return false;
      let clip = cues.applause;
      if (reward === "first") clip = cues.poppers;
      else if (reward === "confetti") clip = cues.celebration;
      else if (lastRecordClip === cues.applause && random() < .2) clip = cues.cheer;
      play(clip, {record:true});
      return Boolean(current);
    }
    function classify(previous, next, gesture) {
      const index = previous.index;
      const erased = erasedMiss;
      erasedMiss = null;
      if (gesture === "backspace" && directMiss && !next.wrong && next.index === index &&
          previous.wrong === directMiss.char && index === directMiss.index) erasedMiss = directMiss;
      directMiss = null;

      // Only an uninterrupted first pass through this occurrence earns praise.
      if (gesture === "key" && !previous.wrong && next.index === index + 1 && index >= frontier) {
        cleanSince = Math.min(cleanSince, index);
        if (!/[A-Za-z0-9_]/.test(next.text.charAt(next.index))) {
          const word = wordAt(next.text, index);
          if (word && cleanSince <= word.start && missedWords.get(word.word) < word.start) {
            missedWords.delete(word.word);
            return cues.recovered;
          }
        }
        return null;
      }
      cleanSince = Infinity;
      if (gesture !== "key" || previous.wrong || !/^[!-~]$/.test(next.wrong)) return null;
      const word = wordAt(next.text, index);
      if (!word) return null;
      missedWords.set(word.word, word.start);
      directMiss = {index, char:next.wrong, time:now()};
      const typo = word.word + ":" + (index - word.start) + ":" + next.wrong;
      const first = firstTypoAt.get(typo);
      if (first === undefined) firstTypoAt.set(typo, word.start);
      if (erased && erased.index === index && erased.char === next.wrong && now() - erased.time <= 5000) return cues.retry;
      if (first < word.start) return cues.interesting;
      return null;
    }
    function observe(previous, next, gesture) {
      if (next.status === "ready" || next.status === "paused") { stop(); return; }
      if (!gesture || !previous || prefs.level === "off") return;
      const cue = classify(previous, next, gesture);
      frontier = Math.max(frontier, next.index);
      if (next.status === "complete") {
        cancelPending();
        awaitingResult = true;
        finalPraise = cue === cues.recovered;
      } else if (cue) {
        // No additional draws for retrying the same joke at the same position.
        const opportunity = cue.file + ":" + previous.index;
        if (offered.has(opportunity)) return;
        offered.add(opportunity);
        tryCue(cue);
      }
    }
    function finishRound(isPersonalBest) {
      if (awaitingResult) {
        awaitingResult = false;
        tryCue(isPersonalBest && prefs.lines ? cues.applause : finalPraise ? cues.recovered : null);
      }
      return Boolean(current);
    }
    return {configure, observe, finishRound, celebrateRecord, stop, preview};
  }
  window.TypeReactions = {create, clips:Object.values(cues), frequencies};
})();
