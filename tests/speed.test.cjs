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

test('speed reports flag errors and backspaces independently above five per 30 seconds', () => {
  vm.runInContext(fs.readFileSync(path.resolve(__dirname, '../src/ui/speed-report.js'), 'utf8'), context);
  for (const [duration, limit] of [[15,2], [30,5], [60,10], [120,20]]) {
    const flagged = (errors, backspaces) => {
      const html = context.TypeSpeedReport.analysis({scope:'zh', duration, errors, backspaces,
        counts:Array(duration).fill(1), count:1, attempts:50});
      return Array.from(html.matchAll(/<small>([^<]+)<\/small><b class="frequent">/g), m => m[1]);
    };
    assert.deepEqual(flagged(limit + 1, limit), ['误输']);
    assert.deepEqual(flagged(limit, limit + 1), ['退格']);
  }
});

function exercise(scope, text) {
  let clock = 0;
  const round = create({scope, duration:15, now:() => clock, draw:() => text});
  return {...round, advance:ms => { clock += ms; }};
}

test('speed is vocabulary only, with cumulative tiers for each language', () => {
  assert.deepEqual(Object.keys(labels), ['en','zh']);
  assert.throws(() => source('cpp'));
  const {levelFor} = context.TypeSpeedTest;
  assert.deepEqual([0,9,10,29,30,59,60,100].map(n => levelFor("zh", n)), [0,0,1,1,2,2,3,3]);
  assert.deepEqual([0,14,15,39,40,79,80,100].map(n => levelFor("en", n)), [0,0,1,1,2,2,3,3]);
  for (const scope of Object.keys(labels)) {
    const pools = context.TypeRegularWords[scope];
    const full = context.TypeSpeedWords[scope].flat();
    assert.equal(new Set(full).size, full.length);
    assert.equal(new Set(context.TypeChallengeWords[scope].flat()).size, context.TypeChallengeWords[scope].flat().length);
    assert.equal(pools[0].length, 480);
    assert.equal(new Set(pools.flat()).size, pools.flat().length);
    assert.equal(pools.flat().length, 1500);
    if (scope === 'en') {
      for (const word of ['a','I','is','be']) assert.ok(pools[0].includes(word));
      assert.ok(pools[1].some(w => w.endsWith('ly')));
      assert.ok(pools[1].some(w => w.endsWith('ed')));
    }
    const mixes = scope === 'en' ? [[20], [18,2], [16,3,1], [14,3,2,1]] :
      [[20], [12,8], [8,5,7], [5,4,5,6]];
    for (const [level, mix] of mixes.entries()) {
      const openings = new Set();
      for (let slot = 0; slot < 4; slot++) {
        const draw = source(scope, 123, level, slot);
        for (let block = 0; block < 6; block++) {
          const actual = mix.map(() => 0);
          for (let i = 0; i < 20; i++) {
            const item = draw();
            assert.match(item, scope === 'en' ? /^[a-zA-Z]+ $/ : /^[\p{Script=Han}]+ $/u);
            assert.ok(!openings.has(item), item);
            openings.add(item);
            actual[pools.findIndex(pool => pool.includes(item.trim()))]++;
          }
          assert.deepEqual(actual, mix);
        }
      }
    }
  }
});

