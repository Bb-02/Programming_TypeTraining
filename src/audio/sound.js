(() => {
  "use strict";

  const volumes = new Map([["off", 0], ["soft", 0.12], ["normal", 0.25], ["loud", 0.44]]);
  const gainDuringVoice = 0.63;
  const lengths = { error: 0.095, correct: 0.065, complete: 0.22, milestone: 0.58, tick: 0.16 };
  const tau = Math.PI * 2;

  function supported(cue) {
    return cue === "type" || Object.hasOwn(lengths, cue);
  }

  function note(age, hz) {
    return age < 0 ? 0 : Math.sin(tau * hz * age) * (1 - Math.exp(-age * 220)) * Math.exp(-age * 27);
  }

  // Prepare each small, mono sound once per device. Rapid typing only needs to
  // start an AudioBufferSourceNode; it never allocates or synthesizes PCM again.
  function buildBuffer(context, cue) {
    if (cue === "type") {
      // Embedding the PCM also supports first-keystroke playback from file://.
      // The audio graph resamples the buffer to the user's device rate.
      const recording = window.TypeKeyboardSample;
      const bytes = Uint8Array.from(atob(recording.pcm16le), char => char.charCodeAt(0));
      const samples = new DataView(bytes.buffer);
      const buffer = context.createBuffer(1, bytes.length / 2, recording.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = samples.getInt16(i * 2, true) / 32768;
      return buffer;
    }
    const seconds = lengths[cue];
    const rate = context.sampleRate;
    const buffer = context.createBuffer(1, Math.ceil(seconds * rate), rate);
    const data = buffer.getChannelData(0);
    let seed = 917;
    let filteredNoise = 0;
    const noiseAlpha = 1 - Math.exp(-tau * 1650 / rate);
    const frequency = cue === "error" ? 176 : 344;
    const decay = cue === "error" ? 49 : 76;
    for (let i = 0; i < data.length; i++) {
      const t = i / rate;
      let sample;
      if (cue === "tick") {
        sample = .21 * note(t, 659.25) + .025 * note(t, 1318.5);
      } else if (cue === "milestone") {
        // A rounded bell strike with a rising fifth. Share the normal effects gain.
        const ring = (age, hz) => age < 0 ? 0 : (1 - Math.exp(-age * 320)) *
          (Math.sin(tau * hz * age) * Math.exp(-age * 9) +
           .24 * Math.sin(tau * hz * 2.01 * age) * Math.exp(-age * 17));
        sample = .43 * ring(t, 392) + .35 * ring(t - .105, 587.33);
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

  function create(initialLevel = "off") {
    let level = volumes.has(initialLevel) ? initialLevel : "off";
    let context = null, master = null;
    let previewContext = null, previewMaster = null;
    let voiceActive = false;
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
      previewMaster = null;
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

    function outputGain(audition = false) {
      const selected = audition && level === "off" ? "soft" : level;
      return volumes.get(selected) * (voiceActive ? gainDuringVoice : 1);
    }

    function fade(device, node, target, seconds) {
      if (!node) return;
      try {
        const gain = node.gain, now = device.currentTime;
        if (gain.cancelAndHoldAtTime) gain.cancelAndHoldAtTime(now);
        else {
          const held = gain.value;
          gain.cancelScheduledValues(now);
          gain.setValueAtTime(held, now);
        }
        gain.setTargetAtTime(target, now, seconds);
      } catch { /* An unplugged output can be reopened on the next gesture. */ }
    }

    function setVoiceActive(active) {
      if (voiceActive === active) return;
      voiceActive = active;
      const seconds = active ? 0.025 : 0.09;
      fade(context, master, outputGain(), seconds);
      fade(previewContext, previewMaster, outputGain(true), seconds);
    }

    function setLevel(next) {
      const nextLevel = volumes.has(next) ? next : "off";
      if (level === nextLevel) return;
      stopPreview();
      level = nextLevel;
      if (level === "off") release();
      else fade(context, master, outputGain(), 0.006);
    }

    function play(cue) {
      if (level === "off" || !context || !supported(cue)) return;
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
        if (!buffers.has(cue)) buffers.set(cue, buildBuffer(context, cue));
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
          master.gain.value = outputGain();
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
      if (!supported(cue)) return;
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
          previewMaster = device.createGain();
          previewMaster.gain.value = outputGain(true);
          previewMaster.connect(device.destination);
          const sample = buildBuffer(device, cue);
          const offsets = cue === "type" ? [0, .13, .31] : [0];
          const startAt = device.currentTime;
          for (const offset of offsets) {
            const source = device.createBufferSource();
            source.buffer = sample;
            source.connect(previewMaster);
            if (offset === offsets.at(-1)) source.onended = finish;
            source.start(startAt + offset);
          }
        }
        if (device.state === "running") start();
        else device.resume().then(start).catch(finish);
      } catch { stopPreview(); }
    }

    return { get level() { return level; }, setLevel, setVoiceActive, unlock, play, preview, stopPreview };
  }

  window.TypeSound = { create };
})();
