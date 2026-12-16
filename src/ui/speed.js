(() => {
  "use strict";

  function create({read, write, sound, onExit, records, notice}) {
    const {labels, seconds} = TypeSpeedTest;
    const get = id => document.getElementById("race-" + id);
    const host = document.getElementById("speed");
    const input = get("input"), text = get("text"), viewport = get("viewport");
    const choices = host.querySelectorAll(".race-controls button, .race-controls select");
    const prefs = read("speed.options", {});
    let scope = typeof prefs.scope === "string" && Object.hasOwn(labels, prefs.scope) ? prefs.scope : "en";
    let duration = seconds.includes(prefs.duration) ? prefs.duration : 30;
    const codeMode = () => !["zh", "en"].includes(scope);
    get("lang").value = codeMode() ? scope : "cpp";
    let round, timer, composing = false, finished = false, cursor = 0;
    let nodes = [], lastTop = 0;
    let draw, opponent, latest;
    const unit = () => scope === "zh" ? "字/分" : "WPM";
    const mode = () => labels[scope] + " · " + duration + " 秒";
    const record = () => records.personal(scope, duration);
    function personal() {
      const data = record();
      get("best").textContent = data ? "个人最佳  " + data.best + " " + unit() : "首局完成后记录个人最佳";
      document.getElementById("speed-invite").textContent = data
        ? mode() + "　个人最佳 " + data.best + " " + unit() : "英文、中文、代码，选一项挑战 " + duration + " 秒。";
    }
    personal();

    function controls(locked) {
      host.classList.toggle("timing", locked);
      choices.forEach(control => { control.disabled = locked; });
      get("lang").hidden = !codeMode();
      for (const button of get("modes").children) {
        button.setAttribute("aria-pressed", button.dataset.speed === (codeMode() ? "code" : scope));
      }
      for (const button of get("times").querySelectorAll("button")) {
        button.setAttribute("aria-pressed", Number(button.textContent) === duration);
      }
    }

    // Keep whole words together. Code wraps naturally; only marked line ends require Enter.
    function appendTargets() {
      const fragment = document.createDocumentFragment();
      let group;
      for (let i = nodes.length; i < round.target.length; i++) {
        if (!group) {
          group = document.createElement("span");
          fragment.append(group);
        }
        const char = round.target[i];
        const node = document.createElement("span");
        node.textContent = char === "\n" ? "↵" : char;
        if (char === " ") node.className = "gap";
        if (char === "\n") node.className = "break";
        group.append(node);
        nodes.push(node);
        if (char === (codeMode() ? "\n" : " ")) group = null;
      }
      text.append(fragment);
    }
    function locate() {
      if (!nodes[cursor] || host.hidden || finished) return;
      const current = nodes[cursor];
      const line = parseFloat(getComputedStyle(text).lineHeight);
      const top = Math.max(0, Math.round(current.offsetTop / line) - 1) * line;
      if (lastTop !== top) {
        lastTop = top;
        text.style.transform = "translateY(-" + top + "px)";
      }
      input.style.left = Math.min(current.offsetLeft, viewport.clientWidth - 6) + "px";
      input.style.top = (current.offsetTop - top + current.offsetHeight * .83) + "px";
    }
    new ResizeObserver(locate).observe(viewport);
    function render() {
      if (nodes.length - round.hits.length < 220) appendTargets();
      const next = round.hits.length;
      nodes[cursor]?.classList.remove("current");
      for (let i = Math.min(cursor, next); i < Math.max(cursor, next); ++i) {
        nodes[i].classList.toggle("right", round.hits[i] === true);
        nodes[i].classList.toggle("miss", round.hits[i] === false);
      }
      cursor = next;
      nodes[cursor].classList.add("current");
      locate();
    }
    const set = (id, value) => {
      if (get(id).textContent !== String(value)) get(id).textContent = value;
    };
    function hint() {
      if (finished) return;
      const note = scope === "zh" ? "确认候选词后，按空格分词" : codeMode() ? "看到 ↵ 按 Enter 换行" : "单词之间按空格";
      set("tip", document.activeElement !== input ? "点击文字继续" :
        host.classList.contains("timing") ? (composing ? "正在组词" : note + " · 可退格纠错") :
        "输入即开始计时 · " + note);
    }
    function update() {
      if (!round || finished) return;
      const s = round.snapshot();
      set("left", s.remaining);
      set("wpm", s.score);
      set("rate", s.cpm);
      set("accuracy", s.accuracy);
      host.querySelector(".race-track span").style.transform = "scaleX(" + (1 - s.ms / (duration * 1000)) + ")";
      if (s.done) return finish(s);
      if (opponent) {
        const i = s.counts.length - 1;
        const delta = s.counts[i] - opponent.counts[i];
        set("pace", i < 0 ? "原题挑战 · " + opponent.score + " " + unit() :
          delta === 0 ? "与原局持平" : (delta > 0 ? "领先 " : "落后 ") + Math.abs(delta) + " " + TypeSpeedRecords.chars(scope));
      }
      if (s.running && !timer) {
        timer = setInterval(update, 80);
        controls(true);
        hint();
        get("again").querySelector("span").textContent = "重新开始";
      }
    }
    function stop() {
      clearInterval(timer);
      timer = null;
      composing = false;
    }
    function finish(s) {
      finished = true;
      host.classList.add("scored");
      stop();
      input.blur();
      input.value = "";
      controls(false);
      const old = record();
      const previous = opponent || records.select(scope, duration)[0];
      latest = records.save(scope, duration, draw, s, opponent);
      personal();
      get("play").hidden = true;
      get("report").hidden = false;
      get("replay").hidden = !latest;
      get("pace").hidden = true;
      const [title, detail] = latest ? TypeSpeedReport.headline(latest, old, opponent, previous) :
        ["本局没有提交文字", "未计入训练记录"];
      get("title").parentElement.classList.toggle("record", !!(latest && old && latest.score > old.best));
      set("title", title);
      set("detail", detail);
      get("analysis").innerHTML = latest ? TypeSpeedReport.analysis(latest, previous, old?.last, !!opponent) : "";
      get("again").querySelector("span").textContent = "再来一局";
      get("again").querySelector("kbd").textContent = "Enter";
      get("again").classList.add("primary");
      get("again").focus({preventScroll:true});
      sound.play("complete");
    }
    function reset(replay = null) {
      stop();
      finished = false;
      host.classList.remove("scored");
      controls(false);
      personal();
      draw = TypeSpeedTest.source(scope, replay?.seed);
      opponent = replay;
      if (replay && draw.deckId !== replay.deckId) {
        opponent = null;
        draw = TypeSpeedTest.source(scope);
        notice("题库已更新，已换为同模式新题。");
      }
      get("replay").hidden = true;
      get("pace").hidden = !opponent;
      round = TypeSpeedTest.create({scope, duration, draw});
      get("play").hidden = false;
      get("report").hidden = true;
      get("wpm-group").hidden = scope === "zh";
      set("unit", scope === "zh" ? "字/分" : "字符/分");
      get("again").querySelector("span").textContent = "换一组";
      get("again").querySelector("kbd").textContent = "Ctrl ↵";
      get("again").classList.remove("primary");
      input.value = "";
      host.dataset.content = codeMode() ? "code" : scope;
      cursor = lastTop = 0;
      nodes = [];
      text.style.transform = "";
      text.replaceChildren();
      appendTargets();
      render();
      update();
      input.focus({preventScroll:true});
      hint();
    }
    function select(value, time) {
      scope = value;
      duration = time;
      write("speed.options", {scope,duration});
      reset();
    }
    for (const button of get("modes").children) {
      button.onclick = () => select(button.dataset.speed === "code" ? get("lang").value : button.dataset.speed, duration);
    }
    get("lang").onchange = () => select(get("lang").value, duration);
    for (const button of get("times").querySelectorAll("button")) {
      button.onclick = () => select(scope, Number(button.textContent));
    }
    get("again").onclick = () => reset();
    get("replay").onclick = () => reset(latest);
    get("home").onclick = onExit;
    input.addEventListener("keydown", sound.unlock);
    input.addEventListener("focus", hint);
    input.addEventListener("blur", hint);
    function commit() {
      if (composing || !round || finished) return;
      const value = input.value;
      input.value = "";
      if (!value) return;
      round.insert(value);
      update();
      if (finished) return;
      render();
      sound.play(round.hits.at(-1) ? "type" : "error");
    }
    input.addEventListener("compositionstart", () => {
      if (!round || finished) return;
      composing = true;
      round.start();
      update();
      hint();
    });
    input.addEventListener("compositionend", () => {
      const active = round;
      queueMicrotask(() => {
        if (round !== active || finished || !round) return;
        composing = false;
        commit();
        hint();
      });
    });
    for (const name of ["paste", "drop", "cut"]) input.addEventListener(name, e => e.preventDefault());
    input.addEventListener("beforeinput", e => {
      if (e.inputType === "deleteContentBackward" && !composing) {
        e.preventDefault();
        erase();
      } else if (/Paste|Drop|Yank|Replacement|history/i.test(e.inputType)) e.preventDefault();
    });
    input.addEventListener("input", e => {
      if (/Paste|Drop|Yank|Replacement|history/i.test(e.inputType)) input.value = "";
      else if (!e.isComposing) commit();
    });
    function erase() {
      if (!round || finished || !cursor) return;
      round.erase();
      update();
      if (!finished) { render(); sound.play("type"); }
    }
    input.addEventListener("keydown", e => {
      if (composing || e.isComposing || e.keyCode === 229) return;
      if (e.key === "Backspace") { e.preventDefault(); erase(); }
      else if (e.repeat || (e.key === "Enter" && !codeMode())) e.preventDefault();
    });
    document.addEventListener("keydown", e => {
      if (host.hidden || e.isComposing || composing || e.keyCode === 229 || document.querySelector("dialog[open]")) return;
      if (finished && latest && e.code === "KeyR" && !e.ctrlKey && !e.metaKey && !e.altKey && e.target.tagName !== "SELECT") {
        e.preventDefault();
        if (!e.repeat) reset(latest);
      } else if (e.key === "Escape" || (e.key === "Enter" && e.ctrlKey)) {
        e.preventDefault();
        if (!e.repeat) e.key === "Escape" ? onExit() : reset();
      } else if (finished && (e.key === "Enter" || e.key === " ") && e.repeat) e.preventDefault();
    });
    document.addEventListener("click", e => {
      if (!host.hidden && !finished && !e.target.closest("button,select,textarea,dialog,.topbar")) input.focus({preventScroll:true});
    });
    return {
      options:() => ({scope, duration}),
      personal,
      enter(restore, request, fromHistory) {
        get("home").firstChild.textContent = fromHistory ? "返回记录 " : "返回大厅 ";
        if (request) {
          scope = request.scope;
          duration = request.duration;
          if (codeMode()) get("lang").value = scope;
          write("speed.options", {scope, duration});
          reset(request.replay);
        } else if (!restore || !round) reset();
        else if (finished) get("again").focus();
        else { input.focus(); locate(); }
      },
      leave(keep) {
        stop();
        if (!keep || host.classList.contains("timing")) round = null;
        host.classList.remove("timing");
      }
    };
  }
  window.TypeSpeedView = {create};
})();
