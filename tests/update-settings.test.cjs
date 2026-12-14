const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const script = fs.readFileSync(path.join(__dirname, '../src/ui/update-settings.js'), 'utf8');

function launch(saved, now = 250000000) {
  const controls = new Map(), messages = [];
  function element(id) {
    if (!controls.has(id)) controls.set(id, {
      classList:{toggle() {}}, querySelector:() => element('summary'),
      setAttribute() {}, addEventListener(event, handler) { this[event] = handler; }
    });
    return controls.get(id);
  }
  let receive;
  const webview = {postMessage:value => messages.push(value), addEventListener:(_, handler) => { receive = handler; }};
  const localStorage = {getItem:() => saved, setItem:(_, value) => { saved = value; }};
  const events = {};
  const session = {hold() {}, inRound:() => false, checkpoint() {}, resume() {}, continueTyping() {}, notify() {}};
  const body = {};
  vm.runInNewContext(script, {window:{chrome:{webview}, TypeUpdateSession:session, addEventListener:(k,f) => events[k] = f},
    document:{getElementById:element, body}, localStorage, crypto:{randomUUID:() => '1234'}, Date:{now:() => now}});
  const reply = (state, value) => receive({data:{channel:'updates', state, value}});
  reply('ready', '1.1.0');
  return {element, reply, messages, preferences:() => saved, events, session, body};
}

test('An offline first launch stays local. Opting in checks once, and a manual retry is always possible', () => {
  const ui = launch(null);
  assert.deepEqual(ui.messages, ['update:init']);
  const toggle = ui.element('auto-update');
  toggle.checked = true;
  toggle.change();
  ui.element('check-update').click();
  assert.deepEqual(ui.messages, ['update:init', 'update:check']);
  ui.reply('error', '离线');
  assert.equal(ui.element('check-update').disabled, false);
  const restart = launch(ui.preferences());
  assert.deepEqual(restart.messages, ['update:init']);
  restart.element('check-update').click();
  assert.equal(restart.messages.at(-1), 'update:check');
  assert.deepEqual(launch(ui.preferences(), 250000000 + 86400000).messages, ['update:init', 'update:check']);
  toggle.checked = false;
  toggle.change();
  assert.deepEqual(launch(ui.preferences(), 450000000).messages, ['update:init']);
});

test('An available update persists across restarts and downloading requires a separate click', () => {
  const ui = launch(null);
  ui.element('check-update').click();
  ui.reply('checked', '1.10.0');
  assert.equal(ui.element('check-update').disabled, true);
  ui.element('check-update').click();
  assert.equal(ui.messages.filter(m => m === 'update:check').length, 1);
  assert.equal(ui.element('download-update').hidden, true);
  ui.reply('release', {version:'1.10.0',notes:'新增练习'});
  assert.equal(ui.element('check-update').disabled, false);
  assert.equal(ui.element('update-changes').textContent, '新增练习');
  assert.equal(ui.element('download-update').hidden, false);
  const restart = launch(ui.preferences());
  assert.deepEqual(restart.messages, ['update:init']);
  restart.element('download-update').click();
  assert.equal(restart.messages.at(-1), 'update:download:1.10.0');
  for (const value of ['1.1.0', '1.0.9', null]) {
    ui.reply('checked', value);
    assert.equal(ui.element('download-update').hidden, true);
  }
});

test('Background download waits for the saved round and only then requests a restart', () => {
  const ui = launch(JSON.stringify({latest:'1.2.0',release:{version:'1.2.0', notes:'新版'}}));
  let active = true, saved = false;
  ui.session.inRound = () => active;
  ui.session.checkpoint = () => { saved = true; };
  ui.element('download-update').click();
  ui.reply('staged', '1.2.0');
  assert.equal(ui.messages.at(-1), 'update:download:1.2.0');
  assert.equal(saved, false);
  active = false;
  ui.events['typecraft-round-saved']();
  assert.equal(saved, true);
  assert.equal(ui.messages.at(-1), 'update:restart:1234');
  assert.equal(ui.body.inert, true);
  ui.reply('error', '启动失败，请重试');
  assert.equal(ui.body.inert, false);
  assert.equal(ui.element('download-update').disabled, false);
});

test('A checkpoint error keeps the old window usable and does not restart', () => {
  const ui = launch(JSON.stringify({latest:'1.2.0',release:{version:'1.2.0', notes:'新版'}}));
  ui.session.checkpoint = () => { throw new Error('quota'); };
  ui.element('download-update').click();
  ui.reply('staged', '1.2.0');
  assert.equal(ui.messages.at(-1), 'update:download:1.2.0');
  assert.equal(ui.element('download-update').disabled, false);
  assert.equal(ui.body.inert, false);
});
