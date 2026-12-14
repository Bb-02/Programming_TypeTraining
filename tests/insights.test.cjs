const {test} = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const context = {window:{}};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,"../src/practice/insights.js"),"utf8"), context);
const insights = context.window.TypeInsights;
const scopeOf = r => r.language;
function record(id, change = {}) {
  return {id,language:"cpp",lessonId:"example",round:1,materialVersion:1,accuracy:95,wpm:40,finishedAt:"2026-11-26T02:00:00Z",
    characters:100,backspaces:5,correctionMode:"retry",...change};
}
const row = {seen:5, misses:2, timed:3, slow:2};
const measures = {version:1,keys:{f:row},words:{find:row}};

test("comparisons match the material and scope, use median, and avoid praising speed at the expense of accuracy", () => {
  const previous = [record(1,{wpm:500}),record(2),record(3,{wpm:39})];
  const latest = record(4,{wpm:50,accuracy:97,backspaces:2});
  const compare = past => insights.compare(latest,past,scopeOf);
  assert.equal(compare(previous).metrics[0].before,40);
  assert.match(compare(previous).gain,/准确率/);
  assert.equal(compare([record(5,{round:2}),record(6,{materialVersion:2}),record(7,{characters:500}),
    record(8,{lessonId:"harder"}),record(9,{language:"java"}),record(10,{correctionMode:"backspace"})]),null);
  assert.equal(insights.compare({...latest,accuracy:87},previous,scopeOf).metrics[0].improved,false);
});

test("personal records beat the entire matching history and maintain the best accuracy at the old top speed", () => {
  const latest = record("new", {wpm:52, accuracy:96});
  const recent = [record(1), record(2), record(3)];
  const best = (past, changes = {}) => insights.isPersonalBest({...latest, ...changes}, past, scopeOf);
  assert.equal(best([]), false);
  assert.equal(best([latest, {...latest, wpm:10}]), false, "the same saved attempt cannot be its own history");
  assert.equal(best([...recent, record(4, {wpm:53})]), false);
  assert.equal(best([...recent, record(4, {wpm:52})]), false);
  const leaders = [record(5, {wpm:51,accuracy:96}), record(6, {wpm:51,accuracy:93})];
  assert.equal(best([...recent, ...leaders], {accuracy:95}), false);
  assert.equal(best([...leaders.reverse(), record(7, {accuracy:100})]), true);
  assert.equal(best([record(8, {accuracy:85})], {accuracy:90, attempts:1000, correct:899}), false);
  assert.equal(best([record(9, {accuracy:85})], {accuracy:90, attempts:1000, correct:900}), true);
});

test("personal records respect comparable practice, old saves and the speed unit, and reject invalid scores", () => {
  const latest = record(10, {language:"zh", cpm:60});
  const candidate = { ...latest, id:11, cpm:55, wpm:200 };
  const best = (past, value = latest) => insights.isPersonalBest(value, past, scopeOf);
  assert.equal(best([candidate]), true, "CPM is compared independently of WPM");
  assert.equal(best([{...candidate, round:undefined, materialVersion:undefined, correctionMode:undefined}]), true);
  for (const mismatch of [{cpm:null}, {language:"en"}, {round:2}, {lessonId:"elsewhere"},
    {materialVersion:2}, {characters:200}, {correctionMode:"backspace"}]) {
    assert.equal(best([{...candidate, ...mismatch}]), false);
  }
  for (const lessonId of ["focus~example~1~words~find","review~example"]) {
    assert.equal(best([{...candidate, lessonId}], {...latest, lessonId}), false);
  }
  for (const bad of [null, {}, {...candidate,cpm:NaN}, {...candidate,cpm:-1}, {...candidate,accuracy:101},
    {...candidate,correct:12,attempts:10}]) {
    assert.equal(best([bad]), false);
    assert.equal(best([candidate], bad), false);
  }
});

