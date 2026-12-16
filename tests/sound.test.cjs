const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const script = fs.readFileSync(path.join(__dirname, '..', 'src/audio/sound.js'), 'utf8');
const keyboardSample = fs.readFileSync(path.join(__dirname, '..', 'src/audio/keyboard-sample.js'), 'utf8');

function audioDevice({ state = 'running', sampleRate = 48000, unavailable = false, canHold = true } = {}) {
  let now = 0;
  const devices = [];
  class Context {
    constructor() {
      this.state = state;
      this.sampleRate = sampleRate;
      this.played = [];
      this.sources = [];
      this.resumes = 0;
      devices.push(this);
    }
    get currentTime() { return now / 1000; }
    createGain() {
      const gain = {
        events: [],
        setTargetAtTime(value, at, seconds) {
          this.events.push(['target', value, at, seconds]);
          this.value = value;
        },
        cancelScheduledValues(at) { this.events.push(['cancel', at]); },
        setValueAtTime(value, at) { this.events.push(['set', value, at]); this.value = value; }
      };
      if (canHold) gain.cancelAndHoldAtTime = at => gain.events.push(['hold', at]);
      this.gain = gain;
      return { connect() {}, gain };
    }
    createBuffer(channels, length, rate) {
      assert.equal(channels, 1);
      const data = new Float32Array(length);
      return { sampleRate:rate, duration: length / rate, getChannelData() { return data; } };
    }
    createBufferSource() {
      const device = this;
      return {
        connect() {},
        disconnect() {},
        start(time) {
          device.played.push(this.buffer);
          device.sources.push({time, node:this});
        }
      };
    }
    resume() {
      this.resumes++;
      return new Promise((resolve, reject) => {
        this.allow = () => { this.state = 'running'; resolve(); };
        this.deny = reject;
      });
    }
    close() { this.state = 'closed'; return Promise.resolve(); }
  }
  const window = unavailable ? {} : { AudioContext: Context };
  vm.runInNewContext(keyboardSample, {window});
  vm.runInNewContext(script, {window, atob, performance: {now: () => now}});
  return { devices, create: window.TypeSound.create, advance: ms => { now += ms; } };
}

test('off is silent by default, output starts only on a gesture, and muting releases the device', () => {
  const device = audioDevice();
  const sound = device.create('invalid');
  assert.equal(sound.level, 'off');
  sound.unlock();
  sound.play('type');
  sound.setLevel('soft');
  sound.play('type');
  assert.equal(device.devices.length, 0);
  sound.unlock();
  const first = device.devices[0];
  const softGain = first.gain.value;
  sound.setLevel('normal');
  assert.ok(first.gain.value > softGain && first.gain.value < 1);
  const mediumGain = first.gain.value;
  sound.setLevel('loud');
  assert.ok(first.gain.value > mediumGain && first.gain.value <= 1);
  sound.setLevel('off');
  sound.play('complete');
  assert.equal(first.state, 'closed');
  assert.equal(first.played.length, 0);
  sound.setLevel('soft');
  sound.unlock();
  assert.equal(device.devices.length, 2);
  assert.equal(device.devices[1].gain.value, softGain);
});

test('keyboard previews use the same keystroke and gain as practice at each audible level', () => {
  for (const level of ['soft', 'normal', 'loud']) {
    const device = audioDevice();
    const sound = device.create(level);
    sound.unlock();
    sound.play('type');
    sound.preview();
    const [practice, preview] = device.devices;
    assert.equal(preview.gain.value, practice.gain.value);
    assert.deepEqual(preview.played[0].getChannelData(0), practice.played[0].getChannelData(0));
  }
});

test('normal keystrokes use the captured press and release at their original speed on different output devices', () => {
  const window = {};
  vm.runInNewContext(keyboardSample, {window});
  const pcm = Buffer.from(window.TypeKeyboardSample.pcm16le, 'base64');
  const expected = Float32Array.from({length:pcm.length / 2}, (_, i) => pcm.readInt16LE(i * 2) / 32768);
  for (const sampleRate of [44100, 48000]) {
    const device = audioDevice({sampleRate});
    const sound = device.create('normal');
    sound.unlock();
    sound.play('type');
    const sample = device.devices[0].played[0];
    assert.equal(sample.sampleRate, window.TypeKeyboardSample.sampleRate);
    assert.deepEqual(sample.getChannelData(0), expected);
    assert.ok(sample.duration > .15 && sample.duration < .22);
  }
});

test('speech ducks the keyboard smoothly and releases to the currently selected volume', () => {
  const device = audioDevice();
  const sound = device.create('normal');
  sound.unlock();
  const {gain} = device.devices[0];
  device.advance(100);
  sound.setVoiceActive(true);
  sound.setVoiceActive(true);
  assert.equal(sound.level, 'normal');
  assert.deepEqual(gain.events, [['hold', .1], ['target', .25 * .63, .1, .025]]);
  device.advance(10);
  sound.setLevel('loud');
  assert.equal(gain.value, .44 * .63);
  device.advance(10);
  sound.setVoiceActive(false);
  assert.deepEqual(gain.events.slice(-2), [['hold', .12], ['target', .44, .12, .09]]);
  device.advance(10);
  sound.setVoiceActive(true);
  assert.deepEqual(gain.events.slice(-2), [['hold', .13], ['target', .44 * .63, .13, .025]]);
});

