const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const scripts = ['src/practice/engine.js', 'src/audio/reactions.js'].map(name => fs.readFileSync(path.join(__dirname, '..', name), 'utf8'));

// Drive the real textarea handlers, including native input and IME events.
function room(draw = () => 0) {
  const players = [], voiceActivity = [], deadlines = new Set();
  let time = 0, state;
  const window = {};
  const sandbox = {window, performance:{now:() => time}, queueMicrotask,
    setInterval() { return 1; }, clearInterval() {},
    setTimeout(fn, ms) { fn.delay = ms; deadlines.add(fn); return fn; }, clearTimeout(fn) { deadlines.delete(fn); }};
  vm.runInNewContext(scripts.join('\n'), sandbox);
  const reactions = window.TypeReactions.create({
    now:() => time, random:draw, onVoiceActive:active => voiceActivity.push(active),
    audio:src => {
      const player = {src, play:() => Promise.resolve(), pause:() => { player.paused = true; }};
      players.push(player);
      return player;
    }
  });
  const engine = window.TypeEngine.create({onChange(next, gesture) {
    reactions.observe(state, next, gesture);
    state = next;
  }});
  const field = Object.assign(new EventTarget(), {value:'', setAttribute() {}, setSelectionRange() {}});
  engine.bind(field);
  function event(type, props = {}) {
    field.dispatchEvent(Object.assign(new Event(type, {cancelable:true}), props));
  }
  function insert(text, inputType = 'insertText') {
    field.value += text;
    event('input', {inputType, data:text});
  }
  function type(text) { for (const ch of text) insert(ch); }
  function back(repeat = false) { event('keydown', {key:'Backspace', repeat}); }
  function beat() {
    for (const timer of deadlines) if (timer.delay === 320) { deadlines.delete(timer); timer(); }
  }
  function retry(wait = true) {
    engine.start('index;');
    type('indx');
    back();
    type('x');
    if (wait) beat();
  }
  function finish() {
    const player = players.at(-1);
    player.onplaying();
    player.onended();
  }
  const names = () => players.map(p => path.basename(p.src, '.wav'));
  return {reactions, engine, event, insert, type, back, beat, retry, finish, names, field, players, voiceActivity, deadlines,
    advance:ms => { time += ms; }};
}

test('speed PB applause bypasses the course lottery but respects volume, range and playback', () => {
  const r = room(() => 1);
  assert.equal(r.reactions.celebrateRecord('applause'), false);
  r.reactions.configure({level:'normal', lines:false});
  assert.equal(r.reactions.celebrateRecord('applause'), false);
  r.reactions.configure({level:'normal', lines:true, frequency:'rare'});
  assert.equal(r.reactions.celebrateRecord('applause'), true);
  assert.equal(r.players[0].volume, .25);
  assert.equal(r.reactions.celebrateRecord('applause'), false);
  r.finish();
  assert.equal(r.reactions.celebrateRecord('applause'), true);
  r.reactions.stop();
  assert.ok(r.players[1].paused);
  assert.deepEqual(r.names(), ['applause', 'applause']);
  assert.deepEqual(r.voiceActivity, []);
});

test('first, occasional and large speed rewards use one quiet clip without consecutive random cheers', () => {
  const r = room(() => 0);
  r.reactions.configure({level:'normal', lines:true});
  for (const reward of ['first', 'applause', 'applause', 'applause', 'confetti', 'applause']) {
    assert.equal(r.reactions.celebrateRecord(reward), true);
    r.finish();
  }
  assert.deepEqual(r.names(), ['poppers','applause','cheer','applause','celebration','applause']);
  assert.ok(r.players.every(player => player.volume > 0 && player.volume <= .25));
  assert.deepEqual(r.voiceActivity, []);
});

test('the same real typo at the same letter in a later copy of a word gets the dry comment', () => {
  for (const [second, typed, expected] of [
    ['return', 'retr', ['interesting']], ['return', 'retx', []], ['return', 'rex', []],
    ['retail', 'retr', []], ['Return', 'Retr', []]
  ]) {
    const r = room();
    r.reactions.configure({level:'soft'});
    r.engine.start('return ' + second + ';');
    r.type('retr'); r.back(); r.type('urn '); r.type(typed);
    r.beat();
    assert.deepEqual(r.names(), expected);
  }
});

