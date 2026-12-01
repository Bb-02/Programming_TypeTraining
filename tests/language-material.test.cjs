const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const context = {window:{}};
for (const file of ["chinese-classics.js", "chinese-fiction.js", "articles.js"]) {
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, "..", file), "utf8"), context, {filename:file});
}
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
    const expectedGroups = ["wordlists", "vocabulary", "articles"];
    if (locale === "zh") expectedGroups.push("classics", "fiction");
    assert.deepEqual(Array.from(groups, group => group.id), expectedGroups);
    assert.equal(materials.getLesson(locale), groups[0].lessons[0]);
    assert.deepEqual(Array.from(groups.find(group => group.id === "articles").lessons, lesson => lesson.id), originalIds);
    const passageGroups = groups.filter(group => ["articles", "classics", "fiction"].includes(group.id));
    assert.deepEqual(Array.from(passageGroups.flatMap(group => group.lessons)), Array.from(materials.list(locale, "passage")));
    for (const group of groups) {
      const format = ({wordlists:"wordlist", vocabulary:"vocabulary"})[group.id] || "passage";
      assert.ok(group.lessons.length);
      if (format !== "passage") assert.deepEqual(Array.from(group.lessons), Array.from(materials.list(locale, format)));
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

test("Chinese literary exercises preserve paragraph text and keep credits outside the typing target", () => {
  for (const [chapterId, originals] of [["classics", context.window.TypeChineseClassics], ["fiction", context.window.TypeChineseFiction]]) {
    const chapter = materials.groups("zh").find(group => group.id === chapterId);
    assert.ok(chapter.lessons.length >= 3);
    assert.deepEqual(Array.from(chapter.lessons, lesson => lesson.id), Array.from(originals, entry => entry.id));
    for (const source of originals) {
      const lesson = materials.getLesson("zh", source.id);
      assert.equal(materials.getLesson("en", source.id), null);
      assert.equal(lesson.text, source.paragraphs.map(p => p.text).join("\n"));
      assert.ok(lesson.paragraphCount >= 2);
      assert.equal(lesson.attribution, source.attribution);
      assert.ok(lesson.attribution?.trim());
      assert.ok(!lesson.text.includes(lesson.attribution));
      if (chapterId === "classics") {
        assert.ok(!lesson.attribution.includes("原创"), lesson.title);
        assert.equal(lesson.sourceUrl, source.sourceUrl);
        assert.equal(new URL(lesson.sourceUrl).protocol, "https:");
      } else assert.match(lesson.attribution, /原创/);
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
