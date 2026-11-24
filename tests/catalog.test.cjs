const assert = require("node:assert/strict");
const test = require("node:test");
const vm = require("node:vm");
const fs = require("node:fs");
const path = require("node:path");

const context = vm.createContext({ window: {} });
for (const file of ["courses.js", "development-courses.js", "keywords.js", "catalog.js"]) {
  const source = fs.readFileSync(path.join(__dirname, "..", file), "utf8");
  vm.runInContext(source, context, { filename: file });
}
const catalog = context.window.TypeCatalog;

test("every course in the library opens in its language with teaching notes for every line", () => {
  const pathLessons = catalog.units.flatMap(unit => unit.lessons);
  assert.equal(catalog.units.length, 8);
  assert.equal(pathLessons.length, 48);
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
