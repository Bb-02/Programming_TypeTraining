const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function load(files, globals = {}) {
  const context = vm.createContext(globals);
  context.window = context;
  for (const file of files) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, "..", file), "utf8"), context, { filename:file });
  }
  return context;
}

const { practice: practiceFiles } = require("./sources.cjs");

test("statement drills restore the right edition of a draft, review or focus exercise", () => {
  const {TypeActivities:activity, TypeCatalog:catalog, TypeInsights:insights} = load(practiceFiles);
  assert.equal(activity.recordScope({language:"cpp", lessonId:42}), "cpp");
  assert.equal(activity.getLesson("cpp", 42), null);
  const lang = "cpp", id = "stl-sort";
  const formerEntry = ["int main() {", 'std::cout << "Ready\\n";'];
  assert.deepEqual(Array.from(catalog.getLesson(lang, "program-entry", 1, 3).phrases), formerEntry);
  assert.equal(catalog.getLesson(lang, "program-entry").preview, formerEntry[0]);
  const old = catalog.getLesson(lang, id, 1, 2);
  const previous = catalog.getLesson(lang, id, 1, 3);
  const fresh = catalog.getLesson(lang, id);
  assert.equal(previous.code.split("\n").length, 6);
  assert.equal(fresh.code.split("\n").length, 15);
  for (const edition of [old, previous, fresh]) {
    const saved = {version:1, text:edition.code, index:4, wrong:"x", attempts:5, correct:4, errors:1,
      backspaces:0, replacedErrors:0, elapsedMs:1300, status:"running", misses:{[edition.code[4]]:1}};
    const resolved = activity.lessonForDraft(lang, id, 1, saved);
    assert.equal(resolved.code, edition.code);
    assert.equal(activity.compatibleDraft(resolved, saved).index, 4);
  }
  assert.equal(activity.lessonForDraft(lang, id, 1, null).code, fresh.code);
  for (const [version, word, source] of [[1, "include", old], [3, "ids", previous], [4, "largest", fresh]]) {
    const record = {lessonId:id, materialVersion:version, misses:{[word[0]]:1}};
    const focus = activity.getLesson(lang, insights.focusId(record, "words", word));
    assert.ok(focus.code.includes(word));
    if (version >= 3) {
      assert.ok(focus.statementDrill && focus.code.split("\n").length >= 3);
      assert.equal(focus.materialVersion, version);
    }
    const review = catalog.reviewId(record);
    assert.equal(catalog.reviewId({...record,lessonId:review}), review);
    assert.ok(catalog.getLesson(lang, review).code.split("\n").every(line =>
      source.code.split("\n").includes(line)));
  }
});

test("activity drafts and results stay isolated and programming retains the original storage keys", () => {
  const data = new Map();
  const storage = {
    get length() { return data.size; }, key(i) { return [...data.keys()][i]; },
    getItem(k) { return data.get(k) ?? null; }, setItem(k,v) { data.set(k,v); }, removeItem(k) { data.delete(k); }
  };
  const { TypePracticeStore } = load(["src/practice/practice-store.js"], { localStorage:storage, crypto:{ randomUUID:() => "fixture" } });
  const programming = TypePracticeStore.create("programming");
  const reading = TypePracticeStore.create("reading");
  data.set("typecraft.record.old", JSON.stringify({ lessonId:"old" }));
  data.set("typecraft.draft.en.first", JSON.stringify({ index:11 }));
  data.set("typecraft.record.damaged", "{");
  reading.saveDraft("en", "first", { index:9 });
  reading.saveDraft("en.uk", "first", { index:7 });
  assert.equal(reading.drafts("en").length, 1);
  assert.equal(reading.readDraft("en", "first").index, 9);
  assert.equal(programming.readDraft("en", "first").index, 11);
  reading.saveResult({ characters:40 });
  programming.saveResult({ lessonId:"new" });
  assert.equal(programming.records().length, 2);
  assert.equal(reading.records().length, 1);
  reading.removeDraft("en", "first");
  assert.equal(programming.drafts("en")[0].value.index, 11);
  assert.equal(reading.drafts("en.uk")[0].value.index, 7);
});

test("a failed score write keeps the draft until the save succeeds", () => {
  const data = new Map();
  let full = false;
  const localStorage = {
    getItem:key => data.get(key), removeItem:key => data.delete(key),
    setItem(key, value) { if (full) throw new Error("quota"); data.set(key, value); }
  };
  const { TypePracticeStore } = load(["src/practice/practice-store.js"], {localStorage, crypto:{randomUUID:() => "test"}});
  const store = TypePracticeStore.create("keyboard");
  const draft = {group:"keyboard", id:"home-left@2"};
  store.saveDraft(draft.group, draft.id, {index:42});
  full = true;
  store.saveResult({characters:120}, draft);
  assert.equal(store.readDraft(draft.group, draft.id).index, 42);
  full = false;
  store.saveResult({characters:120}, draft);
  assert.equal(store.readDraft(draft.group, draft.id), null);
});