test('speech never opens an output and the preview and newly opened devices follow the current speech state', () => {
  const device = audioDevice({canHold:false});
  const sound = device.create();
  sound.setVoiceActive(true);
  sound.unlock();
  assert.equal(device.devices.length, 0);
  sound.preview();
  const preview = device.devices[0];
  assert.equal(preview.gain.value, .12 * .63);
  device.advance(200);
  sound.setVoiceActive(false);
  assert.deepEqual(preview.gain.events, [['cancel', .2], ['set', .12 * .63, .2], ['target', .12, .2, .09]]);
  sound.stopPreview();
  sound.setVoiceActive(true);
  sound.setLevel('normal');
  assert.equal(device.devices.length, 1);
  sound.unlock();
  assert.equal(device.devices[1].gain.value, .25 * .63);
  sound.setLevel('off');
  sound.setVoiceActive(false);
  assert.equal(device.devices[1].state, 'closed');
  assert.equal(device.devices.length, 2);
  sound.setLevel('soft');
  sound.unlock();
  assert.equal(device.devices[2].gain.value, .12);
});

test('auditioning while muted plays a short phrase and never enables automatic sound', () => {
  const device = audioDevice();
  const sound = device.create();
  sound.preview();
  const [first] = device.devices;
  assert.equal(sound.level, 'off');
  assert.equal(first.gain.value, .12);
  assert.equal(first.played.length, 3);
  assert.ok(first.sources[0].time < first.sources[1].time && first.sources[1].time < first.sources[2].time);
  sound.preview();
  const second = device.devices[1];
  assert.equal(first.state, 'closed');
  // A late ended event from the first preview leaves its replacement playing.
  first.sources.at(-1).node.onended();
  assert.equal(second.state, 'running');
  second.sources.at(-1).node.onended();
  assert.equal(second.state, 'closed');
  sound.unlock();
  sound.play('type');
  assert.equal(device.devices.length, 2);
});

test('leaving settings cancels an audition even while its audio device is waking', async () => {
  const device = audioDevice({state:'suspended'});
  const sound = device.create('normal');
  sound.preview();
  const first = device.devices[0];
  sound.stopPreview();
  assert.equal(first.state, 'closed');
  first.allow();
  await new Promise(setImmediate);
  assert.equal(first.played.length, 0);
  sound.preview();
  const next = device.devices[1];
  device.advance(1500);
  next.allow();
  await new Promise(setImmediate);
  assert.equal(next.played.length, 0);
  assert.equal(next.state, 'closed');
});

test('typing and countdown cues have distinct short envelopes with silent edges and headroom', () => {
  for (const sampleRate of [44100, 48000]) {
    const device = audioDevice({ sampleRate });
    const sound = device.create('normal');
    sound.unlock();
    const context = device.devices[0];
    const cues = ['type', 'error', 'correct', 'complete', 'tick'];
    for (const cue of cues) sound.play(cue);
    assert.equal(context.played.length, cues.length);
    assert.equal(new Set(context.played.map(buffer => buffer.duration)).size, cues.length);
    for (const buffer of context.played) {
      const samples = buffer.getChannelData(0);
      assert.ok(buffer.duration < 0.25 && Math.abs(samples[0]) === 0 && Math.abs(samples.at(-1)) === 0);
      const peak = samples.reduce((max, sample) => Math.max(max, Math.abs(sample)), 0) * context.gain.value;
      assert.ok(peak > 0.02 && peak < 0.25);
    }
  }
});

test('fast errors do not pile up and ordinary typing reuses its samples', () => {
  const device = audioDevice();
  const sound = device.create('soft');
  sound.unlock();
  const context = device.devices[0];
  for (let i = 0; i < 4; i++) {
    sound.play('type');
    device.advance(40);
  }
  assert.equal(context.played.length, 4);
  assert.equal(new Set(context.played).size, 1);
  for (let i = 0; i < 5; i++) {
    sound.play('error');
    device.advance(25);
  }
  sound.play('correct');
  sound.play('unknown');
  assert.equal(context.played.length, 7);
});

test('a delayed, denied or muted unlock never replays a backlog', async () => {
  const device = audioDevice({ state: 'suspended' });
  const sound = device.create('soft');
  sound.unlock();
  const context = device.devices[0];
  sound.play('type');
  sound.unlock();
  assert.equal(context.resumes, 1);
  context.deny();
  await new Promise(setImmediate);
  sound.unlock();
  sound.play('error');
  device.advance(1000);
  context.allow();
  await new Promise(setImmediate);
  assert.equal(context.played.length, 0);

  context.state = 'suspended';
  sound.unlock();
  sound.play('type');
  sound.play('complete');
  context.allow();
  await new Promise(setImmediate);
  assert.equal(context.played.length, 1);
  assert.ok(context.played[0].duration > 0.2);

  context.state = 'suspended';
  sound.unlock();
  sound.play('error');
  sound.setLevel('off');
  context.allow();
  await new Promise(setImmediate);
  assert.equal(context.played.length, 1);
});

test('typing can continue without Web Audio or after the device closes', () => {
  const silent = audioDevice({ unavailable: true }).create('normal');
  silent.unlock();
  silent.play('error');
  const device = audioDevice();
  const sound = device.create('soft');
  sound.unlock();
  device.devices[0].close();
  sound.unlock();
  sound.play('type');
  assert.equal(device.devices[1].played.length, 1);
});
