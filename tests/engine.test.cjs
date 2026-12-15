const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = readFileSync(path.join(__dirname, '..', 'src/practice/engine.js'), 'utf8');
const insightsSource = readFileSync(path.join(__dirname, '..', 'src/practice/insights.js'), 'utf8');

function exercise(text) {
  let now = 0;
  const results = [];
  const feedback = [];
  const window = {};
  vm.runInNewContext(insightsSource + '\n' + source, {
    window, performance: { now: () => now }, setInterval: () => 1, clearInterval() {}, queueMicrotask
  });
  const engine = window.TypeEngine.create({ createTracker:window.TypeInsights.tracker,
    onComplete: result => results.push(result), onFeedback: cue => feedback.push(cue) });
  const field = Object.assign(new EventTarget(), {
    value: '', selectionStart: 0, selectionEnd: 0, setAttribute() {},
    setSelectionRange(from, to) { this.selectionStart = from; this.selectionEnd = to; }
  });
  function event(type, properties = {}) {
    const event = Object.assign(new Event(type, { cancelable: true }), properties);
    field.dispatchEvent(event);
    return event;
  }
  function type(value, inputType = 'insertText') {
    if (event('beforeinput', { inputType, data: value }).defaultPrevented) return;
    field.value += value;
    field.setSelectionRange(field.value.length, field.value.length);
    event('input', { inputType, data: value });
  }
  function key(key) { return event('keydown', { key }); }
  engine.bind(field);
  engine.start(text);
  return { engine, field, results, feedback, event, type, key, advance: ms => { now += ms; } };
}

test('plain passages and game prompts run independently and reserve Tab for focus unless indentation is requested', () => {
  for (const text of ['    At noon.', '    林间有风。', '    FJ']) {
    const { engine, key, type, results } = exercise({ text });
    assert.ok(!key('Tab').defaultPrevented);
    type(text.slice(0, 4));
    const draft = engine.snapshot();
    engine.reset();
    assert.ok(!key('Tab').defaultPrevented);
    assert.ok(engine.restore({ text }, draft));
    engine.resume();
    type(text.slice(4));
    assert.equal(results[0].accuracy, 100);
    assert.equal(results[0].characters, [...text].length);
  }
  const { engine, key } = exercise({ text: '    int x;', indentWithTab: true });
  assert.ok(key('Tab').defaultPrevented);
  assert.equal(engine.snapshot().index, 4);
});

test('reset preserves full-width separators only for lessons that opt in', () => {
  for (const acceptFullWidthSpace of [true, false]) {
    const { engine, type } = exercise({ text:'云 月', acceptFullWidthSpace });
    type('云');
    engine.reset();
    type('云　月');
    assert.equal(engine.snapshot().status === 'complete', acceptFullWidthSpace);
  }
});

test('Chinese wordlists distinguish selecting an IME candidate from typing the separator after it', async () => {
  const window = {};
  for (const file of require("./sources.cjs").reading) {
    vm.runInNewContext(readFileSync(path.join(__dirname, '..', file), 'utf8'), { window }, {filename:file});
  }
  const lesson = window.TypeArticles.list('zh', 'wordlist')[0];
  const run = exercise(lesson);
  const [first, second, ...rest] = lesson.targetWords;
  async function commit(text) {
    run.event('compositionstart');
    const before = run.engine.snapshot().index;
    run.field.value += 'pin';
    run.event('input', {isComposing:true, inputType:'insertCompositionText'});
    const selectCandidate = run.event('keydown', {key:' ', code:'Space', isComposing:true, keyCode:229});
    assert.equal(selectCandidate.defaultPrevented, false);
    assert.equal(run.engine.snapshot().index, before);
    run.field.value = lesson.text.slice(0, before) + text;
    run.event('compositionend');
    await Promise.resolve();
  }
  await commit(first);
  const draft = run.engine.checkpoint();
  assert.equal(draft.index, first.length);
  assert.equal(lesson.text[draft.index], ' ');
  run.engine.reset();
  assert.ok(run.engine.restore(lesson, draft));
  run.engine.resume();
  run.type(' ');
  assert.equal(run.engine.snapshot().index, first.length + 1);
  run.key('Backspace');
  assert.equal(run.engine.snapshot().index, first.length);
  run.type('\u3000');
  assert.equal(run.field.value, first + ' ');
  await commit(second);
  assert.equal(run.engine.snapshot().index, first.length + 1 + second.length);
  for (const [i, word] of rest.entries()) {
    const separator = (i + 2) % 8 === 0 ? '\n' : ' ';
    assert.equal(lesson.text[run.engine.snapshot().index], separator);
    run.type(separator, separator === '\n' ? 'insertLineBreak' : 'insertText');
    await commit(word);
  }
  assert.equal(run.results.length, 1);
  assert.equal(run.results[0].characters, [...lesson.text].length);
  assert.equal(run.results[0].accuracy, 100);
  assert.equal(run.results[0].backspaces, 1);
});

