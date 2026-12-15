(() => {
  "use strict";

  function create({read, write, sound, onExit}) {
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
    const key = () => "speed.record." + scope + "." + duration;
    const unit = () => scope === "zh" ? "字/分" : "WPM";
    const mode = () => labels[scope] + " · " + duration + " 秒";
    function record() {
      const data = read(key(), {});
      return [data.best, data.last].every(n => Number.isSafeInteger(n) && n >= 0) ? data : null;
    }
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
      const best = old?.best || 0;
      if (s.attempts) write(key(), {best:Math.max(best, s.score), last:s.score});
      personal();
      get("play").hidden = true;
      get("report").hidden = false;
      set("title", !s.attempts ? "本局没有提交文字" : old && s.score > best ? "刷新个人纪录" : "测速完成");
      const delta = old ? s.score - old.last : 0;
      const comparison = old && s.attempts ? " · 比上次 " + (delta > 0 ? "+" : "") + delta + " " + unit() : "";
      set("detail", mode() + " · 正确 " + s.count + (scope === "zh" ? " 字" : " 字符") +
        " · 误输 " + s.errors + " 次 · 退格 " + s.backspaces + " 次" + comparison);
      const peak = Math.max(1, ...s.samples);
      const points = s.samples.map((v,i) => (800 * i / (duration - 1)) + "," + (86 - 80 * v / peak)).join(" ");
      get("chart").innerHTML = '<polygon fill="currentColor" opacity=".09" points="0,90 ' + points +
        ' 800,90"/><polyline fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" vector-effect="non-scaling-stroke" points="' + points + '"/>';
      set("chart-label", "累计平均速度 · " + unit() + "　最高 " + Math.max(...s.samples));
      set("end", duration + " 秒");
      get("again").querySelector("span").textContent = "再来一局";
      get("again").querySelector("kbd").textContent = "Enter";
      get("again").classList.add("primary");
      get("again").focus({preventScroll:true});
      sound.play("complete");
    }
    function reset() {
      stop();
      finished = false;
      host.classList.remove("scored");
      controls(false);
      personal();
      round = TypeSpeedTest.create({scope, duration});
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
    get("again").onclick = reset;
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
      if (e.key === "Escape" || (e.key === "Enter" && e.ctrlKey)) {
        e.preventDefault();
        if (!e.repeat) e.key === "Escape" ? onExit() : reset();
      } else if (finished && (e.key === "Enter" || e.key === " ") && e.repeat) e.preventDefault();
    });
    document.addEventListener("click", e => {
      if (!host.hidden && !finished && !e.target.closest("button,select,textarea,dialog,.topbar")) input.focus({preventScroll:true});
    });
    return {
      enter(fromSettings) {
        if (!fromSettings || !round) reset();
        else if (finished) get("again").focus();
        else { input.focus(); locate(); }
      },
      leave(toSettings) {
        stop();
        if (!toSettings || host.classList.contains("timing")) round = null;
        host.classList.remove("timing");
      }
    };
  }
  window.TypeSpeedView = {create};
})();