test('old language replays retain the exact deck fingerprint and word sequence', () => {
  for (const [scope,id,text] of [['en',1350934496,'thread compare sit '],['zh',3091718685,'邮局 羽毛球 发现 ']]) {
    const draw = source(scope, 12, 0, null);
    assert.equal(draw.deckId, id);
    assert.equal(draw() + draw() + draw(), text);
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
  const r = exercise('en', 'a bad');
  r.insert('x ');
  assert.equal(r.snapshot().count, 1);
  r.erase();
  r.erase();
  r.insert('a bad');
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

test('only the first positive timed score and substantial personal bests get confetti', () => {
  const reward = (scope,score,best,first = false) =>
    records.celebration({scope,score}, best == null ? null : {best}, first);
  assert.equal(records.celebration(null, null, true), null);
  assert.equal(records.celebration({score:99, challenge:'daily'}, null, true), null);
  assert.equal(reward('en',0,null,true), null);
  assert.equal(reward('zh',20,null,true), 'first');
  assert.equal(reward('en',50,null), null);
  assert.equal(reward('en',39,40), null);
  assert.equal(reward('en',40,40), null);
  assert.equal(reward('en',45,40), 'applause');
  assert.equal(reward('en',46,40), 'confetti');
  assert.equal(reward('en',14,10), 'applause');
  assert.equal(reward('en',15,10), 'confetti');
  assert.equal(reward('zh',48,40), 'applause');
  assert.equal(reward('zh',50,40), 'confetti');
  assert.equal(reward('zh',110,100), 'applause');
  assert.equal(reward('zh',115,100), 'confetti');
});
test('a recorded seed reproduces every language across deck boundaries', () => {
  for (const scope of Object.keys(labels)) {
    for (let level = 0; level < 4; level++) {
      const draw = source(scope, 0, level, 2);
      const replay = source(scope, draw.seed, draw.level, draw.slot);
      assert.equal(draw.deckId, replay.deckId);
      for (let i = 0; i < 1500; i++) assert.equal(draw(), replay());
    }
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
  const opts = {includeChallenges:true, read:(k,v) => legacy.get(k) ?? v, write:(k,v) => legacy.set(k,v)};
  const store = records.create(opts);
  assert.equal(records.create({...opts, read:(k,v) => v}).hasResult(), false);
  assert.equal(store.hasResult(), true, 'old personal bests count even without dated attempts');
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
  assert.equal(saved.insights.words.abcd.seen,15);
  assert.equal(saved.score,60);
  assert.equal(saved.seed,draw.seed);
  assert.equal(store.personal('en',15).best,80);
  assert.equal(store.personal('en',15).last,60);
  assert.equal(store.personal('en',30),null);
  assert.equal(store.personal('zh',15),null);
  for (const bad of [{counts:[]},{score:400},{finishedAt:'bad'},{scope:'other'},{scope:'cpp'},{level:4},{slot:4},{duration:10},{attempts:0}]) {
    disk.set(store.prefix + (++id), JSON.stringify({...saved,...bad}));
  }
  const reopened = records.create(opts);
  assert.equal(records.create({...opts, read:(k,v) => v}).hasResult(), true);
  reopened.refresh();
  assert.equal(reopened.select().length,1);
  assert.equal(reopened.select()[0].insights.words.abcd.seen,15);
  assert.equal(reopened.select('en',15)[0].score,60);
  assert.equal(reopened.select('en',60).length,0);
  for (let i = 1; i < 15; i++) save(r);
  assert.equal(context.TypeSpeedTest.levelFor('en',store.completed('en')),1);
  assert.equal(context.TypeSpeedTest.levelFor('zh',store.completed('zh')),0);
  store.save('en',15,source('en',0,1,2),r.snapshot());
  assert.equal(store.personal('en',15,1).best,80);
  assert.equal(store.personal('en',15,0).best,80);
  assert.equal(store.select('en',15,1).length,16);
  assert.equal(records.summarize(store.select()).stats.length,1);
  for (const [id, spec] of Object.entries(context.TypeSpeedTest.challenges)) {
    const draw = source('en', 20261216, 0, 0, id);
    let clock = 0;
    const round = create({scope:'en', duration:spec.duration, draw, now:() => clock});
    round.insert(round.target.slice(0,15).join(''));
    clock = spec.duration ? spec.duration * 1000 : 1200;
    if (id === 'streak') round.insert('!abc');
    const row = store.save('en',spec.duration,draw,round.snapshot());
    assert.equal(row.challenge, id);
    assert.equal(store.personal('en',id).best,row.score);
    assert.equal(row.count,15);
    assert.equal(records.summarize([row]).ms,clock);
    assert.equal(store.completed('en'),16);
    assert.equal(context.TypeSpeedTest.restore(row)(),round.target.join('').split(' ')[0] + ' ');
  }
  const regular = records.create({read:opts.read, write:opts.write});
  assert.equal(regular.select().length,16);
  assert.equal(regular.select('en','streak').length,0);
  assert.equal(records.summarize(regular.select()).stats.length,1);
  assert.equal(records.create(opts).select('en','streak')[0].score,15);
  assert.equal(records.summarize(store.select()).stats.length,5);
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

test('group analysis handles old runs, corrections, net thirds, and matching language, level and duration only', () => {
  const row = {scope:'en', duration:15, score:24, accuracy:96, backspaces:4, attempts:32, errors:1,
    counts:[2,5,9,10,12,11,12,13,14,15,19,21,24,27,30]};
  const runs = [{...row,scope:'zh',level:1}, {...row,scope:'zh',level:0}, {...row,duration:30},
    row, {...row,score:28,accuracy:90,backspaces:8,counts:[2,4,6,8,10,11,14,17,20,24,26,28,30,32,35]}];
  const {stats} = records.summarize(runs);
  assert.equal(stats.length,4);
  const {analyze} = records;
  assert.deepEqual([...analyze(stats[0].sample).pace], [144,36,180]);
  assert.equal(analyze(stats[0].sample).metrics.length,0);
  const comparison = analyze(stats[3].sample);
  assert.deepEqual([...comparison.pace],[26,20,31]);
  assert.deepEqual(Array.from(comparison.metrics, row => [...row].slice(1)),[[28,24,'WPM'],[90,96,'%'],[8,4,'次']]);
  assert.equal(comparison.findings.length,0);
  assert.equal(analyze(Array(10).fill(row)).rounds,5);
  assert.equal(analyze([row,row]).shift,0);
  assert.equal(analyze([row,row,row]).shift,3);
  const slowdown = {...row, counts:[2,3,6,11,15,17,19,21,22,23,24,25,26,28,30]};
  assert.equal(analyze([row,row,row,slowdown,slowdown]).shift,0);
  assert.equal(analyze([row,slowdown,slowdown,slowdown,slowdown]).shift,-4);
});

test('overview uses the most practiced matching group per language and weights rates by attempts', () => {
  const en = {scope:'en', duration:30, score:40, attempts:100, errors:6, backspaces:5};
  const zh = {...en, scope:'zh', score:80};
  const rows = [
    {...en, duration:15, score:99, attempts:50, errors:10, backspaces:15},
    ...Array(3).fill({...en,level:1}), ...Array(4).fill({...en,score:30,errors:10}),
    ...Array(3).fill({...zh,level:1}), ...Array(3).fill(zh)
  ];
  const [english, chinese] = records.overview(rows);
  assert.equal(english.rounds,8);
  assert.equal(english.accuracy,91);
  assert.equal(english.perHundred,6.7);
  assert.equal(english.progress.duration,30);
  assert.equal(english.progress.size,3);
  assert.deepEqual(Array.from(english.progress.metrics, m=>[...m]), [['均速',30,40,'WPM'],['准确率',90,94,'%']]);
  assert.equal(chinese.rounds,6);
  assert.equal(chinese.progress,undefined, 'different Chinese word banks cannot make a comparison');
  const [summary] = records.overview([...Array(20).fill(zh), {...zh,score:5,errors:99}]);
  assert.equal(summary.rounds,20);
  assert.equal(summary.progress.size,5);
  assert.deepEqual([...summary.progress.metrics[0]],['均速',80,80,'字/分']);
  assert.equal(summary.accuracy,94);
});

test('overview requires the same issue across durations, not just repeated appearances of a key', () => {
  const run = (duration, misses, slow = 0) => ({
    scope:'en', duration, attempts:40, score:30, backspaces:misses, errors:misses,
    insights:{version:1, keys:{a:{seen:6, misses, timed:4, slow}}, words:{}}
  });
  const items = [run(30,2), run(30,1), run(15,0,3)];
  assert.equal(records.overview(items)[0].common, undefined);
  const {common} = records.overview([...items,run(60,1)])[0];
  assert.equal(common.target,'a');
  assert.equal(common.reason,'miss');
  assert.deepEqual([...common.durations],[30,60]);
  assert.equal(records.overview([run(30,0,4),run(15,0,3)])[0].common.reason,'slow');
  assert.equal(records.overview([{...run(60,1),insights:undefined}, ...items])[0].common, undefined);
});

test('speed evidence counts first attempts, skips incomplete words and ignores bulk timing and corrections', () => {
  const r = exercise('en','time from ');
  r.insert('x');
  r.erase();
  r.insert('x');
  r.erase();
  r.insert('time from time fr');
  assert.equal(r.snapshot().insights,undefined);
  r.advance(15000);
  const {insights, errors} = r.snapshot();
  assert.equal(errors,2);
  assert.equal(insights.keys.t.misses,1);
  assert.equal(insights.words.time.misses,1);
  assert.equal(insights.words.time.seen,2);
  assert.equal(insights.words.from.seen,1);
  assert.equal(insights.words.time.timed,0);
  assert.ok(!JSON.stringify(insights).includes('"x"'));
});

test('slow letters require repeat evidence and a drill can be opened without a course lesson', () => {
  const r = exercise('en','time ');
  for (const ch of 'time '.repeat(6)) {
    r.advance(ch === 'i' ? 500 : 100);
    r.insert(ch);
  }
  r.advance(15000);
  const row = {...r.snapshot(),scope:'en',duration:15};
  assert.equal(records.analyze([row]).findings.length,0);
  const slow = records.analyze([row,row]).findings.find(f=>f.target==='i');
  assert.equal(slow.reason,'slow');
  const drill = context.TypeActivities.getLesson('en','focus~speed~keys~i');
  assert.ok(drill.targetWords.every(w=>w.includes('i')));
  assert.equal(context.TypeActivities.getLesson('en','focus~speed~words~<script>'),null);
});

test('Chinese observations use committed words only without timing IME keys', () => {
  const r = exercise('zh','天空 朋友 ');
  for (let i=0; i<3; i++) {
    r.start();
    r.advance(1200);
    r.insert('天控',false);
    r.insert('　朋友 ', false);
  }
  r.advance(15000);
  const row = {...r.snapshot(),scope:'zh',duration:15};
  assert.equal(Object.keys(row.insights.keys).length,0);
  assert.equal(row.insights.words['天空'].misses,3);
  assert.equal(row.insights.words['朋友'].timed,0);
  assert.equal(records.analyze([row]).findings.length,0);
  const [weak] = records.analyze([row,row]).findings;
  assert.equal(weak.target,'天空');
  assert.equal(weak.reason,'miss');
  const drill = context.TypeActivities.getLesson('zh','focus~speed~words~天空');
  assert.equal(drill.acceptFullWidthSpace,true);
  assert.equal(drill.targetWords.filter(w=>w==='天空').length,6);
});

test('daily uses the same local date and ignores progression, slot and duration preferences', () => {
  const {dateSeed} = context.TypeSpeedTest;
  const seed = dateSeed(new Date(2026,11,16,23,59));
  assert.equal(seed,20261216);
  for (const scope of Object.keys(labels)) {
    const prompt = (day, level, slot) => Array.from({length:60},source(scope,day,level,slot,'daily')).join('');
    assert.equal(prompt(seed,0,1),prompt(seed,3,2));
    assert.notEqual(prompt(seed,0,1),prompt(seed+1,0,1));
  }
});

test('streak freezes on first incorrect committed character, including in a Chinese batch', () => {
  const draw = Object.assign(() => '时间 天空 ', {challenge:'streak'});
  let clock = 0;
  const r = create({scope:'zh',duration:0,draw,now:()=>clock});
  r.start();
  clock = 300001;
  assert.equal(r.snapshot().running,true);
  r.insert('时间　天错 更多');
  clock += 10000;
  r.erase();
  r.insert('空');
  assert.equal(r.snapshot().score,3);
  assert.equal(r.snapshot().attempts,5);
  assert.equal(r.snapshot().done,true);
  assert.equal(r.snapshot().ms,300001);
});
