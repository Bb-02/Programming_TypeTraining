const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const context = {window:{}};
vm.runInNewContext(fs.readFileSync(path.join(__dirname, "..", "articles.js"), "utf8"), context);
const materials = context.window.TypeArticles;
const originalPassages = {
  zh:["rain-on-the-platform", "half-a-bunch", "a-line-on-the-glass", "letter-from-the-ferry", "the-last-sound"],
  en:["the-spare-key", "two-seats", "toast-for-two", "a-map-of-shadows", "late-shipping-forecast"]
};

function includesTerm(text, word, locale) {
  if (locale === "zh") return text.includes(word);
  const tokens = text.toLowerCase().match(/[a-z]+(?:['’-][a-z]+)*/g) || [];
  return tokens.includes(word.toLowerCase());
}

test("language practice keeps published passages accessible and reuses vocabulary in phrases and sentences", () => {
  const allIds = Array.from(materials.list(), lesson => lesson.id);
  assert.equal(new Set(allIds).size, allIds.length, "lesson IDs stay unique across both languages and formats");
  for (const [locale, originalIds] of Object.entries(originalPassages)) {
    const list = materials.list(locale);
    const groups = materials.groups(locale);
    const groupedIds = groups.flatMap(group => group.lessons.map(lesson => lesson.id));
    assert.deepEqual(Array.from(groupedIds), Array.from(list, lesson => lesson.id));
    assert.equal(materials.getLesson(locale).id, originalIds[0], "existing starting passage");
    for (const id of originalIds) assert.equal(materials.getLesson(locale, id)?.format, "passage", id);
    for (const [id, format] of [["articles", "passage"], ["vocabulary", "vocabulary"]]) {
      const group = groups.find(group => group.id === id);
      assert.ok(group?.lessons.length);
      assert.deepEqual(Array.from(group.lessons), Array.from(materials.list(locale, format)));
      for (const lesson of group.lessons) {
        assert.equal(lesson.locale, locale);
        assert.equal(lesson.format, format);
        assert.equal(lesson.kind, "article");
        assert.equal(materials.getLesson(locale, lesson.id), lesson);
        const lines = lesson.text.split("\n");
        assert.ok(lines.every(line => line.trim().length));
        assert.equal(lesson.paragraphCount, lines.length);
        assert.equal(lesson.characterCount, [...lines.join("")].length);
        assert.equal(lesson.wordCount, locale === "en" ? lesson.text.trim().split(/\s+/).length : null);
        assert.equal(lesson.steps.length, lines.length);
        lesson.steps.forEach((step, index) => {
          assert.equal(step.from, index + 1);
          assert.equal(step.to, index + 1);
          assert.ok(step.title && step.body);
        });
        if (format !== "vocabulary") continue;
        const [words, phrases, ...examples] = lines;
        assert.ok(examples.length >= 2 && new Set(examples).size === examples.length, lesson.id);
        assert.ok(lesson.targetWords.length > 1);
        assert.equal(new Set(lesson.targetWords.map(word => word.toLowerCase())).size, lesson.targetWords.length);
        for (const word of lesson.targetWords) {
          const label = lesson.id + " / " + word;
          assert.match(word, locale === "zh" ? /\p{Script=Han}/u : /^[a-z]+(?:['’-][a-z]+)*$/i, label);
          assert.ok(includesTerm(words, word, locale), "word list: " + label);
          assert.ok(includesTerm(phrases, word, locale), "common phrase: " + label);
          assert.ok(examples.some(line => includesTerm(line, word, locale)), "contextual use: " + label);
        }
      }
    }
  }
});
