const assert = require("node:assert/strict");
const test = require("node:test");
const vm = require("node:vm");
const fs = require("node:fs");
const path = require("node:path");

const context = vm.createContext({ window: {} });
for (const file of ["courses.js", "development-courses.js", "programming-courses.js", "curriculum-c.js", "curriculum-cpp.js",
    "curriculum-java.js", "curriculum-python.js", "statement-drills.js", "keywords.js", "catalog.js"]) {
  const source = fs.readFileSync(path.join(__dirname, "..", file), "utf8");
  vm.runInContext(source, context, { filename: file });
}
const catalog = context.window.TypeCatalog;

test("all programming paths and keyword drills repeat short authored lines and finish with interleaved practice", () => {
  for (const {id:lang} of catalog.languages) {
    const lessons = [...catalog.unitsFor(lang).flatMap(unit => unit.lessons), ...catalog.keywords(lang)];
    for (const {id} of lessons) {
      const lesson = catalog.getLesson(lang, id);
      const lines = lesson.code.split("\n");
      const phrases = Array.from(lesson.phrases);
      const label = lang + "/" + id;
      const keyword = id.startsWith("kw-");
      assert.equal(lesson.materialVersion, keyword ? 3 : 4, label);
      assert.equal(lesson.steps.length, 3, label);
      assert.equal(new Set(phrases).size, phrases.length, label);
      if (keyword) assert.equal(phrases.length, 2, label);
      else assert.ok(phrases.length >= (id.startsWith("stl-") ? 5 : 4) && phrases.length <= 6, label);
      assert.deepEqual(Array.from(lines), [...phrases.flatMap(line => [line, line]), ...phrases], label);
      assert.ok(phrases.every(line => line && line === line.trim() && !/^[{};]+$/.test(line)), label);
      assert.ok(!/#include|\bmain\(/.test(lesson.code) || id === "program-entry", label);
      if (lesson.example) assert.ok(lesson.example.source.includes("\n"), label);
    }
  }
});

test("guided routes stay in the chosen activity and language, visit each lesson, and fill earlier gaps", () => {
  for (const track of ["keyboard", "cpp", "c", "java", "python"]) {
    const ids = catalog.unitsFor(track).flatMap(unit => unit.lessons.map(lesson => lesson.id));
    assert.equal(ids[0], track === "keyboard" ? "home-anchors" : "program-entry");
    assert.equal(new Set(ids).size, ids.length);
    const done = new Set();
    let id = catalog.nextGuided(track, null, done)?.id;
    while (id) {
      assert.ok(!done.has(id), "A completed lesson must not loop back");
      if (track === "keyboard") assert.equal(catalog.nextGuided(track, id, done).id, id);
      done.add(id);
      id = catalog.nextGuided(track, id, done)?.id;
    }
    assert.deepEqual(Array.from(done), Array.from(ids));
    done.delete(ids[1]);
    assert.equal(catalog.nextGuided(track, ids.at(-1), done).id, ids[1]);
  }
  assert.equal(catalog.nextGuided("unavailable", null), null);
});

test("the two foundation rounds introduce all 26 letters in stages and preserve the exercise text in every language", () => {
  const stages = [
    ["home-anchors","fj"], ["home-left","asd"], ["home-right","kl"], ["home-row",""],
    ["home-center","gh"], ["upper-ei","ei"], ["upper-ru","ru"], ["upper-ty","ty"],
    ["upper-left","qw"], ["upper-right","op"], ["upper-words",""], ["lower-cv","cv"],
    ["lower-zxb","zxb"], ["lower-nm","nm"],
  ];
  assert.equal(catalog.foundationIds.size, 26);
  const keyboard = catalog.units.find(unit => unit.id === "keyboard");
  assert.equal(keyboard.lessons.length, 26);
  assert.deepEqual(Array.from(keyboard.lessons.slice(0, stages.length), l => l.id), stages.map(([id]) => id));
  assert.equal(keyboard.lessons[20].id, "string-keys");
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
      assert.equal(first.code, catalog.getLesson("keyboard", id).code);
      assert.equal(next.code, catalog.getLesson("keyboard", id, 2).code);
      assert.notEqual(first.code, next.code, "The second round must offer fresh combinations: " + id);
      assert.equal(first.round, 1);
      assert.equal(next.round, 2);
      assert.ok(next.roundTitle && next.steps.length && next.steps.at(-1).to === next.code.split("\n").length);
      assert.equal(next.code, getRound(2).code, "A restored round must use the identical source");
    }
  }
});