test("Chinese word lists introduce separators only from the saved cursor and preserve actual keystrokes", () => {
  const {TypeActivities:activity, TypeEngine:engine, TypeInsights:insights} = load(practiceFiles);
  const fresh = activity.getLesson("zh", "zh-list-basic");
  const words = fresh.targetWords;
  const legacy = words.join("");
  function reopen(index, wrong = "", text = legacy) {
    const misses = wrong ? {[text[index]]:wrong.length} : {};
    const saved = {version:1, text, index, wrong, correct:index, errors:wrong.length, attempts:index + wrong.length,
      backspaces:0, elapsedMs:12500, status:"paused", route:"unit", misses};
    const material = activity.lessonForDraft("zh", fresh.id, 1, saved);
    const draft = activity.compatibleDraft(material, saved);
    assert.ok(engine.validCheckpoint(material, draft));
    assert.equal(draft.attempts, saved.attempts);
    assert.equal(draft.elapsedMs, saved.elapsedMs);
    assert.equal(draft.backspaces, saved.backspaces);
    assert.equal(draft.route, saved.route);
    assert.equal(material.characterCount, [...material.text].length);
    return {material, draft};
  }
  const firstEnd = words[0].length, secondEnd = firstEnd + words[1].length;
  const early = reopen(1);
  assert.equal(early.material.text, words.join(" "));
  assert.equal(early.draft.index, 1);
  const boundary = reopen(secondEnd);
  assert.equal(boundary.material.text, words[0] + words.slice(1).join(" "));
  assert.equal(boundary.material.text[boundary.draft.index], " ");
  const midword = reopen(secondEnd + 1);
  assert.equal(midword.material.text, words.slice(0, 2).join("") + words.slice(2).join(" "));
  assert.equal(midword.draft.index, secondEnd + 1);
  assert.equal(midword.draft.correct, secondEnd + 1);

  for (const space of [" ", "　"]) {
    const accepted = reopen(secondEnd, space + words[2] + "x").draft;
    assert.equal(accepted.index, secondEnd + 1 + words[2].length);
    assert.equal(accepted.wrong, "x");
    assert.equal(accepted.correct, accepted.index);
    assert.equal(accepted.errors, 1);
    assert.equal(accepted.misses[" "], 1);
    assert.equal(activity.compatibleDraft(activity.lessonForDraft("zh",fresh.id,1,accepted),accepted), accepted);
  }
  const replay = reopen(1, "", midword.material.text);
  assert.equal(replay.material.text, midword.material.text, "backspacing before an omitted separator doesn't invalidate a resaved draft");
  const unrelated = {...early.draft, text:fresh.text.replace(words[1], words[0])};
  assert.equal(activity.compatibleDraft(activity.lessonForDraft("zh",fresh.id,1,unrelated),unrelated), null);
  const lastBoundary = legacy.length - words.at(-1).length;
  const almostDone = reopen(lastBoundary, " " + words.at(-1)).draft;
  assert.equal(almostDone.index, lastBoundary);
  assert.equal(almostDone.wrong, " " + words.at(-1));
  const originalRecord = {language:"zh",lessonId:fresh.id,materialVersion:1,characters:legacy.length,cpm:80};
  assert.ok(activity.progress([originalRecord], "zh").completed.has(fresh.id));
  for (const material of [fresh,midword.material]) {
    assert.equal(insights.compare({...originalRecord, materialVersion:material.materialVersion, characters:material.characterCount},
      [originalRecord], r => r.language), null, "different separator workloads stay out of same-material comparisons");
  }
});

test("existing 48-word drafts finish on the original sheet while new attempts use 64 words", () => {
  const {TypeActivities:activity} = load(practiceFiles);
  for (const locale of ["zh", "en"]) {
    const sheets = activity.unitsFor(locale)[0].lessons;
    for (const sheet of sheets.slice(0, 6)) {
      const text = sheet.text.split("\n").slice(0, 6).join("\n");
      const index = text.length - 1;
      const saved = {version:1, text, index, wrong:"", correct:index, errors:0, attempts:index,
        backspaces:0, elapsedMs:48000, status:"paused", misses:{}};
      const previous = activity.lessonForDraft(locale, sheet.id, 1, saved);
      assert.equal(previous.previousEdition, true);
      assert.equal(previous.text, text);
      assert.equal(previous.wordCount, 48);
      assert.equal(activity.compatibleDraft(previous, saved), saved);
      assert.equal(activity.getLesson(locale, sheet.id).wordCount, 64);
      assert.ok(activity.progress([{language:locale, lessonId:sheet.id}], locale).completed.has(sheet.id));
    }
  }
});

