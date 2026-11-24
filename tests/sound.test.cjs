const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const script = fs.readFileSync(path.join(__dirname, '..', 'sound.js'), 'utf8');

function audioDevice({ state = 'running', sampleRate = 48000, unavailable = false } = {}) {
  let now = 0;
  const devices = [];
  class Context {
    constructor() {
      this.state = state;
      this.sampleRate = sampleRate;
      this.played = [];
      this.resumes = 0;
      devices.push(this);
    }
    get currentTime() { return now / 1000; }
    createGain() {
      const gain = { setTargetAtTime(value) { this.value = value; } };
      this.gain = gain;
      return { connect() {}, gain };
    }
    createBuffer(channels, length, rate) {
      assert.equal(channels, 1);
      const data = new Float32Array(length);
      return { duration: length / rate, getChannelData() { return data; } };
    }
    createBufferSource() {
      const device = this;
      return {
        connect() {},
        disconnect() {},
        start() { device.played.push(this.buffer); }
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
  vm.runInNewContext(script, { window, performance: { now: () => now } });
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
  sound.setLevel('off');
  sound.play('complete');
  assert.equal(first.state, 'closed');
  assert.equal(first.played.length, 0);
  sound.setLevel('soft');
  sound.unlock();
  assert.equal(device.devices.length, 2);
  assert.equal(device.devices[1].gain.value, softGain);
});

test('the four cues have distinct short envelopes with silent edges and headroom', () => {
  for (const sampleRate of [44100, 48000]) {
    const device = audioDevice({ sampleRate });
    const sound = device.create('normal');
    sound.unlock();
    const context = device.devices[0];
    for (const cue of ['type', 'error', 'correct', 'complete']) sound.play(cue);
    assert.equal(context.played.length, 4);
    assert.equal(new Set(context.played.map(buffer => buffer.duration)).size, 4);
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