test('only deleting and retyping that same mistake promptly gets the retry line', () => {
  const r = room();
  r.reactions.configure({level:'normal'});
  r.retry();
  assert.deepEqual(r.names(), ['didnt-work']);
  for (const variant of ['different', 'late', 'held backspace', 'wrong suffix', 'isolated key']) {
    const run = room();
    run.reactions.configure({level:'normal'});
    run.engine.start(variant === 'isolated key' ? 'i f j' : 'index;');
    run.type(variant === 'isolated key' ? 'x' : 'indx');
    if (variant === 'wrong suffix') { run.type('x'); run.back(); }
    run.back(variant === 'held backspace');
    if (variant === 'late') run.advance(10000);
    run.type(variant === 'different' ? 'q' : 'x');
    run.beat();
    assert.deepEqual(run.names(), [], variant);
  }
});

test('recovery means a clean later occurrence, including when its last key finishes the round', () => {
  for (const ending of ['', ';']) {
    const r = room();
    r.reactions.configure({level:'soft'});
    r.engine.start('index index' + ending);
    r.type('indx'); r.back(); r.type('ex index');
    if (!ending) {
      assert.deepEqual(r.names(), []);
      assert.equal(r.reactions.finishRound(false), true);
    }
    assert.deepEqual(r.names(), ['well-done']);
  }
  const r = room();
  r.reactions.configure({level:'soft'});
  r.engine.start('index index;');
  r.type('indx'); r.back(); r.type('ex indq'); r.back(); r.type('ex');
  assert.deepEqual(r.names(), []);

  // A missed draw is still a completed recovery. Several clean copies do not reroll it.
  let rolls = 0;
  const repeat = room(() => { rolls++; return .99; });
  repeat.reactions.configure({level:'soft'});
  repeat.engine.start('index index index index;');
  repeat.type('indx'); repeat.back(); repeat.type('ex index index index;');
  repeat.reactions.finishRound(false);
  assert.equal(rolls, 1);
});

test('IME, batch insertion, backtracking and unrelated misses cannot produce a situational line', async () => {
  for (const method of ['batch error', 'IME error', 'batch success', 'backtracking', 'pause', 'unrelated']) {
    const r = room();
    r.reactions.configure({level:'soft'});
    r.engine.start('index index;');
    if (method === 'IME error') {
      r.type('ind'); r.event('compositionstart'); r.field.value += 'x';
      r.event('compositionend'); await Promise.resolve(); r.back(); r.type('ex index');
    } else if (method === 'batch error') {
      r.insert('indx'); r.back(); r.type('ex index');
    } else {
      r.type('indx'); r.back(); r.type('ex ');
      if (method === 'batch success') { r.insert('in'); r.type('dex'); }
      if (method === 'backtracking') { r.type('in'); r.back(); r.back(); r.type('index'); }
      if (method === 'pause') { r.engine.pause(); r.engine.resume(); r.type('index'); }
      if (method === 'unrelated') { r.type('z'); r.back(); r.type('ir'); r.back(); r.type('ndex'); }
    }
    r.beat();
    assert.deepEqual(r.names(), [], method);
  }
});

test('applause prioritizes an eligible personal best and is never treated as speech', () => {
  const r = room();
  r.reactions.configure({level:'normal'});
  r.engine.start('index index');
  r.type('indx'); r.back(); r.type('ex index');
  assert.equal(r.reactions.finishRound(true), true);
  r.finish();
  assert.deepEqual(r.voiceActivity, []);
  assert.deepEqual(r.names(), ['applause']);
  assert.equal(r.reactions.finishRound(true), false, 'showing the same results again cannot replay a reward');
  r.engine.start('index;'); r.type('index;');
  assert.equal(r.reactions.finishRound(true), false, 'a new record still respects the cooldown');
  r.advance(75000);
  r.engine.start('index;'); r.type('index;');
  assert.equal(r.reactions.finishRound(false), false);
  r.engine.start('index;'); r.type('indx'); r.back(); r.type('x'); r.beat(); r.back(); r.type('ex;');
  assert.equal(r.reactions.finishRound(true), true);
  assert.deepEqual(r.names(), ['applause', 'didnt-work'], 'no overlap at completion');
});

test('the optional aside leaves half a beat, never queues, and is cancelled when its context is gone', () => {
  for (const exit of ['mute','pause','new lesson','preview','finish','keep typing']) {
    const r = room();
    r.reactions.configure({level:'normal'});
    r.retry(false);
    const [lateTimer] = r.deadlines;
    assert.deepEqual(r.names(), []);
    assert.deepEqual(r.voiceActivity, []);
    if (exit === 'mute') r.reactions.configure({level:'off'});
    if (exit === 'pause') r.engine.pause();
    if (exit === 'new lesson') r.engine.start('another word');
    if (exit === 'preview') r.reactions.preview();
    if (exit === 'finish' || exit === 'keep typing') {
      r.back(); r.type('ex');
      if (exit === 'finish') r.type(';');
    }
    r.beat();
    lateTimer();
    assert.deepEqual(r.names(), exit === 'keep typing' ? ['didnt-work'] : exit === 'preview' ? ['interesting'] : [], exit);
  }
});