test('full-width spaces remain strict in English wordlists, articles and code', () => {
  for (const [kind, locale, format] of [['article','en','wordlist'], ['article','zh','passage'], ['code','cpp',undefined]]) {
    const run = exercise({kind, locale, format, text:'one two'});
    run.type('one');
    run.type('\u3000');
    assert.equal(run.engine.snapshot().index, 3);
    assert.equal(run.engine.snapshot().errors, 1);
  }
});

test('first attempts survive a draft; retries, batch input, IME, correction and pauses do not create slow keys', async () => {
  const prompt = 'abcdefghijklmnopq abra abra tail 中 end';
  const run = exercise(prompt);
  for (const ch of 'abcdefghijklmnopq ') { run.advance(120); run.type(ch); }
  run.type('x');
  run.type('x');
  run.key('Backspace');
  run.key('Backspace');
  run.type('a');
  const checkpoint = JSON.parse(JSON.stringify(run.engine.checkpoint()));
  const rest = exercise(prompt);
  assert.ok(rest.engine.restore(prompt,checkpoint));
  rest.engine.resume();
  for (const ch of 'bra abra ') { rest.advance(ch === 'b' ? 650 : 120); rest.type(ch); }
  rest.type('tail ');
  rest.event('compositionstart');
  rest.field.value += '中';
  rest.event('compositionend');
  await Promise.resolve();
  rest.type(' ');
  rest.engine.pause();
  rest.advance(9000);
  rest.engine.resume();
  rest.type('e');
  rest.advance(4000);
  rest.type('n');
  rest.advance(100);
  rest.type('d');
  const result = rest.results[0];
  assert.equal(result.errors,2);
  assert.equal(result.insights.keys.a.misses,1);
  assert.equal(result.insights.words.abra.seen,2);
  assert.equal(result.insights.words.abra.misses,1);
  assert.equal(result.insights.keys.b.slow,1, 'first key after reopening is untimed');
  assert.equal(result.insights.words.tail,undefined);
  assert.equal(result.insights.keys['中'],undefined);
  assert.equal(result.insights.words.end.timed,0);
  assert.equal(result.positions,undefined);
});

test('committed edit feedback fires once per input, ignores IME preedit and resolves corrections and completion', async () => {
  const { engine, feedback, field, event, key, type } = exercise({ text: 'a中文bc' });
  key('Backspace');
  event('focus');
  type('a');
  event('compositionstart');
  field.value = 'azhong';
  event('input', { isComposing: true, inputType: 'insertCompositionText' });
  event('compositionupdate', { data: 'zhong' });
  assert.deepEqual(feedback, ['type']);
  field.value = 'a中文';
  event('compositionend');
  event('input', { inputType: 'insertText' });
  await Promise.resolve();
  assert.deepEqual(feedback, ['type', 'type']);
  type('x');
  key('Backspace');
  engine.setCorrectionMode('retry');
  type('z');
  type('b');
  engine.pause();
  engine.resume();
  type('c');
  assert.deepEqual(feedback, ['type', 'type', 'error', 'correct', 'error', 'correct', 'complete']);
});

test('errors stay visible until corrected, and WPM uses net correct characters', () => {
  const { engine, results, type, key, advance } = exercise('string');
  type('s');
  type('xr');
  assert.equal(engine.snapshot().index, 1);
  assert.equal(engine.snapshot().wrong, 'xr');
  key('Backspace');
  key('Backspace');
  type('t');
  key('Backspace');
  advance(6000);
  type('tring');
  assert.equal(results.length, 1);
  assert.equal(results[0].wpm, 12);
  assert.equal(results[0].accuracy, 78);
  assert.equal(results[0].backspaces, 3);
  assert.equal(results[0].misses.t, 2);
  assert.equal(results[0].correct, 7);
  assert.equal(engine.snapshot().status, 'complete');
  type('x');
  key('Backspace');
  assert.equal(results.length, 1);
  engine.reset();
  assert.equal(engine.snapshot().status, 'ready');
  assert.equal(engine.snapshot().attempts, 0);
});

