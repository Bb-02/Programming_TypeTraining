(() => {
  "use strict";

  const $ = id => document.getElementById(id);
  const { reviewId, keywords, foundationIds, minAccuracy, requiredRounds, qualifies } = window.TypeCatalog;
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
  const pageNames = { dashboard:"练习大厅", topic:"章节目录", practice:"跟打练习", history:"训练记录", settings:"设置", speed:"打字测速" };
  const paths = {
    external: "M6 18 18 6M7 6h11v11",
    issue: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 7v6m0 3.5h.01",
    star: "m12 2 3 6.5 7 1-5 5 .95 7L12 18l-6 3.5 1-7-5-5 7-1z",
    home: "m3 10 9-7 9 7v10H3z M9 20v-7h6v7",
    terminal: "M4 4h16v16H4z M7 9l3 3-3 3m6 0h4",
    panel: "M3 4h18v16H3z M9 4v16",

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
  let historyFilter = "all", historyKind = "all", historyTimeFilter = 0, historyLevel;
  let pendingRace = null;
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
  let listing = {collection:"path", query:"", unit:""};
  // Practice, records and settings return to their entry point, even after local changes.
  let origin = null;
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

  const langLabel = scope => activities.labels[scope] || scope;
  const recordFilter = $("history-filter");
  recordFilter.add(new Option("全部内容", "all"));
  const languageFilter = $("history-language");
  const timeFilter = $("history-time");
  const levelFilter = $("history-level");
  const resetFilter = $("history-reset");
  const speedEvent = value => Object.hasOwn(TypeSpeedTest.availableChallenges, value) ? value : Number(value);
  function addChoice(group, value, title) {
    const label = document.createElement("label");
    const input = document.createElement("input");
    input.type = "radio";
    input.name = group.id;
    input.id = group.id + "-" + value;
    input.value = value;
    input.className = "sr-only";
    const text = document.createElement("span");
    text.textContent = title;
    label.append(input, text);
    group.append(label);
  }
  addChoice(languageFilter, "all", "全部语言");
  for (const [scope, label] of Object.entries(TypeSpeedTest.labels)) addChoice(languageFilter, scope, label);
  addChoice(timeFilter, 0, TypeSpeedTest.challengesEnabled ? "全部模式" : "全部时长");
  for (const t of TypeSpeedTest.seconds) addChoice(timeFilter, t, t + " 秒");
  for (const [id, spec] of Object.entries(TypeSpeedTest.availableChallenges)) addChoice(timeFilter, id, spec.name);
  for (const scope of activities.scopes) recordFilter.add(new Option(langLabel(scope), scope));
  const sound = TypeSound.create();
  const reactions = TypeReactions.create({onVoiceActive:sound.setVoiceActive});
  const engine = TypeEngine.create({
    createTracker:(text, saved) => language === "zh" || !TypeInsights.ordinary({lessonId}) ? null :
      TypeInsights.tracker(text, saved, language !== "keyboard"),
    onChange: showState,
    onComplete: complete,
    onFeedback: cue => { if (cue !== "complete") sound.play(cue); },
    correctionMode: read("correctionMode", "backspace")
  });
  const field = $("typing");
  const editorView = TypeEditorView.create({ code: $("code"), scroll: $("editor-scroll"), field });
  field.addEventListener("pointerdown", sound.unlock, true);
  field.addEventListener("keydown", sound.unlock, true);
  $("sound-level").addEventListener("keydown", event => {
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
  const races = TypeSpeedRecords.create({read, write, onError:() => notice("成绩仅在当前窗口保留，本地存储不可用。")});
  const speed = TypeSpeedView.create({read, write, sound, reactions, records:races, notice, onExit:returnToOrigin});
  TypeSpeedReport.bindGraph($("race-analysis"));
  TypeSpeedReport.bindGraph($("dialog-body"));
  $("home-speed").onclick = () => navigate("speed", undefined, {from:viewLocation("#home-speed")});
  const dashboard = TypeDashboard.create({
    host: $("dashboard"),
    onMode(mode) {
      const scope = activities.scopeFor(mode, programLanguage);
      navigate("topic", scope, {from:{...viewLocation("#home-" + mode), scope}});
    }
  });
  const topic = TypeTopicDashboard.create({
    host:$("topic"), draftPosition,
    onChapter(id) {
      if (id === chapterId && !listing.query) return;
      completion.guardHeldKeys();
      storeLocation(viewLocation());
      listing = {collection:"path", query:"", unit:""};
      rememberChapter(id);
      renderTopic();
      storeLocation(viewLocation(), true);
    },
    onLanguage(lang) {
      // Each language remembers its own chapter, even when chapter IDs overlap.
      navigate("topic", lang, {listing:{...listing, unit:""}});
      $("dashboard-language").focus({preventScroll:true});
    },
    onStart(id, _, action, source) {
      const picked = action === "pick" || action === "resume-pick";
      const mode = picked ? resolveRoute(null, id) : "guided";
      const draft = action === "resume-pick" ? resumeFor(browseLanguage, item => item.id === id && item.route !== "guided") : null;
      openLesson(id, browseLanguage, draft?.route || mode, action === "first" ? 1 : draft?.round, source);
    },
    onFilter(next) {
      listing = next;
      topic.filter(listing);
      storeLocation(viewLocation());
    }
  });
  const workspaceNav = TypeWorkspaceNav.create({
    onHome:() => page === "speed" && origin?.page === "dashboard" ? returnToOrigin() : navigate("dashboard"),
    onTopic:() => openTopic(false),
    onSearch:() => openTopic(true),
    onHistory:() => navigate("history"),
    onBack:returnToOrigin,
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

  const settings = TypeSettings.create({read, write, sound, reactions, onDisplayChange() {
    if (state && page === "practice") editorView.locate(true);
  }});
  $("open-settings").onclick = () => {
    if (page !== "settings") navigate("settings", undefined, {from:viewLocation("#open-settings")});
  };
  $("settings-back").onclick = returnToOrigin;
  document.addEventListener("keydown", event => {
    if (page === "settings" && event.key === "Escape" && !event.isComposing && !event.defaultPrevented &&
        !event.repeat && !document.querySelector("dialog[open]")) {
      event.preventDefault();
      returnToOrigin();
    }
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
    if (s.status === "ready" && document.activeElement !== field) return "点击练习区继续";
    if (target === "\n") {
      if (lesson.format === "wordlist") return "按 Enter 换行，接着打下一行的词";
      return lesson.statementDrill ? "按 Enter 进入下一句" : isArticle(language) ? "按 Enter，开始下一" + textUnit(lesson) : "按 Enter 换行，继续下一行";
    }
    if (target === "\t") return "按 Tab 输入制表符";
    if (target === " ") {
      if (language === "zh" && lesson.format === "wordlist") return "按一次空格，接着打下一个词";
      const lineStart = s.text.lastIndexOf("\n", s.index - 1) + 1;
      if (material.indentWithTab && /^[ \t]*$/.test(s.text.slice(lineStart, s.index))) {
        const spaces = s.text.slice(s.index).match(/^ +/)[0].length;
        return "缩进还需 " + spaces + " 格，可按空格或 Tab";
      }
      return "按空格键";
    }
    if (/[^\x00-\x7f]/.test(target)) {
      if (language === "zh" && /\p{P}/u.test(target)) return "输入中文标点「" + target + "」";
      return chineseInputLabel(s) + "，选词后继续";
    }
    if (s.status === "ready") return "从「" + target + "」开始跟打";
    return "";
  }
  function chineseCpm(s) {
    const uncounted = lesson.format === "wordlist" ? /[ \n]/g : /\n/g;
    const characters = Array.from(s.text.slice(0, s.index).replace(uncounted, "")).length;
    return Math.round(characters * 60000 / Math.max(1000, s.elapsedMs));
  }
  function speedHint(s, chinese) {
    if (chinese) return "本轮平均每分钟打对的字数，含标点，不计词表分隔空格和换行。";
    const rate = s.elapsedMs >= 1000 && Number.isFinite(s.characters)
      ? "本轮平均 " + Math.round(s.characters * 60000 / s.elapsedMs) + " 字符/分。"
      : "WPM 表示每分钟输入的标准词数。";
    return rate + "每 5 个保留下来的正确字符算 1 个标准词，含空格和换行。";
  }
  function showState(s, gesture) {
    const previous = state;
    state = s;
    if (!lesson) return;
    if (page === "practice") reactions.observe(previous, s, gesture);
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
    const speedStat = $("wpm").closest(".stat");
    const hint = speedHint(s, language === "zh");
    if (speedStat.title !== hint) speedStat.title = hint;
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
    if (!previous || previous.index !== s.index || previous.text !== s.text) {
      $("editor-footer").style.setProperty("--typed", String(s.index / (s.text.length || 1)));
    }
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
    $("guide-title").classList.toggle("sr-only", !next.previousEdition);
    $("guide-title").textContent = next.previousEdition ? "旧版续练" : article ? languageView(next).guide : "课程指引";
    if (next.previousEdition) notice(next.format === "wordlist" ? "已接上旧版词表的进度。重新练习可切换到新版词表。" :
      "已恢复旧版进度。点击编辑器的「重新练习」可切到新版短句。");
    updateCodeNote();
    $("io-example").hidden = !next.example;
    $("io-example").open = false;
    $("example-program").open = false;
    $("example-program").hidden = !next.example?.source;
    $("example-program").querySelector("pre").textContent = next.example?.source || "";
    $("statement-reference").hidden = !next.reference;
    $("statement-reference").open = false;
    $("statement-reference").querySelector("summary").textContent = next.project ? "查看整章代码" : "查看原片段";
    $("statement-reference").querySelector("pre").textContent = next.reference || "";
    if (next.example) {
      $("example-in").textContent = next.example.input || "无需输入";
      $("example-out").textContent = next.example.output || "无输出";
    }
    composing = false;
    compositionText = "";
    displayedStep = -1;
    state = null;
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
  function openTopic(search) {
    const scope = currentScope();
    const id = page === "practice" ? lesson.originalId || lessonId : null;
    const chapter = unitsFor(scope).find(group => group.lessons.some(item => item.id === id));
    navigate("topic", scope, {chapterId:chapter?.id, listing:{collection:id?.startsWith("kw-") ? "keywords" : "path"}});
    if (search) $("search").focus();
    else if (id) topic.focusLesson(id);
  }
  function updateSidebar() {
    const selected = currentScope();
    const units = unitsFor(selected);
    const {completed,rounds} = learningProgress(history, selected);
    const words = activities.programs.includes(selected) ? keywords(selected) : [];
    history.filter(item => recordScope(item) === selected && item.lessonId.startsWith("kw-"))
      .forEach(item => completed.add(item.lessonId));
    workspaceNav.render({page,scope:selected,allHistory:page === "history" && (historyFilter === "all" || historyKind === "speed"),units,completed,rounds,keywords:words,
      originalId:language === selected ? lesson?.originalId : null,
      lessonId:language === selected && (lesson || prefs.lessonId) ? lessonId : null, lessonTitle:lesson?.title, topicLabel:langLabel(selected),
      fromRecords:origin?.page === "history",
      backLabel:page === "practice" || (page === "history" && origin && origin.page !== "dashboard") ? originLabel(origin) : ""});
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
    $("page-sub").textContent = history.length ? "" : "第一次练习，建议从「键盘基础」开始。";
    const modes = ["keyboard", "programming", "chinese", "english"];
    const counts = Object.fromEntries(modes.map(mode => [mode,
      learningProgress(history, activities.scopeFor(mode, programLanguage)).completed.size]));
    dashboard.render({mode:activities.modeFor(browseLanguage),language:programLanguage,counts});
  }
  function rememberChapter(id) {
    chapterId = id || null;
    write("chapter." + browseLanguage, chapterId);
  }
  function draftPosition({lesson, index}) {
    const stage = TypeCatalog.stageIndex(lesson, index);
    const line = (lesson.text || lesson.code).slice(0, index).split("\n").length;
    if (lesson.format === "wordlist") return "第 " + (wordIndex(lesson, index) + 1) + " 个词";
    if (stage >= 0) return "第 " + (stage + 1) + " 段";
    return "第 " + line + " " + (lesson.text ? textUnit(lesson) : "行");
  }
  function renderTopic() {
    const scope = browseLanguage;
    const { completed, rounds } = learningProgress(history, scope);
    const path = pathFor(scope);
    const languageDraft = isArticle(scope) && resumeFor(scope, item => item.route === "guided" && path.some(entry => entry.id === item.id));
    const id = languageDraft ? languageDraft.id : (path.find(item => !completed.has(item.id)) || path[0]).id;
    const variant = roundFor(id, scope, "guided");
    const draft = languageDraft || resumeFor(scope, item => item.id === id && item.round === variant && item.route === "guided");
    const pickedDraft = resumeFor(scope, item => item.route !== "guided" && item.route !== "keywords");
    const keywordDraft = activities.programs.includes(scope) && resumeFor(scope, item => item.route === "keywords");
    chapterId ||= unitsFor(scope).find(group => group.lessons.some(item => item.id === id))?.id;
    const words = activities.programs.includes(scope) ? keywords(scope) : [];
    const typedWords = new Set(history.filter(record => recordScope(record) === scope && record.lessonId.startsWith("kw-"))
      .map(record => record.lessonId));
    topic.render({mode:activities.modeFor(scope), scope, chapterId, rounds, listing, words, typedWords,
      lesson:getLesson(scope, id, variant), round:variant,
      completedCount:completed.size, total:path.length, completed, draft, pickedDraft, keywordDraft });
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
  function viewLocation(sourceFocus) {
    const scope = page === "practice" ? language : browseLanguage;
    if (page === "practice") return {page,scope,id:lessonId,route,round,origin};
    const active = document.activeElement;
    const focus = sourceFocus || (page === "topic" && topic.focusSelector(active)) ||
      (active?.id && ($(page).contains(active) || active.closest(".topbar")) ? "#" + CSS.escape(active.id) : null);
    const here = {page,scope,scroll:window.scrollY,focus};
    if (origin) here.origin = origin;
    if (page === "history") Object.assign(here, {historyFilter, historyKind, historyTimeFilter, historyLevel,
      expanded:expandedReports()});
    if (page === "topic") Object.assign(here, {chapterId, listing});
    return here;
  }
  function originLabel(view) {
    if (view?.page === "speed") return "返回测速";
    if (view?.page === "practice") return "返回练习";
    if (view?.page === "history") return "返回训练记录";
    if (view?.listing?.query?.trim()) return "返回搜索结果";
    if (view?.listing?.collection === "keywords") return "返回关键字专练";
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
    origin = view.origin || null;
    if (view.page === "practice") {
      openLesson(view.id, view.scope, view.route, view.round, null, true);
      return;
    }
    // Updates from 1.9 and earlier may contain the retired catalog page.
    if (view.page === "library") view = {...view, page:"topic", chapterId:view.listing?.unit || null, focus:"#search", scroll:0};
    navigate(view.page, view.scope, {listing:view.listing, chapterId:view.chapterId, historyFilter:view.historyFilter,
      historyKind:view.historyKind, historyTimeFilter:view.historyTimeFilter, historyLevel:view.historyLevel,
      expanded:view.expanded, restoring:true});
    const target = view.focus && document.querySelector(view.focus);
    const section = target?.closest(".topic-drill-group details, .ability-patterns details");
    if (section) section.open = true;
    if (page !== "speed" && target?.offsetWidth) target.focus({preventScroll:true});
    window.scrollTo({top:view.scroll || 0, behavior:"instant"});
  }
  function returnToOrigin() {
    if (origin && window.history.state?.typecraft === sessionKey && window.history.state.view?.page === page) {
      window.history.back();
    } else if (origin) {
      restoreView(origin);
      storeLocation(viewLocation());
    } else navigate("dashboard");
  }
  function viewingRound() {
    return page === "practice" || (page === "settings" && origin?.page === "practice");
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
    const leftRound = viewingRound() && next !== "practice" && next !== "settings";
    if (previous === "settings" && next !== "settings") settings.stopPreview();
    if (!options.restoring) {
      storeLocation(oldLocation);
      if (next !== previous) origin = ["practice", "history", "settings", "speed"].includes(next) ? oldLocation : null;
    }
    if (previous === "speed" && next !== "speed") speed.leave(next === "settings" || next === "history");
    if (next !== "practice" && previous === "practice") {
      reactions.stop();
      if (state.status === "running") engine.pause("blur");
      saveDraft();
    }
    if (next !== "practice") setWide(false);
    if (next === "history") {
      historyKind = ["course", "speed"].includes(options.historyKind) ? options.historyKind : "all";
      historyTimeFilter = historyKind === "speed" && (TypeSpeedTest.seconds.includes(options.historyTimeFilter) || Object.hasOwn(TypeSpeedTest.availableChallenges, options.historyTimeFilter)) ? options.historyTimeFilter : 0;
      historyLevel = historyKind === "speed" && options.historyFilter === "zh" &&
        Number.isInteger(options.historyLevel) && options.historyLevel >= 0 &&
        options.historyLevel <= races.unlockedLevel() ? options.historyLevel : undefined;
      const available = historyKind === "speed" ? Object.keys(TypeSpeedTest.labels) : activities.scopes;
      historyFilter = available.includes(options.historyFilter) ? options.historyFilter : "all";
    } else if (next !== "settings") {
      selectScope(requestedScope || (previous === "practice" || next === "practice" ? language : browseLanguage));
    }
    page = next;
    const scope = currentScope();
    const units = unitsFor(scope);
    const allLessons = pathFor(scope);
    const programming = activities.modeFor(scope) === "programming";
    if (page === "topic") {
      completion.guardHeldKeys();
      const filter = options.listing;
      listing = {
        collection:programming && filter?.collection === "keywords" ? "keywords" : "path",
        query:filter?.query || "",
        unit:filter?.query && units.some(unit => unit.id === filter.unit) ? filter.unit : ""
      };
      const choice = options.chapterId === undefined ? read("chapter." + scope, null) : options.chapterId;
      const chapter = ({syntax:"values", bubble:"algorithms", comments:"naming"})[choice] || choice;
      rememberChapter(units.some(unit => unit.id === chapter) ? chapter : null);
    }
    for (const name of Object.keys(pageNames)) $(name).hidden = name !== page;
    $("page-title").textContent = page === "practice" ? lesson.title : pageNames[page];
    $("page-sub").textContent = "";
    if (page === "practice") {
      const unit = units.find(unit => unit.lessons.some(item => item.id === lessonId));
      const position = allLessons.findIndex(item => item.id === lessonId);
      $("page-sub").textContent = lesson.format === "wordlist" ? lesson.wordCount + " 个词" :
        isArticle(scope) ? lesson.paragraphCount + " " + textUnit(lesson) + " · " +
        (scope === "zh" ? lesson.characterCount + " 字符" : lesson.wordCount + " 词") : position >= 0 ?
        (route === "guided" ? "按顺序学" : "自选练习") + " · 第 " + (position + 1) + " / " + allLessons.length + " 课" +
        (foundationIds.has(lessonId) ? " · 第 " + round + " / " + requiredRounds + " 轮" : " · " + unit.title) :
        (lessonId.startsWith("focus~") ? "能力分析 · 专项巩固" : lessonId.startsWith("review~") ? "易错片段复练" : langLabel(scope) + " · 关键字专练");
    } else if (page === "settings") {
      $("settings-back").querySelector(".settings-back-label").textContent = originLabel(origin);
    } else if (page === "topic") {
      $("page-title").textContent = programming ? "编程练习" : langLabel(scope);
    }
    if (page === "history") renderHistory(options.expanded);
    if (page === "dashboard") renderDashboard();
    if (page === "topic") renderTopic();
    updateSidebar();
    const fromDrawer = document.body.classList.contains("nav-open");
    navMenu(false);
    window.scrollTo(0, 0);
    if (page === "practice") {
      if (previous === "settings" && state.pausedBy === "manual") {
        field.focus({preventScroll:true});
        editorView.locate(true);
      } else focusEditor();
      followKey(state);
    }
    if (page === "dashboard") dashboard.focusPrimary();
    else if (page === "speed") {
      speed.enter(options.restoring, pendingRace, origin?.page === "history");
      pendingRace = null;
    }
    else if (page === "topic") topic.focusOverview();
    else if (page !== "practice" && (fromDrawer || previous !== page)) {
      $("page-title").tabIndex = -1;
      $("page-title").focus({ preventScroll:true });
    }
    const changedTopic = page === "topic" && (oldLocation.chapterId !== chapterId || oldLocation.scope !== scope);
    if (!options.restoring) storeLocation(viewLocation(), previous !== next || changedTopic);
    if (leftRound) window.dispatchEvent(new Event("typecraft-left-practice"));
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
    ].map(([value, label], i) => "<div" + (i === 0 ? ' title="' + escape(speedHint(record, record.cpm != null)) + '"' : "") +
      "><b>" + escape(value) + "</b><span>" + label + "</span></div>").join("");
    const feedback = misses.length ? "易错目标键　" + misses.map(([char,count]) => escape(readable(char)) + " × " + count).join("　") :
      record.errors ? "多输入的结尾字符也会计入错误数。" : "";
    const scope = recordScope(record);
    const heading = includeTitle ? '<p><strong>' + escape(getLesson(scope,record.lessonId)?.title || "") + '</strong> · ' +
      escape(langLabel(scope)) + '</p>' : "";
    const corrections = record.errors || record.backspaces || replaced ?
      "<p>误输 " + record.errors + " 次，退格 " + record.backspaces + " 次" + replaced + "。</p>" : "";
    return heading + '<div class="results">' + scoreSummary + "</div>" + corrections + (feedback ? "<p>" + feedback + "</p>" : "");
  }
  function continuationFor(record) {
    if (lessonId.startsWith("focus~")) return {returnToSource:true, label:originLabel(origin), note:"巩固片段已完成。"};
    const base = lesson.originalId || lessonId;
    const unit = unitsFor(language).find(item => item.lessons.some(course => course.id === base));
    if (isArticle(language)) {
      if (unit?.nextLabel && origin?.page !== "history") {
        const index = unit.lessons.findIndex(item => item.id === base);
        const next = unit.lessons[index + 1];
        if (next) return {id:next.id, label:unit.nextLabel, note:"接下来 · " + next.title};
      }
      if (lesson.format === "wordlist" || lesson.format === "vocabulary") {
        return {returnToSource:true, label:originLabel(origin), note:(lesson.format === "wordlist" ? "这张词表" : "这个场景") + "已练完。"};
      }
      return { returnToSource:true, label:originLabel(origin), note:"全文已完成，共 " + lesson.paragraphCount + " 段。" };
    }
    const mastery = learningProgress(history, language);
    const drill = route === "guided" && foundationIds.has(lessonId);
    if (drill && !mastery.completed.has(lessonId)) {
      if (round === 1 && qualifies(record)) {
        return { id:lessonId, variant:2, label:"进入巩固练习", note:"第一轮已达标，换组材料巩固指法。" };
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
    return { returnToSource:true, label:originLabel(origin), note:word ? "已练到当前语言的最后一个词条。" : "已练到本章最后一课。" };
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
        if (next.returnToSource) returnToOrigin();
        else navigate("topic", language, {chapterId:null});
      },
      repeat:() => { loadLesson(lessonId, language, true, route, round); navigate("practice"); },
      review:remedial ? () => openLesson(remedial, language, suggestion ? "unit" : route) : null,
      home:() => navigate("dashboard")
    });
  }
  function complete(result, finalState) {
    const materialVersion = lesson.materialVersion || (lessonId.endsWith("~v4") ? 4 : lessonId.endsWith("~v3") ? 3 :
      lesson.legacyText || lessonId.endsWith("~v2") ? 2 : 1);
    if (language === "zh") result = { ...result, cpm:chineseCpm(finalState) };
    const lastResult = stores.forScope(language).saveResult(
      { ...result, language, lessonId, round, route, materialVersion },
      { group:language, id:draftId(lessonId, round) }
    );
    const personalBest = TypeInsights.isPersonalBest(lastResult, history, recordScope);
    history.push(lastResult);
    pendingEnglish = language === "zh" || inputLanguage(state) === "en";
    write("returnEnglish", pendingEnglish);
    updateSidebar();
    showCompletion(lastResult);
    if (!reactions.finishRound(personalBest)) sound.play("complete");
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
    return '<section class="ability-report" aria-label="能力分析">' +
      (comparison ? '<section class="personal-comparison"><h2>同课对比</h2>' + comparisonHtml(comparison) + '</section>' :
        '<p>再练一次相同的内容，就能对比速度、准确率和退格次数。</p>') +
      patternHtml(findings) + courseBasis() + '</section>';
  }
  function insightDrill(e, detail, speed) {
    const id = speed ? "focus~speed~" + e.kind + "~" + e.target : TypeInsights.focusId(e.record, e.kind, e.target);
    if (!getLesson(e.scope,id)) return "";
    return '<button class="insight-drill" data-insight="' + escape(id) + '" data-reason="' + e.reason + '" data-scope="' + escape(e.scope) +
      '"><span><b>' + escape(TypeInsights.keyName(e.target)) + '</b><small>' +
      escape(speed ? detail : langLabel(e.scope) + " · " + detail) + '</small></span><span>巩固 →</span></button>';
  }
  function patternHtml(findings, speed = false) {
    function panel(reason, title) {
      const choices = findings.filter(e => reason === "slow" ? e.reason === "slow" : e.reason !== "slow");
      const rows = [], more = [];
      for (const kind of ["keys","words"]) {
        let shown = 0;
        for (const e of choices.filter(e => e.kind === kind)) {
          const detail = speed ? (reason === "miss" ? e.missSessions + " 局出错 · " + e.seen + " 次中错 " + e.misses + " 次" :
            e.slowSessions + " 局偏慢 · " + e.timed + " 次中慢 " + e.slow + " 次") :
            e.reason === "legacy" ? e.legacySessions + " 次旧练习中共误输 " + e.legacyMisses + " 次" :
            e.reason === "miss" ? e.missSessions + " 次练习出现误输 · " + e.seen + " 次出现中错 " + e.misses + " 次" :
            e.slowSessions + " 次练习出现停顿 · " + e.timed + " 次测速中偏慢 " + e.slow + " 次";
          const drill = insightDrill(e, detail, speed);
          if (!drill) continue;
          (shown === 0 ? rows : more).push(drill);
          if (++shown === 3) break;
        }
      }
      if (!rows.length) return "";
      return '<section><h3>' + title + '</h3>' + rows.join("") +
        (more.length ? '<details><summary>另有 ' + more.length + ' 项可巩固</summary>' + more.join("") + '</details>' : '') + '</section>';
    }
    const patterns = panel("miss", "反复打错") + panel("slow", "经常打得慢");
    return patterns ? '<div class="ability-patterns">' + patterns + '</div>' : "";
  }
  function courseBasis() {
    return '<details><summary>分析依据</summary>' +
      '<p>只对比同一课、同一轮、同一版本的成绩。中文练习按候选词上屏，比较字速、准确率和退格次数。</p>' +
      '<p>每个类别取最近 20 次常规练习。一次打错后连续退格或重试，只算这个位置首次误输。键和英文单词分别统计，单词包括代码标识符。旧记录可用于同课对照和跨次误输计数。</p>' +
      '<p>速度只统计直接输入的键，单词看词内击键间隔。与自己本次练习的节奏比较，过滤输入法组词、批量输入、退格纠错和超过两秒的停顿。至少两次练习重复出现同一情况，才列入巩固。</p>' +
      '</details>';
  }
  function expandedReports() {
    return Array.from($("history-content").querySelectorAll("details[id][open]"), el => el.id);
  }
  function renderHistory(expanded) {
    const all = historyFilter === "all";
    const speedOnly = historyKind === "speed";
    for (const button of $("history").querySelectorAll("[data-kind]")) {
      button.setAttribute("aria-pressed", button.dataset.kind === historyKind);
    }
    recordFilter.hidden = speedOnly;
    recordFilter.value = historyFilter;
    languageFilter.hidden = timeFilter.hidden = !speedOnly;
    resetFilter.hidden = all && !historyTimeFilter;
    if (speedOnly) {
      $("history-language-" + historyFilter).checked = true;
      $("history-time-" + historyTimeFilter).checked = true;
    }
    const unlocked = races.unlockedLevel();
    levelFilter.hidden = !speedOnly || historyFilter !== "zh" || !unlocked;
    if (!levelFilter.hidden) {
      levelFilter.replaceChildren(new Option("全部词库", ""),
        ...TypeSpeedTest.levels.slice(0, unlocked + 1).map((name,i) => new Option(name + "词库", i)));
      levelFilter.value = historyLevel ?? "";
    }
    const courses = speedOnly ? [] : history.filter(item => all || recordScope(item) === historyFilter)
      .sort((a,b) => String(b.finishedAt).localeCompare(String(a.finishedAt)));
    const runs = historyKind === "course" ? [] : races.select(historyFilter, historyTimeFilter, historyLevel);
    const items = [...courses, ...runs].sort((a,b) => Date.parse(b.finishedAt) - Date.parse(a.finishedAt));
    const totals = TypeSpeedRecords.summarize(runs);
    const sumTime = courses.reduce((sum,item) => sum + item.elapsedMs, totals.ms);
    let html = "";
    if (!items.length && speedOnly) {
      html = '<div class="empty history-empty">' + icon("bars") + '<h2>还没有符合条件的测速记录</h2><p>完成一局后，这里会显示成绩。</p><button class="primary" id="first-race">开始测速</button></div>';
    } else if (!items.length) {
      const label = all ? "" : escape(langLabel(historyFilter));
      html = '<div class="empty history-empty">' + icon("bars") + '<h2>还没有' + label + '训练记录</h2><p>完成一次练习后，就能在这里查看成绩。</p><button class="primary" id="first-practice">' + (all ? "去大厅选课" : "去" + label + "选课") + '</button></div>';
    } else {
      const stats = [["累计用时",duration(sumTime),""]];
      if (speedOnly) {
        stats.unshift(["完成测速", runs.length, "局"], ["准确率", totals.accuracy, "%"]);
      } else if (historyKind === "all") {
        stats.unshift(["课程练习",courses.length,"次"], ["打字测速",runs.length,"局"]);
        stats.push(["训练天数",new Set(items.map(r => new Date(r.finishedAt).toDateString())).size,"天"]);
      } else {
        stats.unshift(["完成练习",courses.length,"次"], all ?
          ["已练主题",new Set(courses.map(item => activities.modeFor(recordScope(item)))).size,"个"] :
          ["最快速度",courses.reduce((best,item) => Math.max(best,item.cpm ?? item.wpm),0),historyFilter === "zh" ? "字/分" : "WPM"]);
      }
      const summary = stats.map(([name,value,unit]) =>
        '<span class="summary-card"><span>' + name + '</span><b>' + value + ' <small>' + unit + '</small></b></span>').join("");
      html = speedOnly && all && !historyTimeFilter && totals.stats.length > 1 ?
        TypeSpeedReport.overview(summary, runs, unlocked, insightDrill) : '<div class="summary-grid">' + summary + '</div>';
      if (speedOnly) html += TypeSpeedReport.groups(totals.stats, races, patternHtml);
      if (courses.length && (historyKind === "course" || !runs.length)) html += analysisHtml(courses);
      let previousDay = "";
      for (const item of items) {
        const date = new Date(item.finishedAt);
        const day = Number.isNaN(date.getTime()) ? "日期未知" : historyDay.format(date);
        if (previousDay !== day) {
          html += '<h2 class="history-head">' + day + '</h2>';
          previousDay = day;
        }
        const time = day === "日期未知" ? "—" : historyTime.format(date);
        if (!item.lessonId) {
          html += TypeSpeedReport.row(item, escape(item.id), time, icon("forward"), unlocked);
          continue;
        }
        const scope = recordScope(item);
        html += '<button class="history-row" data-record="' + history.indexOf(item) + '"><time>' + time + '</time><span class="record-name"><b>' +
          escape(getLesson(scope,item.lessonId)?.title || item.lessonId) + '</b><small>' + langLabel(scope) +
          (foundationIds.has(item.lessonId) ? ' · 第 ' + (item.round === 2 ? 2 : 1) + ' 轮' : '') + ' · ' + duration(item.elapsedMs) +
          '</small></span><span class="record-score">' + (item.cpm ?? item.wpm) + ' ' + (scope === "zh" ? "字/分" : "WPM") + '<small>准确率 ' + accuracyLabel(item) + '</small></span>' + icon("forward") + '</button>';
      }
    }
    $("history-content").innerHTML = html;
    if (expanded) for (const set of $("history-content").querySelectorAll("details[id]")) set.open = expanded.includes(set.id);
    drawIcons($("history-content"));
  }
  function filterHistory(kind, scope = "all", seconds = 0, level) {
    navigate("history", undefined, {historyKind:kind, historyFilter:scope, historyTimeFilter:seconds, historyLevel:level});
  }
  $("history").querySelector(".record-tabs").onclick = e => {
    const kind = e.target.dataset.kind;
    if (kind && (kind !== historyKind || kind === "all")) filterHistory(kind);
  };
  resetFilter.onclick = () => {
    filterHistory(historyKind);
    (historyKind === "speed" ? $("history-language-all") : recordFilter).focus({preventScroll:true});
  };
  recordFilter.onchange = () => filterHistory(historyKind, recordFilter.value);
  languageFilter.onchange = e => filterHistory("speed", e.target.value, historyTimeFilter);
  timeFilter.onchange = e => filterHistory("speed", historyFilter, speedEvent(e.target.value), historyLevel);
  levelFilter.onchange = () => filterHistory(historyKind, historyFilter, historyTimeFilter,
    levelFilter.value === "" ? undefined : Number(levelFilter.value));
  function startRace(scope, duration, replay, focus, level) {
    pendingRace = {scope, duration, replay, level};
    navigate("speed", undefined, {from:viewLocation(focus)});
  }
  $("history-content").onclick = e => {
    if (e.target.id === "first-race") {
      startRace(historyFilter === "all" ? speed.options().scope : historyFilter,
        historyTimeFilter || speed.options().duration, null, "#first-race", historyLevel);
      return;
    }
    const group = e.target.closest(".group-test");
    if (group) {
      startRace(group.dataset.scope, speedEvent(group.dataset.duration), null,
        "#" + group.closest(".speed-set").id + " .group-test", Number(group.dataset.level));
      return;
    }
    const race = e.target.closest("[data-race]");
    if (race) {
      const r = races.select().find(item => item.id === race.dataset.race);
      if (!r) return;
      const same = races.select(r.scope, TypeSpeedTest.eventFor(r), r.level ?? 0);
      const previous = same.find(item => item.id === r.opponentId) || same[same.indexOf(r) + 1];
      const start = replay => startRace(r.scope, TypeSpeedTest.eventFor(r), replay, '[data-race="' + CSS.escape(r.id) + '"]', r.level ?? 0);
      dialog(TypeSpeedReport.mode(r, races.unlockedLevel()), TypeSpeedReport.detail(r, previous), [
        {label:"关闭"}, {label:r.challenge === "daily" ? "今日挑战" : "换题测速", action:() => start(null)}, {label:"重打原题", primary:true, action:() => start(r)}
      ]);
      return;
    }
    const drill = e.target.closest("[data-insight]");
    if (drill) {
      const {insight, scope, reason} = drill.dataset;
      const set = drill.closest(".speed-set, #speed-overview");
      openLesson(insight, scope, "unit", 1, (set ? "#" + set.id + " " : "") +
        '[data-insight="' + CSS.escape(insight) + '"][data-scope="' + CSS.escape(scope) + '"][data-reason="' + reason + '"]');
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
    if (document.hidden) {
      if (state?.status === "running") engine.pause("blur");
      settings.stopPreview();
      saveDraft();
    }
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
    settings.sync(e.key);
    if (e.key === "typecraft.afterLesson" || e.key === null) completion.setPolicy(read("afterLesson", "ask"));
    if (e.key === "typecraft.keyboardHands" || e.key === null) showHands(read("keyboardHands", true) !== false);
    if (page === "topic" && stores.all.some(store => e.key?.startsWith(store.draftsPrefix))) renderTopic();
    if (e.key === "typecraft.correctionMode" || e.key === null) {
      engine.setCorrectionMode(read("correctionMode", "backspace") === "retry" ? "retry" : "backspace");
      $("correction-mode").value = engine.snapshot().correctionMode;
    }
    if (e.key?.startsWith(races.prefix)) {
      races.refresh();
      speed.personal();
      if (page === "history") renderHistory(expandedReports());
      return;
    }
    if (!stores.all.some(store => e.key?.startsWith(store.recordsPrefix))) return;
    readRecords();
    updateSidebar();
    if (page === "history") renderHistory(expandedReports());
    if (page === "dashboard") renderDashboard();
    if (page === "topic") renderTopic();
  });
  drawIcons();
  navigate("dashboard");
  window.TypeUpdateSession = {
    hold:completion.holdForUpdate,
    inRound:() => viewingRound() && !completedRecord,
    continueTyping() {
      if (!viewingRound() || completedRecord) return;
      if (page === "settings") returnToOrigin();
      else focusEditor();
      notice("新版正在后台下载，练完本轮后自动更新。");
    },
    notify:notice,
    checkpoint(token) {
      if (!saveDraft()) throw new Error("练习进度尚未保存。");
      if (viewingRound() && !completedRecord) throw new Error("练完本轮后即可更新。");
      if (completedRecord && !localStorage.getItem(completedRecord.id)) throw new Error("本轮成绩尚未保存。");
      localStorage.setItem("typecraft.updateResume." + token, JSON.stringify({
        view:page === "settings" ? origin : viewLocation(), record:viewingRound() ? completedRecord?.id : null
      }));
    },
    resume(token) {
      const key = "typecraft.updateResume." + token;
      const saved = JSON.parse(localStorage.getItem(key));
      if (!saved?.view || (saved.view.page !== "library" && !Object.hasOwn(pageNames, saved.view.page))) return;
      // Rebuild the back path in the new WebView, including a drill opened from records.
      const parents = [];
      for (let parent = saved.view.origin; parent; parent = parent.origin) parents.unshift(parent);
      for (const parent of parents) storeLocation(parent, true);
      restoreView(saved.view);
      if (saved.record && page === "practice") {
        const record = history.find(item => item.id === saved.record);
        if (record) { completedRecord = record; showCompletion(record); }
      }
      storeLocation(viewLocation(), true);
      localStorage.removeItem(key);
      notice("更新完成，已恢复上次的位置。");
    }
  };
})();
