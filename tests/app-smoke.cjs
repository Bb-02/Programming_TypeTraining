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
  const click = selector => get(selector).click();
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
  function openDisplay() {
    const summary = get('#display-options summary');
    summary.focus();
    summary.click();
    expect(get('#display-options').open, 'Display settings open by activating the summary');
  }
  function chooseDisplay(name, value) {
    const radio = get('input[name="' + name + '"][value="' + value + '"]');
    radio.focus();
    radio.click();
    expect(radio.checked && document.documentElement.dataset[name] === value, 'Display option applies ' + name + '=' + value);
  }
  function closeDisplay() {
    document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    expect(!get('#display-options').open && document.activeElement === get('#display-options summary'),
      'Escape closes settings and returns focus to its trigger');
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
  function checkLongLine() {
    click('#menu');
    click('[data-page="library"]');
    setValue('#language', 'java', 'change');
    setValue('#unit-filter', 'development', 'change');
    click('[data-lesson="dev-happy-path"]');
    openDisplay();
    chooseDisplay('codeSize', 'large');
    closeDisplay();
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
  function checkAppearance() {
    const picker = get('select#editor-theme');
    const themes = ['vscode', 'darcula', 'monokai', 'github-light'];
    expect(picker.options.length === themes.length && themes.every(theme =>
      Array.from(picker.options).some(option => option.value === theme)), 'All four editor themes are selectable');
    const firstLine = window.TypeCourses.getLesson('c', 'string-basics').code.split('\n')[0];
    const space = firstLine.indexOf(' ');
    type(firstLine.slice(0, space));
    checkCue(' ');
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
    type(firstLine.slice(space));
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
    expect(document.querySelector('.tk-key[data-code="' + code + '"].' + state), code + ' key highlight');
    expect(document.querySelector('g[data-hand="' + hand + '"][data-digit="' + digit + '"].' + state), code + ' finger highlight');
  }
  function showResult(ok, detail) {
    const result = document.createElement('output');
    result.id = 'smoke-result';
    result.textContent = encodeURIComponent(JSON.stringify({ ok, detail }));
    document.body.append(result);
  }
  async function run() {
    await checkOfflineFonts();
    const phase = new URLSearchParams(location.search).get('phase');
    if (phase === 'reload') {
      expect(get('#editor-theme').value === 'github-light' && get('.editor').dataset.theme === 'github-light',
        'Editor appearance survives a full browser restart');
      expect(get('#correction-mode').value === 'retry', 'The preferred correction mode survives reopening');
      expect(get('input[name="codeSize"][value="large"]').checked && get('input[name="motion"][value="reduced"]').checked,
        'Both display preferences survive reopening');
      openDisplay();
      const sheet = get('.display-sheet').getBoundingClientRect();
      expect(sheet.width > 0 && sheet.left >= 0 && sheet.right <= innerWidth && sheet.bottom <= innerHeight,
        'Narrow viewport contains the full display panel');
      chooseDisplay('codeSize', 'standard');
      chooseDisplay('motion', 'system');
      closeDisplay();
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
      click('#menu');
      click('[data-page="history"]');
      expect(!get('#history').hidden && get('#history-content').textContent.includes('第一次切换输入法'),
        'Completed lesson survives reopening the file');
      checkLongLine();
      return 'narrow viewport, mobile navigation, theme preference and completion persisted across two browser sessions';
    }
    if (phase === 'reduced') {
      checkReducedMotion();
      return 'system reduced motion, immediate forward and reverse caret positioning';
    }
    expect(location.protocol === 'file:', 'Application opens from a file URL');
    expect(get('#page-title').textContent.includes('字符串基础'), 'First lesson is available offline');
    expect(get('#correction-mode').value === 'backspace', 'First launch uses correction with Backspace');
    expect(get('#language').options.length === 4, 'Four programming languages available');
    expect(get('#editor-theme').value === 'vscode' && get('.editor').dataset.theme === 'vscode',
      'First launch uses the VS Code editor theme');
    expect(document.querySelectorAll('.tk-key').length === 61, 'All ANSI typing keys are visible');
    keyIsLit('KeyS', 0, 1);
    const cap = get('.tk-key[data-code="KeyS"]');
    expect(cap.getBoundingClientRect().width > 10, 'Keycaps are laid out');
    for (const row of document.querySelectorAll('.tk-row')) {
      expect(Math.abs(row.lastElementChild.getBoundingClientRect().right - row.getBoundingClientRect().right) < 2,
        'Wide keys align with the right edge of each keyboard row');
    }
    const fingers = get('.tk-drawing').getBoundingClientRect();
    expect(fingers.width > 70 && fingers.height > 40, 'Two hand diagrams are visible');
    expect(getComputedStyle(cap).backgroundColor !== getComputedStyle(get('.tk-key[data-code="KeyT"]')).backgroundColor,
      'Highlighted key differs visibly from neighboring keys');

    type('s');
    keyIsLit('KeyT', 0, 3);
    const standardSize = parseFloat(getComputedStyle(get('#code')).fontSize);
    openDisplay();
    expect(get('#editor-scroll').dataset.inputState === 'paused', 'Leaving the input pauses the exercise');
    chooseDisplay('codeSize', 'large');
    expect(parseFloat(getComputedStyle(get('#code')).fontSize) > standardSize, 'Large code visibly increases glyph size');
    chooseDisplay('motion', 'reduced');
    const pausedTime = get('#elapsed').textContent;
    await wait(1200);
    expect(get('#elapsed').textContent === pausedTime, 'The displayed clock excludes time spent away');
    closeDisplay();
    click('#editor-scroll');
    expect(document.activeElement === input() && get('#editor-scroll').dataset.inputState === 'running',
      'Clicking the editor after changing preferences restores focus and resumes');
    type('x');
    expect(Number(get('#accuracy').textContent) === 50, 'Mismatched key affects accuracy');
    keyIsLit('Backspace', 1, 0);
    const savedTarget = get('.here').textContent;
    const pendingValue = input().value;
    click('#choose');
    const resume = get('#course-list .resume-lesson');
    expect(resume.dataset.lesson === 'string-basics' && resume.textContent.includes('第 1 行'),
      'The library identifies the unfinished exercise and its line');
    resume.click();
    expect(!get('#practice').hidden && get('.here').textContent === savedTarget && get('#progress').textContent === '1' &&
      input().value === pendingValue && get('.mistyped').textContent === 'x',
      'Continuing keeps the precise character, score and pending correction');
    backspace();
    type('t');
    expect(Number(get('#progress').textContent) === 2, 'Typing resumes after correction');
    checkCaret('The reduced-motion override moves immediately at large font size');
    openDisplay();
    chooseDisplay('codeSize', 'standard');
    chooseDisplay('motion', 'system');
    closeDisplay();
    click('[data-page="history"]');
    setValue('#language', 'java', 'change');
    click('[data-page="practice"]');
    expect(get('#language').value === 'cpp' && get('#progress').textContent === '2',
      'Browsing another language in history preserves the current lesson');
    setValue('#language', 'java', 'change');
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
    setValue('#language', 'cpp', 'change');
    expect(get('#progress').textContent === '2' && get('#accuracy').textContent === '67',
      'Switching back restores the unfinished course and its error count');
    setValue('#language', 'c', 'change');
    keyIsLit('KeyC', 0, 2);
    checkAppearance();
    setValue('#language', 'python', 'change');
    keyIsLit('KeyW', 0, 1);

    click('#choose');
    expect(!get('#library').hidden, 'Course chooser opens library');
    click('#keywords-tab');
    setValue('#language', 'java', 'change');
    setValue('#search', 'throw', 'input');
    click('[data-lesson="kw-throw"]');
    expect(get('#language').value === 'java' && get('#code').textContent.includes('throw'), 'Individual Java keyword opens');
    click('#expand');
    expect(getComputedStyle(get('.stats')).display === 'none', 'Focus mode hides metrics');
    click('#expand');
    click('[data-page="history"]');
    setValue('#language', 'python', 'change');
    expect(get('.history-empty').textContent.includes('Python') && !get('#history').querySelector('.summary-card'),
      'Empty language history presents a starting action without zero-filled statistics');
    click('#first-practice');
    expect(get('#language').value === 'python' && get('#page-title').textContent.includes('字符串基础') &&
      get('#code').textContent.includes('word ='), 'Starting from empty history falls back from a Java-only keyword to a Python lesson');
    click('#choose');
    setValue('#unit-filter', 'development', 'change');
    expect(document.querySelectorAll('.unit-card').length === 6, 'Six development scenarios can be browsed separately');
    setValue('#unit-filter', 'naming', 'change');
    expect(document.querySelectorAll('.unit-card').length === 6, 'Six naming lessons can be browsed separately');
    setValue('#unit-filter', '', 'change');
    setValue('#language', 'python', 'change');
    setValue('#search', '第一次切换输入法', 'input');
    const course = Array.from(get('#course-list').querySelectorAll('button')).find(button =>
      button.textContent.includes('第一次切换输入法') || button.dataset.lesson === 'comment-switch');
    expect(course, 'Filtered course can be selected');
    course.click();
    expect(get('#page-title').textContent.includes('第一次切换输入法'), 'Selected course is loaded');
    const lesson = window.TypeCourses.getLesson('python', 'comment-switch');
    const chinese = lesson.code.match(/[\u3400-\u9fff]+/);
    expect(chinese && chinese.index > 0, 'Mixed-language exercise contains a Chinese phrase');
    type('!');
    expect(get('.mistyped').textContent === '!', 'Wrong input is shown beside the caret');
    backspace();
    type(lesson.code.slice(0, chinese.index));
    expect(!document.querySelector('.tk-key.is-target'), 'IME text releases physical key target');
    // Model a composing candidate and browser commit. System candidate windows are outside this test.
    const prefix = input().value;
    function startPinyin() {
      input().dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
      input().value = prefix + 'ji';
      input().dispatchEvent(new CompositionEvent('compositionupdate', { data: 'ji', bubbles: true }));
      input().dispatchEvent(new InputEvent('input', { data: 'ji', inputType: 'insertCompositionText', isComposing: true, bubbles: true }));
      expect(Number(get('#progress').textContent) === chinese.index && get('.preedit-text').textContent.includes('ji'),
        'Pinyin is visible near the target without advancing the lesson');
    }
    startPinyin();
    input().value = prefix;
    input().dispatchEvent(new CompositionEvent('compositionend', { data: '', bubbles: true }));
    await Promise.resolve();
    expect(Number(get('#progress').textContent) === chinese.index, 'Cancelling preedit leaves the original character pending');
    startPinyin();
    input().value = prefix + chinese[0];
    input().dispatchEvent(new CompositionEvent('compositionend', { data: chinese[0], bubbles: true }));
    input().dispatchEvent(new InputEvent('input', { data: chinese[0], inputType: 'insertText', bubbles: true }));
    await Promise.resolve();
    expect(Number(get('#progress').textContent) === chinese.index + chinese[0].length, 'IME commit is counted once');
    for (const character of lesson.code.slice(chinese.index + chinese[0].length)) type(character);
    expect(Number(get('#progress').textContent) === lesson.code.length, 'Lesson completed');
    const reviewAction = Array.from(get('#dialog-actions').children).find(button => button.textContent === '复练易错片段');
    expect(reviewAction, 'Review action is offered for mistakes');
    reviewAction.click();
    expect(get('#page-title').textContent.includes('易错片段') && get('#code').textContent.includes('记录总数'),
      'Targeted review reuses the original code line containing the missed key');
    click('[data-page="history"]');
    expect(get('#history-content').textContent.includes('第一次切换输入法'), 'History shows the finished lesson');
    expect(get('.history-head').textContent && get('.history-row time').textContent &&
      get('.history-row .record-score').textContent.includes('准确率'), 'History groups the timed result under a day');
    click('.history-row');
    expect(get('#dialog').open && get('#dialog-body').textContent.includes('第一次切换输入法'),
      'Selecting a dated history row opens its corresponding result');
    click('#close-dialog');
    openDisplay();
    chooseDisplay('codeSize', 'large');
    chooseDisplay('motion', 'reduced');
    closeDisplay();
    return 'offline entry, four editor themes, stable typing layout, caret retargeting, two correction modes, pause and resume, finger guidance, course navigation, IME cancellation and commit, targeted review and history';
  }
  window.addEventListener('load', () => {
    run().then(summary => showResult(true, summary), error => showResult(false, error.message));
  });
}

function checkPage(browser, temporary, pagePath, phase) {
  const url = pathToFileURL(pagePath);
  url.searchParams.set('phase', phase);
  const result = spawnSync(browser, [
    '--headless=new', '--no-first-run', '--no-default-browser-check', '--disable-background-networking',
    '--disable-component-update', '--disable-sync', '--host-resolver-rules=MAP * ~NOTFOUND',
    phase === 'reload' ? '--window-size=550,850' : '--window-size=1440,1000',
    ...(phase === 'reduced' ? ['--force-prefers-reduced-motion'] : []),
    '--virtual-time-budget=6000', '--dump-dom',
    '--user-data-dir=' + path.join(temporary, phase === 'reduced' ? 'reduced-profile' : 'profile'), url.href,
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
    assert.match(asset, /^[a-z0-9_-]+\.[a-z]+$/i, 'Expected a local app asset');
    fs.copyFileSync(path.join(source, asset), path.join(temporary, asset));
  }
  fs.cpSync(path.join(source, 'fonts'), path.join(temporary, 'fonts'), { recursive: true });
  fs.writeFileSync(pagePath, sourceHtml.replace('</head>', '<script defer src="smoke-probe.js"></script></head>'));
  fs.writeFileSync(path.join(temporary, 'smoke-probe.js'), '(' + exerciseBrowser.toString() + ')();');
  checkPage(browser, temporary, pagePath, 'practice');
  checkPage(browser, temporary, pagePath, 'reload');
  checkPage(browser, temporary, pagePath, 'reduced');
} finally {
  const ownedDirectory = fs.realpathSync(temporary);
  assert.equal(path.dirname(ownedDirectory), temporaryRoot);
  assert.match(path.basename(ownedDirectory), /^typecraft-smoke-[a-z0-9]+$/i);
  fs.rmSync(ownedDirectory, { recursive: true, force: true, maxRetries: 5, retryDelay: 150 });
}