test("every course in the library opens in its language with teaching notes for every line", () => {
  const expected = {keyboard:26, cpp:109, c:97, python:99, java:96};
  assert.equal(catalog.units.flatMap(unit => unit.lessons).length, 427);
  for (const language of ["keyboard", ...catalog.languages.map(entry => entry.id)]) {
    const localLessons = catalog.unitsFor(language).flatMap(unit => unit.lessons);
    assert.equal(localLessons.length, expected[language]);
    const listed = [...localLessons, ...catalog.keywords(language)];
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

test("each foundation round has four distinct, reachable stages on already introduced physical keys", () => {
  const introduced = ["fj", "asd", "kl;", "", "gh", "ei", "ru", "ty", "qw", "op", "", "cv",
    "zxb", "nm", ",./", "12345", "67890", "ABCDEFGHIJKLMNOPQRSTUVWXYZ", "()[]{}'\"", "!=<>+-*", "",
    "", ":", "_", "@", ""];
  const allowed = new Set(" ");
  const lessons = [...catalog.foundationIds];
  assert.equal(introduced.length, lessons.length);
  for (const [index, id] of lessons.entries()) {
    for (const key of introduced[index]) allowed.add(key);
    const first = catalog.getLesson("cpp", id, 1), second = catalog.getLesson("cpp", id, 2);
    for (const lesson of [first, second]) {
      assert.ok(lesson.code.length >= 90 && lesson.code.length <= (id.startsWith("mixed-") ? 190 : 145), id);
      assert.equal(lesson.stages.length, 4, id);
      assert.equal(lesson.stages[0].start, 0, id);
      assert.ok([...lesson.code].every(ch => allowed.has(ch)), id + " must only use taught keys");
      assert.equal(catalog.stageText(lesson, 0), lesson.legacyText.replaceAll("\n", " "), id);
      const segments = lesson.stages.map((step, i) => {
        assert.ok(step.title && step.body && lesson.code[step.start] !== " ", id);
        assert.equal(catalog.stageIndex(lesson, step.start), i, id);
        if (i) {
          assert.equal(lesson.code[step.start - 1], " ", id);
          assert.equal(catalog.stageIndex(lesson, step.start - 1), i - 1, id);
        }
        return catalog.stageText(lesson, i);
      });
      assert.equal(new Set(segments).size, segments.length, id);
      assert.equal(segments.join(" "), lesson.code, id);
    }
    for (let i = 0; i < first.stages.length; i++) {
      assert.notEqual(catalog.stageText(first, i), catalog.stageText(second, i), id + " stage " + i);
    }
  }
  assert.equal(catalog.getLesson("python", "home-left").legacyText, "fd fd df fdd\nfs sf fa af asdf\nsad fad add");
});

test("returning keyboard graduates can continue into mixed real-world entries", () => {
  vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "chapter-catalog.js"), "utf8"), context);
  const chapters = context.window.TypeChapters.forScope("keyboard");
  const capstone = chapters.at(-1);
  const earlier = chapters.slice(0, -1).flatMap(chapter => chapter.lessons);
  assert.equal(capstone.id, "everyday-mix");
  assert.equal(earlier.length, 21);
  assert.equal(capstone.lessons.length, 5);
  const records = earlier.flatMap(({id}) => [1, 2].map(round => ({
    language:"keyboard", lessonId:id, round, accuracy:95
  })));
  const {completed} = catalog.learningProgress(records, "keyboard");
  assert.equal(completed.size, 21);
  assert.equal(catalog.nextGuided("keyboard", earlier.at(-1).id, completed).id, capstone.lessons[0].id);
  for (const {id} of capstone.lessons) {
    for (const round of [1, 2]) {
      const lesson = catalog.getLesson("keyboard", id, round);
      const closingEntry = catalog.stageText(lesson, lesson.stages.length - 1);
      for (const pattern of [/[a-z]/, /[A-Z]/, /\d/, /[^\w\s]/]) assert.match(closingEntry, pattern, id);
    }
  }
});

test("short keyword and code extensions retain their original spelling example and line numbering", () => {
  for (const {id: lang} of catalog.languages) {
    for (const {id} of catalog.keywords(lang)) {
      const drill = catalog.getLesson(lang, id, 1, 2);
      assert.equal(drill.firstCodeLine, 3, id);
      if (drill.legacyText) {
        assert.ok(drill.code.startsWith(drill.legacyText + "\n"), id);
        assert.equal(drill.steps.at(-1).from, drill.legacyText.split("\n").length + 1, id);
      }
    }
  }
  const python = catalog.getLesson("python", "substring", 1, 2);
  assert.equal(python.legacyText, 'word = "coding"\npart = word[1:4]');
  assert.ok(python.code.startsWith(python.legacyText + "\n"));
  const java = catalog.getLesson("java", "kw-int", 1, 2);
  assert.equal(java.legacyText, "i n t\nint int int\nint count = 0;");
  assert.ok(java.code.includes("int total = count + skipped;"));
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
  const unfinished = catalog.learningProgress([old, roundedUp, free], "keyboard");
  assert.equal(unfinished.rounds["home-anchors"], 1);
  assert.ok(!unfinished.completed.has("home-anchors"));
  const passed = catalog.learningProgress(records, "keyboard");
  assert.equal(passed.rounds["home-anchors"], 2);
  assert.ok(passed.completed.has("home-anchors"));
  assert.ok(!catalog.learningProgress(records, "c").completed.has("home-anchors"));
  assert.ok(!catalog.learningProgress(records, "cpp").completed.has("home-anchors"));
  assert.equal(catalog.learningProgress([old, {...exact, language:"keyboard"}], "keyboard").rounds["home-anchors"], 2);
  const source = catalog.getLesson("cpp", base.lessonId, 2);
  const letter = source.code.trim()[0];
  const id = catalog.reviewId({ ...exact, misses:{[letter]: 2} });
  const review = catalog.getLesson("cpp", id);
  assert.ok(review.code.split("\n").every(line => source.legacyText.split("\n").includes(line)),
    "A second-round review from an older record uses its original second-round text");
  const revisedId = catalog.reviewId({ ...exact, materialVersion: 2, misses:{[letter]: 2} });
  const revised = catalog.getLesson("cpp", revisedId);
  assert.equal(revised.stages.length, 1);
  assert.ok(source.stages.some((_, i) => catalog.stageText(source, i) === revised.code),
    "A current review selects a practiced stage from the same round");
});

