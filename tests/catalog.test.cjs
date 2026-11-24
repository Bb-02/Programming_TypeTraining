const assert = require("node:assert/strict");
const test = require("node:test");
const vm = require("node:vm");
const fs = require("node:fs");
const path = require("node:path");

const context = vm.createContext({ window: {} });
for (const file of ["courses.js", "development-courses.js", "keywords.js", "catalog.js", "dashboard.js"]) {
  const source = fs.readFileSync(path.join(__dirname, "..", file), "utf8");
  vm.runInContext(source, context, { filename: file });
}
const catalog = context.window.TypeCatalog;

test("guided training visits every path lesson once, skips past completions and fills earlier gaps", () => {
  const { guidedPath, nextGuided } = context.window.TypeDashboard;
  const catalogIds = catalog.units.flatMap(unit => unit.lessons.map(lesson => lesson.id));
  const routeIds = Array.from(guidedPath, lesson => lesson.id);
  assert.equal(routeIds[0], "home-anchors");
  assert.equal(routeIds[1], "home-left");
  assert.deepEqual(routeIds, Array.from(catalogIds), "The dashboard and library share one progressive ordering");
  assert.equal(new Set(routeIds).size, catalogIds.length);
  const done = new Set();
  let id = routeIds[0];
  while (id) {
    assert.ok(!done.has(id), "A completed lesson must not loop back in a guided run");
    if (catalog.foundationIds.has(id)) assert.equal(nextGuided(id, done).id, id, "An unfinished foundation stays in place");
    done.add(id);
    id = nextGuided(id, done)?.id;
  }
  assert.deepEqual([...done].sort(), Array.from(catalogIds).sort());
  done.delete(routeIds[1]);
  assert.equal(nextGuided(routeIds.at(-1), done).id, routeIds[1]);
});

test("the two foundation rounds introduce all 26 letters in stages and preserve the exercise text in every language", () => {
  const stages = [
    ["home-anchors","fj"], ["home-left","asd"], ["home-right","kl"], ["home-row",""],
    ["home-center","gh"], ["upper-ei","ei"], ["upper-ru","ru"], ["upper-ty","ty"],
    ["upper-left","qw"], ["upper-right","op"], ["upper-words",""], ["lower-cv","cv"],
    ["lower-zxb","zxb"], ["lower-nm","nm"],
  ];
  assert.equal(catalog.foundationIds.size, 21);
  const keyboard = catalog.units.find(unit => unit.id === "keyboard");
  assert.equal(keyboard.lessons.length, 22);
  assert.deepEqual(Array.from(keyboard.lessons.slice(0, stages.length), l => l.id), stages.map(([id]) => id));
  assert.equal(keyboard.lessons.at(-1).id, "string-basics");
  for (const {id: language} of catalog.languages) {
    const allowed = new Set();
    for (const [id, introduced] of stages) {
      for (const letter of introduced) allowed.add(letter);
      for (const round of [1, 2]) {
        const lesson = context.window.TypeCourses.practiceVariant(language, id, round);
        for (const key of introduced) assert.ok(lesson.code.includes(key), language + " " + id + " round " + round + " practices " + key);
        const letters = lesson.code.match(/[a-z]/gi) || [];
        assert.ok(letters.every(letter => allowed.has(letter)), language + " " + id + " uses only introduced letters");
      }
    }
    assert.equal(allowed.size, 26);
    for (const id of catalog.foundationIds) {
      const getRound = number => context.window.TypeCourses.practiceVariant(language, id, number);
      const first = getRound(1), next = getRound(2);
      assert.equal(first.code, catalog.getLesson(language, id).code);
      assert.notEqual(first.code, next.code, "The second round must offer fresh combinations: " + id);
      assert.equal(first.round, 1);
      assert.equal(next.round, 2);
      assert.ok(next.roundTitle && next.steps.length && next.steps.at(-1).to === next.code.split("\n").length);
      assert.equal(next.code, getRound(2).code, "A restored round must use the identical source");
    }
  }
});

test("every course in the library opens in its language with teaching notes for every line", () => {
  const pathLessons = catalog.units.flatMap(unit => unit.lessons);
  assert.equal(catalog.units.length, 8);
  assert.equal(pathLessons.length, 64);
  for (const { id: language } of catalog.languages) {
    const listed = [...pathLessons, ...catalog.keywords(language)];
    assert.equal(new Set(listed.map(item => item.id)).size, listed.length);
    for (const item of listed) {
      const lesson = catalog.getLesson(language, item.id);
      assert.ok(lesson?.code.length && lesson.description && lesson.filename, item.id);
      const lines = lesson.code.split("\n").length;
      let next = 1;
      for (const step of lesson.steps) {
        assert.equal(step.from, next, item.id);
        assert.ok(step.to >= step.from && step.title && step.body, item.id);
        next = step.to + 1;
      }
      assert.equal(next, lines + 1, item.id);
    }
  }
});

test("mastery requires two distinct passing rounds and uses unrounded accuracy across languages and old saves", () => {
  const base = {language:"cpp", lessonId:"home-anchors", errors:0, misses:{}};
  const old = { ...base, accuracy:91 };
  const roundedUp = { ...base, round:2, correct:224, attempts:250, accuracy:90 };
  const exact = { ...base, round:2, correct:9, attempts:10, accuracy:90 };
  const free = { ...base, route:"unit", round:1, correct:10, attempts:10, accuracy:100 };
  assert.equal(catalog.qualifies(roundedUp), false);
  assert.equal(catalog.qualifies(exact), true);
  const records = [old, { ...old }, free, roundedUp, { ...exact, language:"java" }];
  const unfinished = catalog.learningProgress(records, "cpp");
  assert.equal(unfinished.rounds["home-anchors"], 1);
  assert.ok(!unfinished.completed.has("home-anchors"));
  const passed = catalog.learningProgress([...records, exact], "cpp");
  assert.equal(passed.rounds["home-anchors"], 2);
  assert.ok(passed.completed.has("home-anchors"));
  assert.ok(!catalog.learningProgress(records, "c").completed.has("home-anchors"));
  const source = catalog.getLesson("cpp", base.lessonId, 2);
  const letter = source.code.trim()[0];
  const id = catalog.reviewId({ ...exact, misses:{[letter]: 2} });
  const review = catalog.getLesson("cpp", id);
  assert.ok(review.code.split("\n").every(line => source.code.split("\n").includes(line)), "A second-round review uses the second-round text");
});

test("weak-key reviews keep source lines and reproduce the same lesson after reopening", () => {
  const record = { lessonId: "string-basics", misses: { ":": 3, "\n": 2, "拼": 1 } };
  const id = catalog.reviewId(record);
  const original = catalog.getLesson("cpp", record.lessonId);
  const review = catalog.getLesson("cpp", id);
  for (const line of review.code.split("\n")) assert.ok(original.code.split("\n").includes(line));
  for (const char of Object.keys(record.misses)) assert.ok(review.code.includes(char));
  assert.equal(catalog.getLesson("cpp", id).code, review.code);
  assert.equal(catalog.reviewId({ ...record, lessonId: id }), id);
  assert.equal(catalog.reviewId({ lessonId: "string-basics", misses: {} }), null);
  assert.equal(catalog.getLesson("cpp", "review~string-basics~ff0000"), null);
});

test("language-only keywords stay in the correct library", () => {
  assert.ok(catalog.getLesson("java", "kw-throws"));
  assert.ok(catalog.getLesson("python", "kw-elif"));
  assert.equal(catalog.getLesson("c", "kw-throws"), null);
  assert.equal(catalog.getLesson("java", "kw-elif"), null);
});
