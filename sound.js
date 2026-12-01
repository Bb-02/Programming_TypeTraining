(() => {
  "use strict";

  const volumes = new Map([["off", 0], ["soft", 0.12], ["normal", 0.25], ["loud", 0.44]]);
  const lengths = { type: 0.045, error: 0.095, correct: 0.065, complete: 0.22 };
  const pianoLengths = { type: 0.14, error: 0.17, correct: 0.16, complete: 0.33 };
  const pianoPitches = {type: 523.25, error: 311.13, correct: 392};
  const tau = Math.PI * 2;

  function note(age, hz) {
    return age < 0 ? 0 : Math.sin(tau * hz * age) * (1 - Math.exp(-age * 220)) * Math.exp(-age * 27);
  }

  // Prepare each small, mono sound once per device. Rapid typing only needs to
  // start an AudioBufferSourceNode; it never allocates or synthesizes PCM again.
  function pianoNote(age, hz) {
    if (age < 0) return 0;
    const phase = tau * hz * age;
    const body = .60 * Math.sin(phase) * Math.exp(-age * 19);
    const tine = .21 * Math.sin(phase * 2.01) * Math.exp(-age * 38) +
      .09 * Math.sin(phase * 4.03) * Math.exp(-age * 65);
    return (body + tine) * (1 - Math.exp(-age * 540));
  }

  function buildBuffer(context, cue, tone) {
    const seconds = (tone === "piano" ? pianoLengths : lengths)[cue];
    const rate = context.sampleRate;
    const buffer = context.createBuffer(1, Math.ceil(seconds * rate), rate);
    const data = buffer.getChannelData(0);
    let seed = 917;
    let filteredNoise = 0;
    const noiseAlpha = 1 - Math.exp(-tau * 1650 / rate);
    const frequency = cue === "error" ? 176 : cue === "correct" ? 344 : 274;
    const decay = cue === "error" ? 49 : cue === "correct" ? 76 : 107;
    for (let i = 0; i < data.length; i++) {
      const t = i / rate;
      let sample;
      if (tone === "piano") {
        sample = cue === "complete" ? .8 * pianoNote(t, 392) + .8 * pianoNote(t - .10, 523.25) :
          pianoNote(t, pianoPitches[cue]);
      } else if (cue === "complete") {
        sample = 0.48 * note(t, 392) + 0.4 * note(t - 0.074, 493.88);
      } else {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        filteredNoise += noiseAlpha * ((seed / 2147483648 - 1) - filteredNoise);
        const body = Math.sin(tau * frequency * t) * Math.exp(-decay * t);
        const tap = filteredNoise * Math.exp(-190 * t);
        sample = (0.59 * body + 0.52 * tap) * (1 - Math.exp(-1000 * t));
      }
      // Each buffer returns to zero before playback ends, including at 44.1 kHz.
      data[i] = sample * Math.min(1, (data.length - 1 - i) / (0.005 * rate));
    }
    return buffer;
  }

  function create(initialLevel = "off", initialTone = "keyboard") {
    let level = volumes.has(initialLevel) ? initialLevel : "off";
    let tone = initialTone === "piano" ? "piano" : "keyboard";
    let context = null, master = null;
    let previewContext = null;
    const buffers = new Map();
    let waking = false, pending = null;
    let lastCue = "", lastTime = -Infinity;

    function closeDevice(device) {
      if (device && device.state !== "closed") {
        try { device.close().catch(() => {}); } catch { /* The device has already gone away. */ }
      }
    }
    function stopPreview() {
      const closing = previewContext;
      previewContext = null;
      closeDevice(closing);
    }
    function release() {
      const closing = context;
      context = null;
      master = null;
      pending = null;
      waking = false;
      lastCue = "";
      buffers.clear();
      closeDevice(closing);
    }

    function setLevel(next) {
      const nextLevel = volumes.has(next) ? next : "off";
      if (level !== nextLevel) stopPreview();
      level = nextLevel;
      if (level === "off") release();
      else if (context) {
        try { master.gain.setTargetAtTime(volumes.get(level), context.currentTime, 0.006); }
        catch { /* The engine remains available if an audio device disappears. */ }
      }
    }

    function setTone(next) {
      const selected = next === "piano" ? "piano" : "keyboard";
      if (tone === selected) return;
      stopPreview();
      tone = selected;
      buffers.clear();
      lastCue = "";
    }

    function play(cue) {
      if (level === "off" || !context || !Object.hasOwn(lengths, cue)) return;
      if (context.state !== "running") {
        // Keep only the latest gesture during a short device wake-up. A delayed
        // permission decision must never release a backlog of typing sounds.
        if (waking) pending = { cue, time: performance.now() };
        return;
      }
      pending = null;
      try {
        const now = context.currentTime;
        if (lastCue === cue && now - lastTime < (cue === "error" ? 0.10 : 0.018)) return;
        if (!buffers.has(cue)) buffers.set(cue, buildBuffer(context, cue, tone));
        const voice = context.createBufferSource();
        voice.buffer = buffers.get(cue);
        voice.connect(master);
        voice.onended = () => voice.disconnect();
        voice.start();
        lastTime = now;
        lastCue = cue;
      } catch { /* Sound is optional when the output device is unavailable. */ }
    }

    function unlock() {
      if (level === "off") return;
      try {
        if (context?.state === "closed") release();
        if (!context) {
          const Context = window.AudioContext || window.webkitAudioContext;
          if (!Context) return;
          context = new Context();
          master = context.createGain();
          master.gain.value = volumes.get(level);
          master.connect(context.destination);
        }
        if (context.state === "running" || waking) return;
        const starting = context;
        waking = true;
        starting.resume().then(() => {
          if (context !== starting) return;
          waking = false;
          const latest = pending;
          pending = null;
          if (latest && performance.now() - latest.time <= 120) play(latest.cue);
        }).catch(() => {
          if (context === starting) { waking = false; pending = null; }
        });
      } catch { release(); }
    }

    function preview(cue = "type") {
      if (!Object.hasOwn(lengths, cue)) return;
      stopPreview();
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return;
      try {
        // Auditioning at low volume while muted never wakes the practice device.
        const device = new Context();
        previewContext = device;
        const started = performance.now();
        const finish = () => { if (previewContext === device) stopPreview(); };
        function start() {
          if (previewContext !== device) return;
          if (performance.now() - started > 1000) { finish(); return; }
          const gain = device.createGain();
          gain.gain.value = volumes.get(level === "off" ? "soft" : level);
          gain.connect(device.destination);
          const sample = buildBuffer(device, cue, tone);
          const offsets = cue === "type" ? [0, .13, .31] : [0];
          const startAt = device.currentTime;
          for (const offset of offsets) {
            const source = device.createBufferSource();
            source.buffer = sample;
            source.connect(gain);
            if (offset === offsets.at(-1)) source.onended = finish;
            source.start(startAt + offset);
          }
        }
        if (device.state === "running") start();
        else device.resume().then(start).catch(finish);
      } catch { stopPreview(); }
    }

    return { get level() { return level; }, get tone() { return tone; }, setLevel, setTone, unlock, play, preview, stopPreview };
  }

  window.TypeSound = { create };
})();