test("weak-key reviews keep source lines and reproduce the same lesson after reopening", () => {
  const record = { lessonId: "string-basics", misses: { ":": 3, "\n": 2, "拼": 1 } };
  const id = catalog.reviewId(record);
  const original = catalog.getLesson("cpp", record.lessonId, 1, 2);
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

test("complete program templates expose language-specific teaching and C++ STL remains scoped to C++", () => {
  for (const {id: language} of catalog.languages) {
    const chapters = catalog.unitsFor(language);
    assert.equal(chapters[0].id, "program-frames");
    assert.ok(chapters.every(unit => unit.id !== "keyboard"));
    assert.ok(chapters.find(unit => unit.id === "sequences").lessons.some(lesson => lesson.id === "string-basics"));
    assert.equal(chapters.some(unit => unit.id === "stl"), language === "cpp");
    assert.equal(Boolean(catalog.getLesson(language, "stl-bounds")), language === "cpp");
    const executable = [...context.window.TypeProgrammingCourses.units.find(unit => unit.id === "program-frames").lessons,
      ...(chapters.find(unit => unit.id === "stl")?.lessons || [])];
    for (const {id} of executable) {
      const lesson = catalog.getLesson(language, id);
      assert.ok(lesson.example.output.endsWith("\n") && typeof lesson.example.input === "string");
      assert.ok(lesson.steps.length >= 2);
      if (language === "java") assert.equal(lesson.filename, "Main.java");
    }
  }
  assert.equal(catalog.getLesson("keyboard", "program-entry"), null);
  assert.equal(catalog.getLesson("keyboard", "review~program-entry~61"), null);
  const legacy = catalog.getLesson("cpp", "review~home-left~64");
  assert.equal(catalog.getLesson("keyboard", legacy.id).code, legacy.code);
});

test("programming sections cover each task in order and toolbox previews use the selected language", () => {
  for (const {id:lang} of catalog.languages) {
    const chapters = catalog.unitsFor(lang);
    assert.equal(chapters.length, ["cpp", "python"].includes(lang) ? 14 : 13);
    assert.equal(new Set(chapters.map(unit => unit.id)).size, chapters.length);
    for (const chapter of chapters.filter(chapter => chapter.sections)) {
      const starts = Array.from(chapter.sections, s => chapter.lessons.findIndex(row => row.id === s.start));
      assert.equal(starts[0], 0);
      assert.ok(starts.every((start, i) => !i || start > starts[i - 1]));
    }
    const tools = chapters.find(unit => unit.id === (lang === "cpp" ? "stl" : "toolbox"));
    for (const {id} of tools.lessons) {
      const lesson = catalog.getLesson(lang, id);
      assert.ok(lesson.preview && lesson.code.includes(lesson.preview), lang + " " + id);
    }
  }
  assert.equal(catalog.getLesson("cpp","tool-copy"), null);
  assert.equal(catalog.getLesson("c","stl-map-clear"), null);
});

test("each language has its own fragments, review targets and a connected final project", () => {
  for (const {id:lang} of catalog.languages) {
    const chapters = catalog.unitsFor(lang);
    const project = chapters.at(-1);
    assert.equal(project.id, lang + "-report");
    const reference = catalog.getLesson(lang, project.lessons[0].id).reference;
    for (const {id} of chapters.flatMap(unit => unit.lessons).filter(item => item.id.startsWith(lang + "-"))) {
      const lesson = catalog.getLesson(lang, id);
      assert.ok(lesson.phrases.every(line => lesson.reference.includes(line)), id);
      assert.equal(catalog.getLesson(lang === "c" ? "cpp" : "c", id), null);
      const review = catalog.reviewId({lessonId:id, materialVersion:4, misses:{[lesson.preview[0]]:1}});
      assert.ok(catalog.getLesson(lang, review).code.includes(lesson.preview[0]), id);
      if (project.lessons.some(row => row.id === id)) {
        assert.ok(lesson.project && lesson.reference === reference, id);
      }
    }
  }
});
