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

const records = context.TypeSpeedRecords;
test('a recorded seed reproduces every language across deck boundaries', () => {
  for (const scope of Object.keys(labels)) {
    const draw = source(scope, 0);
    const replay = source(scope, draw.seed);
    assert.equal(draw.deckId, replay.deckId);
    for (let i = 0; i < 600; i++) assert.equal(draw(), replay());
  }
});

test('pace keeps the retained count at each second and best five seconds uses a sliding window', () => {
  const r = exercise('en', 'abcde');
  r.insert('abcde');
  r.advance(1000);
  r.erase();
  r.advance(1200);
  r.insert('eabcdeabcde');
  r.advance(4100);
  r.insert('abcde');
  r.advance(10000);
  const s = r.snapshot();
  assert.deepEqual([...s.counts.slice(0,7)], [5,4,15,15,15,15,20]);
  assert.equal(s.counts.at(-1), 20);
  assert.equal(records.fastest({scope:'en',counts:s.counts}), 38);
  assert.equal(records.fastest({scope:'zh',counts:s.counts}), 192);
});

test('history excludes abandoned and empty rounds, preserves old PB and restores only complete valid records', () => {
  const disk = new Map();
  let id = 0;
  context.crypto = {randomUUID:() => String(++id)};
  context.localStorage = {
    get length() { return disk.size; },
    key:i => [...disk.keys()][i], getItem:key => disk.get(key), setItem:(k,v) => disk.set(k,v)
  };
  const legacy = new Map([['speed.record.en.15', {best:80,last:50}]]);
  const opts = {read:(k,v) => legacy.get(k) ?? v, write:(k,v) => legacy.set(k,v)};
  const store = records.create(opts);
  assert.equal(store.select().length, 0);
  assert.equal(store.personal('en',15).best, 80);
  const r = exercise('en','abcd ');
  const draw = source('en');
  const save = round => store.save('en',15,draw,round.snapshot(),false);
  const empty = exercise('en','a');
  empty.start();
  empty.advance(16000);
  assert.equal(save(empty), null);
  r.insert('abcd '.repeat(15));
  assert.equal(save(r), null);
  assert.equal(disk.size,0);
  r.advance(15000);
  const saved = save(r);
  assert.equal(saved.score,60);
  assert.equal(saved.seed,draw.seed);
  assert.equal(store.personal('en',15).best,80);
  assert.equal(store.personal('en',15).last,60);
  assert.equal(store.personal('en',30),null);
  assert.equal(store.personal('zh',15),null);
  for (const bad of [{counts:[]},{score:400},{finishedAt:'bad'},{scope:'other'},{duration:10},{attempts:0}]) {
    disk.set(store.prefix + (++id), JSON.stringify({...saved,...bad}));
  }
  const reopened = records.create(opts);
  reopened.refresh();
  assert.equal(reopened.select().length,1);
  assert.equal(reopened.select('en',15)[0].score,60);
  assert.equal(reopened.select('en',60).length,0);
});

test('speed summary weights attempts and compares only matching recent sets of five', () => {
  const rows = Array.from({length:11}, (_,i) => ({
    scope:'en',duration:30,score:i<5?50:i<10?45:90,attempts:100,errors:0
  }));
  rows.push({scope:'en',duration:15,score:80,attempts:20,errors:10},
    {scope:'zh',duration:30,score:180,attempts:10,errors:2});
  const {stats, accuracy, ms} = records.summarize(rows);
  assert.equal(accuracy,99);
  assert.equal(ms,375000);
  assert.equal(stats.length,3);
  assert.equal(stats[0].mean,48);
  assert.equal(stats[0].change,5);
  assert.equal(stats[1].change,null);
  assert.equal(stats[2].mean,180);
});
