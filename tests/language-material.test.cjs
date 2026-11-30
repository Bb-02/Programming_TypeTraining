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
    assert.deepEqual(Array.from(groups, group => group.id), ["wordlists", "vocabulary", "articles"]);
    assert.equal(materials.getLesson(locale), groups[0].lessons[0]);
    for (const id of originalIds) assert.equal(materials.getLesson(locale, id)?.format, "passage", id);
    for (const [id, format] of [["articles", "passage"], ["vocabulary", "vocabulary"], ["wordlists", "wordlist"]]) {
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
        assert.equal(lesson.wordCount, format === "wordlist" ? lesson.targetWords.length :
          locale === "en" ? lesson.text.trim().split(/\s+/).length : null);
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

test("word sheets have six lines of eight distinct words with ordinary spaces and line breaks", () => {
  for (const locale of ["zh", "en"]) {
    const words = new Set();
    const sheets = materials.list(locale, "wordlist");
    for (const sheet of sheets) {
      const lines = sheet.text.split("\n");
      assert.equal(lines.length, 6, sheet.id);
      for (const [i, line] of lines.entries()) {
        assert.equal(line, sheet.targetWords.slice(i * 8, i * 8 + 8).join(" "), sheet.id);
        assert.equal(line.split(" ").length, 8, sheet.id);
      }
      assert.equal(sheet.targetWords.length, 48);
      assert.equal(sheet.materialVersion, locale === "zh" ? 3 : 2);
      const starts = materials.wordStarts(sheet);
      for (const [i, word] of sheet.targetWords.entries()) assert.equal(sheet.text.slice(starts[i], starts[i] + word.length), word);
      for (const word of sheet.targetWords) {
        assert.match(word, locale === "zh" ? /^\p{Script=Han}+$/u : /^[a-z]+$/i);
        assert.ok(!words.has(word.toLowerCase()), "repeated word: " + word);
        words.add(word.toLowerCase());
      }
    }
    assert.ok(sheets.length >= 6 && words.size >= 288);
  }
});

test("word boundaries follow actual separators in a resumed Chinese word sheet", () => {
  const material = {text:"天空钥匙 出发\n朋友", targetWords:["天空", "钥匙", "出发", "朋友"]};
  assert.deepEqual(Array.from(materials.wordStarts(material)), [0, 2, 5, 8]);
});