test('clock excludes pre-start, blur and manual-pause time', () => {
  const { engine, type, event, advance } = exercise('abcd');
  advance(60000);
  type('a');
  advance(1000);
  event('blur');
  assert.equal(engine.snapshot().status, 'paused');
  advance(50000);
  event('focus');
  type('b');
  advance(2000);
  engine.pause();
  advance(25000);
  event('focus');
  type('c');
  assert.equal(engine.snapshot().index, 2);
  assert.equal(engine.snapshot().status, 'paused');
  engine.resume();
  advance(30000);
  type('c');
  assert.equal(engine.snapshot().elapsedMs, 3000);
  advance(1000);
  type('d');
  assert.equal(engine.snapshot().elapsedMs, 4000);
});

test('300 retained characters in one active minute give 60 WPM even after refocus and reopening a draft', () => {
  const text = 'int n = 1;\n '.repeat(25);
  let run = exercise(text);
  for (let i = 0; i < text.length; i++) {
    if (i === 100) {
      run.event('blur');
      run.advance(90000);
      run.event('focus');
      run.advance(30000);
    }
    if (i === 200) {
      const draft = run.engine.checkpoint();
      run = exercise(text);
      assert.ok(run.engine.restore(text, draft));
      run.engine.resume();
      run.advance(30000);
      assert.equal(run.engine.checkpoint().elapsedMs, 40000);
    }
    run.type(text[i]);
    if (i < text.length - 1) run.advance(i === 298 ? 400 : 200);
  }
  assert.equal(run.results[0].elapsedMs, 60000);
  assert.equal(run.results[0].characters, 300);
  assert.equal(run.results[0].wpm, 60);
  assert.equal(run.engine.snapshot().wpm, 60);
});

test('code drills include Enter and keep one clock across statements, including reading time', () => {
  const context = vm.createContext({ window:{} });
  for (const file of require('./sources.cjs').catalog) {
    vm.runInContext(readFileSync(path.join(__dirname, '..', file), 'utf8'), context, { filename:file });
  }
  for (const lang of ['cpp', 'c', 'java', 'python']) {
    const lesson = context.window.TypeCatalog.getLesson(lang, 'program-entry');
    const chars = Array.from(lesson.code);
    const breaks = chars.filter(ch => ch === '\n').length;
    assert.ok(breaks > 0);
    for (const readingTime of [0, 2000]) {
      const run = exercise(lesson.code);
      for (const ch of chars) {
        run.advance(400);
        run.type(ch, ch === '\n' ? 'insertLineBreak' : 'insertText');
        if (ch === '\n') run.advance(readingTime);
      }
      const [record] = run.results;
      const elapsed = (chars.length - 1) * 400 + breaks * readingTime;
      assert.equal(record.characters, chars.length);
      assert.equal(record.elapsedMs, elapsed);
      assert.equal(record.wpm, Math.round((chars.length / 5) / (elapsed / 60000)));
    }
  }
});

test('Tab indentation and a correction resume timing, blocked paste and focus alone do not', () => {
  const run = exercise('a\n    b');
  run.type('a');
  run.advance(1000);
  run.type('\n');
  run.event('blur');
  run.event('focus');
  run.type('    ', 'insertFromPaste');
  run.advance(30000);
  run.key('Tab');
  run.advance(1000);
  run.type('x');
  run.engine.pause();
  run.engine.resume();
  run.advance(30000);
  run.key('Backspace');
  run.advance(1000);
  run.type('b');
  assert.equal(run.results[0].elapsedMs, 3000);
  assert.equal(run.results[0].wpm, 28);
});

test('IME conversion ignores preedit and counts each committed code point once', async () => {
  const { engine, field, event, results } = exercise('中😀文');
  event('compositionstart');
  field.value = 'zhong';
  event('input', { isComposing: true, inputType: 'insertCompositionText' });
  assert.equal(engine.snapshot().attempts, 0);
  field.value = '中';
  event('compositionend', { data: '中' });
  event('input', { inputType: 'insertFromComposition', data: '中' });
  await Promise.resolve();
  assert.equal(engine.snapshot().attempts, 1);
  event('compositionstart');
  field.value = '中😀文';
  event('input', { isComposing: true, inputType: 'insertCompositionText' });
  event('compositionend', { data: '😀文' });
  await Promise.resolve();
  assert.equal(engine.snapshot().index, 4);
  assert.equal(results[0].characters, 3);
  assert.equal(results[0].attempts, 3);
});

test('overshooting with an IME candidate requires backspace before completion', async () => {
  const { engine, field, event, key, results } = exercise('排序');
  event('compositionstart');
  field.value = '排序法';
  event('compositionend', { data: '排序法' });
  await Promise.resolve();
  assert.equal(engine.snapshot().wrong, '法');
  assert.equal(results.length, 0);
  key('Backspace');
  assert.equal(results.length, 1);
  assert.equal(results[0].errors, 1);
});

