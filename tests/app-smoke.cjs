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
    const phase = new URLSearchParams(location.search).get('phase');
    if (phase === 'reload') {
      expect(document.documentElement.scrollWidth <= window.innerWidth + 1, 'Narrow layout stays within the viewport');
      expect(get('#menu').getBoundingClientRect().width > 0, 'Mobile navigation button is visible');
      click('#menu');
      click('[data-page="history"]');
      expect(!get('#history').hidden && get('#history-content').textContent.includes('第一次切换输入法'),
        'Completed lesson survives reopening the file');
      return 'narrow viewport, mobile navigation, completion persisted across two browser sessions';
    }
    expect(location.protocol === 'file:', 'Application opens from a file URL');
    expect(get('#lesson-title').textContent.includes('字符串基础'), 'First lesson is available offline');
    expect(get('#language').options.length === 4, 'Four programming languages available');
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
    type('x');
    expect(Number(get('#accuracy').textContent) === 50, 'Mismatched key affects accuracy');
    input().dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace', code: 'Backspace', bubbles: true, cancelable: true }));
    type('t');
    expect(Number(get('#progress').textContent) === 2, 'Typing resumes after correction');
    click('[data-page="history"]');
    setValue('#language', 'java', 'change');
    click('[data-page="practice"]');
    expect(get('#language').value === 'cpp' && get('#progress').textContent === '2',
      'Browsing another language in history preserves the current lesson');
    setValue('#language', 'java', 'change');
    keyIsLit('KeyS', 0, 1);
    keyIsLit('ShiftRight', 1, 0, 'is-modifier');
    setValue('#language', 'cpp', 'change');
    expect(get('#progress').textContent === '2' && get('#accuracy').textContent === '67',
      'Switching back restores the unfinished course and its error count');
    setValue('#language', 'c', 'change');
    keyIsLit('KeyC', 0, 2);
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
    expect(get('#lesson-title').textContent.includes('第一次切换输入法'), 'Selected course is loaded');
    const lesson = window.TypeCourses.getLesson('python', 'comment-switch');
    const chinese = lesson.code.match(/[\u3400-\u9fff]+/);
    expect(chinese && chinese.index > 0, 'Mixed-language exercise contains a Chinese phrase');
    type('!');
    expect(get('.mistyped').textContent === '!', 'Wrong input is shown beside the caret');
    input().dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true, cancelable: true }));
    type(lesson.code.slice(0, chinese.index));
    expect(!document.querySelector('.tk-key.is-target'), 'IME text releases physical key target');
    // Model a composing candidate and browser commit. System candidate windows are outside this test.
    input().dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
    type(chinese[0]);
    input().dispatchEvent(new CompositionEvent('compositionend', { data: chinese[0], bubbles: true }));
    await Promise.resolve();
    expect(Number(get('#progress').textContent) === chinese.index + chinese[0].length, 'IME commit is counted once');
    for (const character of lesson.code.slice(chinese.index + chinese[0].length)) type(character);
    expect(Number(get('#progress').textContent) === lesson.code.length, 'Lesson completed');
    const reviewAction = Array.from(get('#dialog-actions').children).find(button => button.textContent === '复练易错片段');
    expect(reviewAction, 'Review action is offered for mistakes');
    reviewAction.click();
    expect(get('#lesson-title').textContent.includes('易错片段') && get('#code').textContent.includes('记录总数'),
      'Targeted review reuses the original code line containing the missed key');
    click('[data-page="history"]');
    expect(get('#history-content').textContent.includes('第一次切换输入法'), 'History shows the finished lesson');
    return 'offline entry, layout, synchronized fingers, correction, resume, four languages, keywords, naming, development, focus, IME commit, targeted review and history';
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
    '--virtual-time-budget=2000', '--dump-dom',
    '--user-data-dir=' + path.join(temporary, 'profile'), url.href,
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
  fs.writeFileSync(pagePath, sourceHtml.replace('</head>', '<script defer src="smoke-probe.js"></script></head>'));
  fs.writeFileSync(path.join(temporary, 'smoke-probe.js'), '(' + exerciseBrowser.toString() + ')();');
  checkPage(browser, temporary, pagePath, 'practice');
  checkPage(browser, temporary, pagePath, 'reload');
} finally {
  const ownedDirectory = fs.realpathSync(temporary);
  assert.equal(path.dirname(ownedDirectory), temporaryRoot);
  assert.match(path.basename(ownedDirectory), /^typecraft-smoke-[a-z0-9]+$/i);
  fs.rmSync(ownedDirectory, { recursive: true, force: true, maxRetries: 5, retryDelay: 150 });
}
