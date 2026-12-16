(() => {
  "use strict";

  function create({read, write, sound, reactions, onExit, records, notice}) {
    const {labels, seconds, levels, thresholds, levelFor, availableChallenges:challenges} = TypeSpeedTest;
    const get = id => document.getElementById("race-" + id);
    const host = document.getElementById("speed");
    const input = get("input"), text = get("text"), viewport = get("viewport");
    const controlsBar = host.querySelector(".race-controls");
    const prefs = read("speed.options", {});
    let scope = typeof prefs.scope === "string" && Object.hasOwn(labels, prefs.scope) ? prefs.scope : "en";
    let duration = seconds.includes(prefs.duration) ? prefs.duration : 30;
    let normalTime = duration, challenge;
    const kind = get("kind");
    kind.hidden = !TypeSpeedTest.challengesEnabled;
    for (const [id, item] of Object.entries(challenges)) {
      kind.querySelector("optgroup").append(new Option(item.name, id));
    }
    const event = () => challenge || duration;
    let round, timer, composing = false, finished = false, cursor = 0;
    let nodes = [], lastTop = 0;
    let draw, opponent, latest;
    let cancelBurst, lastTick;
    const unit = () => TypeSpeedRecords.unit(scope, challenge);
    const completed = () => records.completed(scope);
    const savedLevel = read("speed.zhLevel", 0);
    let chineseLevel = Number.isInteger(savedLevel) && savedLevel >= 0 &&
      savedLevel <= records.unlockedLevel() ? savedLevel : 0;
    const picker = get("level");
    function renderLevels(unlocked) {
      picker.hidden = scope !== "zh" || !!challenge || !unlocked;
      if (picker.hidden) return;
      // Create only earned choices. A first-time player sees no empty or locked slots.
      if (picker.childElementCount !== unlocked + 1) {
        picker.replaceChildren();
        for (let i = 0; i <= unlocked; i++) {
          const button = document.createElement("button");
          button.textContent = levels[i];
          button.disabled = host.classList.contains("timing");
          button.onclick = () => chooseLevel(i);
          picker.append(button);
        }
      }
      Array.from(picker.children).forEach((button, i) => {
        button.setAttribute("aria-pressed", i === chineseLevel);
      });
    }
    const record = () => records.personal(scope, event(), chineseLevel);
    function personal() {
      const data = record();
      const unlocked = records.unlockedLevel();
      renderLevels(unlocked);
      get("best").textContent = data ? "个人最佳  " + data.best + " " + unit() : "首局完成后记录个人最佳";
      const mode = TypeSpeedReport.mode({scope, duration, challenge, level:chineseLevel}, unlocked);
      document.getElementById("speed-invite").textContent = data
        ? mode + "　个人最佳 " + data.best + " " + unit()
        : challenge || completed() ? mode + "　开始测速" : "选英文或中文，测一测 " + duration + " 秒能打多少字。";
    }
    personal();

    function controls(locked) {
      host.classList.toggle("timing", locked);
      controlsBar.querySelectorAll("button, select").forEach(control => { control.disabled = locked; });
      for (const button of get("modes").children) {
        button.setAttribute("aria-pressed", button.dataset.speed === scope);
      }
      for (const button of get("times").querySelectorAll("button")) {
        button.setAttribute("aria-pressed", Number(button.textContent) === duration);
      }
    }

    // Keep each word and its trailing space together.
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
        node.textContent = char;
        if (char === " ") node.className = "gap";
        group.append(node);
        nodes.push(node);
        if (char === " ") group = null;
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
      const note = scope === "zh" ? "确认候选词后，按空格分词" : "单词之间按空格";
      set("tip", document.activeElement !== input ? "点击文字继续" :
        host.classList.contains("timing") ? (composing ? "正在组词" : note + (challenge === "streak" ? " · 输错即结束" : " · 可退格纠错")) :
        "输入即开始计时 · " + note);
    }
    function update() {
      if (!round || finished) return;
      const s = round.snapshot();
      set("left", challenge === "streak" ? s.count : s.remaining);
      set("wpm", s.score);
      set("rate", s.cpm);
      set("accuracy", s.accuracy);
      if (duration) host.querySelector(".race-track span").style.transform = "scaleX(" + (1 - s.ms / (duration * 1000)) + ")";
      if (s.done) return finish(s);
      if (s.running && s.remaining > 0 && s.remaining <= 3 && s.remaining !== lastTick) {
        lastTick = s.remaining;
        sound.play("tick");
      }
      if (opponent && challenge === "streak") {
        set("pace", "原局 " + opponent.count + " " + unit());
      } else if (opponent) {
        const i = s.counts.length - 1;
        const delta = s.counts[i] - opponent.counts[i];
        set("pace", i < 0 ? "重打原题 · " + opponent.score + " " + unit() :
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
      lastTick = null;
      cancelBurst?.();
      cancelBurst = null;
      reactions.stop();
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
      const first = !old?.best && !records.hasResult();
      const previous = opponent || records.select(scope, event(), draw.level)[0];
      latest = records.save(scope, duration, draw, s, opponent);
      const {color, hint} = TypeSpeedReport.accuracyChange(latest, previous, !!opponent);
      get("accuracy").className = color;
      get("accuracy").parentElement.title = hint;
      personal();
      get("play").hidden = true;
      get("report").hidden = false;
      get("replay").hidden = !latest;
      get("pace").hidden = true;
      const [title, detail] = latest ? TypeSpeedReport.headline(latest, old, opponent, previous) :
        ["本局没有提交文字", "未计入训练记录"];
      get("title").parentElement.classList.toggle("record", !!(latest && old && latest.score > old.best));
      set("title", title);
      const total = completed();
      if (latest && challenge === "streak") {
        const target = round.target[round.hits.length - 1];
        const missed = target === " " ? "这里需要空格" : "这里应输入「" + target + "」";
        set("detail", [missed, detail].filter(Boolean).join(" · "));
      } else set("detail", detail);
      const unlocked = latest && !challenge && scope === "zh" && thresholds.zh.includes(total);
      get("unlock").hidden = !unlocked;
      if (unlocked) {
        const level = levelFor("zh", total);
        const words = TypeRegularWords.zh[level];
        const examples = words.filter(w => w.length > 2).slice(0, 3);
        set("reward", "新词库已解锁 · " + levels[level]);
        set("examples", "中文测速完成 " + total + " 局，新增 " + words.length + " 个词 · " + examples.join("、"));
        get("try").onclick = () => chooseLevel(level);
      }
      get("analysis").innerHTML = latest ? TypeSpeedReport.analysis(latest, previous, old?.last, !!opponent) : "";
      get("again").querySelector("span").textContent = "再来一局";
      get("again").querySelector("kbd").textContent = "Enter";
      get("again").classList.add("primary");
      get("again").focus({preventScroll:true});
      const reward = TypeSpeedRecords.celebration(latest, old, first);
      if (!reward || !reactions.celebrateRecord(reward)) {
        sound.play(unlocked ? "milestone" : challenge === "streak" ? "error" : "complete");
      }
      if (reward === "first" || reward === "confetti") cancelBurst = TypeConfetti.burst();
    }
    function reset(replay = null) {
      stop();
      finished = false;
      host.classList.remove("scored");
      get("accuracy").className = "";
      get("accuracy").parentElement.removeAttribute("title");
      controls(false);
      const total = completed();
      const level = scope === "zh" ? chineseLevel : levelFor("en", total);
      const spec = challenges[challenge];
      const streak = challenge === "streak";
      kind.value = challenge || "";
      duration = spec?.duration ?? normalTime;
      host.classList.toggle("streak", streak);
      get("times").hidden = !!spec;
      get("rule").hidden = !spec;
      set("left-unit", streak ? unit() + "连击" : "秒");
      draw = replay && TypeSpeedTest.restore(replay);
      opponent = draw ? replay : null;
      if (!draw) {
        draw = TypeSpeedTest.source(scope, undefined, level, (challenge ? records.select(scope, challenge).length : total) % 4, challenge);
        if (replay) notice("题库已更新，已换为同模式新题。");
      }
      if (spec) {
        const date = challenge === "daily" ? String(draw.seed).replace(/(\d{4})(\d{2})(\d{2})/, "$1-$2-$3 · ") : "";
        set("rule", date + spec.hint);
      }
      get("unlock").hidden = true;
      personal();
      get("replay").hidden = true;
      get("pace").hidden = !opponent;
      round = TypeSpeedTest.create({scope, duration, draw});
      get("play").hidden = false;
      get("report").hidden = true;
      get("wpm-group").hidden = scope === "zh" || streak;
      get("rate").parentElement.hidden = streak;
      set("unit", scope === "zh" ? "字/分" : "字符/分");
      get("again").querySelector("span").textContent = challenge === "daily" ? "重新开始" : "换一组";
      get("again").querySelector("kbd").textContent = "Ctrl ↵";
      get("again").classList.remove("primary");
      input.value = "";
      host.dataset.content = scope;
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
    function chooseLevel(level) {
      if (scope !== "zh" || level > records.unlockedLevel() || !levels[level]) return;
      chineseLevel = level;
      write("speed.zhLevel", level);
      reset();
    }
    kind.onchange = () => {
      challenge = kind.value || undefined;
      reset();
    };
    function select(value, time) {
      scope = value;
      normalTime = time;
      write("speed.options", {scope, duration:normalTime});
      reset();
    }
    for (const button of get("modes").children) {
      button.onclick = () => select(button.dataset.speed, normalTime);
    }
    for (const button of get("times").querySelectorAll("button")) {
      button.onclick = () => select(scope, Number(button.textContent));
    }
    get("again").onclick = () => reset();
    get("replay").onclick = () => reset(latest);
    get("home").onclick = onExit;
    input.addEventListener("keydown", sound.unlock);
    input.addEventListener("focus", hint);
    input.addEventListener("blur", () => { round?.interrupt(); hint(); });
    function commit(direct = true) {
      if (composing || !round || finished) return;
      const value = input.value;
      input.value = "";
      if (!value) return;
      round.insert(value, direct);
      update();
      if (finished) return;
      render();
      sound.play(round.hits.at(-1) ? "type" : "error");
    }
    input.addEventListener("compositionstart", () => {
      if (!round || finished) return;
      composing = true;
      round.interrupt();
      round.start();
      update();
      hint();
    });
    input.addEventListener("compositionend", () => {
      const active = round;
      queueMicrotask(() => {
        if (round !== active || finished || !round) return;
        composing = false;
        commit(false);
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
      else if (e.repeat || e.key === "Enter") e.preventDefault();
    });
    document.addEventListener("keydown", e => {
      if (host.hidden || e.isComposing || composing || e.keyCode === 229 || document.querySelector("dialog[open]")) return;
      // Leftover typing (especially a word separator) must not click the focused button.
      if (finished && (e.key === " " || (e.key === "Enter" && (e.repeat || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey)))) {
        e.preventDefault();
      } else if (e.key === "Escape" || (!finished && e.key === "Enter" && e.ctrlKey)) {
        e.preventDefault();
        if (!e.repeat) e.key === "Escape" ? onExit() : reset();
      }
    });
    document.addEventListener("click", e => {
      if (!host.hidden && !finished && !e.target.closest("button,select,textarea,dialog,.topbar")) input.focus({preventScroll:true});
    });
    return {
      options:() => ({scope, duration:event()}),
      personal,
      enter(restore, request, fromHistory) {
        get("home").firstChild.textContent = fromHistory ? "返回记录 " : "返回大厅 ";
        if (request) {
          scope = request.scope;
          challenge = Object.hasOwn(challenges, request.duration) ? request.duration : undefined;
          if (seconds.includes(request.duration)) normalTime = request.duration;
          if (!challenge && scope === "zh" && request.level != null && request.level <= records.unlockedLevel()) {
            chineseLevel = request.level;
            write("speed.zhLevel", chineseLevel);
          }
          write("speed.options", {scope, duration:normalTime});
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
