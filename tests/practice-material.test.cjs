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

test("activity drafts and results stay isolated and programming retains the original storage keys", () => {
  const data = new Map();
  const storage = {
    get length() { return data.size; }, key(i) { return [...data.keys()][i]; },
    getItem(k) { return data.get(k) ?? null; }, setItem(k,v) { data.set(k,v); }, removeItem(k) { data.delete(k); }
  };
  const { TypePracticeStore } = load(["practice-store.js"], { localStorage:storage, crypto:{ randomUUID:() => "fixture" } });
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

test("only an exact legacy checkpoint migrates, preserving the cursor, error buffer, and target misses", () => {
  const { TypeProgrammingMaterial } = load(["engine.js", "programming-material.js"]);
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
  const { TypeCatalog: catalog } = load(["courses.js", "development-courses.js", "programming-courses.js", "keywords.js", "catalog.js"]);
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
