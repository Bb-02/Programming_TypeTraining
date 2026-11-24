(() => {
  "use strict";

  const $ = id => document.getElementById(id);
  const { languages, units, getLesson, reviewId, keywords, foundationIds, minAccuracy, requiredRounds, qualifies, learningProgress } = window.TypeCatalog;
  const allLessons = units.flatMap(unit => unit.lessons);
  const wordsByLanguage = new Map(languages.map(({id}) =>
    [id, new Set(keywords(id).map(word => word.title))]
  ));
  const pageNames = { dashboard: "学习首页", practice: "练习工作台", library: "课程库", history: "训练记录" };
  const paths = {
    home: "m3 10 9-7 9 7v10H3z M9 20v-7h6v7",
    terminal: "M4 4h16v16H4z M7 9l3 3-3 3m6 0h4",
    panel: "M3 4h18v16H3z M9 4v16",
    library: "M3 5h4v15H3z M9 5h4v15H9z M15 6l3-1 4 14-3 1z",
    bars: "M3 20h18 M5 16v-4m6 4V5m6 11V9",
    graduation: "m2 9 10-5 10 5-10 5z M6 12v5q6 5 12 0v-5 M21 10v6",
    help: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M9 9a3 3 0 0 1 6 0c0 3-3 2-3 5 M12 17h.01",
    code: "m7 7-5 5 5 5m10-10 5 5-5 5m-4-14-2 18",
    "chevron-down": "m6 9 6 6 6-6", forward: "M4 12h15m-6-6 6 6-6 6",
    palette: "M12 3a9 9 0 1 0 0 18h1a2 2 0 0 0 1.5-3.2 1.7 1.7 0 0 1 1.3-2.8H18a3 3 0 0 0 3-3 9 9 0 0 0-9-9z M7.5 10h.1m3.2-3.6h.1m4.4.7h.1m2.5 3.1h.1",
    gauge: "M3 18a10 10 0 1 1 18 0z M12 14l4-6 M5.5 12l1.5.5m.5-6 1 1.5m4-3v2m5.5 5.5 1.5-.5",
    crosshair: "M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0 M12 2v4m0 12v4M2 12h4m12 0h4 M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
    braces: "M8 3H6q-2 0-2 2v4q0 3-2 3 2 0 2 3v4q0 2 2 2h2 M16 3h2q2 0 2 2v4q0 3 2 3-2 0-2 3v4q0 2-2 2h-2",
    timer: "M20 14a8 8 0 1 1-16 0 8 8 0 0 1 16 0 M9 2h6m-3 0v4m6 2 2-2m-8 4v4l2 1",
    sliders: "M3 7h4m4 0h10M3 17h10m4 0h4 M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
    "code-file": "M5 2h9l5 5v15H5z M14 2v6h5 M10 11l-3 3 3 3m4-6 3 3-3 3",
    pause: "M8 5v14m8-14v14", play: "m7 4 13 8-13 8z",
    restart: "M3 10a9 9 0 1 1 1.8 8 M3 4v6h6",
    expand: "M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5",
    book: "M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1z M12 6v14",
    keyboard: "M2 5h20v14H2z M5 9h.5m3-.01H9m3-.01h.5m3-.01h.5m3-.01h.1 M5 12h.5m3 0H9m3 0h.5m3 0h.5m3 0h.1 M8 15h8",
    bulb: "M8 15a7 7 0 1 1 8 0c-1 1-1.5 2-1.5 3h-5c0-1-.5-2-1.5-3z M10 21h4",
    search: "M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0 M15 15l6 6",
    menu: "M3 6h18M3 12h18M3 18h18", x: "m5 5 14 14M19 5 5 19",
    branch: "M6 7v10 M8 14c6 0 10-1 10-7 M8 5a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M8 19a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M20 5a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
    sort: "M4 5h15M4 10h11M4 15h7m7-5v11m-4-4 4 4 4-4",
    layers: "m2 8 10-5 10 5-10 5z M2 12l10 5 10-5 M2 16l10 5 10-5",
    language: "M2 5h12M8 2v3m-5 4c1.5 4 4 6 8 8m1-11c-1 5-4 9-10 12m11 3 4-11 5 11m-7-4h5",
    check: "m4 12 5 5L20 6"
  };
  const unitIcons = ["keyboard", "braces", "branch", "sort", "layers", "language", "code-file", "terminal"];
  const escape = value => String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
  const icon = name => '<i data-icon="' + name + '" aria-hidden="true"></i>';
  function drawIcons(parent = document) {
    parent.querySelectorAll("i[data-icon]:empty").forEach(el => {
      el.setAttribute("aria-hidden", "true");
      el.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="' + paths[el.dataset.icon] + '"/></svg>';
    });
  }
  let toastTimer;
  function notice(message) {
    $("notice").textContent = message;
    $("notice").hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { $("notice").hidden = true; }, 3800);
  }
  function read(key, fallback) {
    try { return JSON.parse(localStorage.getItem("typecraft." + key)) ?? fallback; }
    catch { return fallback; }
  }
  function write(key, value) {
    try { localStorage.setItem("typecraft." + key, JSON.stringify(value)); }
    catch { notice("本地存储不可用，本次记录仅在当前窗口保留。"); }
  }

  const themeControl = $("editor-theme");
  const availableThemes = new Set(Array.from(themeControl.options, option => option.value));
  function applyTheme(preference) {
    const theme = availableThemes.has(preference) ? preference : "vscode";
    $("practice-editor").dataset.theme = theme;
    themeControl.value = theme;
  }
  applyTheme(read("editorTheme", "vscode"));
  themeControl.addEventListener("change", () => {
    applyTheme(themeControl.value);
    write("editorTheme", themeControl.value);
  });

  const prefs = read("selection", {});
  let language = languages.some(lang => lang.id === prefs?.language) ? prefs.language : "cpp";
  const homeLanguage = read("homeLanguage", language);
  let browseLanguage = languages.some(item => item.id === homeLanguage) ? homeLanguage : language;
  let lessonId = getLesson(language, prefs?.lessonId) ? prefs.lessonId : TypeDashboard.guidedPath[0].id;
  let route = "guided";
  let round = 1;
  let lesson;
  let page = "dashboard";
  let collection = "path";
  const recordsPrefix = "typecraft.record.";
  const history = [];
  function validRecord(record) {
    return record && getLesson(record.language, record.lessonId) && typeof record.finishedAt === "string" &&
      ["wpm","accuracy","elapsedMs","errors","backspaces"].every(key => Number.isFinite(record[key]) && record[key] >= 0);
  }
  function readRecords() {
    try {
      const seen = new Set(history.map(item => item.id));
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (!key?.startsWith(recordsPrefix) || seen.has(key)) continue;
        try {
          const record = JSON.parse(localStorage.getItem(key));
          if (validRecord(record)) history.push({ ...record, id: key });
        } catch { /* A damaged entry should not hide other lessons. */ }
      }
    } catch { /* Keep this session available if browser storage is disabled. */ }
  }
  readRecords();
  let state, composing = false, displayedStep = -1;
  let compositionText = "", draftTimer = null;
  let carryEnglish = false;
  let pendingEnglish = read("returnEnglish", false) === true;
  const duration = ms => {
    const seconds = Math.floor(Math.max(0, ms) / 1000);
    return String(Math.floor(seconds / 60)).padStart(2, "0") + ":" + String(seconds % 60).padStart(2, "0");
  };
  const finished = (id, lang) => history.some(item => item.lessonId === id && item.language === lang);
  const langLabel = lang => languages.find(entry => entry.id === lang)?.label || lang;
  const engine = TypeEngine.create({
    onChange: showState,
    onComplete: complete,
    correctionMode: read("correctionMode", "backspace")
  });
  const field = $("typing");
  const editorView = TypeEditorView.create({ code: $("code"), scroll: $("editor-scroll"), field, highlight });
  TypeKeyboard.mount($("keyboard"), { input: field });
  engine.bind(field);
  function showHands(visible) {
    TypeKeyboard.setHandsVisible(visible);
    $("toggle-hands").setAttribute("aria-pressed", String(visible));
  }
  showHands(read("keyboardHands", true) !== false);
  $("toggle-hands").onclick = () => {
    const visible = $("toggle-hands").getAttribute("aria-pressed") !== "true";
    showHands(visible);
    write("keyboardHands", visible);
  };
  function changePolicy(value) {
    completion.setPolicy(value);
    write("afterLesson", $("after-lesson").value);
  }
  const completion = TypeCompletion.create({ onPolicyChange:changePolicy });
  completion.setPolicy(read("afterLesson", "ask"));
  $("after-lesson").onchange = () => changePolicy($("after-lesson").value);
  const dashboard = TypeDashboard.create({
    host: $("dashboard"),
    onLanguage(lang) {
      browseLanguage = lang;
      write("homeLanguage", lang);
      $("language").value = lang;
      renderDashboard();
      updateSidebar();
    },
    onStart(id, lang, mode) {
      const draft = mode === "resume" ? resumeFor(lang) : null;
      openLesson(id, lang, mode === "guided" ? "guided" : draft?.route, draft?.round);
      focusEditor();
    },
    onBrowse({language: selected, unit, collection: group, query}) {
      browseLanguage = selected;
      collection = group === "keywords" ? "keywords" : "path";
      $("unit-filter").value = unit || "";
      $("search").value = query || "";
      navigate("library");
      const match = $("course-list").querySelector("[data-lesson]:not(.resume-lesson)");
      (match || $("search")).focus({ preventScroll:true });
    }
  });

  const appearance = $("display-options");
  function applyDisplayOptions(prefs) {
    const root = document.documentElement;
    root.dataset.codeSize = prefs?.codeSize === "large" ? "large" : "standard";
    root.dataset.motion = prefs?.motion === "reduced" ? "reduced" : "system";
    for (const input of appearance.querySelectorAll("input")) {
      input.checked = root.dataset[input.name] === input.value;
    }
    if (state && page === "practice") editorView.locate(true);
  }
  applyDisplayOptions(read("display", {}));
  appearance.addEventListener("change", () => {
    const codeSize = appearance.querySelector('input[name="codeSize"]:checked').value;
    const motion = appearance.querySelector('input[name="motion"]:checked').value;
    applyDisplayOptions({ codeSize, motion });
    write("display", { codeSize, motion });
  });
  appearance.addEventListener("keydown", e => {
    if (e.key === "Escape" && appearance.open) {
      appearance.open = false;
      appearance.querySelector("summary").focus();
      e.preventDefault();
    }
  });
  document.addEventListener("pointerdown", e => {
    if (appearance.open && !appearance.contains(e.target)) appearance.open = false;
  });
  appearance.addEventListener("focusout", e => {
    if (e.relatedTarget && !appearance.contains(e.relatedTarget)) appearance.open = false;
  });

  function highlight(line, index) {
    const classes = Array(line.length).fill("");
    if (lesson.kind === "keys" && !(lesson.id.startsWith("kw-") && index >= 2)) return classes;
    const commentPattern = language === "python" ? "(#.*)" : "(//.*)";
    const otherTokens = /("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|\b([a-zA-Z_]\w*)\b|(\b\d+(?:\.\d+)?\b)|([<>=+&|!:%*\/-]+)/;
    const regex = new RegExp([commentPattern, otherTokens.source].join("|"), "g");
    for (const match of line.matchAll(regex)) {
      const [token, comment, string, word, number] = match;
      let type = "";
      if (comment) type = "comment";
      else if (string) type = "string";
      else if (number) type = "number";
      else if (!word) type = "op";
      else if (wordsByLanguage.get(language).has(word)) type = "key";
      else if (/^(std|String|string|int|float|bool|boolean|char|double|long|vector|List|System|Integer|size_t)$/.test(word)) type = "type";
      else if (/^\s*\(/.test(line.slice(match.index + token.length)) || /^(cout|cin|out)$/.test(word)) type = "fn";
      if (type) classes.fill("tok-" + type, match.index, match.index + token.length);
    }
    return classes;
  }
  const visibleKeys = { " ": "␣", "\t": "⇥", "\n": "↵", "\b": "⌫" };
  const spokenKeys = { " ": "空格", "\t": "Tab", "\n": "Enter" };
  function nextCharacter(s) {
    return s.index < s.text.length ? String.fromCodePoint(s.text.codePointAt(s.index)) : "";
  }
  function inputLanguage(s) {
    const isChinese = char => Boolean(char) && char.charCodeAt(0) > 127;
    const at = nextCharacter(s);
    if (isChinese(at)) return "zh";
    if (s.wrong && /[^\x00-\x7f]/.test(s.wrong)) return "en";
    let before = s.index - 1;
    while (before >= 0 && /\s/.test(s.text[before])) before--;
    if (!(before < 0 ? carryEnglish : isChinese(s.text[before]))) return "";
    let ahead = s.index;
    while (ahead < s.text.length && /\s/.test(s.text[ahead])) ahead++;
    // Spaces inside an otherwise Chinese phrase do not imply a mode change.
    return isChinese(s.text[ahead]) ? "" : "en";
  }
  function needsBackspace(s) {
    return Boolean(s.wrong) && (s.correctionMode === "backspace" || s.index === s.text.length);
  }
  function textIfChanged(element, value) {
    const text = String(value);
    if (element.textContent !== text) element.textContent = text;
  }
  function showTeachingNote(note) {
    const fragment = document.createDocumentFragment();
    // Keep identifiers, key names and operators recognizable next to Chinese prose.
    const codeTerms = /[A-Za-z_][A-Za-z0-9_]*(?:(?:::|\.)[A-Za-z_][A-Za-z0-9_]*)*(?:\+\+|\[\]|\(\))?|\d+(?:\.\d+)?|=>|->|<<|>>|[+*/%=<>!&|-]=|\+\+|--|&&|\|\||[+*=<>]/g;
    let end = 0;
    for (const match of note.matchAll(codeTerms)) {
      fragment.append(note.slice(end, match.index));
      const code = document.createElement("code");
      code.textContent = match[0];
      fragment.append(code);
      end = match.index + match[0].length;
    }
    fragment.append(note.slice(end));
    $("step-body").replaceChildren(fragment);
  }
  function followKey(s) {
    const erase = needsBackspace(s);
    const char = erase ? "\b" : nextCharacter(s);
    TypeKeyboard.update(char, { composing });
    const { key, hand, finger, shift } = TypeKeyboard.describe(char);
    const ime = key === "中文输入法";
    const other = hand === "左手" ? "右" : "左";
    const mode = inputLanguage(s);
    textIfChanged($("key-prompt"), mode === "en" ? "切回英文半角" : composing ? "正在组词" : erase ? "先退格" : s.wrong ? "原位重试" : ime ? "切到中文输入法" : char ? "下一键" : "完成");
    textIfChanged($("next-key"), visibleKeys[char] || (ime || shift ? char : key) || "✓");
    textIfChanged($("next-finger"), ime ? "中文输入法 · 确认候选词" : char ? hand + " · " + finger + (shift ? " ＋ " + other + " Shift" : "") : "本课已完成");

    const expected = nextCharacter(s);
    // Keep the target at one fixed horizontal anchor above the keys. These
    // bounded slices keep the strip cheap even for long lines and UTF-16 text.
    const before = [...s.text.slice(Math.max(0, s.index - 24), s.index).split("\n").at(-1)].slice(-10).join("");
    const rest = s.text.slice(s.index + expected.length, s.index + expected.length + 72).split("\n")[0];
    textIfChanged($("read-before"), before.replace(/\t/g, "⇥"));
    textIfChanged($("read-current"), ({ " ":"·", "\t":"⇥", "\n":"↵" })[expected] || expected || "✓");
    textIfChanged($("read-after"), expected === "\n" ? "" : [...rest].slice(0, 32).join("").replace(/\t/g, "⇥"));
    $("reading-strip").classList.toggle("has-error", Boolean(s.wrong));
  }
  function inputHint(s) {
    const mode = inputLanguage(s);
    if (s.status === "paused") return mode === "en" ? "已暂停，继续前切回英文半角" : "已暂停，点击代码继续";
    if (s.status === "complete") return "本课已完成";
    if (mode === "en") {
      if (composing) return "此处使用英文半角，取消组词后切回英文";
      if (needsBackspace(s)) return "切回英文半角，按 Backspace 删除误输";
      const next = nextCharacter(s);
      return "切回英文半角，再输入「" + (spokenKeys[next] || next) + "」";
    }
    if (composing) return "正在组词，确认候选词后计入进度";
    const target = nextCharacter(s);
    if (needsBackspace(s)) return target ? "按 Backspace 删除错字，再输入「" + (spokenKeys[target] || target) + "」" : "按 Backspace 删除多出的字符";
    if (s.wrong) return "重新输入「" + (spokenKeys[target] || target) + "」即可继续";
    if (s.status === "ready" && document.activeElement !== field) return "点击代码，从光标处开始跟打";
    if (target === "\n") return "按 Enter 换行，继续下一行";
    if (target === "\t") return "按 Tab 输入制表符";
    if (target === " ") {
      const lineStart = s.text.lastIndexOf("\n", s.index - 1) + 1;
      if (/^[ \t]*$/.test(s.text.slice(lineStart, s.index))) {
        const spaces = s.text.slice(s.index).match(/^ +/)[0].length;
        return "缩进还需 " + spaces + " 格，可按空格或 Tab";
      }
      return "按空格键输入光标处的空格";
    }
    if (/[^\x00-\x7f]/.test(target)) return "切到中文输入法，选词后继续";
    if (s.status === "ready") return "从「" + target + "」开始，照着虚字输入";
    return "正在跟打";
  }
  function showState(s) {
    const previous = state;
    state = s;
    if (!lesson) return;
    if (s.attempts && s.status !== "complete" && !draftTimer &&
        (!previous || previous.attempts !== s.attempts || previous.backspaces !== s.backspaces || previous.status !== s.status)) {
      draftTimer = setTimeout(saveDraft, 650);
    }
    textIfChanged($("wpm"), s.wpm);
    textIfChanged($("accuracy"), s.accuracy);
    textIfChanged($("progress"), s.characters);
    textIfChanged($("elapsed"), duration(s.elapsedMs));
    const paused = s.status === "paused";
    const pauseLabel = paused ? "继续练习" : "暂停练习";
    const pauseIcon = paused ? "play" : "pause";
    if ($("pause").firstElementChild?.dataset.icon !== pauseIcon) {
      $("pause").innerHTML = icon(pauseIcon);
      drawIcons($("pause"));
    }
    $("pause").setAttribute("aria-label", pauseLabel);
    $("pause").title = pauseLabel;
    $("pause").disabled = s.status === "complete";
    $("editor-footer").classList.toggle("error", Boolean(s.wrong));
    textIfChanged($("input-hint"), inputHint(s));
    const mode = inputLanguage(s);
    textIfChanged($("ime-badge").firstElementChild, mode === "en" ? "切回英文半角" : mode === "zh" ? "切到中文输入法" : "");
    $("ime-badge").dataset.mode = mode;
    $("reading-strip").dataset.language = mode;
    if (s.characters > 0 && pendingEnglish && mode !== "en" && !composing && /[!-~]/.test(s.text.charAt(s.index - 1))) {
      pendingEnglish = false;
      write("returnEnglish", false);
    }
    editorView.render(s, { composing, compositionText });
    if (previous && previous.index === s.index && previous.wrong === s.wrong &&
        previous.correctionMode === s.correctionMode && previous.status === s.status) return;

    const lines = s.text.slice(0, s.index).split("\n");
    const line = lines.length;
    textIfChanged($("position"), "行 " + line + "，列 " + ([...lines.at(-1)].length + 1));
    const stepIndex = Math.max(0, lesson.steps.findIndex(step => line >= step.from && line <= step.to));
    if (stepIndex !== displayedStep || s.status === "complete") {
      const step = lesson.steps[stepIndex];
      $("step-label").textContent = "步骤 " + (stepIndex + 1) + " / " + lesson.steps.length;
      $("lesson-title").textContent = step.title;
      $("lesson-no").textContent = "第 " + step.from + (step.to === step.from ? "" : "–" + step.to) + " 行";
      showTeachingNote(step.body);
      Array.from($("guide-steps").children).forEach((segment, i) => {
        segment.classList.toggle("done", i < stepIndex || s.status === "complete");
        segment.classList.toggle("current", i === stepIndex && s.status !== "complete");
      });
      displayedStep = stepIndex;
    }
    followKey(s);
    field.setAttribute("aria-description", "第 " + line + " 行，" + $("next-finger").textContent + "，目标 " + $("next-key").textContent);
  }
  const draftKey = (id, lang, variant = 1) => "draft." + lang + "." + id + (variant === 2 ? "@2" : "");
  function saveDraft() {
    clearTimeout(draftTimer);
    draftTimer = null;
    if (!lesson || !state?.attempts || state.status === "complete") return;
    write(draftKey(lessonId, language, round), { ...engine.snapshot(), savedAt:Date.now(), route, round, carryEnglish });
  }
  function clearDraft(id, lang, variant) {
    try { localStorage.removeItem("typecraft." + draftKey(id, lang, variant)); } catch { /* No persistent storage. */ }
  }
  function resolveRoute(value, id) {
    if (value === "guided" || value === "unit" || value === "keywords") return value;
    return id.startsWith("kw-") ? "keywords" : "unit";
  }
  function roundFor(id, lang, mode, requested) {
    if (!foundationIds.has(id)) return 1;
    if (requested === 1 || requested === 2) return requested;
    return mode === "guided" && learningProgress(history,lang).rounds[id] === 1 ? 2 : 1;
  }
  function loadLesson(id, lang, restart = false, requestedRoute = null, requestedRound = null) {
    const variant = roundFor(id, lang, requestedRoute, requestedRound);
    const next = getLesson(lang, id, variant);
    if (!next) return;
    saveDraft();
    round = variant;
    lessonId = id;
    language = lang;
    lesson = next;
    composing = false;
    compositionText = "";
    displayedStep = -1;
    state = null;
    $("language").value = lang;
    $("filename").textContent = next.filename;
    $("guide-steps").replaceChildren(...next.steps.map(() => document.createElement("span")));
    $("progress-total").textContent = "/ " + [...next.code].length;
    editorView.load(next);
    if (restart) clearDraft(id, lang, round);
    const draft = read(draftKey(id, lang, round), null);
    route = resolveRoute(requestedRoute || draft?.route, id);
    carryEnglish = draft?.carryEnglish === true || pendingEnglish;
    if (draft) engine.restore(next.code, draft);
    else engine.start(next.code);
    $("correction-mode").value = state.correctionMode;
    write("selection", { language, lessonId, route, round });
    updateSidebar();
  }
  function focusEditor(force = true) {
    if (page !== "practice") return;
    if (force || matchMedia("(pointer:fine)").matches) {
      if (document.activeElement !== field) completion.guardHeldKeys();
      if (force && state.status === "paused") engine.resume();
      field.focus({ preventScroll: true });
    }
    editorView.locate(true);
  }
  function navMenu(open, restoreFocus = false) {
    const sidebar = $("sidebar");
    const compact = $("menu").offsetWidth > 0;
    open = open && compact;
    document.body.classList.toggle("nav-open", open);
    $("scrim").hidden = !open;
    $("scrim").tabIndex = -1;
    document.querySelector(".shell").inert = open;
    sidebar.inert = compact && !open;
    $("menu").setAttribute("aria-expanded", String(open));
    $("menu").setAttribute("aria-controls", "sidebar");
    if (open) {
      sidebar.setAttribute("role", "dialog");
      sidebar.setAttribute("aria-modal", "true");
      sidebar.setAttribute("aria-label", "课程导航");
      (sidebar.querySelector('[aria-current="page"]') || $("close-menu")).focus();
    } else {
      sidebar.removeAttribute("aria-modal");
      sidebar.removeAttribute("role");
      sidebar.removeAttribute("aria-label");
      if (restoreFocus && compact) $("menu").focus({ preventScroll:true });
    }
  }
  function updateSidebar() {
    const selected = page === "practice" ? language : browseLanguage;
    const count = learningProgress(history, selected).completed.size;
    $("side-count").textContent = count + " / " + allLessons.length;
    $("side-fill").style.width = (100 * count / allLessons.length) + "%";
    $("side-caption").textContent = langLabel(selected) + " · 已完成 " + count + " 课";
    document.querySelectorAll("[data-unit]").forEach(button => {
      button.classList.toggle("selected", page === "library" && collection === "path" && $("unit-filter").value === button.dataset.unit);
    });
  }
  function resumeFor(lang) {
    if (lang === language && state.attempts && state.status !== "complete") return { id:lessonId, index:state.index, round, route };
    const prefix = "typecraft.draft." + lang + ".";
    let latest = null;
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (!key?.startsWith(prefix)) continue;
        const suffix = key.slice(prefix.length);
        const variant = suffix.endsWith("@2") ? 2 : 1;
        const id = variant === 2 ? suffix.slice(0, -2) : suffix;
        const course = getLesson(lang, id, variant);
        const saved = read(draftKey(id, lang, variant), null);
        if (!course || !TypeEngine.validCheckpoint(course.code, saved)) continue;
        const stamp = Number.isFinite(saved.savedAt) ? saved.savedAt : 0;
        if (!latest || stamp > latest.stamp) latest = { id, index:saved.index, stamp, round:variant, route:saved.route };
      }
    } catch { /* The current session remains usable without persistent storage. */ }
    return latest;
  }
  function renderDashboard() {
    dashboard.render({ language:browseLanguage, ...learningProgress(history, browseLanguage), draft:resumeFor(browseLanguage) });
  }
  function navigate(next) {
    if (next !== "practice" && state.status === "running") engine.pause("blur");
    if (next !== "practice") setWide(false);
    if (page === "practice") browseLanguage = language;
    page = next;
    $("language").value = page === "practice" ? language : browseLanguage;
    $("language").closest(".head-actions").hidden = page === "dashboard";
    for (const name of Object.keys(pageNames)) $(name).hidden = name !== page;
    $("crumb").textContent = pageNames[page];
    $("page-title").textContent = page === "practice" ? lesson.title : pageNames[page];
    if (page === "practice") {
      const unit = units.find(unit => unit.lessons.some(item => item.id === lessonId));
      const path = unit ? unit.title + " · 第 " + (unit.lessons.findIndex(item => item.id === lessonId) + 1) + " / " + unit.lessons.length + " 课" :
        (lessonId.startsWith("review~") ? "易错片段复练" : langLabel(language) + " · 关键字专练");
      const position = TypeDashboard.guidedPath.findIndex(item => item.id === lessonId);
      $("page-sub").textContent = route === "guided" && position >= 0 ?
        "跟课练习 · 第 " + (position + 1) + " / " + TypeDashboard.guidedPath.length + " 课 · " + unit.title +
        (foundationIds.has(lessonId) ? " · 第 " + round + " / " + requiredRounds + " 轮" : "") : path;
    } else if (page === "dashboard") {
      $("page-sub").textContent = "选择编程语言，沿学习路线开始，或直接进入想练的章节。";
    } else {
      $("page-sub").textContent = page === "library" ? units.length + " 个单元 · " + allLessons.length + " 门路径课程，另可逐词练习当前语言的关键字。" : "回看每次练习的速度、准确率和易错字符。";
    }
    $("choose").hidden = page !== "practice";
    document.querySelectorAll("[data-page]").forEach(button => {
      if (button.dataset.page === page) button.setAttribute("aria-current", "page");
      else button.removeAttribute("aria-current");
    });
    if (page === "library") renderLibrary();
    if (page === "history") renderHistory();
    if (page === "dashboard") renderDashboard();
    updateSidebar();
    const fromDrawer = document.body.classList.contains("nav-open");
    navMenu(false);
    window.scrollTo(0, 0);
    if (page === "practice") focusEditor(false);
    if (page === "dashboard") dashboard.focusPrimary();
    else if (fromDrawer && document.activeElement !== field) {
      $("page-title").tabIndex = -1;
      $("page-title").focus({ preventScroll:true });
    }
  }
  function resumeLessonRow() {
    if (browseLanguage !== language || !state.attempts || state.status === "complete") return "";
    const lineNumber = state.text.slice(0, state.index).split("\n").length;
    const excerpt = state.text.split("\n")[lineNumber - 1].trim() || "↵";
    return '<button class="resume-lesson" data-lesson="' + escape(lessonId) + '"><span class="resume-icon">' + icon("play") +
      '</span><span class="resume-name"><small>继续上次练习</small><strong>' + escape(lesson.title) +
      '</strong></span><code>' + escape(excerpt) + '</code><span class="resume-position">第 ' + lineNumber +
      ' 行 ' + icon("forward") + '</span></button>';
  }
  function renderLibrary() {
    const query = $("search").value.trim().toLowerCase();
    const filter = $("unit-filter").value;
    const wordList = keywords(browseLanguage);
    $("path-tab").setAttribute("aria-pressed", String(collection === "path"));
    $("keywords-tab").setAttribute("aria-pressed", String(collection === "keywords"));
    $("path-tab").querySelector("span").textContent = allLessons.length;
    $("keywords-tab").querySelector("span").textContent = wordList.length;
    $("unit-filter").parentElement.hidden = collection !== "path";
    $("search").placeholder = collection === "path" ? "搜索课程或知识点" : "搜索关键字或用法，如 return";
    if (collection === "keywords") {
      const matches = wordList.filter(item => [item.title, item.description, item.category].join(" ").toLowerCase().includes(query));
      const done = wordList.filter(item => finished(item.id, browseLanguage)).length;
      const html = matches.map(item => '<button class="word-card" data-lesson="' + escape(item.id) + '"><span><b>' +
        escape(item.title) + '</b>' + (finished(item.id,browseLanguage) ? icon("check") : "") + '</span><small>' +
        escape(item.category || "关键字") + '</small></button>').join("");
      $("course-list").innerHTML = (!query && lessonId.startsWith("kw-") ? resumeLessonRow() : "") +
        '<div class="word-count">' + langLabel(browseLanguage) + ' · ' + matches.length + ' 个词条 · 已完成 ' + done + ' 个</div>' +
        (html ? '<div class="word-grid">' + html + '</div>' : '<div class="empty"><h2>没有匹配的词条</h2><p>可以搜索拼写、中文含义或切换编程语言。</p></div>');
      drawIcons($("course-list"));
      updateSidebar();
      return;
    }
    const mastery = learningProgress(history, browseLanguage);
    let html = "";
    for (const [index, unit] of units.entries()) {
      if (filter && unit.id !== filter) continue;
      const cards = unit.lessons.flatMap(item => {
        const full = getLesson(browseLanguage, item.id);
        if (![unit.title,item.title,full.description,full.code,item.id].join(" ").toLowerCase().includes(query)) return [];
        const number = allLessons.findIndex(other => other.id === item.id) + 1;
        const current = item.id === lessonId && language === browseLanguage;
        const done = mastery.completed.has(item.id);
        const partial = mastery.rounds[item.id] === 1;
        const status = done ? "已完成" : partial ? "达标 1 / 2 轮" : current ? "当前课程" : "";
        return '<button class="unit-card" data-lesson="' + item.id + '"' + (current ? ' aria-current="true"' : '') + '><span class="ordinal">' +
          String(number).padStart(2,"0") + '</span><span class="course-copy"><strong>' + escape(item.title) + '</strong><small>' +
          escape(full.description) + '</small></span>' + (status ? '<span class="course-status">' + (done ? icon("check") : "") + status +
          '</span>' : '<span class="course-arrow">' + icon("forward") + '</span>') + '</button>';
      });
      if (!cards.length) continue;
      html += '<section class="unit-block"><header class="unit-intro"><div class="unit-heading">' + icon(unitIcons[index]) + '<span>' +
        cards.length + ' 课</span></div><h2>' + escape(unit.title) + '</h2><p>' + escape(unit.description) +
        '</p></header><div class="course-grid">' + cards.join("") + '</div></section>';
    }
    $("course-list").innerHTML = (!query && !filter ? resumeLessonRow() : "") +
      (html || '<div class="empty">' + icon("search") + '<h2>没有匹配的课程</h2><p>试试“循环”“字符串”或“冒泡”。</p><button class="secondary" id="clear-search">清除筛选</button></div>');
    drawIcons($("course-list"));
    updateSidebar();
  }
  function setFilter(unit = "") {
    collection = "path";
    $("unit-filter").value = unit;
    $("search").value = "";
    navigate("library");
  }
  let afterDialog = null;
  function dialog(title, html, actions, onClose = null) {
    if ($("dialog").open) $("dialog").close();
    $("dialog-title").textContent = title;
    $("dialog-body").innerHTML = html;
    $("dialog-actions").replaceChildren();
    afterDialog = onClose;
    actions.forEach(({ label, primary, action }) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = primary ? "primary" : "secondary";
      button.textContent = label;
      button.onclick = () => {
        afterDialog = null;
        $("dialog").close();
        if (action) action();
      };
      $("dialog-actions").append(button);
    });
    $("dialog").showModal();
  }
  function replacePractice(action) {
    if (state.attempts && state.status !== "complete") {
      const restore = () => { if (page === "practice") focusEditor(false); };
      dialog("重新练习本课？", "<p>本次练习的输入和计时将清零。</p>", [
        { label:"保留练习", action:restore }, { label:"重新开始", primary:true, action }
      ], restore);
    } else action();
  }
  function openLesson(id, lang = language, requestedRoute = null, requestedRound = null) {
    const variant = !requestedRoute && !requestedRound && id === lessonId && lang === language ?
      round : roundFor(id, lang, requestedRoute, requestedRound);
    if (id === lessonId && lang === language && variant === round && state.status !== "complete") {
      if (requestedRoute) {
        route = resolveRoute(requestedRoute, id);
        write("selection", { language, lessonId, route, round });
      }
    } else {
      loadLesson(id, lang, false, requestedRoute, variant);
    }
    navigate("practice");
    write("homeLanguage", lang);
  }
  function accuracyLabel(record) {
    if (record.accuracy === minAccuracy && !qualifies(record)) {
      return (Math.floor(1000 * record.correct / record.attempts) / 10).toFixed(1) + "%";
    }
    return record.accuracy + "%";
  }
  function reportHtml(record, includeTitle = true) {
    const misses = Object.entries(record.misses || {}).filter(([,count]) => Number.isFinite(count) && count > 0).sort((a,b) => b[1]-a[1]).slice(0,4);
    const readable = char => ({ " ":"空格", "\n":"换行", "\t":"Tab" })[char] || char;
    const replaced = Number.isSafeInteger(record.replacedErrors) && record.replacedErrors > 0
      ? "，原位替换 " + record.replacedErrors + " 个误输字符" : "";
    const scoreSummary = [
      [record.wpm, "WPM"], [accuracyLabel(record), "准确率"], [duration(record.elapsedMs), "用时"]
    ].map(([value, label]) => "<div><b>" + escape(value) + "</b><span>" + label + "</span></div>").join("");
    const feedback = misses.length ? "易错目标键　" + misses.map(([char,count]) => escape(readable(char)) + " × " + count).join("　") :
      record.errors ? "多输入的结尾字符也会计入错误数。" : "这次练习的每个字符都一次打对了。";
    const heading = includeTitle ? '<p><strong>' + escape(getLesson(record.language,record.lessonId)?.title || "") + '</strong> · ' +
      escape(langLabel(record.language)) + '</p>' : "";
    return heading + '<div class="results">' + scoreSummary +
      "</div><p>误输 " + record.errors + " 次，退格 " + record.backspaces + " 次" + replaced + "。</p><p>" + feedback + "</p>";
  }
  function continuationFor(record) {
    const base = lesson.originalId || lessonId;
    const unit = units.find(item => item.lessons.some(course => course.id === base));
    const mastery = learningProgress(history, language);
    const drill = route === "guided" && foundationIds.has(lessonId);
    if (drill && !mastery.completed.has(lessonId)) {
      if (round === 1 && qualifies(record)) {
        return { id:lessonId, variant:2, label:"进入巩固练习", note:"第一轮已达标。接下来换一组材料，练习相同的键。" };
      }
      return { id:lessonId, variant:round, label:"再练本轮", note:"本轮未达标。正确 " + record.correct +
        " / " + record.attempts + " 次，本轮目标为 " + minAccuracy + "%。" };
    }
    const word = base.startsWith("kw-");
    const sequence = word ? keywords(language) : unit?.lessons || [];
    const index = sequence.findIndex(item => item.id === base);
    const next = route === "guided" ? TypeDashboard.nextGuided(base, mastery.completed) : sequence[index + 1];
    const prefix = drill ? "两轮已达标。" : "";
    if (next) return { id:next.id, label:"进入下一课", note:prefix + "下一课 · " + next.title };
    if (route === "guided") return { label:"返回学习首页", note:prefix + "这门语言的跟课路线已完成。" };
    return { unit:unit?.id || "", word, label:"返回课程目录", note:word ? "已练到当前语言的最后一个词条。" : "已练到本章最后一课。" };
  }
  function showCompletion(record) {
    const next = continuationFor(record);
    const remedial = reviewId(record);
    const go = (id, variant) => { openLesson(id, language, route, variant); focusEditor(); };
    completion.show({
      title:lesson.title, scoreHtml:reportHtml(record, false), hasNext:Boolean(next.id),
      note:(pendingEnglish ? "中文已输入完毕，下次写代码前请切回英文半角。" : "") + next.note,
      nextLabel:next.label,
      next:() => {
        if (next.id) { go(next.id, next.variant); return; }
        if (route === "guided") { navigate("dashboard"); return; }
        setFilter(next.unit);
        if (next.word) switchCollection("keywords");
        $("search").focus({ preventScroll:true });
      },
      repeat:() => { loadLesson(lessonId, language, true, route, round); navigate("practice"); focusEditor(); },
      review:remedial ? () => go(remedial) : null,
      home:() => navigate("dashboard")
    });
  }
  let lastResult = null;
  function complete(result) {
    clearDraft(lessonId, language, round);
    const uid = crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + "-" + Math.random().toString(36).slice(2);
    lastResult = { ...result, language, lessonId, round, route, id:recordsPrefix + uid };
    history.push(lastResult);
    write("record." + uid, lastResult);
    pendingEnglish = inputLanguage(state) === "en";
    write("returnEnglish", pendingEnglish);
    updateSidebar();
    showCompletion(lastResult);
  }
  const historyDay = new Intl.DateTimeFormat("zh-CN", { year:"numeric", month:"long", day:"numeric" });
  const historyTime = new Intl.DateTimeFormat("zh-CN", { hour:"2-digit", minute:"2-digit", hour12:false });
  function renderHistory() {
    const language = browseLanguage;
    const items = history.filter(item => item.language === language).sort((a,b) => String(b.finishedAt).localeCompare(String(a.finishedAt)));
    const highest = items.reduce((best,item) => Math.max(best,item.wpm),0);
    const sumTime = items.reduce((sum,item) => sum + item.elapsedMs,0);
    let html = "";
    if (!items.length) {
      html = '<div class="empty history-empty">' + icon("bars") + '<h2>还没有 ' + escape(langLabel(language)) + ' 训练记录</h2><p>完成一课后，回来查看速度和准确率，或重练刚才容易打错的片段。</p><button class="primary" id="first-practice">开始练习</button></div>';
    } else {
      html = '<div class="summary-grid">' + [["完成练习",items.length,"次"],["累计用时",duration(sumTime),""],["最快速度",highest,"WPM"]].map(([name,value,unit]) =>
        '<div class="summary-card"><span>' + name + '</span><b>' + value + ' <small>' + unit + '</small></b></div>').join("") + '</div>';
      let previousDay = "";
      for (const item of items) {
        const date = new Date(item.finishedAt);
        const day = Number.isNaN(date.getTime()) ? "日期未知" : historyDay.format(date);
        if (previousDay !== day) {
          html += '<h2 class="history-head">' + day + '</h2>';
          previousDay = day;
        }
        const time = day === "日期未知" ? "—" : historyTime.format(date);
        html += '<button class="history-row" data-record="' + history.indexOf(item) + '"><time>' + time + '</time><span class="record-name"><b>' +
          escape(getLesson(language,item.lessonId)?.title || item.lessonId) + '</b><small>' + langLabel(language) +
          (foundationIds.has(item.lessonId) ? ' · 第 ' + (item.round === 2 ? 2 : 1) + ' 轮' : '') + ' · ' + duration(item.elapsedMs) +
          '</small></span><span class="record-score">' + item.wpm + ' WPM<small>准确率 ' + accuracyLabel(item) + '</small></span>' + icon("forward") + '</button>';
      }
    }
    $("history-content").innerHTML = html;
    drawIcons($("history-content"));
  }
  $("language").innerHTML = languages.map(lang => '<option value="' + lang.id + '">' + lang.label + '</option>').join("");
  $("unit-filter").innerHTML = '<option value="">全部单元</option>' + units.map(unit => '<option value="' + unit.id + '">' + escape(unit.title) + '</option>').join("");
  $("unit-nav").innerHTML = units.map((unit,i) => '<button class="unit-link" data-unit="' + unit.id + '">' + icon(unitIcons[i]) + escape(unit.title) + '<small>' + unit.lessons.length + ' 课</small></button>').join("");
  document.querySelectorAll("[data-page]").forEach(button => button.onclick = () => {
    if (button.dataset.page === "library") { setFilter(); return; }
    navigate(button.dataset.page);
    if (page === "practice" && state.status === "complete" && lastResult) showCompletion(lastResult);
  });
  $("unit-nav").onclick = e => { const button = e.target.closest("[data-unit]"); if (button) setFilter(button.dataset.unit); };
  $("choose").onclick = () => setFilter();
  function switchCollection(name) {
    collection = name;
    $("search").value = "";
    $("unit-filter").value = "";
    renderLibrary();
  }
  $("path-tab").onclick = () => switchCollection("path");
  $("keywords-tab").onclick = () => switchCollection("keywords");
  $("search").oninput = renderLibrary;
  $("unit-filter").onchange = renderLibrary;
  $("course-list").onclick = e => {
    const button = e.target.closest("[data-lesson]");
    if (button) {
      const resume = button.classList.contains("resume-lesson");
      openLesson(button.dataset.lesson, browseLanguage, resume ? null : collection === "keywords" ? "keywords" : "unit");
      focusEditor();
    }
    else if (e.target.id === "clear-search") setFilter();
  };
  $("history-content").onclick = e => {
    if (e.target.id === "first-practice") {
      openLesson(getLesson(browseLanguage, lessonId) ? lessonId : allLessons[0].id, browseLanguage);
      focusEditor();
      return;
    }
    const button = e.target.closest("[data-record]");
    if (!button) return;
    const record = history[Number(button.dataset.record)];
    const remedial = reviewId(record);
    const actions = [{ label:"完成" },{ label:"重练本课", primary:!remedial, action:() => {
      openLesson(record.lessonId,record.language,record.route || "unit",record.round || 1);
    } }];
    if (remedial) actions.push({ label:"复练易错片段", primary:true, action:() => openLesson(remedial, record.language) });
    dialog("练习详情", reportHtml(record), actions);
  };
  $("language").onchange = () => {
    const next = $("language").value;
    if (page === "practice" && !getLesson(next, lessonId)) {
      navigate("library");
      browseLanguage = next;
      $("language").value = next;
      switchCollection(lessonId.startsWith("kw-") ? "keywords" : "path");
    } else if (page === "practice") openLesson(lessonId, next, route);
    else { browseLanguage = next; navigate(page); }
  };
  $("menu").onclick = () => navMenu(true);
  $("scrim").onclick = $("close-menu").onclick = () => navMenu(false, true);
  $("sidebar").addEventListener("keydown", e => {
    if (!document.body.classList.contains("nav-open")) return;
    if (e.key === "Escape") {
      e.preventDefault();
      navMenu(false, true);
    } else if (e.key === "Tab") {
      const buttons = Array.from($("sidebar").querySelectorAll("button")).filter(button => button.offsetWidth);
      const boundary = e.shiftKey ? buttons[0] : buttons[buttons.length - 1];
      if (document.activeElement === boundary) {
        e.preventDefault();
        (e.shiftKey ? buttons[buttons.length - 1] : buttons[0]).focus();
      }
    }
  });
  $("correction-mode").onchange = () => {
    engine.setCorrectionMode($("correction-mode").value);
    write("correctionMode", state.correctionMode);
  };
  $("editor-scroll").addEventListener("click", () => focusEditor());
  $("pause").addEventListener("mousedown", e => e.preventDefault());
  $("pause").onclick = () => { if (state.status === "paused") focusEditor(); else engine.pause(); };
  function setWide(wide) {
    document.body.classList.toggle("wide", wide);
    $("expand").setAttribute("aria-pressed", String(wide));
    $("expand").title = wide ? "退出专注视图（Esc）" : "进入专注视图";
    $("expand").setAttribute("aria-label", $("expand").title);
  }
  $("expand").onclick = () => {
    setWide(!document.body.classList.contains("wide"));
    focusEditor(false);
  };
  $("restart").onclick = () => replacePractice(() => { loadLesson(lessonId,language,true,route,round); focusEditor(); });
  $("close-dialog").onclick = () => $("dialog").close();
  $("dialog").addEventListener("close", () => {
    if (!$("dialog").open && afterDialog) { const callback = afterDialog; afterDialog = null; callback(); }
  });
  $("help").onclick = () => {
    const restore = () => { if (page === "practice") focusEditor(false); };
    const instructions = [
      "<p><strong>照着虚字跟打。</strong> 光标标出下一个字符。打对后，它会以当前主题的语法颜色显现。光标处的 · 表示空格，↵ 表示回车换行，⇥ 表示 Tab。</p>",
      "<p><strong>选择纠错方式。</strong> 在「退格纠错」中，按 Backspace 删完误输字符，再打原处的虚字。「原位重试」允许直接重按正确的键。两种方式都记录误触次数。</p>",
      "<p><strong>跟随指法和缩进。</strong> 下方键盘与对应手指同时亮起。大写字母和上档符号用另一只手配合 Shift。行首按 Tab 可以输入最多四个待练空格。Shift + Tab 可以移出输入框。</p>",
      "<p><strong>练习中文注释。</strong> 切换系统输入法后，组词内容显示在光标附近，确认候选词才计入进度。</p>",
      "<p><strong>回到英文代码。</strong> 汉字确认后，编辑器和键盘上方会提示切回英文半角。经过空格、缩进和换行，提示会保留到正确输入第一个英文字符或符号。</p>",
      "<p><strong>连着练。</strong> 看键盘上方的原文片段，亮起的手指和键位就在同一处。课末按 Enter 进入下一课，R 重练，F 复练易错片段，Esc 回首页。「练完本课」也可以设置自动下一课或循环，倒计时中按空格即可停留。</p>",
      "<p><strong>查看成绩。</strong> 每 5 个保留在代码中的正确字符折算为 1 个标准词。准确率按全部输入统计。离开输入框会暂停计时。</p>",
      "<p>编辑器顶栏可切换配色。主题偏好和学习进度保存在本机，桌面版与浏览器版各自保存。</p>"
    ].join("");
    dialog("练习说明", instructions, [{ label:"知道了", primary:true, action:restore }], restore);
  };
  function refreshInputHint() {
    if (state) $("input-hint").textContent = inputHint(state);
  }
  field.addEventListener("focus", refreshInputHint);
  field.addEventListener("blur", refreshInputHint);
  field.addEventListener("compositionstart", () => { composing = true; showState(state); followKey(state); });
  field.addEventListener("compositionupdate", e => { compositionText = e.data; showState(state); });
  field.addEventListener("compositionend", () => { composing = false; compositionText = ""; followKey(state); showState(state); });
  field.addEventListener("paste", () => notice("练习需要逐字输入。"));
  field.addEventListener("keydown", e => {
    if (e.key === "Escape" && !e.isComposing && !composing && state.status !== "complete") {
      e.preventDefault();
      if (document.body.classList.contains("wide")) { setWide(false); editorView.locate(true); return; }
      if (state.status === "paused") focusEditor(); else engine.pause();
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && state?.status === "running") engine.pause("blur");
    if (document.hidden) saveDraft();
  });
  window.addEventListener("pagehide", saveDraft);
  window.addEventListener("blur", () => { if (!composing && state?.status === "running") engine.pause("blur"); });
  window.addEventListener("focus", () => {
    if (page === "practice" && document.activeElement === field && state?.pausedBy === "blur" && !document.hidden) engine.resume();
  });
  window.addEventListener("resize", () => {
    if (!document.body.classList.contains("nav-open") || !$("menu").offsetWidth) navMenu(false);
    editorView.locate();
  });
  window.addEventListener("storage", e => {
    if (e.key === "typecraft.afterLesson" || e.key === null) completion.setPolicy(read("afterLesson", "ask"));
    if (e.key === "typecraft.keyboardHands" || e.key === null) showHands(read("keyboardHands", true) !== false);
    if (page === "dashboard" && e.key?.startsWith("typecraft.draft.")) renderDashboard();
    if (e.key === "typecraft.display" || e.key === null) applyDisplayOptions(read("display", {}));
    if (e.key === "typecraft.editorTheme" || e.key === null) applyTheme(read("editorTheme", "vscode"));
    if (e.key === "typecraft.correctionMode" || e.key === null) {
      engine.setCorrectionMode(read("correctionMode", "backspace") === "retry" ? "retry" : "backspace");
      $("correction-mode").value = state.correctionMode;
    }
    if (!e.key?.startsWith(recordsPrefix)) return;
    readRecords();
    updateSidebar();
    if (page === "library") renderLibrary();
    if (page === "history") renderHistory();
    if (page === "dashboard") renderDashboard();
  });
  drawIcons();
  loadLesson(lessonId,language,false,prefs?.route || (prefs?.lessonId ? null : "guided"), prefs?.round);
  navigate("dashboard");
})();