test('the three frequency settings pace eligible moments from playback end, with bounded backoff', () => {
  for (const [frequency, base, probability] of [['rare',135,.22], ['occasional',75,.40], ['frequent',45,.60]]) {
    const r = room(() => probability - .001);
    r.reactions.configure({level:'soft', frequency});
    r.retry();
    for (const extra of [0, 15, 30, 45, 45]) {
      const before = r.players.length;
      r.players.at(-1).onplaying();
      r.advance(10000);
      r.players.at(-1).onended();
      r.advance((base + extra) * 1000 - 1); r.retry();
      assert.equal(r.players.length, before);
      r.advance(1); r.retry();
      assert.equal(r.players.length, before + 1);
    }
    const boundary = room(() => probability);
    boundary.reactions.configure({level:'normal', frequency});
    boundary.retry();
    assert.deepEqual(boundary.names(), []);
  }
  let rolls = 0;
  const r = room(() => { rolls++; return .99; });
  r.reactions.configure({level:'soft'});
  r.retry();
  for (let i = 0; i < 20; i++) { r.back(); r.type('x'); }
  assert.equal(rolls, 1, 'same-position retries are one opportunity');
});

test('short-only preferences keep the sigh and affirmative; full preview cycles all three spoken lines', () => {
  const r = room();
  r.retry();
  assert.deepEqual(r.names(), [], 'automatic reactions are muted by default');
  for (let i = 0; i < 3; i++) { r.reactions.preview(); r.finish(); }
  assert.deepEqual(r.names(), ['interesting','didnt-work','well-done']);
  assert.ok(Math.abs(r.players[0].volume - .12) < 1e-6);
  r.reactions.configure({level:'normal'});
  r.retry();
  assert.equal(r.players.at(-1).volume, .25);
  r.reactions.configure({level:'loud'});
  assert.equal(r.players.at(-1).volume, .44);
  r.reactions.configure({level:'normal', lines:false});
  assert.equal(r.players.at(-1).paused, true);
  r.retry(); r.finish();
  r.advance(75000);
  r.engine.start('index index');
  r.type('indx'); r.back(); r.type('ex index'); r.reactions.finishRound(true);
  assert.deepEqual(r.names().slice(-2), ['01-sigh', '07-yes']);
});

test('keyboard ducking follows audible playback across buffering, recovery and late events', () => {
  const r = room();
  r.reactions.configure({level:'soft'});
  r.retry();
  const [first] = r.players;
  const latePlaying = first.onplaying, lateError = first.onerror, lateWait = first.onwaiting;
  assert.deepEqual(r.voiceActivity, []);
  first.onplaying(); first.onplaying(); first.readyState = 4; first.onstalled();
  assert.deepEqual(r.voiceActivity, [true]);
  first.onwaiting(); first.onwaiting();
  assert.deepEqual(r.voiceActivity, [true, false]);
  first.onplaying();
  assert.equal(r.deadlines.size, 0);
  first.onpause(); first.onplaying();
  r.reactions.preview();
  r.players[1].onplaying();
  latePlaying(); lateWait(); lateError();
  assert.deepEqual(r.voiceActivity, [true, false, true, false, true, false, true]);
  r.players[1].onended();
  r.reactions.stop();
  assert.deepEqual(r.voiceActivity, [true, false, true, false, true, false, true, false]);
});

test('muting, timeout and playback errors never leave the keyboard attenuated', () => {
  const r = room();
  r.reactions.configure({level:'normal'});
  r.reactions.preview(); r.players[0].onerror();
  assert.deepEqual(r.voiceActivity, []);
  r.retry(); r.players[1].onplaying();
  r.reactions.configure({level:'off'});
  assert.deepEqual(r.voiceActivity, [true, false]);
  for (const interrupt of ['onwaiting', 'onerror']) {
    r.reactions.preview();
    const player = r.players.at(-1);
    player.onplaying(); player[interrupt]();
    for (const expire of r.deadlines) expire();
    assert.ok(player.paused);
  }
  assert.deepEqual(r.voiceActivity, [true, false, true, false, true, false]);
});
