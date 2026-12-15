'use strict';

// Run with Node on a computer that has Chrome or Edge installed.
// The test uses an isolated offline copy and a temporary browser profile.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { spawnSync } = require('node:child_process');

function findBrowser() {
  const candidates = [
    process.env.TYPECRAFT_BROWSER,
    path.join(process.env.ProgramFiles || '', 'Google/Chrome/Application/chrome.exe'),
    path.join(process.env['ProgramFiles(x86)'] || '', 'Microsoft/Edge/Application/msedge.exe'),
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  ];
  const browser = candidates.find(candidate => candidate && fs.existsSync(candidate));
  assert.ok(browser, 'Chrome or Edge is required. Set TYPECRAFT_BROWSER to its executable path.');
  return browser;
}

// This function is serialized into a classic browser script beside the copied app.
function exerciseBrowser() {
  const get = selector => {
    const element = document.querySelector(selector);
    if (!element) throw new Error('Missing ' + selector);
    return element;
  };
  const expect = (condition, description) => {
    if (!condition) throw new Error(description);
  };
  function click(selector) {
    const control = get(selector);
    expect(control.getClientRects().length && !control.closest('[inert]'), 'Control is available: ' + selector);
    control.click();
  }
  function openRecommendedLesson() {
    click('#dashboard-start');
    const lesson = document.activeElement.dataset.topicLesson;
    expect(lesson && !get('#topic').hidden && get('#practice').hidden,
      'The recommended action only selects a chapter and focuses the specific lesson');
    click('[data-topic-lesson="' + lesson + '"]');
  }
  function setValue(selector, value, event) {
    const element = get(selector);
    element.value = value;
    element.dispatchEvent(new Event(event, { bubbles: true }));
  }
  const input = () => get('#typing');
  function type(text) {
    input().focus();
    expect(document.execCommand('insertText', false, text), 'Browser could not enter ' + text);
  }
  function backspace() {
    input().dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace', code: 'Backspace', bubbles: true, cancelable: true }));
  }
  const wait = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));
  function checkCaret(description) {
    const node = get('.editor-caret');
    const caret = node.getBoundingClientRect();
    const target = get('#code .here').getBoundingClientRect();
    expect(caret.height > 0 && Math.abs(caret.left - target.left) <= 2 &&
      caret.top < target.bottom && caret.bottom > target.top,
      description + ' (caret ' + caret.x + ', ' + caret.y + '; target ' + target.x + ', ' + target.y +
      '; animation ' + node.getAnimations().map(animation => animation.currentTime) + ')');
  }
  function checkCorrectionGeometry() {
    const target = get('#code .here');
    const following = target.nextElementSibling;
    const targetBefore = target.getBoundingClientRect();
    const followingBefore = following.getBoundingClientRect();
    const stable = () => [target, following].every((element, i) => {
      const before = [targetBefore, followingBefore][i];
      const after = element.getBoundingClientRect();
      return Math.abs(after.left - before.left) < 0.5 && Math.abs(after.top - before.top) < 0.5;
    });
    for (const wrong of ['x', 'y', '!']) {
      type(wrong);
      expect(get('#code .here') === target && stable(), 'An error leaves the target and upcoming text in place');
    }
    expect(get('.mistyped').textContent.includes('xy!'), 'The correction hint identifies the mistyped sequence');
    for (let i = 0; i < 3; i++) {
      backspace();
      expect(get('#code .here') === target && stable(), 'Deleting an error preserves the original line geometry');
    }
  }
  function checkReducedMotion() {
    expect(matchMedia('(prefers-reduced-motion: reduce)').matches, 'Reduced-motion preference reaches the browser');
    expect(get('input[name="motion"][value="system"]').checked, 'Fresh installs follow the system motion preference');
    for (const letter of 'std') type(letter);
    checkCaret('Reduced-motion typing immediately aligns the caret with the next character');
    backspace();
    checkCaret('Reduced-motion deletion immediately aligns the caret with the restored character');
    const transitions = get('.editor-caret').getAnimations().filter(animation => animation.playState === 'running');
    expect(!transitions.length, 'Reduced motion leaves no running caret transition');
  }
  function openSettings() {
    click('#open-settings');
    expect(!get('#settings').hidden && get('#practice').hidden && get('#history').hidden,
      'Settings opens as a separate page');
  }
  function chooseDisplay(name, value) {
    const radio = get('input[name="' + name + '"][value="' + value + '"]');
    radio.focus();
    radio.click();
    expect(radio.checked && document.documentElement.dataset[name] === value, 'Display option applies ' + name + '=' + value);
  }
  async function closeSettings() {
    document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    for (let i = 0; i < 20 && !get('#settings').hidden; i++) await wait(20);
    expect(get('#settings').hidden, 'Escape returns from the settings page');
  }
  function checkCue(expected) {
    const target = get('#code .here');
    const cue = getComputedStyle(target, '::after');
    expect(target.dataset.cue && target.dataset.cue !== expected && cue.display !== 'none' &&
      !['none', 'normal', '""'].includes(cue.content), 'Current whitespace has a visible guide');
    expect(expected === '\n' ? target.classList.contains('eol') : target.textContent === expected,
      'The visual marker keeps the underlying practice character intact');
  }
  function checkContrast(foreground, background, paper, minimum, description) {
    // Composite the actual CSS colors, including alpha and color-mix, in sRGB.
    const context = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    function luminance() {
      const [r, g, b] = context.getImageData(0, 0, 1, 1).data.slice(0, 3);
      const linear = value => value <= 10 ? value / 3294.6 : ((value / 255 + .055) / 1.055) ** 2.4;
      return .2126 * linear(r) + .7152 * linear(g) + .0722 * linear(b);
    }
    function paint(color) {
      context.fillStyle = color;
      context.fillRect(0, 0, 1, 1);
    }
    paint(paper);
    paint(background);
    const behind = luminance();
    paint(foreground);
    const glyph = luminance();
    const ratio = (Math.max(behind, glyph) + .05) / (Math.min(behind, glyph) + .05);
    expect(ratio >= minimum, description + ' contrast was ' + ratio.toFixed(2) + ', expected at least ' + minimum);
  }
  async function checkOfflineFonts() {
    await document.fonts.ready;
    const families = new Set(Array.from(document.fonts).filter(face => face.status === 'loaded')
      .map(face => face.family.replace(/^["']|["']$/g, '')));
    for (const [selector, family] of [['#page-title', 'Typecraft Sans'], ['#code', 'Typecraft Mono']]) {
      const first = getComputedStyle(get(selector)).fontFamily.split(',')[0].trim().replace(/^["']|["']$/g, '');
      expect(first === family && families.has(family), family + ' loads from the offline copy and leads the font stack');
    }
  }
  function openPracticeDirectory() {
    click('#menu');
    click('#nav-search');
  }
  async function checkLongLine() {
    click('#workspace-home');
    click('#home-programming');
    setValue('#dashboard-language', 'java', 'change');
    click('[data-topic-chapter="development"]');
    click('[data-topic-lesson="dev-happy-path"]');
    openSettings();
    chooseDisplay('codeSize', 'large');
    await closeSettings();
    click('#editor-scroll');
    const lesson = window.TypeCatalog.getLesson('java', 'dev-happy-path');
    const index = lesson.code.indexOf('quantity 1..20') + 'quantity 1..20'.length;
    expect(index > 20, 'Long-line fixture contains the Java exception message');
    type(lesson.code.slice(0, index));
    const scroller = get('#editor-scroll');
    const target = get('#code .here').getBoundingClientRect();
    const bounds = scroller.getBoundingClientRect();
    expect(Number(get('#progress').textContent) === index && scroller.scrollLeft > 0 &&
      target.left >= bounds.left && target.right <= bounds.right + 1 &&
      target.top >= bounds.top && target.bottom <= bounds.bottom + 1,
      'A long Java exception line scrolls inside the editor and keeps its next glyph visible at large type');
    expect(document.documentElement.scrollWidth <= innerWidth + 1 && scrollX === 0,
      'Following a long line leaves the page within the viewport');
  }
  function checkLongDrill() {
    const catalog = window.TypeCatalog;
    const passages = [...catalog.foundationIds].flatMap(id => {
      const lesson = catalog.getLesson('keyboard', id);
      return lesson.stages.map((stage, n) => ({ lesson, n, text:catalog.stageText(lesson, n), start:stage.start }));
    });
    const longest = passages.sort((a, b) => b.text.length - a.text.length)[0];
    click('#workspace-home');
    click('#home-keyboard');
    click('[data-topic-chapter="home-row"]');
    const owner = window.TypeChapters.forScope('keyboard').find(group => group.lessons.some(item => item.id === longest.lesson.id));
    click('[data-topic-chapter="' + owner.id + '"]');
    click('[data-topic-lesson="' + longest.lesson.id + '"]');
    type(longest.lesson.code.slice(0, longest.start + longest.text.length - 1));
    checkStage(longest.lesson, longest.n);
    expect(get('#practice').dataset.layout === 'single', 'The long drill uses the single-line layout');
    const scroller = get('#editor-scroll');
    const inside = (box, limit) => box.width > 0 && box.height > 0 &&
      box.left >= limit.left - 1 && box.top >= limit.top - 1 && box.right <= limit.right + 1 && box.bottom <= limit.bottom + 1;
    const viewport = { left:0, top:0, right:innerWidth, bottom:innerHeight };
    for (const selector of ['#code .here', '.editor-caret', '#typing']) {
      const rect = get(selector).getBoundingClientRect();
      expect(inside(rect, scroller.getBoundingClientRect()) && inside(rect, viewport),
        'The long single-line target, caret and input stay inside the editor and screen: ' + selector);
    }
    expect(scroller.scrollWidth > scroller.clientWidth && scroller.scrollLeft > 0 &&
      inside(get('.tk-key.is-target').getBoundingClientRect(), viewport) &&
      document.documentElement.scrollWidth <= innerWidth + 1,
      'The long drill scrolls inside the editor while the target key stays in view');
  }
  function checkAppearance() {
    const picker = get('select#editor-theme');
    const themes = ['vscode', 'darcula', 'monokai', 'github-light'];
    expect(picker.options.length === themes.length && themes.every(theme =>
      Array.from(picker.options).some(option => option.value === theme)), 'All four editor themes are selectable');
    const firstLine = window.TypeCourses.getLesson('c', 'string-basics').code.split('\n')[0];
    const space = firstLine.indexOf(' ');
    type(firstLine.slice(0, space));
    checkCue(' ');
    keyIsLit('Space', 1, 4);
    type('!');
    const pending = input().value;
    const progress = get('#progress').textContent;
    const accuracy = get('#accuracy').textContent;
    expect(Number(progress) === space && get('#code .here.bad').textContent === ' ',
      'Mistyping leaves the current target and character count in place');
    const palettes = new Set();
    for (const theme of themes) {
      picker.focus();
      picker.dispatchEvent(new KeyboardEvent('keydown', { key: 's', code: 'KeyS', bubbles: true }));
      setValue('#editor-theme', theme, 'change');
      expect(get('.editor').dataset.theme === theme, 'Editor applies ' + theme);
      expect(input().value === pending && get('#progress').textContent === progress &&
        get('#accuracy').textContent === accuracy && get('.mistyped').textContent === '!',
        'Choosing ' + theme + ' preserves the pending error and score');
      const typedKeyword = getComputedStyle(get('#code .tok-key.typed')).color;
      const ghost = getComputedStyle(get('#code .tok-key:not(.typed):not(.here)')).color;
      expect(typedKeyword !== ghost, 'Typed and pending source text differ in ' + theme);
      const paper = getComputedStyle(get('.editor')).getPropertyValue('--ed-paper');
      checkContrast(ghost, paper, paper, 5, theme + ' practice text');
      checkContrast(ghost, getComputedStyle(get('.active-line')).backgroundColor, paper, 5, theme + ' active-line ghost');
      const mistake = getComputedStyle(get('.here.bad'));
      checkContrast(mistake.color, mistake.backgroundColor, paper, 4.5, theme + ' error');
      palettes.add([getComputedStyle(get('.editor')).backgroundColor, getComputedStyle(get('.editor-head')).backgroundColor,
        typedKeyword, ghost].join('/'));
    }
    expect(palettes.size === themes.length, 'Every theme renders a distinct editor palette');
    click('#editor-scroll');
    backspace();
    checkCue(' ');
    const firstQuote = firstLine.indexOf('"', space);
    type(firstLine.slice(space, firstQuote));
    keyIsLit('Quote', 1, 0);
    keyIsLit('ShiftLeft', 0, 0, 'is-modifier');
    type(firstLine.slice(firstQuote));
    checkCue('\n');
    const quote = get('.active-line .source').querySelectorAll('.tok-string.typed');
    const lastQuote = quote[quote.length - 1];
    expect(lastQuote && lastQuote.textContent === '"', 'Closing string delimiter has been typed');
    for (const theme of themes) {
      setValue('#editor-theme', theme, 'change');
      expect(getComputedStyle(get('.tok-key.typed')).color !== getComputedStyle(lastQuote).color,
        'Completed keywords and strings keep distinct syntax colors in ' + theme);
    }
    const typedColor = getComputedStyle(lastQuote).color;
    click('#editor-scroll');
    backspace(); // Semicolon becomes the target.
    backspace(); // The closing quote becomes the target.
    backspace(); // The closing quote is now ahead of the target.
    expect(!lastQuote.classList.contains('typed') && !lastQuote.classList.contains('here') &&
      getComputedStyle(lastQuote).color !== typedColor, 'Backspace restores ghost text in place');
    type(firstLine.slice(-3));
    checkCue('\n');
    type('\n');
    expect(Number(get('#progress').textContent) === firstLine.length + 1 &&
      get('.active-line .ln').textContent === '2', 'A real line break advances to the next guide');
  }
  function keyIsLit(code, hand, digit, state = 'is-target') {
    const cap = get('.tk-key[data-code="' + code + '"].' + state).getBoundingClientRect();
    const finger = get('.tk-overlay .tk-finger[data-hand="' + hand + '"][data-digit="' + digit + '"].' + state);
    const tip = finger.querySelector('.tk-contact');
    const contact = new DOMPoint(tip.cx.baseVal.value, tip.cy.baseVal.value).matrixTransform(tip.getScreenCTM());
    expect(cap.width > 0 && contact.x >= cap.left - 1 && contact.x <= cap.right + 1 &&
      contact.y >= cap.top - 1 && contact.y <= cap.bottom + 1,
      code + ' fingertip must land on its keycap, got ' + contact.x.toFixed(1) + ', ' + contact.y.toFixed(1) +
      ' for ' + cap.x.toFixed(1) + ', ' + cap.y.toFixed(1) + ' / ' + cap.width.toFixed(1) + ' × ' + cap.height.toFixed(1));
  }
  function checkHandReach() {
    const pinky = get('.tk-finger[data-hand="1"][data-digit="0"]');
    const ringTip = get('.tk-finger[data-hand="1"][data-digit="1"] .tk-contact');
    function pinkyLength() {
      const edge = pinky.querySelector('.tk-edge');
      const outer = edge.getPointAtLength(0);
      const inner = edge.getPointAtLength(edge.getTotalLength());
      const tip = pinky.querySelector('.tk-contact');
      return Math.hypot(tip.cx.baseVal.value - (outer.x + inner.x) / 2, tip.cy.baseVal.value - (outer.y + inner.y) / 2);
    }
    function ringPosition() {
      return new DOMPoint(ringTip.cx.baseVal.value, ringTip.cy.baseVal.value).matrixTransform(ringTip.getScreenCTM());
    }
    window.TypeKeyboard.update(';');
    const atHome = ringPosition();
    const restingLength = pinkyLength();
    window.TypeKeyboard.update('}');
    keyIsLit('BracketRight', 1, 0);
    keyIsLit('ShiftLeft', 0, 0, 'is-modifier');
    const gradient = get('.tk-overlay defs').lastElementChild;
    const tip = pinky.querySelector('.tk-contact');
    expect(Math.hypot(gradient.x1.baseVal.value - tip.cx.baseVal.value,
      gradient.y1.baseVal.value - tip.cy.baseVal.value) < .1,
      'The highlight follows the fingertip to the upper-row symbol');
    window.TypeKeyboard.update('\b');
    keyIsLit('Backspace', 1, 0);
    const reaching = ringPosition();
    const pitch = get('.tk-key[data-code="KeyJ"]').getBoundingClientRect().width;
    expect(pinkyLength() <= restingLength * 1.35 && reaching.x - atHome.x > pitch && reaching.y < atHome.y,
      'The palm and neighboring fingers travel to Backspace within the little finger’s reach');
    expect(gradient.querySelector('stop').getAttribute('stop-opacity') === '1' &&
      Number(gradient.lastElementChild.getAttribute('stop-opacity')) < .1,
      'Active finger ink fades toward the palm');
  }
  function checkHandPoses() {
    const keyboard = window.TypeKeyboard;
    const chars = Array.from({length:95}, (_, i) => String.fromCharCode(32 + i)).concat('\t', '\n', '\b');
    const pitch = get('.tk-key[data-code="KeyJ"]').getBoundingClientRect().width;
    const checked = new Set();
    for (const char of chars) {
      keyboard.update(char);
      const {code, modifier} = keyboard.describe(char);
      const target = get('.tk-finger.is-target').dataset;
      keyIsLit(code, target.hand, target.digit);
      if (modifier) keyIsLit(modifier, 1 - Number(target.hand), 0, 'is-modifier');
      for (const hand of document.querySelectorAll('.tk-hand')) {
        expect(!/NaN|Infinity/.test(hand.querySelector('.tk-skin').getAttribute('d')), 'Finite outline for ' + code);
        const tips = Array.from(hand.querySelectorAll('.tk-contact'), tip =>
          new DOMPoint(tip.cx.baseVal.value, tip.cy.baseVal.value).matrixTransform(tip.getScreenCTM()));
        for (let i = 1; i < 4; i++) {
          expect(Math.hypot(tips[i].x - tips[i-1].x, tips[i].y - tips[i-1].y) > pitch * .5,
            'Adjacent fingertips stay separate on ' + code);
        }
        const active = hand.querySelector('.is-target, .is-modifier');
        if (active && !checked.has(active.dataset.code)) {
          checked.add(active.dataset.code);
          const edge = active.querySelector('.tk-edge');
          const length = edge.getTotalLength();
          const others = [...hand.querySelectorAll('.tk-finger:not(.is-target):not(.is-modifier) .tk-region')];
          for (let i = 1; i < 32; i++) {
            const point = edge.getPointAtLength(length * i / 32);
            expect(!others.some(region => region.isPointInFill(point)),
              'The active finger avoids adjacent fingers on ' + active.dataset.code);
          }
        }
        if (hand.querySelector('.is-modifier')) {
          const row = get('.tk-key[data-code="KeyF"]').getBoundingClientRect();
          expect(tips.slice(1,4).every(t => t.y >= row.top && t.y <= row.bottom),
            'The three inactive fingers stay over the home row while pressing ' + modifier);
        }
      }
    }
    keyboard.update('中', {composing:true});
    expect(!document.querySelector('.tk-finger.is-target, .tk-finger.is-modifier') &&
      [...document.querySelectorAll('.tk-skin')].every(s => !/NaN|Infinity/.test(s.getAttribute('d'))),
      'Composition restores a neutral hand pose');
    keyboard.update(get('#code .here').textContent);
  }
  function chooseStringLesson(lang) {
    click('#workspace-topic');
    setValue('#dashboard-language', lang, 'change');
    expect(!get('#topic').hidden && get('#practice').hidden, 'Changing language only browses the destination catalog');
    click('[data-topic-chapter="sequences"]');
    if (!get('[data-topic-lesson="string-basics"]').offsetWidth) click('[data-topic-section="string-basics"]');
    click('[data-topic-lesson="string-basics"]');
  }
  function openStringLesson() {
    click('#home-programming');
    click('[data-topic-chapter="sequences"]');
    click('[data-topic-section="string-basics"]');
    click('[data-topic-lesson="string-basics"]');
    expect(!get('#practice').hidden && get('#page-title').textContent.includes('字符串基础'), 'A specific chapter leads to its real practice');
  }
  function showResult(ok, detail) {
    const result = document.createElement('output');
    result.id = 'smoke-result';
    result.textContent = encodeURIComponent(JSON.stringify({ ok, detail }));
    document.body.append(result);
  }
  function shortcut(key, code, options = {}) {
    for (const event of ['keydown', 'keyup']) {
      document.activeElement.dispatchEvent(new KeyboardEvent(event, { key, code, bubbles:true, cancelable:true, ...options }));
    }
  }
  function checkStage(lesson, index) {
    const stages = Array.from(get('#code').querySelectorAll('.practice-stage'));
    const text = stages.map(stage => stage.textContent).join('');
    const current = stages.filter(stage => stage.getClientRects().length);
    expect(lesson.stages.length === 4 && stages.length === 4 && text === lesson.code &&
      get('#progress-total').textContent.trim() === '/ ' + lesson.code.length,
      'All four passages belong to one complete round with a cumulative total');
    expect(current.length === 1 && current[0] === stages[index] && current[0].contains(get('#code .here')) &&
      current[0].textContent === lesson.code.slice(lesson.stages[index].start, lesson.stages[index + 1]?.start),
      'The visible passage and typing target follow stage ' + (index + 1));
    expect(get('#step-label').textContent === '练习段 ' + (index + 1) + ' / 4' &&
      get('#lesson-title').textContent === lesson.stages[index].title,
      'The teaching note follows the active passage');
  }
  async function typeFourStages(lesson, records) {
    const initialCount = records().length;
    const status = get('#editor-scroll');
    checkStage(lesson, 0);
    type(lesson.code[0]);
    type('x');
    backspace();
    await wait(1250);
    const elapsed = get('#elapsed').textContent;
    expect(elapsed > '00:00', 'The practice clock is running before the first transition');
    let cursor = 1;
    for (let n = 1; n < lesson.stages.length; n++) {
      const boundary = lesson.stages[n].start;
      type(lesson.code.slice(cursor, boundary));
      checkStage(lesson, n);
      const correct = boundary + (n > 1 ? 1 : 0);
      expect(document.activeElement === input() && status.dataset.inputState === 'running' &&
        get('#elapsed').textContent >= elapsed && input().value === lesson.code.slice(0, boundary) &&
        Number(get('#accuracy').textContent) === Math.round(100 * correct / (correct + 1)) &&
        !get('#completion').open && records().length === initialCount,
        'Crossing a passage preserves focus, input, clock and mistakes without completing the round');
      if (n === 1) {
        backspace();
        checkStage(lesson, 0);
        expect(input().value === lesson.code.slice(0, boundary - 1), 'Backspace crosses the boundary using the same input buffer');
        type(lesson.code[boundary - 1]);
        checkStage(lesson, n);
      }
      cursor = boundary;
    }
    type(lesson.code.slice(cursor, -1));
    expect(!get('#completion').open && records().length === initialCount, 'The last passage still waits for its final key');
    type(lesson.code.at(-1));
    const results = records();
    const speedHint = get('#wpm').closest('.stat').title;
    expect(speedHint.includes('字符/分') && speedHint === get('#finish-score .results > div').title,
      'Live and completed speed hints agree on retained characters per minute');
    expect(get('#completion').open && results.length === initialCount + 1 &&
      results.some(record => record.errors === 1 && record.backspaces === 2 && record.elapsedMs >= 1000),
      'Exactly one score includes the time and corrections from all four passages');
  }
  async function checkLearningFlow() {
    expect(document.activeElement === get('#home-keyboard') && get('#sidebar').inert &&
      !document.querySelector('#dashboard-language')?.offsetWidth && get('#dashboard').querySelectorAll('[data-mode]').length === 4,
      'The lobby opens with four topic choices and keyboard foundations focused');
    const previous = {page:'library', scope:'cpp', listing:{unit:'stl', query:'vector', collection:'path'}};
    localStorage.setItem('typecraft.updateResume.old-library', JSON.stringify({view:previous}));
    window.TypeUpdateSession.resume('old-library');
    expect(!get('#topic').hidden && get('#search').value === 'vector' &&
      get('[data-topic-chapter="stl"]').getAttribute('aria-pressed') === 'true' && get('[data-topic-lesson="stl-vector"]'),
      'An update from the retired catalog opens filtered results on the topic page');
    click('#workspace-home');
    click('#home-keyboard');
    expect(!get('#topic').hidden && get('#practice').hidden && document.activeElement !== input() &&
      get('#topic').querySelectorAll('[data-topic-chapter]').length === 6 && get('#topic').querySelector('[data-topic-lesson="home-anchors"]'),
      'Entering keyboard foundations shows its six chapters before starting a lesson');
    const chapterIds = Array.from(get('#topic').querySelectorAll('[data-topic-chapter]'), button => button.dataset.topicChapter);
    const lessonIds = [];
    for (const chapterId of chapterIds) {
      click('[data-topic-chapter="' + chapterId + '"]');
      const rows = get('#topic').querySelectorAll('[data-topic-lesson]');
      expect(get('#practice').hidden && rows.length > 0, 'Each chapter opens its own course list');
      lessonIds.push(...Array.from(rows, row => row.dataset.topicLesson));
    }
    expect(lessonIds.join() === [...window.TypeCatalog.foundationIds].join(),
      'Chapter lists include all foundation lessons in curriculum order, once each');
    click('[data-topic-chapter="home-row"]');
    expect(get('#dashboard-rounds').textContent.includes('90') && get('#dashboard-progress').max === 26,
      'The foundation track sets expectations for mastery and its own progress');
    openRecommendedLesson();
    const course = window.TypeCatalog;
    const home = course.getLesson('keyboard', 'home-anchors');
    const second = course.getLesson('keyboard', 'home-anchors', 2);
    const pairs = course.getLesson('keyboard', 'home-left');
    const records = () => Object.keys(localStorage).filter(k => k.startsWith('typecraft.activity.keyboard.record.'))
      .map(k => JSON.parse(localStorage.getItem(k))).filter(r => r.lessonId === 'home-anchors' && r.language === 'keyboard');
    checkStage(home, 0);
    expect(get('#page-title').textContent === home.title && document.activeElement === input(),
      'A new learner begins with F and J, first-round material and an active input');
    type(home.code[0]);
    type('x');
    click('#workspace-topic');
    openRecommendedLesson();
    expect(get('#page-title').textContent === home.title && get('#progress').textContent === '1' &&
      get('.mistyped').textContent === 'x' && document.activeElement === input(), 'Dashboard resume restores the exact error and input focus');
    backspace();
    type('x'.repeat(home.code.length));
    for (const _ of home.code) backspace();
    type(home.code.slice(1));
    const result = get('#completion');
    expect(result.open && get('#result-policy').value === 'ask', 'A fresh install waits for a keyboard choice after a lesson');
    shortcut('Enter', 'Enter', { repeat:true });
    shortcut('Enter', 'Enter', { isComposing:true });
    expect(result.open, 'Held and composing Enter cannot advance from the result');
    expect(get('#finish-note').textContent.includes('本轮未达标') &&
      records().some(r => r.round === 1 && r.route === 'guided' && r.accuracy < 90), 'A failed attempt is recorded and keeps the learner in the same round');
    shortcut('Enter', 'Enter');
    checkStage(home, 0);
    expect(!result.open && get('#progress').textContent === '0',
      'At low accuracy, Enter retries this material');
    await typeFourStages(home, records);
    shortcut('r', 'KeyR');
    checkStage(home, 0);
    expect(!result.open && get('#progress').textContent === '0' &&
      document.activeElement === input(), 'R restarts the same exercise, ready to type');
    type(home.code);
    expect(get('#finish-note').textContent.includes('第一轮已达标') && !records().some(r => r.round === 2),
      'Replaying the first pattern never counts as a second round');
    setValue('#result-policy', 'next', 'change');
    await wait(3300);
    checkStage(second, 0);
    expect(!result.open && second.code !== home.code && document.activeElement === input(),
      'Automatic next enters a different consolidation pattern before introducing new keys');
    setValue('#after-lesson', 'ask', 'change');
    type(second.code.slice(0, 2));
    click('#workspace-topic');
    expect(get('#dashboard-rounds').textContent.includes('第 2 / 2 轮') && get('#dashboard-progress').value === 0,
      'An unfinished second round stays resumable without credit for a full lesson');
    openRecommendedLesson();
    checkStage(second, 0);
    expect(input().value === second.code.slice(0, 2), 'Resuming round two restores its own material and progress');
    type(second.code.slice(2));
    expect(get('#finish-note').textContent.includes('两轮已达标') && records().some(r => r.round === 2 && r.accuracy === 100),
      'The second passing pattern produces its own credited result');
    shortcut('Enter', 'Enter');
    expect(!result.open && get('#page-title').textContent === pairs.title && get('#progress').textContent === '0' &&
      document.activeElement === input(), 'Enter advances to the next guided lesson without inserting a newline');
    setValue('#after-lesson', 'repeat', 'change');
    type(pairs.code);
    await wait(3300);
    expect(!result.open && get('#page-title').textContent === pairs.title && get('#progress').textContent === '0' &&
      document.activeElement === input(), 'Loop mode restarts the completed lesson unattended');
    setValue('#after-lesson', 'next', 'change');
    type(pairs.code);
    shortcut(' ', 'Space');
    await wait(3300);
    expect(result.open, 'Space keeps the results on screen past the automatic transition');
    shortcut('Escape', 'Escape');
    expect(!result.open && !get('#dashboard').hidden, 'Escape returns from the result to the dashboard');
    click('#home-keyboard');
    expect(get('#dashboard-progress').value === 1, 'A completed two-round foundation counts once in keyboard training');
    expect(get('#dashboard-lesson-title').textContent === pairs.title && get('#dashboard-first').offsetWidth,
      'After mastering lesson one, the next lesson and the option to start from the beginning are both visible');
    click('#dashboard-first');
    expect(!get('#topic').hidden && get('#practice').hidden && document.activeElement.dataset.topicLesson === 'home-anchors',
      'Returning to the beginning only locates the first lesson');
    click('[data-topic-lesson="home-anchors"]');
    expect(get('#page-title').textContent === home.title && get('#progress').textContent === '0',
      'Starting from the beginning uses the actual first lesson');
    checkStage(home, 0);
    click('#workspace-topic');
    expect(get('#dashboard-lesson-title').textContent === pairs.title && get('#dashboard-progress').value === 1,
      'Returning from a first-lesson replay keeps earned credit and the next guided lesson');
    click('#workspace-home');
    click('#home-programming');
    expect(get('#dashboard-language').options.length === 4, 'The programming track offers all four languages');
    click('[data-topic-chapter="stl"]');
    expect(get('#topic').querySelectorAll('[data-topic-lesson]').length === 19, 'C++ exposes its complete STL chapter');
    setValue('#dashboard-language', 'java', 'change');
    expect(get('#practice').hidden && !get('#topic').querySelector('[data-topic-chapter="stl"], [data-topic-lesson="stl-vector"]'),
      'Changing from C++ STL to Java leaves the language-specific chapter behind and keeps the learner browsing');
    expect(get('#dashboard-progress').value === 0, 'Keyboard practice does not add progress to Java');
    click('[data-topic-chapter="development"]');
    expect(!get('#topic').hidden && get('#practice').hidden && get('#dashboard-language').value === 'java' &&
      get('#topic').querySelectorAll('[data-topic-lesson]').length === 6, 'Selecting the Java development chapter displays six lessons before practice');
    click('#keywords-tab');
    setValue('#search', 'throw', 'input');
    expect(get('#dashboard-language').value === 'java' && get('#search').value === 'throw' && get('#keywords-tab').getAttribute('aria-pressed') === 'true',
      'Expert keyword search preserves the requested language and query');
    click('#course-list [data-lesson="kw-throw"]');
    const word = window.TypeCatalog.getLesson('java', 'kw-throw');
    type(word.code);
    await wait(3300);
    expect(!result.open && get('#page-title').textContent !== word.title && document.activeElement === input(),
      'Automatic next enters a new keyword lesson and gives it typing focus');
    click('#workspace-home');
    click('#home-keyboard');
    expect(get('#dashboard-progress').value === 1, 'Choosing a programming language leaves the shared keyboard progress intact');
    click('[data-topic-chapter="home-row"]');
    click('[data-topic-lesson="home-anchors"]');
    setValue('#after-lesson', 'ask', 'change');
    const missCount = Math.ceil(home.code.length / 5);
    type('x'.repeat(missCount));
    for (let i = 0; i < missCount; i++) backspace();
    type(home.code);
    shortcut('Enter', 'Enter');
    expect(get('#page-title').textContent === pairs.title, 'Targeted practice can advance on one low-accuracy pass');
    openPracticeDirectory();
    click('[data-topic-chapter="upper-row"]');
    const lastId = Array.from(get('#topic-lessons').querySelectorAll('[data-topic-lesson]')).at(-1).dataset.topicLesson;
    expect(lastId !== [...course.foundationIds].at(-1), 'The boundary being exercised has another chapter after it');
    click('[data-topic-lesson="' + lastId + '"]');
    setValue('#after-lesson', 'next', 'change');
    type(course.getLesson('keyboard', lastId).code);
    await wait(3300);
    expect(result.open && get('#finish-countdown').hidden, 'Directed auto-next stops after the last course in the chosen chapter');
    shortcut('Enter', 'Enter');
    for (let pending = 0; get('#topic').hidden && pending < 25; pending++) await wait(20);
    expect(!result.open && !get('#topic').hidden && get('[data-topic-chapter="upper-row"]').getAttribute('aria-pressed') === 'true',
      'Enter at the chapter boundary returns to the chosen unit instead of changing subjects');
    click('#workspace-home');
    click('#home-keyboard');
    openRecommendedLesson();
    setValue('#after-lesson', 'ask', 'change');
    const pending = course.getLesson('keyboard', 'home-left', 2);
    expect(get('#page-title').textContent === pending.title && get('#page-sub').textContent.includes('第 2 / 2 轮'),
      'The guided keyboard route selects its next unfinished consolidation');
    type(pending.code.slice(0, 2));
    type('x');
    click('#workspace-home');
    return 'two-round accuracy gating, distinct materials, exact resume, keyboard replay / next / home, automatic next and loop, paused countdown, directed chapter and keyword freedom';
  }
  async function checkLegacyData(seed) {
    const lesson = window.TypeCatalog.getLesson('keyboard', 'home-left');
    const original = lesson.legacyText;
    const cursor = original.lastIndexOf('\n');
    expect(original.indexOf('\n') >= 0 && cursor > original.indexOf('\n') && lesson.code[cursor] === ' ',
      'The published old left-hand drill contains both a completed line break and a pending one');
    const draftKey = 'typecraft.draft.cpp.home-left';
    const sharedKey = 'typecraft.activity.keyboard.draft.keyboard.home-left';
    const recordKey = 'typecraft.record.legacy-smoke';
    const record = { id:recordKey, language:'cpp', lessonId:'home-anchors', wpm:37, accuracy:96, errors:1,
      backspaces:1, elapsedMs:8450, misses:{ f:1 }, finishedAt:'2025-01-10T08:00:00.000Z' };
    if (seed) {
      localStorage.setItem(recordKey, JSON.stringify(record));
      localStorage.setItem(draftKey, JSON.stringify({
        version:1, text:original, index:cursor, wrong:'?', attempts:cursor + 1, correct:cursor, errors:1,
        backspaces:0, elapsedMs:7300, misses:{ '\n':1 }, status:'paused', savedAt:1000, route:'unit', round:1
      }));
      return 'legacy score and existing multiline draft seeded in an isolated offline profile';
    }
    click('#home-keyboard');
    expect(get('#dashboard-lesson-title').textContent === window.TypeCatalog.getLesson('keyboard', 'home-anchors', 2).title &&
      get('#dashboard-resume-pick').offsetWidth && get('#dashboard-progress').value === 0 &&
      window.TypeCatalog.learningProgress([JSON.parse(localStorage.getItem(recordKey))], 'keyboard').rounds['home-anchors'] === 1,
      'An older score retains its first-round credit while the separate elective draft remains accessible');
    click('#dashboard-resume-pick');
    const stage = window.TypeCatalog.stageIndex(lesson, cursor);
    checkStage(lesson, stage);
    expect(document.activeElement === input() && input().value === original.slice(0, cursor).replace(/\n/g, ' ') + '?' &&
      get('#progress').textContent === String(cursor) && get('.mistyped').textContent === '?' &&
      get('#code .here').textContent === ' ' && get('#elapsed').textContent >= '00:07' &&
      get('#accuracy').textContent === String(Math.round(100 * cursor / (cursor + 1))),
      'Reopening the browser migrates old line breaks and preserves the wrong input, exact cursor, accuracy and time');
    backspace();
    type(' ');
    click('#workspace-topic');
    await wait(750); // The draft writer coalesces changes before updating localStorage.
    const saved = JSON.parse(localStorage.getItem(sharedKey));
    expect(saved.text === lesson.code && saved.index === cursor + 1 && saved.errors === 1 &&
      saved.backspaces === 1 && saved.misses[' '] === 1 && !('\n' in saved.misses) && saved.elapsedMs >= 7300,
      'Continuing writes the expanded passage and translates old missed line-break counts to the keyboard scope');
    click('#dashboard-resume-pick');
    type(lesson.code.slice(saved.index));
    expect(get('#completion').open && localStorage.getItem(sharedKey) === null &&
      JSON.parse(localStorage.getItem(draftKey)).text === original, 'The migrated round finishes and clears its shared draft, preserving the legacy source');
    shortcut('Escape', 'Escape');
    click('#home-history');
    const rows = Array.from(get('#history-content').querySelectorAll('.history-row'));
    const oldRow = rows.find(row => row.textContent.includes(window.TypeCatalog.getLesson('keyboard', record.lessonId).title));
    expect(rows.length === 2 && oldRow && localStorage.getItem(recordKey) === JSON.stringify(record),
      'The new score and the untouched historical result coexist');
    oldRow.click();
    expect(get('#dialog').open && get('#dialog-body').textContent.includes('96%') && get('#dialog-body').textContent.includes('37'),
      'The pre-stages result remains readable from practice history');
    return 'legacy credits, newline-to-space draft with a pending mistake, actual restart, resave and completion';
  }
  async function run() {
    const phase = new URLSearchParams(location.search).get('phase');
    expect(!get('#dashboard').hidden, 'Opening the app presents the training dashboard');
    if (phase === 'legacy-seed' || phase === 'legacy-reload') return checkLegacyData(phase === 'legacy-seed');
    if (phase === 'learning-flow') return checkLearningFlow();
    if (phase === 'update-seed') {
      click('#home-keyboard');
      openRecommendedLesson();
      const session = window.TypeUpdateSession;
      const lesson = window.TypeCatalog.getLesson('keyboard', 'home-anchors');
      session.hold(true);
      setValue('#after-lesson', 'next', 'change');
      type(lesson.code.slice(0, -1));
      expect(session.inRound(), 'The updater waits until the final key');
      openSettings();
      expect(session.inRound(), 'Opening settings during an unfinished round keeps the updater waiting');
      await closeSettings();
      window.addEventListener('typecraft-round-saved', () => session.checkpoint('update-smoke'), {once:true});
      type(lesson.code.at(-1));
      expect(get('#finish-countdown').hidden && localStorage.getItem('typecraft.updateResume.update-smoke'),
        'The score and recovery location exist before restarting instead of taking auto-next');
      return 'checkpoint after a saved round';
    }
    if (phase === 'update-reload') {
      window.TypeUpdateSession.resume('update-smoke');
      expect(get('#completion').open && get('#finish-note').textContent.includes('第一轮已达标'),
        'The new process restores the actual completed round');
      click('#finish-next');
      expect(get('#page-sub').textContent.includes('第 2 / 2 轮') &&
        Object.keys(localStorage).filter(k => k.startsWith('typecraft.activity.keyboard.record.')).length === 1,
        'Continuation opens round two without replay or duplicate credit');
      return 'after update, the saved score opens and the second round follows';
    }
    if (phase === 'round-reload') {
      const lesson = window.TypeCatalog.getLesson('keyboard', 'home-left', 2);
      const saved = JSON.parse(localStorage.getItem('typecraft.activity.keyboard.draft.keyboard.home-left@2'));
      expect(saved?.round === 2 && saved.text === lesson.code && saved.index === 2 && saved.wrong === 'x',
        'Second-round data persists with its own source and key');
      click('#home-keyboard');
      openRecommendedLesson();
      expect(get('#page-sub').textContent.includes('第 2 / 2 轮') && get('#progress').textContent === '2' &&
        get('.mistyped').textContent === 'x' && document.activeElement === input(), 'A fresh browser session reopens the exact consolidation draft');
      return 'second-round material, pending error and credit after an actual browser restart';
    }
    if (phase === 'practice' || phase === 'reduced' || phase === 'reload') openStringLesson();
    await checkOfflineFonts();
    await wait(120); // Allow the first layout of a board previously hidden on the dashboard.
    if (phase === 'reload') {
      expect(get('#editor-theme').value === 'github-light' && get('.editor').dataset.theme === 'github-light',
        'Editor appearance survives a full browser restart');
      expect(get('#correction-mode').value === 'retry', 'The preferred correction mode survives reopening');
      expect(get('#sound-level').value === 'soft', 'The selected sound level survives a full browser restart');
      expect(get('#reaction-level').value === 'soft' && get('#reaction-frequency').value === 'frequent' &&
        get('#reaction-lines').value === 'short', 'The independent voice settings survive reopening');
      expect(get('#after-lesson').value === 'repeat' && get('#toggle-hands').getAttribute('aria-pressed') === 'false' &&
        get('.tk-overlay').getBoundingClientRect().width === 0, 'Hands visibility and completion policy survive reopening');
      click('#toggle-hands');
      checkHandPoses();
      expect(get('input[name="codeSize"][value="large"]').checked && get('input[name="motion"][value="reduced"]').checked,
        'Both display preferences survive reopening');
      openSettings();
      const sheet = get('#settings').getBoundingClientRect();
      expect(sheet.width > 0 && sheet.left >= 0 && sheet.right <= innerWidth + 1 &&
        document.documentElement.scrollWidth <= innerWidth + 1, 'Narrow settings page fits horizontally');
      expect(get('#settings-sound-level').value === 'soft' && !document.querySelector('#sound-tone'),
        'Typing volume persists with a single keyboard sound');
      expect(get('#settings-editor-theme').value === 'github-light', 'Settings reflects the current editor theme');
      chooseDisplay('codeSize', 'standard');
      chooseDisplay('motion', 'system');
      await closeSettings();
      expect(document.documentElement.scrollWidth <= window.innerWidth + 1, 'Narrow layout stays within the viewport');
      const toolbar = get('.editor-head').getBoundingClientRect();
      for (const control of get('.editor-head').querySelectorAll('button, select')) {
        const rect = control.getBoundingClientRect();
        expect(rect.width > 0 && rect.left >= toolbar.left - 1 && rect.right <= toolbar.right + 1,
          'Narrow editor toolbar keeps ' + control.id + ' visible');
      }
      expect(get('#menu').getBoundingClientRect().width > 0, 'Mobile navigation button is visible');
      expect(get('#sidebar').inert, 'Closed mobile navigation keeps off-screen controls out of the tab order');
      click('#menu');
      const sidebar = get('#sidebar');
      expect(sidebar.getAttribute('aria-modal') === 'true' && sidebar.contains(document.activeElement) &&
        get('.shell').inert, 'Opening navigation moves focus inside and excludes the background');
      const navButtons = Array.from(sidebar.querySelectorAll('button')).filter(button => button.offsetWidth);
      navButtons[navButtons.length - 1].focus();
      document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', cancelable: true, bubbles: true }));
      expect(document.activeElement === navButtons[0], 'Tab wraps inside the compact navigation');
      document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true, bubbles: true }));
      expect(sidebar.inert && !get('.shell').inert && document.activeElement === get('#menu'),
        'Escape closes compact navigation and restores the actual opener');
      click('#home-history');
      expect(!get('#history').hidden && get('#history-content').textContent.includes('第一次切换输入法'),
        'Completed lesson survives reopening the file');
      await checkLongLine();
      checkLongDrill();
      return 'narrow viewport, long single-line and multiline drills, mobile navigation, persistent theme, sound and completion';
    }
    if (phase === 'reduced') {
      checkReducedMotion();
      return 'system reduced motion, immediate forward and reverse caret positioning';
    }
    expect(location.protocol === 'file:', 'Application opens from a file URL');
    expect(get('#sound-level').value === 'off', 'Practice sounds default to off on a fresh profile');
    expect(get('#page-title').textContent.includes('字符串基础'), 'Selected lesson is available offline');
    checkHandPoses();
    expect(get('#correction-mode').value === 'backspace', 'First launch uses correction with Backspace');
    expect(!get('#dashboard-language').offsetWidth && !get('#history-filter').offsetWidth &&
      !document.querySelector('.topbar select:not([hidden])')?.offsetWidth,
      'The current exercise has no language switcher');
    expect(get('#editor-theme').value === 'vscode' && get('.editor').dataset.theme === 'vscode',
      'First launch uses the VS Code editor theme');
    expect(document.querySelectorAll('.tk-key').length === 61, 'All ANSI typing keys are visible');
    expect(get('#read-current').textContent === get('#code .here').textContent &&
      get('#read-after').textContent.startsWith('td::') && get('#next-finger').textContent.includes('无名指'),
      'The keyboard-side reading strip supplies the original source, current character and finger in one place');
    keyIsLit('KeyS', 0, 1);
    const cap = get('.tk-key[data-code="KeyS"]');
    expect(cap.getBoundingClientRect().width > 10, 'Keycaps are laid out');
    for (const row of document.querySelectorAll('.tk-row')) {
      expect(Math.abs(row.lastElementChild.getBoundingClientRect().right - row.getBoundingClientRect().right) < 2,
        'Wide keys align with the right edge of each keyboard row');
    }
    const hands = get('.tk-keyboard > .tk-overlay').getBoundingClientRect();
    const board = get('.tk-keyboard').getBoundingClientRect();
    expect(hands.width > board.width * .9 && hands.top >= board.top - 1 && hands.bottom <= board.bottom + 1,
      'Hands share the keyboard panel and its coordinate space');
    expect(getComputedStyle(cap).backgroundColor !== getComputedStyle(get('.tk-key[data-code="KeyT"]')).backgroundColor,
      'Highlighted key differs visibly from neighboring keys');

    type('s');
    keyIsLit('KeyT', 0, 3);
    expect(get('#read-before').textContent.endsWith('s') && get('#read-current').textContent === 't',
      'The nearby source follows the editor by one character');
    const standardSize = parseFloat(getComputedStyle(get('#code')).fontSize);
    openSettings();
    expect(get('#reaction-level').value === 'off', 'Voice reactions start muted');
    expect(['off','soft','normal','loud'].every(v => [...get('#settings-sound-level').options].some(o => o.value === v) &&
      [...get('#reaction-level').options].some(o => o.value === v)), 'Both audio channels offer mute and three volume levels');
    setValue('#settings-sound-level', 'loud', 'change');
    expect(get('#sound-level').value === 'loud' && get('#reaction-level').value === 'off',
      'Keyboard volume synchronizes with its practice shortcut independently of voice');
    setValue('#reaction-frequency', 'frequent', 'change');
    setValue('#reaction-lines', 'short', 'change');
    setValue('#reaction-level', 'soft', 'change');
    expect(get('#editor-scroll').dataset.inputState === 'paused', 'Leaving the input pauses the exercise');
    chooseDisplay('codeSize', 'large');
    chooseDisplay('motion', 'reduced');
    const pausedTime = get('#elapsed').textContent;
    await wait(1200);
    expect(get('#elapsed').textContent === pausedTime, 'The displayed clock excludes time spent away');
    await closeSettings();
    expect(parseFloat(getComputedStyle(get('#code')).fontSize) > standardSize, 'Large code visibly increases glyph size');
    expect(document.activeElement === input() && get('#editor-scroll').dataset.inputState === 'running',
      'Returning from settings resumes typing at the same character');
    await wait(1150);
    expect(get('#elapsed').textContent === pausedTime, 'Refocusing the editor only resumes timing after an edit');
    expect(get('#wpm').closest('.stat').title.includes('标准词'), 'The speed hint explains standard words');
    type('x');
    expect(Number(get('#accuracy').textContent) === 50, 'Mismatched key affects accuracy');
    keyIsLit('Backspace', 1, 0);
    checkHandReach();
    const savedTarget = get('.here').textContent;
    const pendingValue = input().value;
    openPracticeDirectory();
    const resume = get('#dashboard-resume-pick');
    expect(resume.dataset.lesson === 'string-basics' && resume.textContent.includes('第 1 行'),
      'The topic page identifies the unfinished exercise and its line');
    resume.click();
    expect(!get('#practice').hidden && get('.here').textContent === savedTarget && get('#progress').textContent === '1' &&
      input().value === pendingValue && get('.mistyped').textContent === 'x',
      'Continuing keeps the precise character, score and pending correction');
    backspace();
    type('t');
    expect(Number(get('#progress').textContent) === 2, 'Typing resumes after correction');
    checkCaret('The reduced-motion override moves immediately at large font size');
    openSettings();
    chooseDisplay('codeSize', 'standard');
    chooseDisplay('motion', 'system');
    await closeSettings();
    click('#home-history');
    setValue('#history-filter', 'java', 'change');
    click('#workspace-home');
    click('#home-programming');
    setValue('#dashboard-language', 'cpp', 'change');
    click('#dashboard-resume-pick');
    expect(get('#workspace-topic').textContent.includes('C++') && get('#progress').textContent === '2',
      'Browsing another language in history preserves the current lesson');
    chooseStringLesson('java');
    keyIsLit('KeyS', 0, 1);
    keyIsLit('ShiftRight', 1, 0, 'is-modifier');
    checkCorrectionGeometry();
    setValue('#correction-mode', 'retry', 'change');
    const firstTarget = get('#code .here');
    type('x');
    type('y');
    expect(get('#progress').textContent === '0' && get('#code .here') === firstTarget,
      'Repeated mistakes in retry mode stay on the original target');
    keyIsLit('KeyS', 0, 1);
    keyIsLit('ShiftRight', 1, 0, 'is-modifier');
    type('S');
    expect(get('#progress').textContent === '1' && input().value === 'S' && Number(get('#accuracy').textContent) < 100,
      'Retyping the correct letter replaces the error while retaining it in the score');
    for (const letter of 'tring') type(letter);
    backspace();
    backspace();
    type('ng');
    // --dump-dom advances JS timers but can freeze the compositor timeline at zero.
    // Inspect the pending transition, then sample its real final frame.
    const moves = get('.editor-caret').getAnimations().filter(animation => animation.transitionProperty === 'transform');
    expect(moves.length <= 1, 'Rapid edits replace the pending caret move instead of queuing moves');
    for (const move of moves) move.finish();
    checkCaret('After rapid typing and reversals the caret settles at the last input');
    const javaLine = window.TypeCourses.getLesson('java', 'string-basics').code.split('\n')[0];
    type(javaLine.slice(6) + '\n');
    await wait(120);
    checkCaret('Crossing a line places the caret at the next row');
    chooseStringLesson('cpp');
    expect(get('#progress').textContent === '2' && get('#accuracy').textContent === '67',
      'Switching back restores the unfinished course and its error count');
    chooseStringLesson('c');
    keyIsLit('KeyC', 0, 2);
    checkAppearance();
    chooseStringLesson('python');
    keyIsLit('KeyW', 0, 1);

    openPracticeDirectory();
    expect(!get('#topic').hidden, 'Course chooser opens the topic page');
    click('#keywords-tab');
    setValue('#dashboard-language', 'java', 'change');
    setValue('#search', 'throw', 'input');
    click('#course-list [data-lesson="kw-throw"]');
    expect(get('#workspace-topic').textContent.includes('Java') && get('#code').textContent.includes('throw'), 'Individual Java keyword opens');
    click('#expand');
    expect(getComputedStyle(get('.stats')).display === 'none', 'Focus mode hides metrics');
    click('#expand');
    click('#home-history');
    setValue('#history-filter', 'python', 'change');
    expect(get('.history-empty').textContent.includes('Python') && !get('#history').querySelector('.summary-card'),
      'Empty language history presents a starting action without zero-filled statistics');
    click('#first-practice');
    expect(!get('#topic').hidden && get('#practice').hidden && get('#dashboard-language').value === 'python',
      'The empty history opens the selected language’s chapter dashboard');
    openRecommendedLesson();
    expect(get('#workspace-topic').textContent.includes('Python') && get('#page-title').textContent === window.TypeCatalog.getLesson('python', 'program-entry').title,
      'Starting from empty history falls back from a Java-only keyword to the first Python lesson');
    openPracticeDirectory();
    click('#path-tab');
    click('[data-topic-chapter="development"]');
    expect(document.querySelectorAll('[data-topic-lesson]').length === 6, 'Six development scenarios can be browsed separately');
    click('[data-topic-chapter="naming"]');
    expect(document.querySelectorAll('[data-topic-lesson]').length === 12, 'Naming and mixed-input exercises share the writing chapter');
    setValue('#search', '第一次切换输入法', 'input');
    const course = Array.from(get('#topic-lessons').querySelectorAll('[data-topic-lesson]')).find(button =>
      button.textContent.includes('第一次切换输入法') || button.dataset.topicLesson === 'comment-switch');
    expect(course, 'Filtered course can be selected');
    course.click();
    expect(get('#page-title').textContent.includes('第一次切换输入法'), 'Selected course is loaded');
    const lesson = window.TypeCatalog.getLesson('python', 'comment-switch');
    const chinese = lesson.code.match(/[\u3400-\u9fff]+/);
    expect(chinese && chinese.index > 0, 'Mixed-language exercise contains a Chinese phrase');
    type('!');
    expect(get('.mistyped').textContent === '!', 'Wrong input is shown beside the caret');
    backspace();
    type(lesson.code.slice(0, chinese.index));
    expect(get('#ime-badge[role="status"]').textContent.includes('中文输入法'), 'The first required Han character announces the switch to Chinese');
    expect(!document.querySelector('.tk-key.is-target, .tk-overlay .is-target, .tk-overlay .is-modifier'),
      'IME text releases the key and both hand targets');
    // Model a composing candidate and browser commit. System candidate windows are outside this test.
    const prefix = input().value;
    function startPinyin() {
      input().dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
      input().value = prefix + 'ji';
      input().dispatchEvent(new CompositionEvent('compositionupdate', { data: 'ji', bubbles: true }));
      input().dispatchEvent(new InputEvent('input', { data: 'ji', inputType: 'insertCompositionText', isComposing: true, bubbles: true }));
      expect(Number(get('#progress').textContent) === chinese.index && get('.preedit-text').textContent.includes('ji'),
        'Pinyin is visible near the target without advancing the lesson');
      expect(Math.abs(input().getBoundingClientRect().bottom - get('#code .here').getBoundingClientRect().bottom - 6) <= 1,
        'In a Chinese code comment the bottom of the editing line stays just below the glyph');
    }
    startPinyin();
    input().value = prefix;
    input().dispatchEvent(new CompositionEvent('compositionend', { data: '', bubbles: true }));
    await Promise.resolve();
    expect(Number(get('#progress').textContent) === chinese.index, 'Cancelling preedit leaves the original character pending');
    expect(get('#input-hint').textContent.includes('中文') && !get('#key-prompt').textContent.includes('切回英文'),
      'Cancelling the candidate keeps the Chinese input instruction');
    startPinyin();
    input().value = prefix + chinese[0];
    input().dispatchEvent(new CompositionEvent('compositionend', { data: chinese[0], bubbles: true }));
    input().dispatchEvent(new InputEvent('input', { data: chinese[0], inputType: 'insertText', bubbles: true }));
    await Promise.resolve();
    expect(Number(get('#progress').textContent) === chinese.index + chinese[0].length, 'IME commit is counted once');
    const afterChinese = lesson.code.slice(chinese.index + chinese[0].length);
    const delimited = afterChinese.match(/^(\s+)(\S)/);
    expect(delimited, 'Mixed-language fixture switches via whitespace into code');
    const switchVisible = () => ['#input-hint', '#key-prompt', '#ime-badge'].every(s => get(s).textContent.includes('切回英文'));
    expect(switchVisible(), 'The last Chinese character prompts an explicit switch to English next to both code and keys');
    type(delimited[1]);
    expect(switchVisible(), 'Return or indentation keeps the language-switch instruction');
    type('；');
    expect(switchVisible(), 'An unintended full-width code symbol keeps the switch-to-English instruction');
    type(delimited[2]);
    expect(!get('#key-prompt').textContent.includes('切回英文'), 'The first correct English code character clears the switch instruction');
    for (const character of afterChinese.slice(delimited[0].length)) type(character);
    expect(Number(get('#progress').textContent) === lesson.code.length, 'Lesson completed');
    expect(get('#completion').open && !get('#finish-review').hidden, 'Review action is offered for mistakes');
    shortcut('f', 'KeyF');
    expect(get('#page-title').textContent.includes('易错片段') && get('#code').textContent.includes('记录总数'),
      'Targeted review reuses the original code line containing the missed key');
    click('#home-history');
    expect(get('#history-content').textContent.includes('第一次切换输入法'), 'History shows the finished lesson');
    expect(get('.history-head').textContent && get('.history-row time').textContent &&
      get('.history-row .record-score').textContent.includes('准确率'), 'History groups the timed result under a day');
    click('.history-row');
    expect(get('#dialog').open && get('#dialog-body').textContent.includes('第一次切换输入法'),
      'Selecting a dated history row opens its corresponding result');
    click('#close-dialog');
    openSettings();
    chooseDisplay('codeSize', 'large');
    chooseDisplay('motion', 'reduced');
    await closeSettings();
    click('.history-row');
    const replay = Array.from(get('#dialog-actions').querySelectorAll('button')).find(button => button.textContent === '重练本课');
    expect(replay, 'History exposes a replay action for the selected record');
    replay.click();
    setValue('#after-lesson', 'repeat', 'change');
    setValue('#sound-level', 'soft', 'change');
    click('#toggle-hands');
    expect(get('.tk-key.is-target').getBoundingClientRect().width > 0 && get('.tk-overlay').getBoundingClientRect().width === 0,
      'Hiding translucent hands leaves the physical key guidance visible');
    return 'offline entry, four editor themes, stable typing layout, caret retargeting, two correction modes, pause and resume, finger guidance, course navigation, IME cancellation and commit, targeted review and history';
  }
  window.addEventListener('load', () => {
    run().then(summary => showResult(true, summary), error => showResult(false, error.message));
  });
}

function checkPage(browser, temporary, pagePath, phase) {
  const url = pathToFileURL(pagePath);
  url.searchParams.set('phase', phase);
  const profiles = { practice:'practice', reload:'practice', 'round-reload':'learning-flow', 'legacy-reload':'legacy-seed', 'update-reload':'update-seed' };
  const result = spawnSync(browser, [
    '--headless=new', '--no-first-run', '--no-default-browser-check', '--disable-background-networking',
    '--disable-component-update', '--disable-sync', '--host-resolver-rules=MAP * ~NOTFOUND',
    phase === 'reload' ? '--window-size=550,850' : '--window-size=1440,1000',
    ...(phase === 'reduced' ? ['--force-prefers-reduced-motion'] : []),
    '--virtual-time-budget=' + (phase === 'learning-flow' ? 20000 : 6000), '--dump-dom',
    '--user-data-dir=' + path.join(temporary, (profiles[phase] || phase) + '-profile'), url.href,
  ], { encoding: 'utf8', windowsHide: true, timeout: 30000, maxBuffer: 4 * 1024 * 1024 });
  if (result.error) throw result.error;
  assert.equal(result.status, 0, result.stderr.slice(-2000));
  const match = result.stdout.match(/<output id="smoke-result">([^<]+)<\/output>/);
  assert.ok(match, 'Browser did not report a result. ' + result.stderr.slice(-1200));
  const report = JSON.parse(decodeURIComponent(match[1]));
  assert.ok(report.ok, phase + ': ' + report.detail);
  console.log('PASS ' + report.detail);
}

const source = path.resolve(__dirname, '..');
const browser = findBrowser();
const temporaryRoot = fs.realpathSync(os.tmpdir());
const temporary = fs.mkdtempSync(path.join(temporaryRoot, 'typecraft-smoke-'));
try {
  const pagePath = path.join(temporary, 'index.html');
  const sourceHtml = fs.readFileSync(path.join(source, 'index.html'), 'utf8');
  for (const match of sourceHtml.matchAll(/(?:src|href)="([^"#?]+)"/g)) {
    const asset = match[1];
    assert.match(asset, /^(src|assets)\/([a-z0-9_-]+\/)*[a-z0-9_-]+\.(js|css|svg)$/i, 'Expected a local app asset');
    assert.ok(fs.statSync(path.join(source, asset)).isFile());
  }
  for (const dir of ['src', 'assets']) {
    fs.cpSync(path.join(source, dir), path.join(temporary, dir), { recursive: true });
  }
  fs.writeFileSync(pagePath, sourceHtml.replace('</head>', '<script defer src="smoke-probe.js"></script></head>'));
  fs.writeFileSync(path.join(temporary, 'smoke-probe.js'), '(' + exerciseBrowser.toString() + ')();');
  checkPage(browser, temporary, pagePath, 'practice');
  checkPage(browser, temporary, pagePath, 'reload');
  checkPage(browser, temporary, pagePath, 'reduced');
  checkPage(browser, temporary, pagePath, 'learning-flow');
  checkPage(browser, temporary, pagePath, 'round-reload');
  checkPage(browser, temporary, pagePath, 'legacy-seed');
  checkPage(browser, temporary, pagePath, 'legacy-reload');
  checkPage(browser, temporary, pagePath, 'update-seed');
  checkPage(browser, temporary, pagePath, 'update-reload');
} finally {
  const ownedDirectory = fs.realpathSync(temporary);
  assert.equal(path.dirname(ownedDirectory), temporaryRoot);
  assert.match(path.basename(ownedDirectory), /^typecraft-smoke-[a-z0-9]+$/i);
  fs.rmSync(ownedDirectory, { recursive: true, force: true, maxRetries: 5, retryDelay: 150 });
}