test('paste and drop cannot finish a lesson, Tab enters indentation, mobile deletion works', () => {
  const { engine, field, type, event, key } = exercise('a\n   b');
  assert.equal(event('paste').defaultPrevented, true);
  type('a\n   b', 'insertFromPaste');
  field.value = 'a\n   b';
  event('input', { inputType: 'insertFromDrop' });
  assert.equal(field.value, '');
  assert.equal(engine.snapshot().attempts, 0);
  assert.equal(key('Tab').defaultPrevented, false);
  type('a');
  type('\n', 'insertLineBreak');
  assert.equal(key('Tab').defaultPrevented, true);
  assert.equal(field.value, 'a\n   ');
  field.value = 'a\n  ';
  event('input', { inputType: 'deleteContentBackward' });
  assert.equal(engine.snapshot().backspaces, 1);
  type(' b');
  assert.equal(engine.snapshot().status, 'complete');
});

test('restore preserves unfinished typing, corrections and elapsed time through a JSON round trip', () => {
  const text = 'a😀中z';
  const prior = exercise(text);
  prior.type('a😀');
  prior.advance(3500);
  prior.type('q');
  prior.key('Backspace');
  prior.type('好');
  const saved = JSON.parse(JSON.stringify(prior.engine.snapshot()));
  const next = exercise(text);
  assert.equal(next.engine.restore(text, saved), true);
  assert.equal(next.engine.snapshot().pausedBy, 'restore');
  assert.equal(next.field.value, 'a😀好');
  next.event('focus');
  next.advance(600000);
  assert.equal(next.engine.snapshot().status, 'paused');
  assert.equal(next.engine.snapshot().elapsedMs, 3500);
  assert.equal(next.engine.snapshot().index, 3);
  assert.equal(next.engine.snapshot().misses['中'], 2);
  next.engine.resume();
  next.key('Backspace');
  next.advance(2500);
  next.type('中z');
  const [record] = next.results;
  assert.equal(record.characters, 4);
  assert.equal(record.attempts, 6);
  assert.equal(record.correct, 4);
  assert.equal(record.errors, 2);
  assert.equal(record.backspaces, 2);
  assert.equal(record.elapsedMs, 6000);
  assert.equal(record.wpm, 8);
  assert.equal(record.accuracy, 67);
});

test('new, complete, obsolete and inconsistent checkpoints reset through the same entry point', () => {
  const { engine, field, type } = exercise('😀b');
  const ready = engine.snapshot();
  type('😀');
  const saved = engine.snapshot();
  type('b');
  const finished = engine.snapshot();
  for (const checkpoint of [
    null, ready, finished, { ...saved, version: 2 }, { ...saved, text: 'other' },
    { ...saved, index: 1 }, { ...saved, index: 40 }, { ...saved, elapsedMs: -1 },
    { ...saved, attempts: 1.1 }, { ...saved, errors: 3 }, { ...saved, correct: 0 },
    { ...saved, backspaces: 1 }, { ...saved, wrong: 'extra' }, { ...saved, misses: null },
    { ...saved, misses: { b: 1 } }, { ...saved, misses: { x: 1 } }
  ]) {
    assert.equal(engine.restore('😀b', checkpoint), false);
    assert.equal(engine.snapshot().status, 'ready');
    assert.equal(engine.snapshot().attempts, 0);
    assert.equal(field.value, '');
  }
  assert.equal(engine.restore('', saved), false);
});

test('overshot final IME target can be restored and corrected after reopening', () => {
  const prior = exercise('中');
  prior.type('中文');
  prior.advance(500);
  prior.engine.pause();
  const next = exercise('中');
  assert.equal(next.engine.restore('中', prior.engine.snapshot()), true);
  assert.equal(next.results.length, 0);
  next.engine.resume();
  next.key('Backspace');
  assert.equal(next.results.length, 1);
  assert.equal(next.results[0].characters, 1);
  assert.equal(next.results[0].errors, 1);
});

