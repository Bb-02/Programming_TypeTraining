const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');

const context = vm.createContext({});
context.window = context;
for (const file of require('./sources.cjs').practice) {
  vm.runInContext(fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8'), context, {filename:file});
}
const {create, source, labels} = context.TypeSpeedTest;
function exercise(scope, text) {
  let clock = 0;
  const round = create({scope, duration:15, now:() => clock, draw:() => text});
  return {...round, advance:ms => { clock += ms; }};
}

test('every speed deck draws complete, distinct prompts with the right separator', () => {
  for (const scope of Object.keys(labels)) {
    const draw = source(scope);
    const deck = new Set();
    for (let i = 0; i < 40; i++) {
      const item = draw();
      if (scope === 'en' || scope === 'zh') assert.match(item, /^\S+ $/);
      else assert.match(item, /^[ -~]{5,50}\n$/);
      deck.add(item);
    }
    assert.equal(deck.size, 40);
  }
});

test('time begins on first input and an overdue callback cannot add late keys or erasures', () => {
  const r = exercise('en', 'abcd ');
  r.advance(45000);
  r.erase();
  assert.equal(r.snapshot().ms, 0);
  r.insert('abcd '.repeat(15));
  r.advance(14999);
  assert.equal(r.snapshot().remaining, 1);
  r.advance(1);
  r.insert('a');
  r.erase();
  r.advance(60000);
  const result = r.snapshot();
  assert.equal(result.done, true);
  assert.equal(result.ms, 15000);
  assert.equal(result.cpm, 300);
  assert.equal(result.score, 60);
  assert.equal(result.samples.length, 15);
  assert.equal(result.samples.at(-1), 60);
  assert.equal(result.attempts, 75);
});

test('corrections only credit retained matches and keep original errors in accuracy', () => {
  const r = exercise('cpp', 'a b;\n');
  r.insert('x ');
  assert.equal(r.snapshot().count, 1);
  r.erase();
  r.erase();
  r.insert('a b;\n');
  r.advance(15000);
  const result = r.snapshot();
  assert.equal(result.count, 5);
  assert.equal(result.errors, 1);
  assert.equal(result.accuracy, 86);
  assert.equal(result.backspaces, 2);
  assert.equal(result.cpm, 20);
  assert.equal(result.score, 4);
});

test('Chinese composition takes time and word separators do not add to the score', () => {
  const r = exercise('zh', '天空 朋友 ');
  r.start();
  r.advance(13000);
  r.start();
  r.insert('天空　朋友 ');
  r.advance(2000);
  r.insert('天空');
  assert.equal(r.snapshot().score, 16);
  assert.equal(r.snapshot().accuracy, 100);
  assert.equal(r.snapshot().count, 4);
});

test('very fast input extends the text without dropping or duplicating attempts', () => {
  const r = exercise('en', 'test ');
  for (let i = 0; i < 210; i++) r.insert('test ');
  assert.equal(r.snapshot().count, 1050);
  assert.ok(r.target.length >= 1450);
});