test("both slow and inaccurate targets need repeated independent evidence within the same category", () => {
  const a = record(1,{insights:measures}), b = record(2,{insights:measures});
  const find = records => insights.weaknesses(records,scopeOf);
  assert.equal(find([a]).length,0);
  assert.equal(find([a,{...b,language:"java"}]).length,0);
  assert.equal(find([a,{...b,lessonId:"focus~example~1~words~find"}]).length,0);
  assert.equal(find([a,b]).length,4);
  const old = record(3,{misses:{f:3}});
  assert.equal(find([old,{...old,id:4}]).length,0);
  assert.equal(find([old,{...old,id:4},{...old,id:5}])[0].reason,"legacy");
  assert.equal(find([...Array.from({length:20},(_,i)=>record(i)),a,b]).length,0);
  assert.equal(find([a,{...b,insights:{version:1,keys:{f:{seen:100,misses:1,timed:98,slow:1}}}}]).length,0);
});

test("finishing a difficult chapter slowly is insufficient; recurring mistakes in two different low-accuracy lessons are required", () => {
  const chapter = {lessons:[{id:"warmup"},{id:"example"}]};
  const first = record(1,{lessonId:"warmup",accuracy:85,insights:measures});
  const last = record(2,{accuracy:86,wpm:5,insights:measures});
  assert.ok(insights.chapterReview(last,first,chapter));
  assert.equal(insights.chapterReview({...last,accuracy:99},first,chapter),null);
  assert.equal(insights.chapterReview(last,{...first,lessonId:"somewhere-else"},chapter),null);
  assert.equal(insights.chapterReview(last,last,chapter),null);
  assert.equal(insights.chapterReview(last,{...first,insights:{}},chapter),null);
  assert.equal(insights.chapterReview(last,{...first,finishedAt:"2026-10-01T02:00:00Z"},chapter),null);
});

test("a slow word is based on its internal rhythm, not a pause before starting the word", () => {
  const samples = text => {
    const track = insights.tracker(text);
    let now = 0;
    for (let i=0; i<text.length; i++) {
      const ch = text[i];
      now += ch === "f" || "xyz".includes(ch) ? 600 : 100;
      track.observe(i,true,now);
    }
    return track.finish();
  };
  const stats = samples("one two three four five nine eight find find xyz xyz xyz");
  assert.equal(stats.words.find.slow,0);
  assert.equal(stats.words.xyz.slow,3);
  assert.ok(stats.keys.f.slow > 0);
});

test("drills use the original context and the chosen round, match whole identifiers, and reject invalid targets", () => {
  const course = {kind:"code",title:"查询",code:"find_all();\nfind(x);\nfind(y);",filename:"sample.cpp"};
  const lookup = (scope,id,round) => scope === "cpp" && id === "example" && round === 2 ? course : null;
  const id = insights.focusId(record(1,{round:2}),"words","find");
  const drill = insights.makeDrill("cpp",id,lookup);
  assert.match(drill.code,/find\(x\)/);
  assert.doesNotMatch(drill.code,/find_all/);
  assert.equal(insights.makeDrill("cpp",id.replace("find","fin"),lookup),null);
  assert.equal(insights.makeDrill("cpp",id.replace("find","%QQ"),lookup),null);
  assert.equal(insights.makeDrill("cpp",id.replace("~2~","~1~"),lookup),null);
});

test("English word-list reinforcement uses the same word boundaries as regular practice", () => {
  const base = {kind:"article", format:"wordlist", title:"Short words", text:"lake book wind star leaf"};
  const id = insights.focusId(record(1,{language:"en"}),"words","wind");
  const drill = insights.makeDrill("en", id, () => base);
  assert.equal(drill.format, "wordlist");
  assert.ok(drill.targetWords.includes("wind"));
  assert.equal(drill.text, drill.targetWords.join(" "));
  assert.equal(drill.wordCount, drill.targetWords.length);
  assert.equal(drill.paragraphCount, 1);
});

test("reinforcing Enter in an English word list retains real line breaks", () => {
  const base = {kind:"article", format:"wordlist", title:"Short words", text:"lake book\nwind star\nleaf tree"};
  const id = insights.focusId(record(1,{language:"en"}),"keys","\n");
  const drill = insights.makeDrill("en", id, () => base);
  assert.ok(drill.text.includes(base.text));
  assert.equal(drill.paragraphCount, drill.text.split("\n").length);
  assert.deepEqual(Array.from(drill.targetWords), drill.text.split(/\s+/));
});