test('IME commit after losing focus is retained once and idle time stays excluded', async () => {
  const { engine, field, event, type, advance, results } = exercise('中文');
  event('compositionstart');
  field.value = 'zhong';
  event('input', { isComposing: true, inputType: 'insertCompositionText' });
  advance(750);
  event('blur');
  advance(60000);
  assert.equal(engine.snapshot().status, 'paused');
  assert.equal(engine.snapshot().elapsedMs, 750);
  assert.equal(event('beforeinput', { inputType: 'insertFromComposition' }).defaultPrevented, false);
  field.value = '中';
  event('compositionend', { data: '中' });
  event('input', { inputType: 'insertFromComposition', data: '中' });
  await Promise.resolve();
  assert.equal(engine.snapshot().index, 1);
  assert.equal(engine.snapshot().attempts, 1);
  assert.equal(engine.snapshot().status, 'paused');
  assert.equal(engine.snapshot().elapsedMs, 750);
  assert.equal(event('beforeinput', { inputType: 'insertText' }).defaultPrevented, true);
  event('focus');
  advance(30000);
  event('compositionstart');
  advance(250);
  field.value = '中文';
  event('compositionend', { data: '文' });
  await Promise.resolve();
  assert.equal(results[0].elapsedMs, 1000);
  assert.equal(results[0].attempts, 2);
});

test('either curly double quote follows the target after IME commits, undo and resume', async () => {
  const text = '“够了，”她说。';
  const run = exercise(text);
  run.event('compositionstart');
  run.field.value = '”够了，“';
  run.event('compositionend');
  run.event('input', {inputType:'insertFromComposition'});
  await Promise.resolve();
  assert.equal(run.field.value, '“够了，”');
  assert.equal(run.engine.snapshot().attempts, 5);
  run.key('Backspace');
  const next = exercise(text);
  assert.ok(next.engine.restore(text, run.engine.checkpoint()));
  next.engine.resume();
  next.type('“');
  next.type('她说。');
  assert.equal(next.field.value, text);
  assert.equal(next.results[0].accuracy, 100);
  assert.equal(next.results[0].errors, 0);
});

test('quote direction can recover an in-place retry, while other punctuation stays distinct', () => {
  const run = exercise('“a”"');
  run.engine.setCorrectionMode('retry');
  run.type('"');
  assert.equal(run.engine.snapshot().wrong, '"');
  run.type('”');
  assert.equal(run.field.value, '“');
  run.type('“');
  assert.equal(run.engine.snapshot().index, 1);
  run.type('a');
  run.type('’');
  run.type('“');
  run.type('”');
  assert.equal(run.engine.snapshot().wrong, '”');
  run.type('"');
  assert.equal(run.field.value, '“a”"');
  assert.equal(run.results[0].replacedErrors, 4);
  assert.equal(run.results[0].errors, 4);
});

test('retry accepts the expected character at the same position and retains every error', () => {
  const { engine, field, type, results } = exercise('string');
  type('sxx');
  engine.setCorrectionMode('retry');
  assert.equal(engine.snapshot().wrong, 'xx');
  type('t');
  assert.equal(field.value, 'st');
  assert.equal(engine.snapshot().replacedErrors, 2);
  assert.equal(engine.snapshot().backspaces, 0);
  type('ring');
  assert.equal(results[0].errors, 2);
  assert.equal(results[0].accuracy, 75);
  assert.equal(results[0].misses.t, 2);
});

test('retry checkpoints can resume in either mode and preserve manual and in-place correction counts', () => {
  const prior = exercise('a\n    中!');
  prior.engine.setCorrectionMode('retry');
  prior.type('a\nx');
  prior.key('Tab');
  assert.equal(prior.field.value, 'a\n    ');
  prior.type('重');
  const next = exercise('a\n    中!');
  assert.ok(next.engine.restore('a\n    中!', JSON.parse(JSON.stringify(prior.engine.snapshot()))));
  next.engine.resume();
  next.key('Backspace');
  next.type('中!');
  assert.equal(next.results[0].replacedErrors, 1);
  assert.equal(next.results[0].backspaces, 1);
  assert.equal(next.results[0].errors, 2);
});

test('retry keeps IME preedit out of the score and supports the old checkpoint format', async () => {
  const { engine, field, type, key, event, results } = exercise('😀中');
  type('x');
  const legacy = engine.snapshot();
  delete legacy.replacedErrors;
  assert.ok(engine.restore('😀中', legacy));
  engine.setCorrectionMode('retry');
  engine.resume();
  type('😀错');
  event('compositionstart');
  field.value += 'zhong';
  event('input', {isComposing:true, inputType:'insertCompositionText'});
  assert.equal(engine.snapshot().attempts, 3);
  field.value = '😀错中国';
  event('compositionend', {data:'中国'});
  await Promise.resolve();
  assert.equal(engine.snapshot().wrong, '国');
  key('Backspace');
  assert.equal(results[0].characters, 2);
  assert.equal(results[0].errors, 3);
  assert.equal(results[0].replacedErrors, 2);
  assert.equal(results[0].backspaces, 1);
});
