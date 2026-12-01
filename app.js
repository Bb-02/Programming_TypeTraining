(() => {
  "use strict";

  const $ = id => document.getElementById(id);
  const { languages, reviewId, keywords, foundationIds, minAccuracy, requiredRounds, qualifies } = window.TypeCatalog;
  const activities = window.TypeActivities;
  const { getLesson, isArticle, progress:learningProgress, recordScope } = activities;
  const unitsFor = TypeChapters.forScope;
  const pathFor = scope => unitsFor(scope).flatMap(unit => unit.lessons);
  const languageViews = {
    wordlist:{badge:"词汇连打", region:"词表跟打区", guide:"词表指引", unit:"词"},
    vocabulary:{badge:"场景练习", region:"场景跟打区", guide:"场景指引", unit:"组"},
    passage:{badge:"Typecraft 原创", region:"文章阅读区", guide:"阅读指引", unit:"段"}
  };
  const languageView = entry => languageViews[entry.format] || languageViews.passage;
  const textUnit = entry => languageView(entry).unit;
  function wordIndex(entry, cursor) {
    return TypeArticles.wordStarts(entry).findLastIndex(start => start <= cursor);
  }
  const pageNames = { dashboard:"练习大厅", topic:"章节目录", practice:"跟打练习", library:"课程目录", history:"训练记录" };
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
  const unitIcon = unit => foundationIds.has(unit.lessons[0]?.id) ? "keyboard" :
    ({"program-frames":"terminal", stl:"layers", articles:"book", classics:"book", fiction:"book", wordlists:"language", vocabulary:"language", naming:"code-file", development:"terminal"})[unit.id] || "braces";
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
  const stores = activities.createStores(() => notice("本地存储不可用，本次记录仅在当前窗口保留。"));
  const imported = activities.importKeyboardDrafts(stores, read("keyboardDraftImport", {}));
  if (imported) write("keyboardDraftImport", imported);

  const themeControl = $("editor-theme");
  const editorThemeNames = new Map(Array.from(themeControl.options, option => [option.value, option.textContent]));
  const readingThemeNames = { vscode:"夜读", darcula:"暖灰", monokai:"橄榄", "github-light":"日光" };
  function applyTheme(preference) {
    const theme = editorThemeNames.has(preference) ? preference : "vscode";
    $("practice-editor").dataset.theme = theme;
    themeControl.value = theme;
  }
  applyTheme(read("editorTheme", "vscode"));
  themeControl.addEventListener("change", () => {
    applyTheme(themeControl.value);
    write("editorTheme", themeControl.value);
  });
  function updateWorkspaceToolbar(lesson) {
    const article = lesson.kind === "article";
    const themeLabel = article ? "阅读配色" : "编辑器配色主题";
    themeControl.setAttribute("aria-label", themeLabel);
    themeControl.closest("label").title = themeLabel;
    for (const option of themeControl.options) {
      textIfChanged(option, article ? readingThemeNames[option.value] : editorThemeNames.get(option.value));
    }
    const filename = $("filename");
    filename.textContent = article ? (lesson.attribution || languageView(lesson).badge) : lesson.filename;
    const symbol = filename.previousElementSibling;
    const symbolName = article ? "book" : "code-file";
    if (symbol.dataset.icon !== symbolName) {
      symbol.dataset.icon = symbolName;
      symbol.replaceChildren();
      drawIcons(filename.parentElement);
    }
  }

  const prefs = read("selection", {});
  const priorScope = recordScope({ language:prefs.language, lessonId:prefs.lessonId });
  let language = activities.scopes.includes(priorScope) ? priorScope : "keyboard";
  const lastProgram = read("homeLanguage", prefs.language);
  let programLanguage = activities.programs.includes(lastProgram) ? lastProgram : "cpp";
  const homeMode = read("homeMode", activities.modeFor(language));
  let browseLanguage = activities.scopeFor(homeMode, programLanguage);
  let historyFilter = "all";
  let lessonId = getLesson(language, prefs.lessonId) ? prefs.lessonId : pathFor(language)[0].id;
  let route = "guided";
  let round = 1;
  let lesson;
  let material;
  let showCodeNote = read("showCodeNote", false) === true;
  function updateCodeNote() {
    const isCode = activities.programs.includes(language);
    $("code-note").hidden = !isCode;
    $("code-note").textContent = lesson?.statementDrill ? "跟打提示" : "写法说明";
    $("code-note").setAttribute("aria-expanded", String(showCodeNote));
    $("step-body").hidden = isCode && !showCodeNote;
  }
  $("code-note").onclick = () => {
    showCodeNote = !showCodeNote;
    write("showCodeNote", showCodeNote);
    updateCodeNote();
  };
  let page = "dashboard";
  let chapterId = null;
  let collection = "path";
  let practiceOrigin = null;
  let completedRecord = null;
  const sessionKey = String(Math.random());
  const history = [];
  function validRecord(record) {
    return record && typeof record.lessonId === "string" && getLesson(recordScope(record), record.lessonId) && typeof record.finishedAt === "string" &&
      (record.cpm == null || Number.isFinite(record.cpm) && record.cpm >= 0) &&
      ["wpm","accuracy","elapsedMs","errors","backspaces"].every(key => Number.isFinite(record[key]) && record[key] >= 0);
  }
  function readRecords() {
    const seen = new Set(history.map(item => item.id));
    for (const store of stores.all) {
      for (const record of store.records(seen)) {
        if (validRecord(record)) history.push(record);
      }
    }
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
  const finished = (id, lang) => history.some(item => item.lessonId === id && recordScope(item) === lang);
  const langLabel = scope => activities.labels[scope] || scope;
  const recordFilters = [{id:"all", label:"全部记录"}, ...activities.scopes.map(id => ({id,label:langLabel(id)}))];
  const sound = TypeSound.create(read("soundLevel", "off"));
  const reactions = TypeReactions.create();
  function applyReactionSettings(value) {
    const prefs = reactions.configure(value);
    $("reaction-level").value = prefs.level;
    $("reaction-frequency").value = prefs.frequency;
    $("reaction-lines").value = prefs.lines ? "all" : "short";
  }
  applyReactionSettings(read("reactions", {}));
  $("reaction-settings").addEventListener("change", e => {
    e.stopPropagation();
    const prefs = {level:$("reaction-level").value, frequency:$("reaction-frequency").value,
      lines:$("reaction-lines").value === "all"};
    applyReactionSettings(prefs);
    write("reactions", prefs);
  });
  const engine = TypeEngine.create({
    createTracker:(text, saved) => language === "zh" || !TypeInsights.ordinary({lessonId}) ? null :
      TypeInsights.tracker(text, saved, language !== "keyboard"),
    onChange: showState,
    onComplete: complete,
    onFeedback: sound.play,
    correctionMode: read("correctionMode", "backspace")
  });
  const field = $("typing");
  const editorView = TypeEditorView.create({ code: $("code"), scroll: $("editor-scroll"), field });
  field.addEventListener("pointerdown", sound.unlock, true);
  field.addEventListener("keydown", sound.unlock, true);
  const soundControl = $("sound-level");
  soundControl.value = sound.level;
  soundControl.addEventListener("change", () => {
    sound.setLevel(soundControl.value);
    write("soundLevel", sound.level);
    sound.unlock();
    sound.play("type");
  });
  soundControl.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      event.preventDefault();
      focusEditor();
    }
  });
  TypeKeyboard.mount($("keyboard"), { input: field });
  engine.bind(field);
  function showHands(visible) {
    TypeKeyboard.setHandsVisible(visible);
    $("toggle-hands").setAttribute("aria-pressed", String(visible));
  }
  showHands(read("keyboardHands", true) !== false);
  function showArticleKeys(show) {
    $("practice").dataset.keys = show ? "shown" : "hidden";
    $("toggle-article-keys").setAttribute("aria-expanded", String(show));
    $("toggle-article-keys").textContent = show ? "收起键盘" : "显示键盘";
  }
  $("toggle-article-keys").onclick = () => {
    const show = $("practice").dataset.keys !== "shown";
    showArticleKeys(show);
    write("articleKeys." + language, show);
  };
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
    onMode(mode) {
      const scope = activities.scopeFor(mode, programLanguage);
      navigate("topic", scope, {from:{...viewLocation("#home-" + mode), scope}});
    }
  });
  const topic = TypeTopicDashboard.create({
    host:$("topic"),
    onChapter(id) {
      if (id === chapterId) return;
      completion.guardHeldKeys();
      const button = '[data-topic-chapter="' + CSS.escape(id || chapterId) + '"]';
      storeLocation(viewLocation(button));
      rememberChapter(id);
      renderTopic();
      updateSidebar();
      storeLocation(viewLocation(button), true);
    },
    onLanguage(lang) {
      const common = chapterId && unitsFor(lang).some(chapter => chapter.id === chapterId);
      navigate("topic", lang, common ? {chapterId} : {});
      $("dashboard-language").focus({preventScroll:true});
    },
    onStart(id, _, action, source) {
      const picked = action === "pick" || action === "resume-pick";
      const mode = picked ? resolveRoute(null, id) : "guided";
      const draft = action === "resume-pick" ? resumeFor(browseLanguage, item => item.id === id && item.route !== "guided") : null;
      const entry = source || {pick:'[data-topic-lesson="' + CSS.escape(id) + '"]', "resume-pick":"#dashboard-resume-pick", first:"#dashboard-first"}[action];
      openLesson(id, browseLanguage, draft?.route || mode, action === "first" ? 1 : draft?.round,
        entry && document.querySelector(entry)?.offsetWidth ? entry : "#dashboard-start");
    },
    onBrowse({unit, collection: group, query}) {
      navigate("library", browseLanguage, {listing:{collection:group, unit, query}});
      const match = $("course-list").querySelector("[data-lesson]:not(.resume-lesson)");
      (match || $("search")).focus({ preventScroll:true });
    }
  });
  const workspaceNav = TypeWorkspaceNav.create({
    onHome:() => navigate("dashboard"),
    onTopic:() => navigate("topic", currentScope(), {chapterId:null}),
    onChapter() {
      if (page === "library") {
        navigate("topic", browseLanguage, {chapterId:$("unit-filter").value});
      } else if (page === "practice") {
        const id = lesson.originalId || lessonId;
        const chapter = unitsFor(language).find(unit => unit.lessons.some(item => item.id === id));
        navigate("topic", language, {chapterId:chapter?.id});
        topic.focusLesson(id);
      }
    },
    onLibrary() {
      const word = page === "practice" && (lesson.originalId || lessonId).startsWith("kw-");
      navigate("library", currentScope(),
        {listing:{collection:word ? "keywords" : "path"}});
    },
    onHistory:() => navigate("history", undefined, {historyFilter:page === "dashboard" ? "all" : currentScope()}),
    onBack:returnFromPractice,
    onLesson(id) {
      const scope = currentScope();
      if (page === "practice" && lessonId === id) {
        navMenu(false);
        focusEditor();
        return;
      }
      openLesson(id, scope, resolveRoute(null, id));
    }
  });

  const appearance = $("display-options");
  function applyDisplayOptions(prefs) {
    const root = document.documentElement;
    root.dataset.codeSize = prefs?.codeSize === "large" ? "large" : "standard";
    root.dataset.motion = prefs?.motion === "reduced" ? "reduced" : "system";
    for (const input of appearance.querySelectorAll('input[type="radio"]')) {
      input.checked = root.dataset[input.name] === input.value;
    }
    if (state && page === "practice") editorView.locate(true);
  }
  applyDisplayOptions(read("display", {}));
  appearance.addEventListener("change", e => {
    if (!e.target.matches('input[type="radio"]')) return;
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

  const visibleKeys = { " ": "␣", "\t": "⇥", "\n": "↵", "\b": "⌫" };
  const spokenKeys = { " ": "空格", "\t": "Tab", "\n": "Enter" };
  function nextCharacter(s) {
    return s.index < s.text.length ? String.fromCodePoint(s.text.codePointAt(s.index)) : "";
  }
  function inputLanguage(s) {
    const isChinese = char => Boolean(char) && char.charCodeAt(0) > 127;
    const at = nextCharacter(s);
    if (language === "zh") return isChinese(at) ? "zh" : "";
    if (isChinese(at)) return "zh";
    if (s.wrong && /[^\x00-\x7f]/.test(s.wrong)) return "en";
    let before = s.index - 1;
    while (before >= 0 && /\s/.test(s.text[before])) before--;
    if (!pendingEnglish && !(before < 0 ? carryEnglish : isChinese(s.text[before]))) return "";
    let ahead = s.index;
    while (ahead < s.text.length && /\s/.test(s.text[ahead])) ahead++;
    // Spaces inside an otherwise Chinese phrase do not imply a mode change.
    return isChinese(s.text[ahead]) ? "" : "en";
  }
  function needsBackspace(s) {
    return Boolean(s.wrong) && (s.correctionMode === "backspace" || s.index === s.text.length);
  }
  function chineseInputLabel(s) {
    return language === "zh" && (s.correct > 0 || composing) ? "中文输入" : "切到中文输入法";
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
    textIfChanged($("key-prompt"), mode === "en" ? "切回英文半角" : composing ? "正在组词" : erase ? "先退格" : s.wrong ? "原位重试" : ime ? chineseInputLabel(s) : char ? "下一键" : "完成");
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
    if (s.status === "paused") return mode === "en" ? "已暂停，继续前切回英文半角" : "已暂停，点击练习区继续";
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
    if (s.status === "ready" && document.activeElement !== field) return "点击练习区，即可从光标处跟打";
    if (target === "\n") {
      if (lesson.format === "wordlist") return "按 Enter 换行，接着打下一行的词";
      return lesson.statementDrill ? "按 Enter，接着敲下一句" : isArticle(language) ? "按 Enter，开始下一" + textUnit(lesson) : "按 Enter 换行，继续下一行";
    }
    if (target === "\t") return "按 Tab 输入制表符";
    if (target === " ") {
      if (language === "zh" && lesson.format === "wordlist") return "按一次空格，接着打下一个词";
      const lineStart = s.text.lastIndexOf("\n", s.index - 1) + 1;
      if (material.indentWithTab && /^[ \t]*$/.test(s.text.slice(lineStart, s.index))) {
        const spaces = s.text.slice(s.index).match(/^ +/)[0].length;
        return "缩进还需 " + spaces + " 格，可按空格或 Tab";
      }
      return "按空格键输入光标处的空格";
    }
    if (/[^\x00-\x7f]/.test(target)) {
      if (language === "zh" && /\p{P}/u.test(target)) return "输入中文标点「" + target + "」";
      return chineseInputLabel(s) + "，选词后继续";
    }
    if (s.status === "ready") return "从「" + target + "」开始，照着虚字输入";
    return "正在跟打";
  }
  function chineseCpm(s) {
    const uncounted = lesson.format === "wordlist" ? /[ \n]/g : /\n/g;
    const characters = Array.from(s.text.slice(0, s.index).replace(uncounted, "")).length;
    return Math.round(characters * 60000 / Math.max(1000, s.elapsedMs));
  }
  function showState(s) {
    const previous = state;
    state = s;
    if (!lesson) return;
    if (page === "practice") reactions.observe(previous,s);
    if (previous && s.index > previous.index) {
      const committed = s.text.slice(previous.index, s.index).trimEnd().at(-1);
      if (committed && pendingEnglish !== (committed.charCodeAt(0) > 127)) {
        pendingEnglish = committed.charCodeAt(0) > 127;
        write("returnEnglish", pendingEnglish);
      }
    }
    if (s.attempts && s.status !== "complete" && !draftTimer &&
        (!previous || previous.attempts !== s.attempts || previous.backspaces !== s.backspaces || previous.status !== s.status)) {
      draftTimer = setTimeout(saveDraft, 650);
    }
    const article = isArticle(language);
    const visibleChars = article ? s.characters - (s.text.slice(0, s.index).split("\n").length - 1) : s.characters;
    textIfChanged($("wpm"), language === "zh" ? chineseCpm(s) : s.wpm);
    textIfChanged($("accuracy"), s.accuracy);
    textIfChanged($("progress"), article ? visibleChars : s.characters);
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
    textIfChanged($("ime-badge").firstElementChild, mode === "en" ? "切回英文半角" : mode === "zh" ? chineseInputLabel(s) : "");
    $("ime-badge").dataset.mode = mode;
    $("reading-strip").dataset.language = mode;
    editorView.render(s, { composing, compositionText, imeBelow:composing || language === "zh" || mode === "zh" });
    if (previous && previous.index === s.index && previous.wrong === s.wrong &&
        previous.correctionMode === s.correctionMode && previous.status === s.status) return;

    const lines = s.text.slice(0, s.index).split("\n");
    const line = lines.length;
    const wordPosition = lesson.format === "wordlist" ? "第 " + (wordIndex(lesson, s.index) + 1) + " / " + lesson.wordCount + " 个词" : "";
    textIfChanged($("position"), lesson.statementDrill ? "第 " + line + " / " + lesson.steps.at(-1).to + " 句" :
      wordPosition || (article ? "第 " + line + " " + textUnit(lesson) : "行 " + line + "，列 " + ([...lines.at(-1)].length + 1)));
    const notes = lesson.stages || lesson.steps;
    const stepIndex = lesson.stages ? TypeCatalog.stageIndex(lesson, s.index) :
      Math.max(0, notes.findIndex(step => line >= step.from && line <= step.to));
    if (stepIndex !== displayedStep || s.status === "complete") {
      const step = notes[stepIndex];
      $("step-label").textContent = wordPosition ? "整表连打" : (article ? (lesson.format === "vocabulary" ? "练习组 " : "段落 ") :
        lesson.statementDrill || lesson.stages ? "练习段 " : "步骤 ") + (stepIndex + 1) + " / " + notes.length;
      $("lesson-title").textContent = step.title;
      $("lesson-no").textContent = lesson.stages || lesson.statementDrill || article ? "" : "第 " + step.from + (step.to === step.from ? "" : "–" + step.to) + " 行";
      if (article) $("step-body").textContent = step.body;
      else showTeachingNote(step.body);
      Array.from($("guide-steps").children).forEach((segment, i) => {
        segment.classList.toggle("done", i < stepIndex || s.status === "complete");
        segment.classList.toggle("current", i === stepIndex && s.status !== "complete");
      });
      displayedStep = stepIndex;
    }
    followKey(s);
    field.setAttribute("aria-description", (wordPosition || "第 " + line + " " + (article ? textUnit(lesson) : "行")) +
      "，" + $("next-finger").textContent + "，目标 " + $("next-key").textContent);
  }
  const draftId = (id, variant) => id + (variant === 2 ? "@2" : "");
  function saveDraft() {
    clearTimeout(draftTimer);
    draftTimer = null;
    if (!lesson || !state?.attempts || state.status === "complete") return true;
    return stores.forScope(language).saveDraft(language, draftId(lessonId, round), { ...engine.checkpoint(), savedAt:Date.now(), route, round, carryEnglish });
  }
  function clearDraft(id, lang, variant) {
    stores.forScope(lang).removeDraft(lang, draftId(id, variant));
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
    saveDraft();
    const saved = !restart && stores.forScope(lang).readDraft(lang, draftId(id, variant));
    const next = activities.lessonForDraft(lang, id, variant, saved);
    if (!next) return;
    reactions.stop();
    completedRecord = null;
    round = variant;
    lessonId = id;
    language = lang;
    lesson = next;
    material = activities.materialFor(next, lang);
    const article = isArticle(lang);
    field.setAttribute("aria-label", article ? langLabel(lang) + "跟打输入框" : material.highlightLine ? "代码打字练习输入框" : "指法跟打输入框");
    $("practice-editor").setAttribute("aria-label", article ? languageView(next).region : "练习输入区");
    $("practice").dataset.layout = article ? "article" : material.statementDrill || !material.text.includes("\n") ? "single" : "multiline";
    $("practice").dataset.locale = lang;
    $("toggle-article-keys").hidden = !article;
    showArticleKeys(article ? read("articleKeys." + lang, lang === "en") : true);
    $("speed-unit").textContent = lang === "zh" ? "字/分" : "WPM";
    $("guide-title").textContent = next.previousEdition ? "旧版续练" : article ? languageView(next).guide : "课程指引";
    if (next.previousEdition) notice(next.format === "wordlist" ? "已接上这张词表的原有进度。重新练习可切换到分行词表。" :
      "已恢复旧版进度。点击编辑器的「重新练习」可切到新版短句。");
    updateCodeNote();
    $("io-example").hidden = !next.example;
    $("io-example").open = false;
    $("example-program").open = false;
    $("example-program").hidden = !next.example?.source;
    $("example-program").querySelector("pre").textContent = next.example?.source || "";
    $("statement-reference").hidden = !next.reference;
    $("statement-reference").open = false;
    $("statement-reference").querySelector("pre").textContent = next.reference || "";
    if (next.example) {
      $("example-in").textContent = next.example.input || "无需输入";
      $("example-out").textContent = next.example.output || "无输出";
    }
    composing = false;
    compositionText = "";
    displayedStep = -1;
    state = null;
    $("language").value = lang;
    updateWorkspaceToolbar(next);
    $("guide-steps").replaceChildren(...(next.stages || next.steps).map(() => document.createElement("span")));
    $("progress-total").textContent = "/ " + (article ? next.characterCount : [...material.text].length);
    editorView.load(material);
    if (restart) clearDraft(id, lang, round);
    const draft = activities.compatibleDraft(next, saved || null);
    route = resolveRoute(requestedRoute || draft?.route, id);
    carryEnglish = draft?.carryEnglish === true || pendingEnglish;
    if (draft) engine.restore(material, draft);
    else engine.start(material);
    $("correction-mode").value = state.correctionMode;
    write("selection", { language, lessonId, route, round });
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
    sidebar.inert = !open;
    $("menu").setAttribute("aria-expanded", String(open));
    $("menu").setAttribute("aria-controls", "sidebar");
    if (open) {
      sidebar.setAttribute("role", "dialog");
      sidebar.setAttribute("aria-modal", "true");
      sidebar.setAttribute("aria-label", "本主题选课");
      workspaceNav.focusCurrent();
    } else {
      sidebar.removeAttribute("aria-modal");
      sidebar.removeAttribute("role");
      sidebar.removeAttribute("aria-label");
      if (restoreFocus && compact) $("menu").focus({ preventScroll:true });
    }
  }
  function currentScope() {
    if (page === "history" && historyFilter !== "all") return historyFilter;
    return page === "practice" ? language : browseLanguage;
  }
  function updateSidebar() {
    const selected = currentScope();
    const units = unitsFor(selected);
    const {completed,rounds} = learningProgress(history, selected);
    const words = activities.programs.includes(selected) ? keywords(selected) : [];
    history.filter(item => recordScope(item) === selected && item.lessonId.startsWith("kw-"))
      .forEach(item => completed.add(item.lessonId));
    workspaceNav.render({page,scope:selected,allHistory:page === "history" && historyFilter === "all",units,completed,rounds,keywords:words,collection,chapterId,
      libraryChapter:page === "library" && collection === "path" ? $("unit-filter").value : null,
      originalId:language === selected ? lesson?.originalId : null,
      lessonId:language === selected && (lesson || prefs.lessonId) ? lessonId : null, lessonTitle:lesson?.title, topicLabel:langLabel(selected),
      backLabel:page === "practice" ? originLabel(practiceOrigin) : ""});
  }
  function resumeFor(lang, matches) {
    if (lang === language && state?.attempts && state.status !== "complete") {
      const active = {id:lessonId, index:state.index, round, route, title:lesson.title, lesson};
      if (matches(active)) return active;
    }
    let latest = null;
    for (const {id: suffix, value: saved} of stores.forScope(lang).drafts(lang)) {
      const variant = suffix.endsWith("@2") ? 2 : 1;
      const id = variant === 2 ? suffix.slice(0, -2) : suffix;
      const course = activities.lessonForDraft(lang, id, variant, saved);
      if (recordScope({language:lang,lessonId:id}) !== lang || !course) continue;
      const checkpoint = activities.compatibleDraft(course, saved);
      if (!checkpoint) continue;
      const stamp = Number.isFinite(saved.savedAt) ? saved.savedAt : 0;
      const draft = {id,index:checkpoint.index,stamp,round:variant,route:resolveRoute(saved.route, id),title:course.title,lesson:course};
      if ((!latest || stamp > latest.stamp) && matches(draft)) latest = draft;
    }
    return latest;
  }
  function renderDashboard() {
    const modes = ["keyboard", "programming", "chinese", "english"];
    const counts = Object.fromEntries(modes.map(mode => [mode,
      learningProgress(history, activities.scopeFor(mode, programLanguage)).completed.size]));
    dashboard.render({mode:activities.modeFor(browseLanguage),language:programLanguage,counts});
  }
  function rememberChapter(id) {
    chapterId = id || null;
    write("chapter." + browseLanguage, chapterId);
  }
  function renderTopic() {
    const scope = browseLanguage;
    const { completed, rounds } = learningProgress(history, scope);
    const path = pathFor(scope);
    const languageDraft = isArticle(scope) && resumeFor(scope, item => item.route === "guided" && path.some(entry => entry.id === item.id));
    const id = languageDraft ? languageDraft.id : (path.find(item => !completed.has(item.id)) || path[0]).id;
    const variant = roundFor(id, scope, "guided");
    const draft = languageDraft || resumeFor(scope, item => item.id === id && item.round === variant && item.route === "guided");
    const pickedDraft = resumeFor(scope, item => item.route !== "guided");
    topic.render({mode:activities.modeFor(scope), scope, chapterId, rounds,
      lesson:getLesson(scope, id, variant), round:variant,
      completedCount:completed.size, total:path.length, completed, draft, pickedDraft });
  }
  function selectScope(scope) {
    browseLanguage = scope;
    const mode = activities.modeFor(scope);
    if (mode === "programming") {
      programLanguage = scope;
      write("homeLanguage", scope);
    }
    write("homeMode", mode);
  }
  function librarySelection() {
    return {collection, unit:$("unit-filter").value, query:$("search").value};
  }
  function applyLibrarySelection(units, listing = {}) {
    const filter = $("unit-filter");
    filter.replaceChildren(new Option("全部单元", ""), ...units.map(unit => new Option(unit.title, unit.id)));
    filter.value = listing.unit || "";
    $("search").value = listing.query || "";
    collection = activities.programs.includes(browseLanguage) && listing.collection === "keywords" ? "keywords" : "path";
  }
  function viewLocation(sourceFocus) {
    const scope = page === "practice" ? language : browseLanguage;
    if (page === "practice") return {page,scope,id:lessonId,route,round,origin:practiceOrigin};
    const active = document.activeElement;
    const focus = sourceFocus || (active?.id && ($(page).contains(active) || active.closest(".topbar")) ? "#" + CSS.escape(active.id) : null);
    const here = {page,scope,scroll:window.scrollY,focus};
    if (page === "history") here.historyFilter = historyFilter;
    if (page === "library") here.listing = librarySelection();
    if (page === "topic") here.chapterId = chapterId;
    return here;
  }
  function originLabel(view) {
    if (view?.page === "history") return "返回训练记录";
    if (view?.page === "library") return view.listing?.query || view.listing?.unit ? "返回筛选结果" : "返回课程目录";
    return view?.page === "topic" ? "返回章节选课" : "返回练习大厅";
  }
  // Store navigation only. Typed text and time stay in the existing per-lesson drafts.
  function storeLocation(view, push = false) {
    try { window.history[push ? "pushState" : "replaceState"]({typecraft:sessionKey, view}, ""); }
    catch { /* The visible return button also works on hosts without the History API. */ }
  }
  function restoreView(view) {
    if ($("dialog").open) $("dialog").close();
    if ($("completion").open) completion.dismiss();
    if (view.page === "practice") {
      practiceOrigin = view.origin;
      openLesson(view.id, view.scope, view.route, view.round, null, true);
      return;
    }
    navigate(view.page, view.scope, {listing:view.listing, chapterId:view.chapterId, historyFilter:view.historyFilter, restoring:true});
    const target = view.focus && document.querySelector(view.focus);
    const section = target?.closest(".topic-drill-group details, .ability-patterns details");
    if (section) section.open = true;
    if (target?.offsetWidth) target.focus({preventScroll:true});
    window.scrollTo({top:view.scroll || 0, behavior:"instant"});
  }
  function returnFromPractice() {
    if (practiceOrigin && window.history.state?.typecraft === sessionKey && window.history.state.view?.page === "practice") {
      window.history.back();
    } else if (practiceOrigin) restoreView(practiceOrigin);
    else navigate("dashboard");
  }
  window.addEventListener("popstate", event => {
    if (event.state?.typecraft === sessionKey) restoreView(event.state.view);
    else {
      navigate("dashboard", browseLanguage, {restoring:true});
      storeLocation(viewLocation());
    }
  });
  function navigate(next, requestedScope, options = {}) {
    const previous = page;
    const oldLocation = options.from || viewLocation();
    if (!options.restoring) {
      storeLocation(oldLocation);
      if (next === "practice" && previous !== "practice") practiceOrigin = oldLocation;
    }
    if (next !== "practice" && previous === "practice") {
      reactions.stop();
      if (state.status === "running") engine.pause("blur");
      saveDraft();
    }
    if (next !== "practice") setWide(false);
    if (next === "history") {
      historyFilter = activities.scopes.includes(options.historyFilter) ? options.historyFilter : "all";
    } else {
      selectScope(requestedScope || (previous === "practice" || next === "practice" ? language : browseLanguage));
    }
    page = next;
    const scope = currentScope();
    const units = unitsFor(scope);
    const allLessons = pathFor(scope);
    const programming = activities.modeFor(scope) === "programming";
    if (page === "topic") {
      completion.guardHeldKeys();
      const choice = options.chapterId === undefined ? read("chapter." + scope, null) : options.chapterId;
      const chapter = ({syntax:"sequences", bubble:"algorithms", comments:"naming"})[choice] || choice;
      rememberChapter(units.some(unit => unit.id === chapter) ? chapter : null);
    }
    $("language").innerHTML = (page === "history" ? recordFilters : languages)
      .map(item => '<option value="' + item.id + '">' + escape(item.label) + '</option>').join("");
    $("language").value = page === "history" ? historyFilter : scope;
    $("language").setAttribute("aria-label", page === "history" ? "训练记录类别" : "编程语言");
    $("language").closest("label").hidden = !programming && page !== "history";
    $("language").closest(".head-actions").hidden = page === "dashboard" || page === "topic";
    for (const name of Object.keys(pageNames)) $(name).hidden = name !== page;
    $("page-title").textContent = page === "practice" ? lesson.title : page === "library" ? langLabel(scope) + "课程目录" : pageNames[page];
    if (page === "practice") {
      const unit = units.find(unit => unit.lessons.some(item => item.id === lessonId));
      const position = allLessons.findIndex(item => item.id === lessonId);
      $("page-sub").textContent = lesson.format === "wordlist" ? langLabel(scope) + " · 词汇连打 · " + lesson.wordCount + " 个词" :
        isArticle(scope) ? langLabel(scope) + " · " + lesson.paragraphCount + " " + textUnit(lesson) + " · " +
        (scope === "zh" ? lesson.characterCount + " 字符" : lesson.wordCount + " 词") : position >= 0 ?
        (route === "guided" ? "按顺序学" : "自选练习") + " · 第 " + (position + 1) + " / " + allLessons.length + " 课" +
        (foundationIds.has(lessonId) ? " · 第 " + round + " / " + requiredRounds + " 轮" : " · " + unit.title) :
        (lessonId.startsWith("focus~") ? "能力分析 · 专项巩固" : lessonId.startsWith("review~") ? "易错片段复练" : langLabel(scope) + " · 关键字专练");
    } else if (page === "dashboard") {
      $("page-sub").textContent = "初次练习建议从键盘基础开始。选好主题后，再按章节选课。";
    } else if (page === "topic") {
      $("page-title").textContent = programming ? "编程练习" : langLabel(scope);
      $("page-sub").textContent = scope === "zh" ? "选一张词表练选词，或挑篇古文、小说试读后跟打。" :
        scope === "en" ? "可以连续跟打一张词表，也可以选生活场景或短篇。" :
        scope === "keyboard" ? "从基准键起步，逐排熟悉键位，最后练习日常场景里的大小写、数字和符号。" :
        "选一种语言，挑一段常写的代码跟打。";
    } else {
      $("page-sub").textContent = page === "library" ? units.length + " 个单元 · 共 " + allLessons.length + " 课" :
        (historyFilter === "all" ? "全部练习" : langLabel(historyFilter)) + " · 查看同课进步，选择片段巩固。";
    }
    if (page === "library") {
      applyLibrarySelection(units, options.listing);
      renderLibrary();
    }
    if (page === "history") renderHistory();
    if (page === "dashboard") renderDashboard();
    if (page === "topic") renderTopic();
    updateSidebar();
    const fromDrawer = document.body.classList.contains("nav-open");
    navMenu(false);
    window.scrollTo(0, 0);
    if (page === "practice") {
      focusEditor();
      followKey(state);
    }
    if (page === "dashboard") dashboard.focusPrimary();
    else if (page === "topic") topic.focusOverview();
    else if (page !== "practice" && (fromDrawer || previous !== page)) {
      $("page-title").tabIndex = -1;
      $("page-title").focus({ preventScroll:true });
    }
    const changedTopic = page === "topic" && (oldLocation.chapterId !== chapterId || oldLocation.scope !== scope);
    if (!options.restoring) storeLocation(viewLocation(), previous !== next || changedTopic);
    if (previous === "practice" && next !== "practice") window.dispatchEvent(new Event("typecraft-left-practice"));
  }
  function resumeLessonRow() {
    const word = collection === "keywords";
    const draft = resumeFor(browseLanguage, item => (item.id.split("~")[1] || item.id).startsWith("kw-") === word);
    if (!draft) return "";
    const saved = draft.lesson;
    const source = saved.text || saved.code;
    const lineNumber = source.slice(0, draft.index).split("\n").length;
    const stage = TypeCatalog.stageIndex(saved, draft.index);
    const atWord = saved.format === "wordlist" ? wordIndex(saved, draft.index) : -1;
    const position = atWord >= 0 ? "第 " + (atWord + 1) + " 个词" : stage >= 0 ? "第 " + (stage + 1) + " 段" :
      "第 " + lineNumber + " " + (isArticle(browseLanguage) ? textUnit(saved) : "行");
    const excerpt = atWord >= 0 ? saved.targetWords.slice(atWord, atWord + 4).join(" ") : stage >= 0 ? TypeCatalog.stageText(saved, stage) : source.split("\n")[lineNumber - 1].trim() || "↵";
    return '<button class="resume-lesson" data-lesson="' + escape(draft.id) + '" data-round="' + draft.round + '" data-route="' + draft.route + '"><span class="resume-icon">' + icon("play") +
      '</span><span class="resume-name"><small>继续上次练习</small><strong>' + escape(saved.title) +
      '</strong></span><code>' + escape(excerpt) + '</code><span class="resume-position">' + position +
      ' ' + icon("forward") + '</span></button>';
  }
  function renderLibrary() {
    const units = unitsFor(browseLanguage);
    const allLessons = pathFor(browseLanguage);
    const programming = activities.modeFor(browseLanguage) === "programming";
    if (!programming) collection = "path";
    $("path-tab").closest(".collection-switch").hidden = !programming;
    const query = $("search").value.trim().toLowerCase();
    const filter = $("unit-filter").value;
    const wordList = programming ? keywords(browseLanguage) : [];
    $("path-tab").setAttribute("aria-pressed", String(collection === "path"));
    $("keywords-tab").setAttribute("aria-pressed", String(collection === "keywords"));
    $("path-tab").querySelector("span").textContent = allLessons.length;
    $("keywords-tab").querySelector("span").textContent = wordList.length;
    $("unit-filter").parentElement.hidden = collection !== "path";
    $("search").placeholder = isArticle(browseLanguage) ? "搜索篇名、作者或原文" : collection === "path" ? "搜索课程或知识点" : "搜索关键字或用法，如 return";
    if (collection === "keywords") {
      const matches = wordList.filter(item => [item.title, item.description, item.category].join(" ").toLowerCase().includes(query));
      const done = wordList.filter(item => finished(item.id, browseLanguage)).length;
      const html = matches.map(item => '<button class="word-card" data-lesson="' + escape(item.id) + '"><span><b>' +
        escape(item.title) + '</b>' + (finished(item.id,browseLanguage) ? icon("check") : "") + '</span><small>' +
        escape(item.category || "关键字") + '</small></button>').join("");
      $("course-list").innerHTML = (!query ? resumeLessonRow() : "") +
        '<div class="word-count">' + langLabel(browseLanguage) + ' · ' + matches.length + ' 个词条 · 已完成 ' + done + ' 个</div>' +
        (html ? '<div class="word-grid">' + html + '</div>' : '<div class="empty"><h2>没有匹配的词条</h2><p>可以搜索拼写、中文含义或切换编程语言。</p></div>');
      drawIcons($("course-list"));
      return;
    }
    const mastery = learningProgress(history, browseLanguage);
    let html = "";
    for (const unit of units) {
      if (filter && unit.id !== filter) continue;
      const cards = unit.lessons.flatMap(item => {
        const full = getLesson(browseLanguage, item.id);
        if (![unit.title,item.title,full.attribution,full.description,full.text || full.code,item.id].join(" ").toLowerCase().includes(query)) return [];
        const number = allLessons.findIndex(other => other.id === item.id) + 1;
        const current = item.id === lessonId && language === browseLanguage && Boolean(lesson || prefs.lessonId);
        const done = mastery.completed.has(item.id);
        const partial = mastery.rounds[item.id] === 1;
        const status = done ? "已完成" : partial ? "达标 1 / 2 轮" : current ? "当前课程" : "";
        return '<button class="unit-card" data-lesson="' + item.id + '"' + (current ? ' aria-current="true"' : '') + '><span class="ordinal">' +
          String(number).padStart(2,"0") + '</span><span class="course-copy"><strong>' + escape(item.title) + '</strong><small>' +
          escape(full.statementDrill ? full.preview : [full.attribution, full.description].filter(Boolean).join(" · ")) + '</small></span>' + (status ? '<span class="course-status">' + (done ? icon("check") : "") + status +
          '</span>' : '<span class="course-arrow">' + icon("forward") + '</span>') + '</button>';
      });
      if (!cards.length) continue;
      html += '<section class="unit-block"><header class="unit-intro"><div class="unit-heading">' + icon(unitIcon(unit)) + '<span>' +
        cards.length + ' 课</span></div><h2>' + escape(unit.title) + '</h2><p>' + escape(unit.description) +
        '</p></header><div class="course-grid">' + cards.join("") + '</div></section>';
    }
    $("course-list").innerHTML = (!query && !filter ? resumeLessonRow() : "") +
      (html || '<div class="empty">' + icon("search") + '<h2>没有匹配的课程</h2><p>可以搜索课程名或原文中的一小段。</p><button class="secondary" id="clear-search">清除筛选</button></div>');
    drawIcons($("course-list"));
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
  function openLesson(id, lang = language, requestedRoute = null, requestedRound = null, sourceFocus = null, restoring = false) {
    const from = viewLocation(sourceFocus);
    lang = recordScope({language:lang, lessonId:id});
    const variant = lesson && !requestedRoute && !requestedRound && id === lessonId && lang === language ?
      round : roundFor(id, lang, requestedRoute, requestedRound);
    if (lesson && id === lessonId && lang === language && variant === round && state.status !== "complete" && !completedRecord) {
      if (requestedRoute) {
        route = resolveRoute(requestedRoute, id);
        write("selection", { language, lessonId, route, round });
      }
    } else {
      loadLesson(id, lang, false, requestedRoute, variant);
    }
    navigate("practice", lang, {from,restoring});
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
      [record.cpm ?? record.wpm, record.cpm != null ? "字/分" : "WPM"], [accuracyLabel(record), "准确率"], [duration(record.elapsedMs), "用时"]
    ].map(([value, label]) => "<div><b>" + escape(value) + "</b><span>" + label + "</span></div>").join("");
    const feedback = misses.length ? "易错目标键　" + misses.map(([char,count]) => escape(readable(char)) + " × " + count).join("　") :
      record.errors ? "多输入的结尾字符也会计入错误数。" : "这次练习的每个字符都一次打对了。";
    const scope = recordScope(record);
    const heading = includeTitle ? '<p><strong>' + escape(getLesson(scope,record.lessonId)?.title || "") + '</strong> · ' +
      escape(langLabel(scope)) + '</p>' : "";
    return heading + '<div class="results">' + scoreSummary +
      "</div><p>误输 " + record.errors + " 次，退格 " + record.backspaces + " 次" + replaced + "。</p><p>" + feedback + "</p>";
  }
  function continuationFor(record) {
    if (lessonId.startsWith("focus~")) return {returnToSource:true, label:originLabel(practiceOrigin), note:"巩固片段已完成。按 R 可以再练一次。"};
    const base = lesson.originalId || lessonId;
    const unit = unitsFor(language).find(item => item.lessons.some(course => course.id === base));
    if (isArticle(language)) {
      if (unit?.nextLabel && practiceOrigin?.page !== "history") {
        const index = unit.lessons.findIndex(item => item.id === base);
        const next = unit.lessons[index + 1];
        if (next) return {id:next.id, label:unit.nextLabel, note:"接下来 · " + next.title};
      }
      if (lesson.format === "wordlist" || lesson.format === "vocabulary") {
        return {returnToSource:true, label:originLabel(practiceOrigin), note:(lesson.format === "wordlist" ? "这张词表" : "这个场景") + "已练完。按 R 可以再练一次。"};
      }
      return { returnToSource:true, label:originLabel(practiceOrigin), note:"全文已完成，共 " + lesson.paragraphCount + " 段。按 R 可以重读再练。" };
    }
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
    const next = route === "guided" ? TypeCatalog.nextGuided(language, base, mastery.completed) : sequence[index + 1];
    const prefix = drill ? "两轮已达标。" : "";
    if (next) return { id:next.id, label:"进入下一课", note:prefix + "下一课 · " + next.title };
    if (route === "guided") return { label:"返回主题总览", note:prefix + langLabel(language) + "的跟课路线已完成。" };
    return { returnToSource:true, label:originLabel(practiceOrigin), note:word ? "已练到当前语言的最后一个词条。" : "已练到本章最后一课。" };
  }
  function showCompletion(record) {
    const next = continuationFor(record);
    const chapter = unitsFor(language).find(unit => unit.lessons.at(-1)?.id === lessonId);
    const earlier = chapter && history.slice(0,-1).filter(r => recordScope(r) === language && TypeInsights.ordinary(r))
      .sort((a,b) => b.finishedAt.localeCompare(a.finishedAt))[0];
    const suggestion = TypeInsights.chapterReview(record, earlier, chapter);
    const remedial = suggestion ? TypeInsights.focusId(record,suggestion.kind,suggestion.target) :
      isArticle(language) || lessonId.startsWith("focus~") ? null : reviewId(record);
    const go = (id, variant) => openLesson(id, language, route, variant);
    completion.show({
      title:lesson.title, scoreHtml:reportHtml(record, false), hasNext:Boolean(next.id),
      note:(pendingEnglish && !isArticle(language) ? "中文已输入完毕，下次写代码前请切回英文半角。" : "") + next.note +
        (suggestion ? " 本章最近两节都在「" + TypeInsights.keyName(suggestion.target) + "」处打错过，可按 F 巩固。" : ""),
      nextLabel:next.label,
      next:() => {
        if (next.id) { go(next.id, next.variant); return; }
        if (next.returnToSource) returnFromPractice();
        else navigate("topic", language, {chapterId:null});
      },
      repeat:() => { loadLesson(lessonId, language, true, route, round); navigate("practice"); },
      review:remedial ? () => openLesson(remedial, language, suggestion ? "unit" : route) : null,
      home:() => navigate("dashboard")
    });
  }
  function complete(result, finalState) {
    clearDraft(lessonId, language, round);
    const materialVersion = lesson.materialVersion || (lessonId.endsWith("~v4") ? 4 : lessonId.endsWith("~v3") ? 3 :
      lesson.legacyText || lessonId.endsWith("~v2") ? 2 : 1);
    if (language === "zh") result = { ...result, cpm:chineseCpm(finalState) };
    const lastResult = stores.forScope(language).saveResult({ ...result, language, lessonId, round, route, materialVersion });
    history.push(lastResult);
    pendingEnglish = language === "zh" || inputLanguage(state) === "en";
    write("returnEnglish", pendingEnglish);
    updateSidebar();
    showCompletion(lastResult);
    completedRecord = lastResult;
    window.dispatchEvent(new Event("typecraft-round-saved"));
  }
  const historyDay = new Intl.DateTimeFormat("zh-CN", { year:"numeric", month:"long", day:"numeric" });
  const historyTime = new Intl.DateTimeFormat("zh-CN", { hour:"2-digit", minute:"2-digit", hour12:false });
  function comparisonHtml(comparison) {
    const {latest, count, metrics} = comparison;
    const scope = recordScope(latest);
    const title = getLesson(scope,latest.lessonId)?.title || latest.lessonId;
    const phase = foundationIds.has(latest.lessonId) ? " · 第 " + (latest.round || 1) + " 轮" : "";
    const baseline = count === 1 ? "上一次" : "此前 " + count + " 次的中位数";
    const when = new Date(latest.finishedAt);
    const dateLabel = Number.isNaN(when.getTime()) ? "" : historyDay.format(when) + " · ";
    return '<p class="comparison-caption">' + escape(langLabel(scope) + " · " + title + phase) + '</p><p>' +
      escape(dateLabel) + '与' + baseline + '相比' + (comparison.gain ? "，" + escape(comparison.gain) : "") + '</p><div class="comparison-metrics">' +
      metrics.map(({label,unit,before,now,improved}) => {
        return '<div><small>' + label + '</small><span>' + before + ' → <b' + (improved ? ' class="improved"' : '') + '>' + now + '</b> ' + unit + '</span></div>';
      }).join("") + '</div>';
  }
  function analysisHtml(items) {
    const sameLesson = new Map();
    for (const item of items.filter(TypeInsights.ordinary)) {
      const key = JSON.stringify([recordScope(item), item.lessonId, item.round || 1, item.materialVersion || 1]);
      if (!sameLesson.has(key)) sameLesson.set(key, []);
      sameLesson.get(key).push(item);
    }
    let comparison;
    for (const [latest,...past] of sameLesson.values()) {
      comparison = TypeInsights.compare(latest, past, recordScope);
      if (comparison) break;
    }
    const findings = TypeInsights.weaknesses(items,recordScope);
    function panel(reason, title, empty) {
      const choices = findings.filter(e => reason === "slow" ? e.reason === "slow" : e.reason !== "slow");
      const rows = [], more = [];
      for (const kind of ["keys","words"]) {
        let shown = 0;
        for (const e of choices.filter(e => e.kind === kind)) {
          const id = TypeInsights.focusId(e.record, kind, e.target);
          if (!getLesson(e.scope,id)) continue;
          const detail = e.reason === "legacy" ? e.legacySessions + " 次旧练习中共误输 " + e.legacyMisses + " 次" :
            e.reason === "miss" ? e.missSessions + " 次练习出现误输 · " + e.seen + " 次出现中错 " + e.misses + " 次" :
            e.slowSessions + " 次练习出现停顿 · " + e.timed + " 次测速中偏慢 " + e.slow + " 次";
          (shown === 0 ? rows : more).push('<button class="insight-drill" data-insight="' + escape(id) + '" data-reason="' + reason + '" data-scope="' + escape(e.scope) +
            '"><span><b>' + escape(TypeInsights.keyName(e.target)) + '</b><small>' +
            escape(langLabel(e.scope) + " · " + detail) + '</small></span><span>巩固 →</span></button>');
          if (++shown === 3) break;
        }
      }
      return '<section><h3>' + title + '</h3>' + (rows.join("") || '<p>' + empty + '</p>') +
        (more.length ? '<details><summary>另有 ' + more.length + ' 项可巩固</summary>' + more.join("") + '</details>' : '') + '</section>';
    }
    return '<section class="ability-report" aria-label="能力分析"><h2>能力分析</h2><section class="personal-comparison"><h3>和以前的自己比</h3>' +
      (comparison ? comparisonHtml(comparison) : '<p>再完成一次同课、同轮的材料，就能对照速度、准确率和退格次数。</p>') +
      '</section>' + (historyFilter === "zh" ? '<p>中文练习按候选词上屏，以字速、准确率和退格次数作同课比较。</p>' :
      '<div class="ability-patterns">' + panel("miss","反复打错","还没有反复出现的误输。") +
      panel("slow","经常打得慢","还没有稳定出现的慢键或慢词。") + '</div>') + '<details><summary>这些结果怎么算？</summary>' +
      '<p>每个类别取最近 20 次常规练习。一次打错后连续退格或重试，只算这个位置首次误输。键和英文单词分别统计，单词包括代码标识符。旧记录可用于同课对照和跨次误输计数。</p>' +
      '<p>速度只统计直接输入的键，单词看词内击键间隔。与自己本次练习的节奏比较，过滤输入法组词、批量输入、退格纠错和超过两秒的停顿。至少两次练习重复出现同一情况，才列入巩固。</p>' +
      '</details></section>';
  }
  function renderHistory() {
    const all = historyFilter === "all";
    const items = history.filter(item => all || recordScope(item) === historyFilter).sort((a,b) => String(b.finishedAt).localeCompare(String(a.finishedAt)));
    const sumTime = items.reduce((sum,item) => sum + item.elapsedMs,0);
    let html = "";
    if (!items.length) {
      const label = all ? "" : escape(langLabel(historyFilter));
      html = '<div class="empty history-empty">' + icon("bars") + '<h2>还没有' + label + '训练记录</h2><p>完成一课后，回来查看速度和准确率，或重练刚才容易打错的片段。</p><button class="primary" id="first-practice">' + (all ? "去练习大厅选课" : "去" + label + "选课") + '</button></div>';
    } else {
      const thirdStat = all ? ["已练主题",new Set(items.map(item => activities.modeFor(recordScope(item)))).size,"个"] :
        ["最快速度",items.reduce((best,item) => Math.max(best,item.cpm ?? item.wpm),0),historyFilter === "zh" ? "字/分" : "WPM"];
      html = '<div class="summary-grid">' + [["完成练习",items.length,"次"],["累计用时",duration(sumTime),""],thirdStat].map(([name,value,unit]) =>
        '<div class="summary-card"><span>' + name + '</span><b>' + value + ' <small>' + unit + '</small></b></div>').join("") + '</div>';
      html += analysisHtml(items);
      let previousDay = "";
      for (const item of items) {
        const scope = recordScope(item);
        const date = new Date(item.finishedAt);
        const day = Number.isNaN(date.getTime()) ? "日期未知" : historyDay.format(date);
        if (previousDay !== day) {
          html += '<h2 class="history-head">' + day + '</h2>';
          previousDay = day;
        }
        const time = day === "日期未知" ? "—" : historyTime.format(date);
        html += '<button class="history-row" data-record="' + history.indexOf(item) + '"><time>' + time + '</time><span class="record-name"><b>' +
          escape(getLesson(scope,item.lessonId)?.title || item.lessonId) + '</b><small>' + langLabel(scope) +
          (foundationIds.has(item.lessonId) ? ' · 第 ' + (item.round === 2 ? 2 : 1) + ' 轮' : '') + ' · ' + duration(item.elapsedMs) +
          '</small></span><span class="record-score">' + (item.cpm ?? item.wpm) + ' ' + (scope === "zh" ? "字/分" : "WPM") + '<small>准确率 ' + accuracyLabel(item) + '</small></span>' + icon("forward") + '</button>';
      }
    }
    $("history-content").innerHTML = html;
    drawIcons($("history-content"));
  }
  function switchCollection(name) {
    collection = name;
    $("search").value = "";
    $("unit-filter").value = "";
    renderLibrary();
    updateSidebar();
    storeLocation(viewLocation());
  }
  $("path-tab").onclick = () => switchCollection("path");
  $("keywords-tab").onclick = () => switchCollection("keywords");
  function filterLibrary() {
    renderLibrary();
    storeLocation(viewLocation());
  }
  $("search").oninput = filterLibrary;
  $("unit-filter").onchange = () => { filterLibrary(); updateSidebar(); };
  $("course-list").onclick = e => {
    const button = e.target.closest("[data-lesson]");
    if (button) {
      const resume = button.classList.contains("resume-lesson");
      const id = button.dataset.lesson;
      const source = resume ? ".resume-lesson" : '#course-list [data-lesson="' + CSS.escape(id) + '"]:not(.resume-lesson)';
      openLesson(id, browseLanguage, resume ? button.dataset.route : collection === "keywords" ? "keywords" : "unit",
        resume ? Number(button.dataset.round) : null, source);
    }
    else if (e.target.id === "clear-search") {
      navigate("library", browseLanguage, {listing:{collection}});
      $("search").focus();
    }
  };
  $("history-content").onclick = e => {
    const drill = e.target.closest("[data-insight]");
    if (drill) {
      const {insight, scope, reason} = drill.dataset;
      openLesson(insight, scope, "unit", 1, '[data-insight="' + CSS.escape(insight) + '"][data-scope="' + CSS.escape(scope) + '"][data-reason="' + reason + '"]');
      return;
    }
    if (e.target.id === "first-practice") {
      if (historyFilter === "all") navigate("dashboard");
      else navigate("topic", historyFilter, {from:viewLocation("#first-practice")});
      return;
    }
    const button = e.target.closest("[data-record]");
    if (!button) return;
    const record = history[Number(button.dataset.record)];
    const source = '[data-record="' + button.dataset.record + '"]';
    const remedial = isArticle(record.language) || record.lessonId.startsWith("focus~") ? null : reviewId(record);
    const actions = [{ label:"完成" },{ label:"重练本课", primary:!remedial, action:() => {
      openLesson(record.lessonId, record.language, "unit", record.round || 1, source);
    } }];
    if (remedial) actions.push({ label:"复练易错片段", primary:true, action:() => openLesson(remedial, record.language, "unit", 1, source) });
    const older = history.filter(r => r.finishedAt < record.finishedAt).sort((a,b) => b.finishedAt.localeCompare(a.finishedAt));
    const comparison = TypeInsights.compare(record, older, recordScope);
    dialog("练习详情", reportHtml(record) + (comparison ? '<section class="personal-comparison"><h3>同课对照</h3>' + comparisonHtml(comparison) + '</section>' : ""), actions);
  };
  $("language").onchange = () => {
    const next = $("language").value;
    if (page === "history") navigate("history", undefined, {historyFilter:next});
    else if (page === "practice" && !getLesson(next, lessonId)) {
      navigate("library", next, {listing:{collection:lessonId.startsWith("kw-") ? "keywords" : "path"}});
    } else if (page === "practice") openLesson(lessonId, next, route);
    else if (page === "library") {
      const listing = librarySelection();
      if (!unitsFor(next).some(unit => unit.id === listing.unit)) listing.unit = "";
      navigate("library", next, {listing});
    }
    else navigate(page, next);
  };
  document.addEventListener("keydown", event => {
    if (event.repeat && event.key === "Enter" && event.target.closest?.("#topic button, #dashboard button")) {
      event.preventDefault();
      return;
    }
    if (event.code !== "KeyM" || !event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
        event.isComposing || composing || event.repeat || !$("menu").offsetWidth || document.querySelector("dialog[open]")) return;
    event.preventDefault();
    const opened = document.body.classList.contains("nav-open");
    navMenu(!opened, opened);
  });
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
  function isPracticeBackground(event) {
    return page === "practice" && state.status !== "complete" && event.button === 0 &&
      !document.body.classList.contains("nav-open") && !document.querySelector("dialog[open]") &&
      !event.composedPath().some(node => node instanceof Element &&
        node.matches("button,a,input,select,textarea,label,summary,details,nav,#sidebar,[contenteditable=true],[role=button]"));
  }
  // A mouse click outside the textarea normally blurs it before click arrives.
  // Keep native IME ownership through that pointer sequence.
  document.addEventListener("pointerdown", e => {
    if (isPracticeBackground(e) && composing && document.activeElement === field) e.preventDefault();
  });
  document.addEventListener("click", e => {
    if ((isPracticeBackground(e) && !window.getSelection()?.toString()) ||
        (e.target === field && page === "practice" && state.status === "paused")) focusEditor();
  });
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
    dialog("键盘手册", $("keyboard-handbook").innerHTML, [{ label:"关闭手册", primary:true, action:restore }], restore);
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
    if (e.key === "typecraft.reactions" || e.key === null) applyReactionSettings(read("reactions", {}));
    if (e.key === "typecraft.soundLevel" || e.key === null) {
      sound.setLevel(read("soundLevel", "off"));
      soundControl.value = sound.level;
    }
    if (e.key === "typecraft.afterLesson" || e.key === null) completion.setPolicy(read("afterLesson", "ask"));
    if (e.key === "typecraft.keyboardHands" || e.key === null) showHands(read("keyboardHands", true) !== false);
    if (page === "topic" && stores.all.some(store => e.key?.startsWith(store.draftsPrefix))) renderTopic();
    if (e.key === "typecraft.display" || e.key === null) applyDisplayOptions(read("display", {}));
    if (e.key === "typecraft.editorTheme" || e.key === null) applyTheme(read("editorTheme", "vscode"));
    if (e.key === "typecraft.correctionMode" || e.key === null) {
      engine.setCorrectionMode(read("correctionMode", "backspace") === "retry" ? "retry" : "backspace");
      $("correction-mode").value = engine.snapshot().correctionMode;
    }
    if (!stores.all.some(store => e.key?.startsWith(store.recordsPrefix))) return;
    readRecords();
    updateSidebar();
    if (page === "library") renderLibrary();
    if (page === "history") renderHistory();
    if (page === "dashboard") renderDashboard();
    if (page === "topic") renderTopic();
  });
  drawIcons();
  navigate("dashboard");
  window.TypeUpdateSession = {
    hold:completion.holdForUpdate,
    inRound:() => page === "practice" && !completedRecord,
    continueTyping() {
      if (page !== "practice" || completedRecord) return;
      appearance.open = false;
      focusEditor();
      notice("新版正在后台下载，练完本轮后自动更新。");
    },
    notify:notice,
    checkpoint(token) {
      if (!saveDraft()) throw new Error("练习进度尚未保存。");
      if (page === "practice" && !completedRecord) throw new Error("练完本轮后即可更新。");
      if (completedRecord && !localStorage.getItem(completedRecord.id)) throw new Error("本轮成绩尚未保存。");
      localStorage.setItem("typecraft.updateResume." + token, JSON.stringify({
        view:viewLocation(), record:page === "practice" ? completedRecord?.id : null
      }));
    },
    resume(token) {
      const key = "typecraft.updateResume." + token;
      const saved = JSON.parse(localStorage.getItem(key));
      if (!saved?.view || !Object.hasOwn(pageNames, saved.view.page)) return;
      restoreView(saved.view);
      if (saved.record && page === "practice") {
        const record = history.find(item => item.id === saved.record);
        if (record) { completedRecord = record; showCompletion(record); }
      }
      localStorage.removeItem(key);
      notice("更新完成，已恢复上次的位置。");
    }
  };
})();
