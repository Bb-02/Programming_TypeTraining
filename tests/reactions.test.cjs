const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const script = fs.readFileSync(path.join(__dirname, '..', 'reactions.js'), 'utf8');

function room(draw = () => 0) {
  const players = [], deadlines = new Set();
  const sandbox = {
    window:{},
    setTimeout(fn) { deadlines.add(fn); return fn; },
    clearTimeout(fn) { deadlines.delete(fn); }
  };
  vm.runInNewContext(script, sandbox);
  let time = 0, state = {status:'running', errors:0, correct:0};
  const reactions = sandbox.window.TypeReactions.create({
    now:() => time, random:draw,
    audio:src => {
      const player = {src, play:() => Promise.resolve(), pause:() => { player.paused = true; }};
      players.push(player);
      return player;
    }
  });
  function update(changes) {
    const previous = state;
    state = {...state, ...changes};
    reactions.observe(previous, state);
  }
  const miss = () => update({errors:state.errors + 1});
  function burst() {
    for (let i = 0; i < 3; i++) {
      update({correct:state.correct + 2});
      miss();
    }
  }
  function finish() {
    const player = players.at(-1);
    player.onplaying();
    player.onended();
  }
  return {reactions, update, miss, burst, finish, players, deadlines, advance:ms => { time += ms; }};
}

test('a manual voice preview respects volume, never overlaps and does not count toward the next reaction', () => {
  const r = room();
  r.reactions.preview();
  const [first] = r.players;
  assert.ok(first.volume > 0);
  first.onplaying();
  const lateEnd = first.onended;
  r.reactions.preview();
  assert.ok(first.paused);
  lateEnd();
  assert.ok(!r.players[1].paused);
  r.finish();
  r.burst();
  assert.equal(r.players.length, 2, 'an explicit audition keeps automatic reactions muted');
  r.reactions.configure({level:'normal'});
  r.reactions.preview();
  assert.ok(r.players[2].volume > first.volume);
  r.reactions.configure({level:'loud'});
  assert.equal(r.players[2].volume, 1);
  r.finish();
  r.burst();
  assert.equal(r.players.length, 4, 'auditions do not impose a cooldown on the first practice reaction');
  r.finish();
  r.advance(75000);
  r.burst();
  assert.equal(r.players.length, 5, 'auditions did not extend the first real cooldown');
});

test('rare mode enforces 135, 150, 165 then 180 seconds from the end of each clip', () => {
  const r = room(() => .219);
  r.reactions.configure({level:'normal', frequency:'rare'});
  r.burst();
  for (const seconds of [135, 150, 165, 180, 180]) {
    r.finish();
    const before = r.players.length;
    r.advance(seconds * 1000 - 1);
    r.burst();
    assert.equal(r.players.length, before);
    r.advance(1);
    r.burst();
    assert.equal(r.players.length, before + 1);
  }
  const boundary = room(() => .22);
  boundary.reactions.configure({level:'loud', frequency:'rare'});
  boundary.burst();
  assert.equal(boundary.players.length, 0);
});

test('Muted by default. Repeated misses at one position and backspaces do not build a burst', () => {
  const r = room();
  r.burst();
  assert.equal(r.players.length, 0);
  r.reactions.configure({level:'soft'});
  for (let i = 0; i < 50; i++) { r.miss(); r.update({backspaces:i}); }
  assert.equal(r.players.length, 0);
  r.advance(46000);
  r.update({correct:10}); r.miss();
  r.update({correct:12}); r.miss();
  assert.equal(r.players.length, 0);
  r.update({correct:14}); r.miss();
  assert.equal(r.players.length, 1);
});

test('Cooldown starts when playback ends, grows with use, and the last clip cannot repeat', () => {
  const r = room();
  r.reactions.configure({level:'normal'});
  r.burst();
  const first = r.players[0];
  first.onplaying();
  r.advance(80000); r.burst();
  assert.equal(r.players.length, 1);
  first.onended();
  r.advance(74999); r.burst();
  assert.equal(r.players.length, 1);
  r.advance(1); r.burst();
  assert.equal(r.players.length, 2);
  assert.notEqual(r.players[1].src, first.src);
  r.finish();
  r.advance(89999); r.burst();
  assert.equal(r.players.length, 2);
  r.advance(1); r.burst();
  assert.equal(r.players.length, 3);
});

test('Bonus reactions share one rare opportunity, a fifteen-minute interval, and a user opt-out', () => {
  const r = room();
  r.reactions.configure({level:'soft'});
  r.burst(); r.finish();
  r.advance(75000); r.burst(); r.finish();
  r.advance(824999); r.burst(); r.finish();
  assert.ok(r.players.every(p => !/\/(06|07|08)-/.test(p.src)));
  r.advance(105000); r.burst();
  assert.match(r.players.at(-1).src, /\/06-/);
  r.finish();
  r.advance(899999); r.burst(); r.finish();
  assert.doesNotMatch(r.players.at(-1).src, /\/(06|07|08)-/);
  r.reactions.configure({level:'soft', lines:false});
  r.advance(120000); r.burst();
  assert.doesNotMatch(r.players.at(-1).src, /\/(06|07|08)-/);
});

test('Rare mode reduces opportunities, and pausing or a slow load cannot leave audio queued', () => {
  const r = room(() => .3);
  r.reactions.configure({level:'soft', frequency:'rare'});
  r.burst();
  assert.equal(r.players.length, 0);
  r.reactions.configure({level:'soft', frequency:'occasional'});
  r.burst();
  const [delayed] = r.players;
  const staleEnded = delayed.onended;
  for (const expire of r.deadlines) expire();
  assert.ok(delayed.paused);
  r.burst();
  const playing = r.players.at(-1);
  playing.onplaying();
  staleEnded();
  assert.ok(!playing.paused);
  r.update({status:'paused'});
  assert.ok(playing.paused);
  assert.equal(r.deadlines.size, 0);
});
