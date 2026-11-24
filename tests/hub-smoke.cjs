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
    let serial = 0;
    socket.onmessage = e => {
      const reply = JSON.parse(e.data);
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
      const coord = await evaluate("(()=>{const n=document.querySelector(" + JSON.stringify(selector) +
        ");n.scrollIntoView({block:'nearest'});const r=n.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,w:r.width}})()");
      assert.ok(coord.w, "Control is visible: " + selector);
      await point(coord);
    }
    const insert = text => cdp("Input.insertText", {text});
    const value = selector => evaluate("document.querySelector(" + JSON.stringify(selector) + ").textContent");
    const focused = () => evaluate("document.activeElement.id");
    const entry = pathToFileURL(path.resolve(__dirname, "..", "index.html")).href;
    await cdp("Emulation.setDeviceMetricsOverride", {width:1360,height:815,deviceScaleFactor:1,mobile:false});
    await cdp("Page.navigate", {url:entry});
    await eventually(() => evaluate("document.querySelector('#dashboard-start')?.offsetWidth"));
    assert.equal(await evaluate("document.querySelector('#sidebar').getBoundingClientRect().width"), 0);
    await click("#dashboard-start");
    assert.equal(await focused(), "typing");
    await insert("f");
    await click("#display-options summary");
    assert.notEqual(await focused(), "typing");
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

    await click("#workspace-home");
    await click("#home-chinese");
    await click("#dashboard-start");
    const zh = await evaluate("TypeArticles.getLesson('zh')");
    assert.equal(await value("#speed-unit"), "字/分");
    assert.equal(await evaluate("document.querySelector('#keyboard').getBoundingClientRect().height"), 0);
    await cdp("Input.imeSetComposition", {text:"yu",selectionStart:2,selectionEnd:2});
    assert.equal(await value("#progress"), "0");
    await point(blank);
    assert.equal(await focused(), "typing");
    await insert(zh.text.slice(0,2));
    assert.equal(await value("#progress"), "2");
    await click("#workspace-home");
    await click("#home-english");
    await click("#dashboard-start");
    const en = await evaluate("TypeArticles.getLesson('en')");
    assert.equal(await value("#speed-unit"), "WPM");
    assert.match(await value("#input-hint"), /切回英文/);
    await insert(en.text.slice(0,4));
    await click("#workspace-home");
    await cdp("Page.reload");
    await eventually(() => evaluate("document.querySelector('#dashboard-start')?.textContent.includes('继续')"));
    await click("#dashboard-start");
    assert.equal(await value("#progress"), "4");
    await insert(en.text.slice(4));
    assert.equal(await evaluate("document.querySelector('#completion').open"), true);
    await click("#finish-home");
    await click("#home-chinese");
    await click("#dashboard-start");
    assert.equal(await value("#progress"), "2");
    await insert(zh.text.slice(2));
    assert.match(await value("#finish-score"), /字\/分/);
    assert.doesNotMatch(await value("#finish-note"), /切回英文/);
    await click("#finish-home");
    await click("#home-history");
    assert.match(await value("#history-content"), /雨后的站台/);
    assert.doesNotMatch(await value("#history-content"), /The Spare Key/);
    await click('[data-page="dashboard"]');
    await click("#home-programming");
    await click("#dashboard-start");
    assert.match(await value("#code"), /int main\(\)/);
    await click("#io-example summary");
    assert.match(await value("#example-out"), /Ready/);
    await click("#workspace-home");
    await evaluate("const unit=document.querySelector('#dashboard-unit');unit.value='stl';unit.dispatchEvent(new Event('change',{bubbles:true}))");
    await click("#dashboard-browse");
    assert.equal(await evaluate("document.querySelectorAll('#course-list .unit-card').length"), 12);
    await click('[data-lesson="stl-vector"]');
    assert.match(await value("#code"), /std::vector/);
    console.log("PASS native blank clicks, controls, IME, independent bilingual drafts and scores, shared keyboard, program entry and C++ STL");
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