test("spaced word-list drafts adopt new rows only before the first changed target", () => {
  const {TypeActivities:activity, TypeEngine:engine} = load(practiceFiles);
  for (const locale of ["zh", "en"]) {
    const fresh = activity.unitsFor(locale)[0].lessons[0];
    const singleLine = fresh.targetWords.join(" ");
    const firstReturn = fresh.text.indexOf("\n");
    for (const [index, backspaces, expectedRows] of [[1, 0, true], [firstReturn, 0, false],
      [firstReturn + 1, 0, false], [firstReturn - 1, 3, false]]) {
      const correct = index + backspaces;
      const saved = {version:1, text:singleLine, index, wrong:"x", correct, errors:1, attempts:correct+1,
        backspaces, elapsedMs:7300, status:"paused", misses:{[singleLine[index]]:1}};
      const material = activity.lessonForDraft(locale, fresh.id, 1, saved);
      assert.equal(material.text, expectedRows ? fresh.text : singleLine);
      assert.equal(Boolean(material.previousEdition), !expectedRows);
      assert.equal(material.paragraphCount, expectedRows ? 8 : 1);
      assert.equal(material.materialVersion, fresh.materialVersion - (expectedRows ? 0 : 1));
      const restored = activity.compatibleDraft(material, saved);
      assert.ok(engine.validCheckpoint(material, restored));
      assert.deepEqual({...restored, text:singleLine}, saved);
      const again = activity.lessonForDraft(locale, fresh.id, 1, restored);
      assert.equal(activity.compatibleDraft(again, restored), restored);
    }
  }
});

test("only an exact legacy checkpoint migrates, preserving the cursor, error buffer, and target misses", () => {
  const { TypeProgrammingMaterial } = load(["src/practice/engine.js", "src/practice/programming-material.js"]);
  const old = { version:1, text:"f\nj", index:2, wrong:"x", attempts:5, correct:2, errors:3,
    backspaces:2, replacedErrors:0, elapsedMs:2200, status:"running", misses:{"\n":1,j:2} };
  const lesson = { code:"f j jff", legacyText:"f\nj", stages:[{start:0},{start:4}] };
  const upgraded = TypeProgrammingMaterial.compatibleDraft(lesson, old);
  assert.equal(upgraded.text, lesson.code);
  assert.equal(upgraded.index, 2);
  assert.equal(upgraded.wrong, "x");
  assert.equal(upgraded.elapsedMs, old.elapsedMs);
  assert.equal(upgraded.misses[" "], 1);
  assert.equal(upgraded.misses.j, 2);
  assert.equal(old.misses["\n"], 1);
  assert.equal(TypeProgrammingMaterial.compatibleDraft(lesson, { ...old, text:"f j" }), null);
  assert.equal(TypeProgrammingMaterial.compatibleDraft(lesson, { ...old, attempts:440 }), null);
  const code = { code:"f\nj\nk", legacyText:"f\nj" };
  assert.equal(TypeProgrammingMaterial.compatibleDraft(code, old).misses["\n"], 1);
});

test("new reviews select short practice stages and old review ids still open their original lines", () => {
  const { TypeCatalog: catalog } = load(require("./sources.cjs").catalog);
  const source = catalog.getLesson("cpp", "home-left", 2);
  const result = { lessonId:"home-left", round:2, materialVersion:2, misses:{ f:3 } };
  const id = catalog.reviewId(result);
  const review = catalog.getLesson("cpp", id);
  assert.ok(review.code.includes("f") && review.code.length < source.code.length);
  assert.ok(source.stages.some((_, i) => catalog.stageText(source, i) === review.code));
  assert.equal(catalog.reviewId({ ...result, lessonId:id }), id);
  const legacy = catalog.getLesson("cpp", "review~home-left~a~2");
  assert.equal(legacy.code, source.legacyText.split("\n").slice(0, 2).join("\n"));
  const typoInCode = { lessonId:"kw-throw", materialVersion:2, misses:{"(":2} };
  const example = catalog.getLesson("java", catalog.reviewId(typoInCode));
  assert.equal(example.firstCodeLine, 1);
});
