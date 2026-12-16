// Exercise actual pointer focus and IME commits through a locally installed browser.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawn } = require("node:child_process");
const { pathToFileURL } = require("node:url");

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "typecraft-hub-"));
async function eventually(check) {
  for (let attempt = 0; attempt < 120; attempt++) {
    const value = await check();
    if (value) return value;
    await wait(60);
  }
  throw new Error("Timed out waiting for " + check);
}

async function run() {
  const executable = [process.env.TYPECRAFT_BROWSER,
    path.join(process.env.ProgramFiles || "", "Google/Chrome/Application/chrome.exe"),
    path.join(process.env["ProgramFiles(x86)"] || "", "Microsoft/Edge/Application/msedge.exe"),
    "/usr/bin/google-chrome", "/usr/bin/chromium", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
  ].find(file => file && fs.existsSync(file));
  assert.ok(executable, "Set TYPECRAFT_BROWSER to Chrome or Edge");
  const browser = spawn(executable, ["--headless=new", "--no-first-run", "--disable-background-networking",
    "--remote-debugging-port=0", "--user-data-dir=" + profile, "about:blank"], {windowsHide:true, stdio:"ignore"});
  const exited = new Promise(resolve => browser.once("exit", resolve));
  let socket;
  try {
    const portFile = path.join(profile, "DevToolsActivePort");
    await eventually(() => fs.existsSync(portFile));
    const port = fs.readFileSync(portFile, "utf8").split(/\r?\n/)[0];
    const targets = await (await fetch("http://127.0.0.1:" + port + "/json/list")).json();
    socket = new WebSocket(targets.find(item => item.type === "page").webSocketDebuggerUrl);
    await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
    const waiting = new Map();
    const exceptions = [];
    let serial = 0;
    socket.onmessage = e => {
      const reply = JSON.parse(e.data);
      if (reply.method === "Runtime.exceptionThrown") {
        exceptions.push(reply.params.exceptionDetails.exception?.description || reply.params.exceptionDetails.text);
      }
      const task = waiting.get(reply.id);
      if (!task) return;
      waiting.delete(reply.id);
      if (reply.error) task.reject(new Error(reply.error.message));
      else task.resolve(reply.result);
    };
    function cdp(method, params = {}) {
      const id = ++serial;
      return new Promise((resolve, reject) => {
        waiting.set(id, {resolve,reject});
        socket.send(JSON.stringify({id,method,params}));
      });
    }
    async function evaluate(expression) {
      const r = await cdp("Runtime.evaluate", {expression, returnByValue:true, awaitPromise:true});
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || expression);
      return r.result.value;
    }
    async function point({x,y}) {
      await cdp("Input.dispatchMouseEvent", {type:"mousePressed",x,y,button:"left",clickCount:1});
      await cdp("Input.dispatchMouseEvent", {type:"mouseReleased",x,y,button:"left",clickCount:1});
    }
    async function click(selector) {
      const node = "document.querySelector(" + JSON.stringify(selector) + ")";
      assert.ok(await evaluate(node + "?.offsetWidth"), "Control is visible: " + selector);
      await evaluate(node + ".scrollIntoView({block:'nearest',behavior:'instant'})");
      const coord = await eventually(() => evaluate("(()=>{const n=" + node + ";const r=n.getBoundingClientRect();" +
        "const x=r.left+r.width/2,y=r.top+r.height/2;return n.contains(document.elementFromPoint(x,y)) && {x,y}})()"));
      await point(coord);
    }
    async function key(key, code, windowsVirtualKeyCode, modifiers = 0) {
      const event = {key,code,windowsVirtualKeyCode,modifiers};
      const text = key === "Enter" ? "\r" : key === " " ? " " : undefined;
      await cdp("Input.dispatchKeyEvent", {type:"keyDown",...event,text});
      await cdp("Input.dispatchKeyEvent", {type:"keyUp",...event});
    }
    const insert = text => cdp("Input.insertText", {text});
    const value = selector => evaluate("document.querySelector(" + JSON.stringify(selector) + ").textContent");
    const focused = () => evaluate("document.activeElement.id");
    const pageIs = id => evaluate("!document.getElementById(" + JSON.stringify(id) + ").hidden");
    const focusedAttr = attr => evaluate("document.activeElement.getAttribute(" + JSON.stringify(attr) + ")");
    async function openSettings(from) {
      await click("#open-settings");
      assert.ok(await pageIs("settings"));
      assert.equal(await pageIs(from), false, "Settings has its own page");
    }
    async function settingValue(id, value) {
      return evaluate("(()=>{const item=document.getElementById(" + JSON.stringify(id) + ");" +
        (value === undefined ? "" : "item.value=" + JSON.stringify(value) + ";item.dispatchEvent(new Event('change',{bubbles:true}));") +
        "return item.value})()");
    }
    async function openRecommendedLesson() {
      await click("#dashboard-start");
      assert.ok(await pageIs("topic"));
      assert.equal(await pageIs("practice"), false);
      assert.ok(await focusedAttr("data-topic-lesson"), "The recommendation focuses a named lesson and waits for confirmation");
      await key("Enter", "Enter", 13);
      assert.ok(await pageIs("practice"));
    }
    async function checkWordlistLayout(sheet) {
      const layout = await evaluate(`(() => {
        const sources = [...document.querySelectorAll('#code .source')];
        const cues = [...document.querySelectorAll('#code [data-cue]')];
        const words = [...sources[0].querySelectorAll('.code-word')];
        const separator = words[0].lastElementChild;
        const next = words[1].firstElementChild.getBoundingClientRect();
        return {
          lines:sources.map(row => row.textContent),
          wordCounts:sources.map(row => row.querySelectorAll('[role=listitem]').length),
          endings:sources.map(row => row.querySelector('.eol')?.dataset.cue || ''),
          spaces:cues.filter(cue => cue.textContent === ' ' && cue.dataset.cue === '·').length,
          marked:cues.every(cue => {
            const mark = getComputedStyle(cue, '::after');
            return !['none', 'normal', '""'].includes(mark.content) && mark.visibility === 'visible' && +mark.opacity > 0;
          }),
          gap:next.left - separator.getBoundingClientRect().right
        };
      })()`);
      const lines = sheet.text.split("\n");
      assert.deepEqual(layout.lines, lines, "Each printed row matches its input text");
      assert.deepEqual(layout.wordCounts, Array(8).fill(8));
      assert.deepEqual(layout.endings, [...Array(7).fill("↵"), ""]);
      assert.equal(layout.spaces, 56);
      assert.ok(layout.marked, "Space and Enter cues are visible before reaching them");
      assert.ok(Math.abs(layout.gap) <= 1, "The space glyph accounts for the whole gap between words");
      assert.equal(await value("#progress-total"), "/ " + sheet.characterCount);
    }
    const viewport = (width, height) => cdp("Emulation.setDeviceMetricsOverride", {width,height,deviceScaleFactor:1,mobile:false});
    const bounds = selector => evaluate("document.querySelector(" + JSON.stringify(selector) + ").getBoundingClientRect().toJSON()");
    const entry = pathToFileURL(path.resolve(__dirname, "..", "index.html")).href;
    await cdp("Runtime.enable");
    await viewport(1360,815);
    await cdp("Page.navigate", {url:entry});
    await eventually(() => evaluate("document.querySelector('#home-keyboard')?.offsetWidth"));
    assert.equal(await evaluate("document.querySelector('#sidebar').getBoundingClientRect().width"), 0);
    assert.equal(await focused(), "home-keyboard");
    assert.match(await value("#page-sub"), /键盘基础/);
    await viewport(1280,650);
    assert.ok((await bounds("#dashboard")).bottom <= 650, "New learner guidance and cards fit a short window");
    assert.equal(await value("#home-programming .home-code-file"), "main.cpp");
    await key("ArrowDown", "ArrowDown", 40);
    assert.equal(await focused(), "home-chinese", "Down follows the column of the two-column lobby");
    await key("ArrowDown", "ArrowDown", 40);
    assert.equal(await focused(), "home-speed");
    await key("Enter", "Enter", 13);
    assert.equal(await focused(), "race-input");
    assert.equal(await value("#race-left"), "30");
    assert.equal(await pageIs("race-kind"),false);
    await click("#open-settings");
    await settingValue("settings-sound-level", "soft");
    await click("#settings-back");
    await eventually(async () => (await focused()) === "race-input");
    await click("#race-times button");
    assert.deepEqual(await evaluate("Array.from(document.querySelectorAll('#race-modes button'),b=>b.dataset.speed)"), ["en","zh"]);
    assert.equal(await pageIs("race-level"), false);
    const raceLine = await value("#race-text > span");
    assert.match(raceLine, /^[a-zA-Z]+ $/);
    await insert(raceLine);
    await key("Enter", "Enter", 13);
    const hits = () => evaluate("document.querySelectorAll('#race-text .right').length");
    assert.equal(await hits(), raceLine.length);
    await key("Backspace","Backspace",8);
    assert.equal(await value("#race-text .current"), " ");
    await key("Enter","Enter",13,2);
    assert.equal(await value("#race-left"),"15");
    await click('[data-speed="zh"]');
    const raceWord = (await value("#race-text > span")).trim();
    await cdp("Input.imeSetComposition", {text:"pin",selectionStart:3,selectionEnd:3});
    assert.equal(await hits(), 0);
    await insert(raceWord);
    assert.equal(await value("#race-text .current"), " ");
    await key(" ","Space",32);
    assert.equal(await hits(), raceWord.length + 1);
    await click("#race-again");
    await click('[data-speed="en"]');
    const firstPrompt = await evaluate("document.querySelector('#race-text').textContent.slice(0,75)");
    await cdp("Emulation.setEmulatedMedia", {features:[{name:"prefers-reduced-motion", value:"no-preference"}]});
    // Advance only this isolated page's clock, leaving real timers in place.
    await evaluate(`window.ticks = [];
      window.startAudio = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function(...args) {
        if (Math.abs(this.buffer.duration - .16) < .001) ticks.push(document.querySelector('#race-left').textContent);
        return startAudio.apply(this, args);
      };
      window.raceTime = performance.now(); performance.now = () => raceTime; true`);
    await insert(firstPrompt);
    for (const left of [4, 3, 2, 1]) {
      await evaluate("raceTime += " + (left === 4 ? 11000 : 1000));
      await eventually(async () => (await value("#race-left")) === String(left));
      await wait(100);
    }
    await evaluate("raceTime += 1000");
    await eventually(() => pageIs("race-report"));
    await evaluate("delete performance.now; AudioBufferSourceNode.prototype.start = startAudio; true");
    assert.deepEqual(await evaluate("ticks"), ["3", "2", "1"]);
    assert.equal(await value("#race-wpm"), "60");
    assert.equal(await value("#race-rate"), "300");
    const resultCounts = root => evaluate("Array.from(document.querySelectorAll('" + root +
      " .race-counts > div'), item => item.textContent)");
    assert.deepEqual(await resultCounts("#race-analysis"), ["正确输入75 字符", "误输0 次", "退格0 次"]);
    const resultTones = () => evaluate("['#race-accuracy','#race-analysis .race-numbers b'].map(s=>document.querySelector(s).className)");
    assert.deepEqual(await resultTones(), ["",""], "No comparison color on the first run");
    assert.equal(await focused(), "race-again");
    const speedCount = () => evaluate("Object.keys(localStorage).filter(k=>k.startsWith('typecraft.activity.speed.record.')).length");
    assert.equal(await speedCount(), 1, "Restarted English and Chinese tests did not count");
    const confetti = () => evaluate("!!document.querySelector('.race-confetti')");
    assert.ok(await confetti(), "First saved speed result launches confetti");
    await click("#home-history");
    assert.equal(await confetti(), false);
    await cdp("Emulation.setEmulatedMedia", {features:[]});
    const kind = () => evaluate("document.querySelector('.record-tabs [aria-pressed=true]').dataset.kind");
    const selectedFilters = () => evaluate("Array.from(document.querySelectorAll('.record-choices input:checked'),n=>n.value)");
    const chooseSpeedFilter = id => click("#history-" + id + " + span");
    assert.equal(await kind(), "all", "Opening records from a test starts with the complete timeline");
    assert.equal(await settingValue("history-filter"), "all");
    assert.equal(await pageIs("history-time"), false);
    assert.match(await value(".speed-row"), /60 WPM/);
    await click('[data-kind="speed"]');
    assert.deepEqual(await selectedFilters(), ["all","0"]);
    assert.deepEqual(await evaluate("Array.from(document.querySelectorAll('#history-time input'),o=>o.value)"), ["0","15","30","60","120"]);
    assert.deepEqual(await evaluate("Array.from(document.querySelectorAll('#history-language input'),o=>o.value)"), ["all","en","zh"]);
    await chooseSpeedFilter("language-en");
    await chooseSpeedFilter("time-30");
    assert.deepEqual(await selectedFilters(), ["en","30"]);
    assert.ok(await evaluate("!!document.querySelector('#first-race')"));
    await key("ArrowLeft","ArrowLeft",37);
    assert.deepEqual(await selectedFilters(), ["en","15"]);
    assert.match(await value(".speed-row"), /60 WPM/);
    await click("#history-reset");
    assert.equal(await kind(), "speed");
    assert.deepEqual(await selectedFilters(), ["all","0"]);
    assert.equal(await pageIs("history-reset"), false);
    await click("#workspace-back");
    await eventually(() => pageIs("speed"));
    assert.equal(await focused(), "race-again");
    await key(" ", "Space", 32);
    await key("r", "KeyR", 82);
    await key("Enter", "Enter", 13, 2);
    assert.ok(await pageIs("race-report"), "Typing past the deadline must not start another run");
    await click("#race-replay");
    assert.equal(await focused(), "race-input");
    assert.match(await value("#race-pace"), /重打原题/);
    assert.equal(await evaluate("document.querySelector('#race-text').textContent.slice(0,75)"), firstPrompt);
    await insert(firstPrompt.slice(0,70));
    await evaluate("performance.now=()=>3000000000;true");
    await eventually(() => pageIs("race-report"));
    await evaluate("delete performance.now;true");
    assert.equal(await speedCount(), 2);
    assert.equal(await confetti(), false);
    assert.match(await value("#race-title"), /落后原局 5/);
    assert.deepEqual(await resultTones(), ["","declined"], "An accuracy tie is neutral even on a slower replay");
    assert.match(await evaluate("document.querySelector('#race-accuracy').parentElement.title"), /原局准确率 100%.*持平/);
    assert.ok(await evaluate("!!document.querySelector('#race-analysis .past-line')"));
    await evaluate("document.querySelector('#race-analysis svg').focus()");
    await key("Home", "Home", 36);
    assert.match(await value("#race-analysis output"), /1 秒 · 840 WPM/);
    await key("End", "End", 35);
    assert.match(await value("#race-analysis output"), /15 秒 · 56 WPM/);
    assert.equal(await value("#race-analysis output .declined"), " (-4)");
    await evaluate("document.querySelector('#race-again').focus()");
    await key("Enter","Enter",13);
    assert.equal(await focused(), "race-input");
    assert.match(await value("#race-best"), /60 WPM/);
    assert.equal(await evaluate("document.querySelector('#race-accuracy').parentElement.title"), "");
    await click('[data-speed="zh"]');
    assert.doesNotMatch(await value("#race-best"), /60 WPM/);
    await openSettings("speed");
    await settingValue("settings-sound-level", "off");
    await click("#settings-back");
    await key("Escape","Escape",27);
    await eventually(async () => (await focused()) === "home-speed");
    assert.equal(await evaluate("localStorage.getItem('typecraft.selection')"),null);
    await key("Home", "Home", 36);
    await viewport(540,790);
    await key("ArrowDown", "ArrowDown", 40);
    assert.equal(await focused(), "home-programming", "Down follows the next card in a single column");
    assert.ok(await evaluate("document.documentElement.scrollWidth <= innerWidth"));
    await key("Home", "Home", 36);
    await viewport(1360,815);
    await evaluate("window.beforeReload = true");
    await cdp("Page.reload");
    await eventually(() => evaluate("!window.beforeReload && document.querySelector('#home-keyboard')?.offsetWidth"));
    await openSettings("dashboard");
    // Observe real audio output requests without replacing the browser's audio playback.
    const observePreviews = () => evaluate(`(() => {
      window.samples = {keys:[], voices:[], fades:[]};
      const schedule = AudioParam.prototype.setTargetAtTime;
      AudioParam.prototype.setTargetAtTime = function(value, time, decay) {
        window.samples.fades.push(value);
        return schedule.call(this, value, time, decay);
      };
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function(...args) {
        if (this.buffer?.duration > 0) window.samples.keys.push(this.buffer.duration);
        return start.apply(this,args);
      };
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function(...args) {
        const promise = play.apply(this,args);
        if (this.src.includes('/assets/audio/')) promise.then(() => {
          window.samples.voices.push({volume:this.volume, file:new URL(this.src).pathname.split('/').pop()});
        }, () => {});
        return promise;
      };
    })()`);
    await observePreviews();
    assert.equal(await settingValue("settings-sound-level"), "off");
    assert.equal(await settingValue("reaction-level"), "off");
    await click("#preview-sound");
    const keyboardDuration = await eventually(() => evaluate("window.samples.keys[0]"));
    await click("#preview-reaction");
    await eventually(() => evaluate("window.samples.voices.some(clip => clip.volume > 0)"));
    for (let count = 2; count <= 3; count++) {
      await click("#preview-reaction");
      await eventually(() => evaluate("window.samples.voices.length === " + count));
    }
    assert.deepEqual(await evaluate("window.samples.voices.map(clip => clip.file).sort()"),
      ["didnt-work.wav", "interesting.wav", "well-done.wav"]);
    assert.equal(await settingValue("settings-sound-level"), "off", "Auditioning muted audio is temporary");
    assert.equal(await settingValue("reaction-level"), "off");
    const options = await evaluate("Array.from(document.querySelector('#reaction-frequency').options,o=>[o.value,o.textContent])");
    assert.deepEqual(options, [["rare","低"],["occasional","中等"],["frequent","高"]]);
    for (const [preset] of options) {
      assert.equal(await settingValue("reaction-frequency", preset), preset);
      assert.equal(await evaluate("JSON.parse(localStorage.getItem('typecraft.reactions')).frequency"), preset);
      assert.doesNotMatch(await value("#reaction-settings"), /\d+\s*(?:秒|分钟|[%％])/);
    }
    await settingValue("settings-editor-theme", "github-light");
    await click("#settings-back");
    await eventually(() => pageIs("dashboard"));
    assert.equal(await evaluate("localStorage.getItem('typecraft.selection')"), null,
      "Opening settings from the lobby does not start a lesson");
    const recordFilter = () => evaluate("document.querySelector('#history-filter').value");
    const chooseRecordFilter = scope => evaluate("(()=>{const select=document.querySelector('#history-filter');select.value=" +
      JSON.stringify(scope) + ";select.dispatchEvent(new Event('change',{bubbles:true}))})()");
    await click("#home-history");
    assert.equal(await recordFilter(), "all");
    assert.match(await value(".summary-grid"), /打字测速2 局/);
    await click('[data-kind="speed"]');
    assert.equal(await pageIs("history-filter"), false);
    assert.ok(await pageIs("history-time"));
    assert.equal(await evaluate("document.querySelector('#speed-overview, #speed-more')"), null);
    assert.equal(await pageIs("history-level"), false);
    assert.equal(await evaluate("document.querySelectorAll('.speed-set[open]').length"),1);
    assert.match(await value(".group-breakdown"), /上局.*最新一局/);
    assert.deepEqual(await evaluate("Array.from(document.querySelectorAll('.group-breakdown .comparison-metrics b'),b=>b.className)"),
      ["declined", "", ""], "A slower replay changes only the speed color when accuracy and backspaces are unchanged");
    assert.doesNotMatch(await value(".speed-groups"), /分析依据/);
    assert.equal(await evaluate("document.querySelectorAll('.pace-split meter').length"),3);
    await click(".speed-group");
    assert.deepEqual(await selectedFilters(), ["all","0"], "Opening or closing analysis does not filter the records");
    assert.equal(await evaluate("document.querySelectorAll('.speed-row').length"),2);
    assert.equal(await evaluate("document.querySelector('.speed-set').open"), false);
    await key("Enter","Enter",13);
    assert.equal(await evaluate("document.querySelector('.speed-set').open"), true);
    await click(".group-test");
    assert.equal(await value("#race-left"),"15");
    await key("Escape","Escape",27);
    await eventually(() => pageIs("history"));
    assert.deepEqual(await selectedFilters(), ["all","0"]);
    assert.equal(await evaluate("document.activeElement.matches('.group-test')"), true);
    await chooseSpeedFilter("time-15");
    await chooseSpeedFilter("language-zh");
    assert.ok(await evaluate("!!document.querySelector('#first-race') && !document.querySelector('.speed-row')"));
    await chooseSpeedFilter("language-en");
    await click(".speed-row");
    assert.match(await value("#dialog-body"), /相比原局/);
    assert.equal(await value("#dialog-body .race-numbers .declined"), "-4");
    assert.deepEqual(await resultCounts("#dialog-body"), ["正确输入70 字符", "误输0 次", "退格0 次"]);
    await click("#dialog-actions .primary");
    assert.equal(await focused(), "race-input");
    assert.equal(await evaluate("document.querySelector('#race-text').textContent.slice(0,75)"), firstPrompt);
    await key("Escape","Escape",27);
    await eventually(() => pageIs("history"));
    assert.deepEqual(await selectedFilters(), ["en","15"], "Replaying and returning preserves manual filters");
    await click('[data-kind="course"]');
    assert.equal(await recordFilter(), "all");
    assert.match(await value("#first-practice"), /大厅/);
    await click("#first-practice");
    assert.ok(await pageIs("dashboard"));
    await click("#help");
    assert.equal(await evaluate("document.querySelectorAll('.handbook details[open]').length"), 0);
    await click(".handbook details:nth-child(2) summary");
    assert.match(await value(".handbook details[open]"), /美式键盘/);
    await key("Escape", "Escape", 27);
    await eventually(() => evaluate("!document.querySelector('#dialog').open"));
    assert.equal(await focused(), "help");
    await evaluate("document.querySelector('#home-keyboard').focus()");
    await key("Enter", "Enter", 13);
    assert.ok(await pageIs("topic"), "Entering a theme opens its chapter dashboard");
    assert.equal(await pageIs("practice"), false);
    assert.equal(await focusedAttr("data-topic-chapter"), "home-row");
    assert.equal(await evaluate("document.querySelectorAll('#topic [data-topic-chapter]').length"), 6);
    assert.equal(await evaluate("document.querySelectorAll('#topic [data-topic-lesson]').length"), 5);
    assert.equal(await evaluate("document.querySelector('#library')"), null);
    assert.equal(await evaluate("document.querySelectorAll('#topic-lessons .is-next .topic-lesson-action').length"), 1);
    assert.equal(await evaluate("document.querySelectorAll('#topic-lessons button:not(.is-next) .topic-lesson-action').length"), 0,
      "Unstarted optional lessons use a chevron, not a repeated call to action");
    assert.match(await evaluate("document.querySelector('[data-topic-lesson=home-left]').getAttribute('aria-label')"), /单练/);
    await key("ArrowRight", "ArrowRight", 39);
    assert.equal(await focusedAttr("data-topic-lesson"), "home-anchors");
    await key("ArrowDown", "ArrowDown", 40);
    assert.equal(await focusedAttr("data-topic-lesson"), "home-left");
    await key("ArrowLeft", "ArrowLeft", 37);
    assert.equal(await focusedAttr("data-topic-chapter"), "home-row");
    assert.equal(await value("#code"), "", "Browsing the first topic does not load a typing exercise");
    await key("Enter", "Enter", 13);
    assert.ok(await pageIs("topic"), "Activating a chapter is still browsing");
    assert.notEqual(await focused(), "typing");
    assert.equal(await value("#progress"), "0");
    assert.match(await value("#dashboard-start"), /第\s*1\s*课/);
    await click('[data-topic-lesson="home-anchors"]');
    assert.equal(await value("#page-title"), await evaluate("TypeCatalog.getLesson('keyboard','home-anchors').title"));
    assert.equal(await focused(), "typing");
    assert.match(await value("#page-sub"), /按顺序学/);
    await insert("f");
    assert.ok(await evaluate("Number(document.querySelector('#editor-footer').style.getPropertyValue('--typed')) > 0"));
    await click("#help");
    assert.equal(await evaluate("document.querySelector('#editor-scroll').dataset.inputState"), "paused");
    await click(".handbook details:nth-child(3) summary");
    await key("Escape", "Escape", 27);
    await eventually(async () => (await focused()) === "typing");
    assert.equal(await value("#progress"), "1");
    await settingValue("sound-level", "normal");
    await openSettings("practice");
    assert.notEqual(await focused(), "typing");
    assert.equal(await evaluate("document.querySelector('#editor-scroll').dataset.inputState"), "paused");
    await evaluate("window.samples.fades.length = 0");
    await click("#preview-reaction");
    await eventually(() => evaluate("window.samples.fades.some(gain => gain > 0 && gain < .25)"));
    await eventually(() => evaluate("window.samples.fades.at(-1) === .25"));
    assert.equal(await settingValue("settings-sound-level"), "normal", "A real voice leaves the selected key volume intact");
    await settingValue("settings-sound-level", "off");
    await key("x", "KeyX", 88);
    await key("Escape", "Escape", 27);
    await eventually(() => pageIs("practice"));
    assert.equal(await focused(), "typing");
    assert.equal(await value("#progress"), "1");
    assert.equal(await value("#accuracy"), "100");
    assert.equal(await settingValue("editor-theme"), "github-light");
    await click("#pause");
    await openSettings("practice");
    await click("#settings-back");
    await eventually(() => pageIs("practice"));
    assert.equal(await evaluate("document.querySelector('#editor-scroll').dataset.inputState"), "paused",
      "Returning from settings respects an explicit manual pause");
    const blank = await evaluate("(()=>{for(let y=70;y<innerHeight-3;y+=4)for(let x=2;x<innerWidth;x+=9){const n=document.elementFromPoint(x,y);if(n?.matches('main,.shell,#practice,.page-head')) return {x,y}}})()");
    assert.ok(blank);
    await point(blank);
    assert.equal(await focused(), "typing");
    await insert(" ");
    assert.equal(await value("#progress"), "2");
    await click("#pause");
    assert.equal(await evaluate("document.querySelector('#editor-scroll').dataset.inputState"), "paused");
    await point(blank);
    assert.equal(await evaluate("document.querySelector('#editor-scroll').dataset.inputState"), "running");

    await click("#home-history");
    assert.ok(await pageIs("history"));
    assert.equal(await kind(), "all");
    assert.equal(await recordFilter(), "all");
    assert.match(await value("#workspace-back"), /返回练习/);
    await click("#workspace-back");
    await eventually(() => pageIs("practice"));
    assert.equal(await value("#progress"), "2");
    await click("#workspace-topic");
    assert.equal(await evaluate("document.querySelectorAll('#topic [data-topic-lesson]').length"), 5);
    await click('[data-topic-chapter="home-row"]');
    const pick = '[data-topic-lesson="home-left"]';
    await click(pick);
    const chosen = await evaluate("TypeCatalog.getLesson('keyboard','home-left')");
    assert.equal(await value("#page-title"), chosen.title);
    assert.match(await value("#page-sub"), /自选练习/);
    await insert(chosen.code.slice(0,3));
    await click("#workspace-back");
    await eventually(() => pageIs("topic"));
    assert.equal(await focusedAttr("data-topic-lesson"), "home-left");
    assert.match(await value("#dashboard-lesson-title"), /F.*J/);
    await openRecommendedLesson();
    assert.equal(await value("#progress"), "2");
    await click("#workspace-topic");
    await click("#dashboard-resume-pick");
    assert.equal(await value("#page-title"), chosen.title);
    assert.equal(await value("#progress"), "3");

    // Open and operate the current topic's course list without a mouse, even on a small window.
    await viewport(540,790);
    await key("m", "KeyM", 77, 1);
    assert.equal(await focusedAttr("data-nav-lesson"), "home-left");
    assert.equal(await focusedAttr("aria-current"), "page");
    assert.equal(await evaluate("document.querySelector('.shell').inert"), true);
    await key("Escape", "Escape", 27);
    assert.equal(await focused(), "menu");
    await key("Enter", "Enter", 13);
    assert.equal(await focusedAttr("data-nav-lesson"), "home-left");
    await key("Tab", "Tab", 9);
    const next = await focusedAttr("data-nav-lesson");
    const nextId = await evaluate("TypeCatalog.unitsFor('keyboard')[0].lessons[2].id");
    assert.equal(next, nextId);
    await key("Enter", "Enter", 13);
    assert.equal(await value("#page-title"), await evaluate("TypeCatalog.getLesson('keyboard'," + JSON.stringify(nextId) + ").title"));
    assert.equal(await focused(), "typing");
    assert.equal(await evaluate("document.querySelector('.shell').inert"), false);
    assert.equal(await evaluate("document.documentElement.scrollWidth <= innerWidth + 1"), true);
    // On a small screen, take the topic breadcrumb, choose a chapter and use native Back/Forward.
    await viewport(390,750);
    await click("#workspace-topic");
    assert.ok(await pageIs("topic"));
    assert.equal(await focusedAttr("data-topic-lesson"), nextId);
    assert.equal(await evaluate("document.documentElement.scrollWidth <= innerWidth + 1"), true);
    await click('[data-topic-chapter="home-row"]');
    const upperChapter = '[data-topic-chapter="upper-row"]';
    await click(upperChapter);
    assert.equal(await pageIs("practice"), false);
    const upperId = await evaluate("document.querySelector('#topic [data-topic-lesson]').dataset.topicLesson");
    assert.notEqual(upperId, nextId);
    const selectedChapter = () => evaluate("document.querySelector('#topic [data-topic-chapter][aria-pressed=true]').dataset.topicChapter");
    await openSettings("topic");
    assert.ok(await evaluate("document.documentElement.scrollWidth <= innerWidth+1"), "Narrow settings page fits the viewport");
    await evaluate("history.back()");
    await eventually(() => pageIs("topic"));
    assert.equal(await selectedChapter(), "upper-row");
    await evaluate("history.forward()");
    await eventually(() => pageIs("settings"));
    await click("#settings-back");
    await eventually(() => pageIs("topic"));
    assert.equal(await selectedChapter(), "upper-row");
    await evaluate("history.back()");
    await eventually(async () => await selectedChapter() === "home-row");
    assert.ok(await pageIs("topic"));
    await evaluate("history.forward()");
    await eventually(async () => await selectedChapter() === "upper-row");
    assert.equal(await pageIs("practice"), false);
    await click('[data-topic-lesson="' + upperId + '"]');
    const upperKey = await evaluate("TypeCatalog.getLesson('keyboard'," + JSON.stringify(upperId) + ").code[0]");
    await insert(upperKey);
    await evaluate("history.back()");
    await eventually(() => pageIs("topic"));
    assert.equal(await focusedAttr("data-topic-lesson"), upperId);
    assert.equal(await evaluate("document.querySelectorAll('#topic [data-topic-lesson]')[0].dataset.topicLesson"), upperId);
    await evaluate("history.forward()");
    await eventually(() => pageIs("practice"));
    assert.equal(await focused(), "typing");
    assert.equal(await value("#progress"), "1");
    await click("#workspace-back");
    await eventually(() => pageIs("topic"));
    assert.equal(await focusedAttr("data-topic-lesson"), upperId);
    assert.ok(await evaluate("(()=>{const r=document.activeElement.getBoundingClientRect();return r.top>=0 && r.bottom<=innerHeight+1})()"),
      "The restored lesson is visible after returning on a narrow screen");
    await viewport(1360,815);
    await click("#workspace-home");
    await click("#home-keyboard");
    assert.equal(await selectedChapter(), "upper-row", "Re-entering a topic remembers the chapter last browsed");
    await click("#workspace-home");
    await click("#home-chinese");
    assert.ok(await pageIs("topic"));
    assert.notEqual(await focused(), "typing");
    await openRecommendedLesson();
    const zh = await evaluate("TypeArticles.getLesson('zh')");
    assert.equal(zh.format, "wordlist");
    assert.match(await value("#page-sub"), /64 个词/);
    await checkWordlistLayout(zh);
    assert.equal(await value("#speed-unit"), "字/分");
    assert.match(await evaluate("document.querySelector('#wpm').closest('.stat').title"), /含标点/);
    assert.equal(await evaluate("document.querySelector('#keyboard').getBoundingClientRect().height"), 0);
    async function checkChineseInputAnchor() {
      const geometry = await evaluate(`(() => {
        const glyph = document.querySelector('#code .here').getBoundingClientRect();
        const input = document.querySelector('#typing').getBoundingClientRect();
        const caret = document.querySelector('.editor-caret').getBoundingClientRect();
        return {gap:input.bottom - glyph.bottom, dx:input.left - glyph.left,
          caretY:caret.top - glyph.top, visible:input.bottom <= document.querySelector('#editor-scroll').getBoundingClientRect().bottom + 1};
      })()`);
      assert.ok(Math.abs(geometry.gap - 6) <= 1 && Math.abs(geometry.dx) <= 1 &&
        Math.abs(geometry.caretY) <= 1 && geometry.visible,
        'IME input belongs just below the highlighted character: ' + JSON.stringify(geometry));
    }
    await checkChineseInputAnchor();
    await cdp("Input.imeSetComposition", {text:"tian'kong",selectionStart:9,selectionEnd:9});
    await checkChineseInputAnchor();
    assert.equal(await value("#progress"), "0");
    await point(blank);
    assert.equal(await focused(), "typing");
    const firstWord = zh.targetWords[0];
    await insert(firstWord);
    assert.equal(await value("#code .here"), " ");
    assert.match(await value("#input-hint"), /空格/);
    assert.equal(await value("#progress"), String(firstWord.length));
    await key(" ", "Space", 32);
    assert.equal(await value("#progress"), String(firstWord.length + 1));
    assert.equal((await value("#code .current-word")).trim(), zh.targetWords[1]);
    assert.match(await value("#position"), /第 2 \/ 64 个词/);
    await key("Backspace", "Backspace", 8);
    assert.equal(await value("#code .here"), " ");
    assert.equal(await value("#progress"), String(firstWord.length));
    await click("#workspace-home");
    await click("#home-english");
    assert.ok(await pageIs("topic"));
    assert.notEqual(await focused(), "typing");
    await openRecommendedLesson();
    const en = await evaluate("TypeArticles.getLesson('en')");
    assert.equal(en.format, "wordlist");
    await checkWordlistLayout(en);
    assert.equal(await value("#speed-unit"), "WPM");
    assert.match(await value("#input-hint"), /切回英文/);
    await insert(en.targetWords[0]);
    assert.equal(await value("#code .here"), " ");
    await insert(" ");
    assert.match(await value("#position"), /第 2 \/ 64 个词/);
    await click("#workspace-home");
    await cdp("Page.reload");
    await eventually(() => evaluate("document.querySelector('#home-english')?.offsetWidth"));
    assert.equal(await focused(), "home-english");
    await click("#home-english");
    await openRecommendedLesson();
    const enOffset = en.targetWords[0].length + 1;
    assert.equal(await value("#progress"), String(enOffset));
    await viewport(390,750);
    const wrapIndex = await evaluate(`(() => {
      const words = [...document.querySelector('#code .source').querySelectorAll('.code-word')];
      const top = words[0].getBoundingClientRect().top;
      return words.findIndex(word => word.getBoundingClientRect().top > top + 2);
    })()`);
    assert.ok(wrapIndex > 0, "A narrow viewport wraps the first source line between words");
    const wrapOffset = en.targetWords.slice(0, wrapIndex).join(" ").length + 1;
    if (wrapOffset > enOffset) await insert(en.text.slice(enOffset, wrapOffset));
    assert.equal(await value("#code .here"), en.targetWords[wrapIndex][0]);
    assert.equal(await value("#progress"), String(wrapOffset), "A visual wrap only consumes the space");
    const enBreak = en.text.indexOf("\n");
    await insert(en.text.slice(wrapOffset, enBreak));
    assert.equal(await evaluate("document.querySelector('#code .here').dataset.cue"), "↵");
    await key("Enter", "Enter", 13);
    assert.match(await value("#position"), /第 9 \/ 64 个词/);
    await viewport(1360,815);
    await insert(en.text.slice(enBreak + 1));
    assert.equal(await evaluate("document.querySelector('#completion').open"), true);
    const enRecord = await evaluate("TypePracticeStore.create('articles').records().find(r => r.language === 'en')");
    assert.equal(enRecord.wpm, Math.round(en.text.length * 12000 / Math.max(1000, enRecord.elapsedMs)));
    await click("#finish-next");
    assert.equal(await value("#page-title"), await evaluate("TypeArticles.list('en','wordlist')[1].title"));
    await click("#workspace-home");
    await click("#home-chinese");
    await openRecommendedLesson();
    assert.equal(await value("#progress"), String(firstWord.length));
    assert.equal(await value("#code .here"), " ");
    await key(" ", "Space", 32);
    assert.match(await value("#position"), /第 2 \/ 64 个词/);
    const zhBreak = zh.text.indexOf("\n");
    await insert(zh.text.slice(firstWord.length + 1, zhBreak));
    assert.equal(await evaluate("document.querySelector('#code .here').dataset.cue"), "↵");
    assert.match(await value("#input-hint"), /Enter/);
    await key("Enter", "Enter", 13);
    assert.match(await value("#position"), /第 9 \/ 64 个词/);
    await checkChineseInputAnchor();
    await key("Backspace", "Backspace", 8);
    assert.equal(await evaluate("document.querySelector('#code .here').dataset.cue"), "↵");
    await key("Enter", "Enter", 13);
    await insert(zh.text.slice(zhBreak + 1));
    assert.match(await value("#finish-next"), /下一张词表/);
    assert.match(await value("#finish-score"), /字\/分/);
    assert.doesNotMatch(await value("#finish-note"), /切回英文/);
    const zhRecord = await evaluate("TypePracticeStore.create('articles').records().find(r => r.language === 'zh')");
    assert.equal(zhRecord.accuracy, 100);
    assert.equal(await value("#progress"), String(zh.characterCount));
    assert.equal(zhRecord.characters, zh.text.length, "Recorded keystrokes include typed spaces and hard breaks");
    assert.equal(zhRecord.cpm, Math.round(zh.targetWords.join("").length * 60000 / Math.max(1000, zhRecord.elapsedMs)),
      "Chinese speed counts the words' characters, excluding spaces and hard breaks");
    await click("#finish-home");
    await click("#home-keyboard");
    await click("#home-history");
    assert.equal(await kind(), "all");
    assert.equal(await recordFilter(), "all", "A topic also opens all records");
    await click("#workspace-home");
    await click("#home-history");
    assert.equal(await recordFilter(), "all", "The lobby ignores the last visited topic");
    assert.equal(await evaluate("document.querySelector('#workspace-topic').hidden && document.querySelector('#menu').hidden"), true);
    const rows = () => evaluate("Array.from(document.querySelectorAll('.history-row'),row=>row.textContent)");
    const mixedRows = await rows();
    assert.equal(mixedRows.length, 4);
    assert.ok(mixedRows.slice(2).every(row => row.includes("打字测速")));
    assert.ok(mixedRows[0].includes(zh.title) && /中文练习.*字\/分/.test(mixedRows[0]));
    assert.ok(mixedRows[1].includes(en.title) && /英文练习.*WPM/.test(mixedRows[1]));
    await chooseRecordFilter("en");
    assert.equal((await rows()).length, 3);
    await click('[data-kind="all"]');
    assert.deepEqual(await rows(), mixedRows, "All clears even the active content filter");
    await click('[data-kind="speed"]');
    await chooseSpeedFilter("language-zh");
    await chooseSpeedFilter("time-30");
    await click('[data-kind="all"]');
    assert.deepEqual(await rows(), mixedRows, "All clears language and duration together");
    await click('[data-kind="course"]');
    assert.equal((await rows()).length, 2);
    await chooseRecordFilter("en");
    assert.deepEqual(await rows(), [mixedRows[1]]);
    await openSettings("history");
    await click("#settings-back");
    await eventually(() => pageIs("history"));
    assert.equal(await recordFilter(), "en");
    await click(".history-row");
    await click("#dialog-actions button:nth-child(2)");
    assert.equal(await value("#page-title"), en.title);
    await click("#workspace-back");
    await eventually(() => pageIs("history"));
    assert.equal(await recordFilter(), "en");
    await chooseRecordFilter("all");
    const record = await evaluate("document.querySelector('.history-row').dataset.record");
    await click(".history-row");
    await click("#dialog-actions button:nth-child(2)");
    assert.equal(await value("#page-title"), zh.title);
    await click("#workspace-back");
    await eventually(() => pageIs("history"));
    assert.equal(await focusedAttr("data-record"), record);
    assert.equal(await recordFilter(), "all");
    await key("Enter", "Enter", 13);
    await click("#dialog-actions button:nth-child(2)");
    await insert(zh.text);
    assert.equal(await evaluate("document.querySelector('#completion').open"), true);
    await key("Enter", "Enter", 13);
    await eventually(() => pageIs("history"));
    assert.equal(await focusedAttr("data-record"), record);
    await click("#workspace-home");
    assert.equal(await focused(), "home-chinese");
    assert.equal(await value("#page-sub"), "", "First-time guidance disappears after a recorded practice");
    await viewport(1706,994);
    const lobby = await bounds("#dashboard");
    await click("#home-programming .home-code");
    assert.ok(await pageIs("topic"));
    assert.equal((await bounds(".topic-columns")).width, lobby.width, "Browsing pages share their content edges");
    await viewport(1360,815);
    async function switchProgram(lang) {
      await evaluate("(()=>{const select=document.querySelector('#dashboard-language');select.value=" +
        JSON.stringify(lang) + ";select.dispatchEvent(new Event('change',{bubbles:true}))})()");
    }
    for (const [lang, spelling] of [["python", "enumerate("], ["java", "names.size()"], ["c", "sizeof names"]]) {
      await switchProgram(lang);
      assert.equal(await evaluate("document.querySelectorAll('[data-topic-chapter]').length"), lang === "python" ? 14 : 13);
      await click('[data-topic-chapter="toolbox"]');
      assert.ok(await pageIs("topic"));
      assert.ok((await value('[data-topic-lesson="tool-positions"] code')).includes(spelling));
      await click('[data-topic-lesson="tool-positions"]');
      assert.ok((await value("#code")).includes(spelling));
      assert.equal(await evaluate("Array.from(document.querySelectorAll('.topbar select')).some(el => el.offsetWidth > 0)"), false);
      assert.equal(await evaluate("document.querySelector('#dashboard-language').offsetWidth"), 0);
      await click("#workspace-back");
      await eventually(() => pageIs("topic"));
    }
    await click('[data-topic-chapter="development"]');
    await switchProgram("java");
    assert.equal(await selectedChapter(), "toolbox", "Java remembers its own chapter even though both languages offer development");
    await click("#workspace-home");
    assert.equal(await value("#home-programming .home-code-file"), "Main.java");
    assert.match(await value("#home-programming .home-topic-meta"), /Java/);
    await click("#home-programming .home-topic-action");
    assert.equal(await selectedChapter(), "toolbox");
    await switchProgram("c");
    assert.equal(await selectedChapter(), "development");
    await switchProgram("cpp");
    for (const lang of ["c", "java", "python", "cpp"]) {
      await switchProgram(lang);
      await click('[data-topic-chapter="' + lang + '-report"]');
      const course = await evaluate("TypeCatalog.unitsFor('" + lang + "').at(-1)");
      const first = course.lessons[0].id;
      await click('[data-topic-lesson="' + first + '"]');
      const material = await evaluate("TypeCatalog.getLesson('" + lang + "','" + first + "')");
      assert.equal(await value("#statement-reference summary"), "查看整章代码");
      assert.equal(await value("#statement-reference pre"), material.reference);
      assert.equal(await value("#code .code-line:not([hidden]) .source"), material.phrases[0]);
      await insert(material.code.slice(0, 4));
      await click("#workspace-back");
      await eventually(() => pageIs("topic"));
      assert.equal(await focusedAttr("data-topic-lesson"), first);
      await click('[data-topic-lesson="' + first + '"]');
      assert.equal(await value("#progress"), "4");
      await click("#workspace-back");
      await eventually(() => pageIs("topic"));
    }
    await openRecommendedLesson();
    assert.match(await value("#code"), /int main\(\)/);
    await viewport(1706,994);
    const surface = await bounds(".practice-surface");
    assert.ok(surface.left > lobby.left / 2 && surface.left <= lobby.left, "Keep a margin around the wider typing area");
    assert.ok((await bounds("#code .here")).left > surface.left + surface.width / 5, "Short statements sit over the keyboard");
    await click("#expand");
    const focus = await bounds(".practice-surface");
    assert.ok(Math.abs(focus.top - (994 - focus.bottom)) < 3, "Focus mode centers the editor and keyboard together");
    await click("#expand");
    await viewport(1024,768);
    assert.ok((await bounds(".guide")).left >= (await bounds(".practice-surface")).right);
    assert.ok((await bounds("#keyboard")).bottom <= 768);
    await viewport(1360,815);
    await click("#io-example summary");
    assert.match(await value("#example-out"), /Ready/);
    await click("#workspace-topic");
    assert.ok(await pageIs("topic"));
    assert.equal(await focusedAttr("data-topic-lesson"), "program-entry");
    await click('[data-topic-chapter="stl"]');
    assert.equal(await pageIs("practice"), false);
    assert.equal(await evaluate("document.querySelectorAll('#topic [data-topic-lesson]').length"), 19);
    assert.ok(await pageIs("topic"));
    await click('[data-topic-section="stl-map"]');
    await click('[data-topic-lesson="stl-map-clear"]');
    assert.match(await value("#code"), /counts\.clear\(\)/);
    assert.doesNotMatch(await value("#code"), /#include/);
    const visibleSentence = () => value("#code .code-line:not([hidden]) .source");
    assert.equal(await visibleSentence(), "counts.clear();");
    const startX = (await bounds("#code .here")).left;
    await insert("counts.clear();");
    await key("Enter", "Enter", 13);
    assert.equal(await visibleSentence(), "counts.clear();");
    assert.match(await value("#position"), /2 \/ 15/);
    await key("Backspace", "Backspace", 8);
    assert.match(await value("#position"), /1 \/ 15/);
    await key("Enter", "Enter", 13);
    await insert("counts.clear();");
    await key("Enter", "Enter", 13);
    assert.equal(await visibleSentence(), "++counts[id];");
    assert.ok(Math.abs((await bounds("#code .here")).left - startX) < 1, "Statements of different lengths share their starting column");
    assert.equal(await evaluate("document.querySelectorAll('#code .code-line:not([hidden])').length"), 1);
    assert.equal(await evaluate("document.querySelector('#completion').open"), false);
    assert.equal(await evaluate("document.querySelector('#step-body').hidden"), true);
    await click("#code-note");
    assert.equal(await evaluate("document.querySelector('#step-body').hidden"), false);
    await click("#io-example summary");
    await click("#example-program summary");
    assert.match(await value("#example-program pre"), /int main\(\)/);
    await click("#workspace-back");
    await eventually(() => pageIs("topic"));
    assert.equal(await focusedAttr("data-topic-lesson"), "stl-map-clear");
    assert.equal(await evaluate("document.querySelectorAll('#topic-lessons [data-topic-lesson]').length"), 19);
    await key("/", "Slash", 191);
    assert.equal(await focused(), "search");
    await insert("vector");
    await key("Enter", "Enter", 13);
    assert.equal(await focusedAttr("data-topic-lesson"), "stl-vector");
    assert.ok(await pageIs("topic"));
    await click('[data-topic-chapter="stl"]');
    await click('[data-topic-lesson="stl-vector"]');
    assert.equal(await visibleSentence(), "scores.push_back(8);");
    await insert(await evaluate("TypeCatalog.getLesson('cpp','stl-vector').code.slice(0,3)"));
    assert.equal(await value("#progress"), "3");
    await evaluate("history.back()");
    await eventually(() => pageIs("topic"));
    async function checkVectorOrigin() {
      assert.equal(await selectedChapter(), "stl");
      assert.equal(await evaluate("document.querySelector('#search').value"), "vector");
      assert.equal(await focusedAttr("data-topic-lesson"), "stl-vector");
    }
    await checkVectorOrigin();
    await evaluate("history.forward()");
    await eventually(() => pageIs("practice"));
    assert.equal(await visibleSentence(), "scores.push_back(8);");
    assert.equal(await value("#progress"), "3");
    await click("#workspace-back");
    await eventually(() => pageIs("topic"));
    await checkVectorOrigin();
    await click("#home-history");
    assert.match(await value("#workspace-back"), /返回搜索结果/);
    await click("#workspace-back");
    await eventually(() => pageIs("topic"));
    assert.equal(await selectedChapter(), "stl");
    assert.equal(await evaluate("document.querySelector('#search').value"), "vector");
    await click("#search");
    await key("Escape", "Escape", 27);
    assert.equal(await selectedChapter(), "stl");
    assert.equal(await evaluate("document.querySelector('#search').value"), "");
    await click("#keywords-tab");
    await click("#search");
    await insert("return");
    await click('#course-list [data-lesson="kw-return"]');
    assert.ok(await pageIs("practice"));
    await click("#workspace-back");
    await eventually(() => pageIs("topic"));
    assert.equal(await focusedAttr("data-lesson"), "kw-return");
    assert.equal(await evaluate("document.querySelector('#search').value"), "return");
    await click("#path-tab");
    assert.equal(await selectedChapter(), "stl");
    // Independent, repeatable measurements in this temporary profile.
    await evaluate(`(() => {
      const source = TypeCatalog.getLesson("cpp","stl-map",1,3).code;
      const store = TypePracticeStore.create("programming");
      for (let n=0; n<3; n++) {
        const tracker = TypeInsights.tracker(source);
        let now = 0;
        for (let i=0; i<source.length; i++) {
          now += source[i] === ";" ? 650 : 110;
          tracker.observe(i,!source.startsWith("counts",i),now);
        }
        store.saveResult({language:"cpp",lessonId:"stl-map",round:1,materialVersion:3,
          finishedAt:new Date(Date.now() - (3-n)*60000).toISOString(), wpm:35+n*4,accuracy:92+n*2,
          errors:3,backspaces:5-n,elapsedMs:80000,characters:source.length,insights:tracker.finish()});
      }
    })()`);
    await cdp("Page.reload");
    await eventually(() => evaluate("document.querySelector('#home-keyboard')?.offsetWidth"));
    await click("#home-history");
    await chooseRecordFilter("cpp");
    assert.match(await value(".personal-comparison"), /中位数/);
    const pattern = '[data-insight="focus~stl-map~1~words~counts~v3"][data-reason="miss"]';
    await click(pattern);
    assert.equal(await value("#page-title"), "巩固 · counts");
    assert.match(await value("#code"),/counts/);
    const fragment = await evaluate("TypeActivities.getLesson('cpp','focus~stl-map~1~words~counts~v3').code");
    await insert(fragment);
    assert.equal(await evaluate("document.querySelector('#completion').open"), true);
    await click("#finish-next");
    await eventually(() => pageIs("history"));
    assert.equal(await recordFilter(), "cpp");
    assert.equal(await focusedAttr("data-insight"), "focus~stl-map~1~words~counts~v3");
    assert.ok((await rows()).some(row => row.includes("巩固 · counts")));
    for (const [mode, locale] of [["chinese", "zh"], ["english", "en"]]) {
      await click("#workspace-home");
      await click("#home-" + mode);
      const chapters = await evaluate("Array.from(document.querySelectorAll('#topic [data-topic-chapter]'), b => b.dataset.topicChapter)");
      assert.equal(chapters.includes("classics"), locale === "zh");
      assert.equal(chapters.includes("fiction"), locale === "zh");
      await click('[data-topic-chapter="articles"]');
      const articles = await evaluate("TypeArticles.groups(" + JSON.stringify(locale) + ").find(group => group.id === 'articles').lessons");
      assert.equal(articles.length, 5);
      for (const item of articles) {
        const selector = '[data-topic-lesson="' + item.id + '"]';
        await click(selector + " + details summary");
        assert.ok(await pageIs("topic"), "Reading a sample does not start a session");
        assert.ok(item.text.startsWith(await value(selector + " + details p")));
        await click(selector);
        assert.equal(await value("#page-title"), item.title);
        if (item.id === "half-a-bunch") {
          await viewport(480,680);
          const start = item.text.indexOf("面条");
          await insert(item.text.slice(0,start));
          await cdp("Input.imeSetComposition", {text:"mian'tiao", selectionStart:9, selectionEnd:9});
          await checkChineseInputAnchor();
          await insert("面条");
          const quote = item.text.indexOf('“', start + 2);
          await insert(item.text.slice(start + 2,quote));
          await insert('”');
          assert.equal(await evaluate("document.querySelector('#typing').value"), item.text.slice(0,quote + 1));
          await insert(item.text.slice(quote + 1,-1).replaceAll('”','“'));
          await checkChineseInputAnchor();
          await insert('“');
          await viewport(1360,815);
        } else await insert(item.text);
        assert.equal(await evaluate("document.querySelector('#completion').open"), true);
        await click("#finish-next");
        await eventually(() => pageIs("topic"));
        assert.equal(await focusedAttr("data-topic-lesson"), item.id);
      }
      if (locale === "zh") {
        for (const chapterId of ["classics", "fiction"]) {
          await click('[data-topic-chapter="' + chapterId + '"]');
          const items = await evaluate("TypeArticles.groups('zh').find(group => group.id === " + JSON.stringify(chapterId) + ").lessons");
          const ids = await evaluate("Array.from(document.querySelectorAll('#topic [data-topic-lesson]'), b => b.dataset.topicLesson)");
          assert.deepEqual(ids, items.map(item => item.id));
          const first = items[0];
          const selector = '[data-topic-lesson="' + first.id + '"]';
          assert.ok((await value(selector)).includes(first.attribution));
          await click(selector + " + details summary");
          assert.ok(first.text.startsWith(await value(selector + " + details p")));
          assert.ok(await pageIs("topic"));
          await click(selector);
          assert.ok((await value("#filename")).includes(first.attribution));
          const displayed = await evaluate("Array.from(document.querySelectorAll('#code .source'), row => row.textContent).join('\\n')");
          assert.equal(displayed, first.text);
          const boundary = first.text.indexOf("\n");
          await insert(first.text.slice(0, boundary));
          await key("Enter", "Enter", 13);
          await click("#workspace-back");
          await eventually(() => pageIs("topic"));
          await click(selector);
          assert.equal(await evaluate("document.querySelector('#typing').value"), first.text.slice(0, boundary + 1));
          await insert(first.text.slice(boundary + 1));
          assert.match(await value("#finish-score"), /字\/分/);
          await key("Enter", "Enter", 13);
          assert.equal(await value("#page-title"), items[1].title);
          // The chapter's last piece returns to the chosen chapter.
          await click("#workspace-back");
          await eventually(() => pageIs("topic"));
          const last = items.at(-1);
          await click('[data-topic-lesson="' + last.id + '"]');
          await insert(last.text);
          await key("Enter", "Enter", 13);
          await eventually(() => pageIs("topic"));
          assert.equal(await selectedChapter(), chapterId);
          assert.equal(await focusedAttr("data-topic-lesson"), last.id);
          assert.match(await value(selector), /已完成/);
          assert.ok(await evaluate("document.querySelector(" + JSON.stringify(selector + " .topic-check") + ")?.offsetWidth"),
            "Finished lessons retain a visible completion check");
          if (chapterId === "classics") {
            await click("#search");
            await insert(first.attribution);
            assert.deepEqual(await evaluate("Array.from(document.querySelectorAll('#topic-lessons [data-topic-lesson]'), b => b.dataset.topicLesson)"), [first.id]);
            await click('[data-topic-lesson="' + first.id + '"]');
            assert.ok((await value("#filename")).includes(first.attribution));
            await click("#workspace-back");
            await eventually(() => pageIs("topic"));
            await click("#clear-search");
          }
        }
      }
      await click('[data-topic-chapter="vocabulary"]');
      assert.ok(await pageIs("topic"));
      const vocabulary = await evaluate("TypeArticles.list(" + JSON.stringify(locale) + ",'vocabulary')");
      assert.equal(await evaluate("document.querySelectorAll('#topic [data-topic-lesson]').length"), vocabulary.length);
      const [first, second] = vocabulary;
      const firstRow = '[data-topic-lesson="' + first.id + '"]';
      await click(firstRow + " + details summary");
      assert.ok(await pageIs("topic"));
      assert.deepEqual(await evaluate("Array.from(document.querySelector('.topic-sample-words').children, n => n.textContent)"), first.targetWords);
      await click(firstRow);
      assert.equal(await value("#guide-title"), "场景指引");
      assert.match(await value("#step-label"), /练习组 1 \/ 4/);
      if (locale === "zh") {
        await cdp("Input.imeSetComposition", {text:"ru",selectionStart:2,selectionEnd:2});
        assert.equal(await value("#progress"), "0");
      }
      const boundary = first.text.indexOf("\n");
      await insert(first.text.slice(0, boundary));
      assert.match(await value("#input-hint"), /下一组/);
      await key("Enter", "Enter", 13);
      assert.match(await value("#position"), /第 2 组/);
      await click("#workspace-back");
      await eventually(() => pageIs("topic"));
      assert.equal(await focusedAttr("data-topic-lesson"), first.id);
      await click(firstRow);
      assert.match(await value("#position"), /第 2 组/);
      await insert(first.text.slice(boundary + 1));
      assert.equal(await evaluate("document.querySelector('#completion').open"), true);
      assert.match(await value("#finish-next"), /下一个场景/);
      await key("Enter", "Enter", 13);
      assert.equal(await value("#page-title"), second.title);
      assert.equal(await focused(), "typing");
    }
    // A v1.4 guided scene still resumes after word lists move to the front of the route.
    await click("#workspace-home");
    await evaluate(`(() => {
      const scene = TypeArticles.getLesson('zh','zh-words-kitchen');
      TypePracticeStore.create('articles').saveDraft('zh', scene.id, {
        version:1, text:scene.text, index:2, attempts:2, correct:2, errors:0, backspaces:0, misses:{},
        wrong:'', elapsedMs:2400, status:'paused', round:1, route:'guided', savedAt:Date.now()
      });
    })()`);
    await click("#home-chinese");
    await openRecommendedLesson();
    assert.equal(await value("#page-title"), "厨房里的动作");
    assert.equal(await value("#progress"), "2");

    // Resume a v1.5 sheet whose error buffer holds the space after 天空钥匙.
    await click("#workspace-home");
    await cdp("Page.reload");
    await eventually(() => evaluate("document.querySelector('#home-chinese')?.offsetWidth"));
    const oldBoundary = await evaluate(`(() => {
      const sheet = TypeArticles.getLesson('zh','zh-list-basic');
      const field = document.createElement('textarea');
      const engine = TypeEngine.create();
      engine.bind(field);
      engine.start({text:sheet.targetWords.slice(0, 48).join('')});
      field.value = '天空钥匙 ';
      field.dispatchEvent(new InputEvent('input', {inputType:'insertText'}));
      engine.pause();
      const checkpoint = engine.checkpoint();
      TypePracticeStore.create('articles').saveDraft('zh', sheet.id,
        {...checkpoint, round:1, route:'guided', savedAt:Date.now()});
      return [checkpoint.index, checkpoint.wrong, checkpoint.errors, checkpoint.misses];
    })()`);
    assert.deepEqual(oldBoundary, [4, " ", 1, {"出":1}]);
    await click("#home-chinese");
    await openRecommendedLesson();
    assert.equal(await evaluate("document.querySelector('#typing').value"), "天空钥匙 ");
    assert.equal(await value("#accuracy"), "100");
    assert.equal(await value("#progress"), "5");
    assert.equal(await value("#code .here"), "出");
    assert.match(await value("#position"), /第 3 \/ 48 个词/);
    await insert("出发");
    await key(" ", "Space", 32);
    await insert("朋友");
    await click("#workspace-home");
    await cdp("Page.reload");
    await eventually(() => evaluate("document.querySelector('#home-chinese')?.offsetWidth"));
    await click("#home-chinese");
    await openRecommendedLesson();
    assert.equal(await evaluate("document.querySelector('#typing').value"), "天空钥匙 出发 朋友");
    assert.equal(await value("#progress"), "10");
    assert.equal(await value("#code .here"), " ");
    assert.match(await value("#position"), /第 4 \/ 48 个词/);
    await key(" ", "Space", 32);
    assert.equal(await value("#code .here"), "颜");
    assert.equal(await value("#accuracy"), "100");
    assert.match(await value("#position"), /第 5 \/ 48 个词/);

    // A v1.5.1 draft that crossed a new line boundary keeps the learner's actual input.
    await click("#workspace-home");
    const oldPrefix = en.targetWords.slice(0, 9).join(" ");
    await evaluate(`(() => {
      localStorage.setItem('typecraft.soundLevel', JSON.stringify('normal'));
      localStorage.setItem('typecraft.soundTone', JSON.stringify('piano'));
      localStorage.setItem('typecraft.reactions', JSON.stringify({level:'soft',frequency:'rare',lines:false}));
      const sheet = TypeArticles.getLesson('en');
      const text = sheet.targetWords.slice(0, 48).join(' ');
      const index = sheet.targetWords.slice(0, 9).join(' ').length;
      TypePracticeStore.create('articles').saveDraft('en', sheet.id, {
        version:1, text, index, correct:index, attempts:index, errors:0, backspaces:0,
        misses:{}, wrong:'', elapsedMs:31000, status:'paused', round:1, route:'unit', savedAt:Date.now()
      });
    })()`);
    await cdp("Page.reload");
    await eventually(() => evaluate("document.querySelector('#home-english')?.offsetWidth"));
    await openSettings("dashboard");
    assert.equal(await settingValue("settings-sound-level"), "normal");
    assert.equal(await settingValue("reaction-level"), "soft");
    assert.equal(await settingValue("reaction-frequency"), "rare");
    assert.equal(await settingValue("reaction-lines"), "short");
    assert.equal(await evaluate("document.querySelector('#sound-tone') === null"), true);
    await observePreviews();
    await click("#preview-sound");
    assert.equal(await eventually(() => evaluate("window.samples.keys[0]")), keyboardDuration,
      "An old piano preference now plays the regular keyboard sound");
    await click("#settings-back");
    await eventually(() => pageIs("dashboard"));
    await click("#home-english");
    await click('[data-topic-chapter="wordlists"]');
    await click('[data-topic-lesson="' + en.id + '"]');
    assert.equal(await value("#guide-title"), "旧版续练");
    assert.equal(await evaluate("document.querySelector('#typing').value"), oldPrefix);
    assert.equal(await value("#progress"), String(oldPrefix.length));
    assert.equal(await value("#code .source"), en.targetWords.slice(0, 48).join(" "));
    await click("#restart");
    await click("#dialog-actions button.primary");
    assert.equal(await value("#progress"), "0");
    await checkWordlistLayout(en);
    // Shrinking the window mid-sentence must reveal the cursor without a keystroke.
    await viewport(1706,994);
    await click("#workspace-home");
    await click("#home-programming");
    await switchProgram("java");
    await click("[data-topic-chapter]");
    await click('[data-topic-lesson="program-entry"]');
    const prefix = "public static void main(String[] args)";
    await insert(prefix);
    await viewport(390,750);
    await eventually(async () => {
      const clip = await bounds("#editor-scroll");
      const target = await bounds("#code .here");
      return clip.width < 390 && target.left >= clip.left && target.right <= clip.right;
    });
    assert.equal(await value("#progress"), String(prefix.length));
    assert.ok(await evaluate("document.querySelector('#editor-scroll').scrollLeft > 0 && scrollX === 0"));
    await viewport(1360,815);
    await click("#workspace-home");
    await click("#home-speed");
    await click('[data-speed="zh"]');
    await click("#race-times button");
    const take = n => evaluate("document.querySelector('#race-text').textContent.slice(0," + n + ")");
    const finishTest = async () => {
      await insert(await take(20));
      await evaluate("performance.now=()=>4000000000;true");
      await eventually(() => pageIs("race-report"));
      await evaluate("delete performance.now;true");
    };
    const selectedLevel = () => value('#race-level [aria-pressed="true"]');
    const visibleLevels = () => evaluate("Array.from(document.querySelectorAll('#race-level button'), b=>b.textContent)");
    for (let i=1; i<=10; i++) {
      assert.equal(await pageIs("race-level"),false);
      assert.deepEqual(await visibleLevels(), []);
      await finishTest();
      if (i === 9) {
        assert.doesNotMatch(await value("#speed-invite"), /词库|基础|拓展|解锁/);
        await click("#home-history");
        await click('[data-kind="speed"]');
        await chooseSpeedFilter("language-zh");
        assert.doesNotMatch(await value("#history-content"), /难度|词库|基础|拓展|解锁/);
        assert.equal(await pageIs("history-level"),false);
        await click("#workspace-back");
        await eventually(() => pageIs("speed"));
      }
      assert.equal(await pageIs("race-unlock"),i===10);
      if (i<10) await click("#race-again");
    }
    assert.match(await value("#race-reward"), /拓展/);
    assert.deepEqual(await visibleLevels(), ["基础","拓展"]);
    assert.equal(await selectedLevel(), "基础");
    await click("#race-try");
    assert.equal(await selectedLevel(), "拓展");
    await click("#race-level button");
    assert.equal(await selectedLevel(), "基础");
    await click("#race-level button:last-child");
    assert.equal(await selectedLevel(), "拓展");
    await insert(await take(1));
    assert.equal(await evaluate("document.querySelectorAll('#race-level button:enabled').length"),0);
    await click("#race-again");
    assert.equal(await pageIs("race-kind"),false);
    await finishTest();
    assert.equal(await pageIs("race-unlock"),false);
    await click("#home-history");
    assert.equal(await kind(), "all");
    await click('[data-kind="speed"]');
    assert.deepEqual(await selectedFilters(), ["all","0"]);
    await chooseSpeedFilter("language-zh");
    await chooseSpeedFilter("time-15");
    assert.match(await value(".speed-row"), /拓展/);
    assert.deepEqual(await evaluate("Array.from(document.querySelector('#history-level').options,o=>o.text)"),
      ["全部词库","基础词库","拓展词库"]);
    assert.equal(await evaluate("document.querySelectorAll('.speed-set').length"),2);
    await click("#set-zh-15-0 summary");
    assert.equal(await evaluate("document.querySelectorAll('.speed-row').length"),11);
    assert.equal(await settingValue("history-level"),"");
    await settingValue("history-level","1");
    assert.equal(await evaluate("document.querySelectorAll('.speed-row').length"),1);
    assert.equal(await evaluate("document.querySelectorAll('.speed-set[open]').length"),1);
    await click("#history-reset");
    assert.deepEqual(await selectedFilters(), ["all","0"]);
    assert.equal(await pageIs("history-level"),false);
    await chooseSpeedFilter("language-zh");
    assert.equal(await settingValue("history-level"),"");
    await settingValue("history-level","1");
    await click(".speed-row");
    await click("#dialog-actions .primary");
    assert.equal(await selectedLevel(),"拓展");
    assert.deepEqual(await visibleLevels(), ["基础","拓展"]);
    assert.equal(await value("#race-left"),"15");
    assert.match(await value("#race-home"), /返回记录/);
    await key("Escape","Escape",27);
    await eventually(() => pageIs("history"));
    assert.deepEqual(await selectedFilters(), ["zh","0"]);
    assert.equal(await settingValue("history-level"),"1");
    assert.equal(await evaluate("document.activeElement.matches('.speed-row')"),true);
    await click("#workspace-home");
    await click("#home-speed");
    await click('[data-speed="en"]');
    await click("#race-times button:nth-child(2)");
    await finishTest();
    await click("#race-times button:nth-child(3)");
    await finishTest();
    await click("#home-history");
    await click('[data-kind="speed"]');
    const visibleGroups = () => evaluate("Array.from(document.querySelectorAll('.speed-group')).filter(s=>s.checkVisibility()).map(s=>s.parentElement.id)");
    const totalRuns = await evaluate("document.querySelectorAll('.speed-row').length");
    assert.deepEqual(await visibleGroups(), ["set-en-60-0", "set-en-30-0", "set-zh-15-1"]);
    assert.equal(await evaluate("document.querySelector('#speed-overview').open"),false);
    await click("#speed-overview > summary");
    assert.match(await value(".overview-columns"), /英文.*中文.*基础词库/);
    await click("#speed-more > summary");
    assert.ok((await visibleGroups()).length > 3);
    await click("#set-zh-15-0 > summary");
    await click("#set-zh-15-0 .group-test");
    await key("Escape","Escape",27);
    await eventually(() => pageIs("history"));
    assert.ok(await evaluate("document.activeElement.matches('#speed-more[open] #set-zh-15-0[open] .group-test')"));
    assert.ok(await evaluate("document.querySelector('#speed-overview').open"));
    await click("#speed-more > summary");
    assert.equal((await visibleGroups()).length,3);
    assert.equal(await evaluate("document.querySelectorAll('.speed-row').length"),totalRuns);
    await chooseSpeedFilter("time-15");
    assert.equal(await evaluate("document.querySelector('#speed-overview, #speed-more')"),null);
    await click("#history-reset");
    await chooseSpeedFilter("language-zh");
    assert.equal(await evaluate("document.querySelector('#speed-overview, #speed-more')"),null);
    assert.deepEqual(exceptions, [], "No uncaught browser exceptions");
    console.log("PASS dedicated settings, independent audio previews, old sound preferences, keyboard return to practice, offline courses, narrow navigation, drafts, history and bilingual IME");
  } finally {
    socket?.close();
    browser.kill();
    await exited;
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => {
  const absolute = fs.realpathSync(profile);
  if (path.dirname(absolute) === fs.realpathSync(os.tmpdir()) && path.basename(absolute).startsWith("typecraft-hub-")) {
    fs.rmSync(absolute, {recursive:true,force:true,maxRetries:6,retryDelay:200});
  }
});
