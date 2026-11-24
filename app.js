(() => {
  "use strict";

  const $ = id => document.getElementById(id);
  const { languages, units, getLesson, reviewId, keywords } = window.TypeCatalog;
  const allLessons = units.flatMap(unit => unit.lessons);
  const wordsByLanguage = new Map(languages.map(({id}) =>
    [id, new Set(keywords(id).map(word => word.title))]
  ));
  const pageNames = { practice: "练习工作台", library: "课程库", history: "训练记录" };
  const paths = {
    terminal: "M4 4h16v16H4z M7 9l3 3-3 3m6 0h4",
    panel: "M3 4h18v16H3z M9 4v16",
    library: "M3 5h4v15H3z M9 5h4v15H9z M15 6l3-1 4 14-3 1z",
    bars: "M3 20h18 M5 16v-4m6 4V5m6 11V9",
    graduation: "m2 9 10-5 10 5-10 5z M6 12v5q6 5 12 0v-5 M21 10v6",
    help: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M9 9a3 3 0 0 1 6 0c0 3-3 2-3 5 M12 17h.01",
    code: "m7 7-5 5 5 5m10-10 5 5-5 5m-4-14-2 18",
    "chevron-down": "m6 9 6 6 6-6",
    palette: "M12 3a9 9 0 1 0 0 18h1a2 2 0 0 0 1.5-3.2 1.7 1.7 0 0 1 1.3-2.8H18a3 3 0 0 0 3-3 9 9 0 0 0-9-9z M7.5 10h.1m3.2-3.6h.1m4.4.7h.1m2.5 3.1h.1",
    gauge: "M3 18a10 10 0 1 1 18 0z M12 14l4-6 M5.5 12l1.5.5m.5-6 1 1.5m4-3v2m5.5 5.5 1.5-.5",
    crosshair: "M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0 M12 2v4m0 12v4M2 12h4m12 0h4 M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
    braces: "M8 3H6q-2 0-2 2v4q0 3-2 3 2 0 2 3v4q0 2 2 2h2 M16 3h2q2 0 2 2v4q0 3 2 3-2 0-2 3v4q0 2-2 2h-2",
    timer: "M20 14a8 8 0 1 1-16 0 8 8 0 0 1 16 0 M9 2h6m-3 0v4m6 2 2-2m-8 4v4l2 1",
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
  let browseLanguage = language;
  let lessonId = getLesson(language, prefs?.lessonId) ? prefs.lessonId : allLessons[0].id;
  let lesson;
  let page = "practice";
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
  let state, glyphs = [], renderedIndex = -1, renderedWrong = null, composing = false;
  let compositionText = "", draftTimer = null;
  const duration = ms => {
    const seconds = Math.floor(Math.max(0, ms) / 1000);
    return String(Math.floor(seconds / 60)).padStart(2, "0") + ":" + String(seconds % 60).padStart(2, "0");
  };
  const finished = (id, lang) => history.some(item => item.lessonId === id && item.language === lang);
  const langLabel = lang => languages.find(entry => entry.id === lang)?.label || lang;
  const engine = TypeEngine.create({ onChange: showState, onComplete: complete });
  const field = $("typing");
  const mistake = document.createElement("span");
  mistake.className = "mistyped";
  mistake.title = "刚刚误输的字符，按退格键纠正";
  TypeKeyboard.mount($("keyboard"));
  engine.bind(field);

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
  function buildCode() {
    glyphs = [];
    const fragment = document.createDocumentFragment();
    lesson.code.split("\n").forEach((line, i, lines) => {
      const row = document.createElement("div");
      row.className = "code-line";
      const number = document.createElement("span");
      number.className = "ln";
      number.textContent = i + 1;
      const source = document.createElement("span");
      source.className = "source";
      const types = highlight(line, i);
      let offset = 0;
      for (const char of line) {
        const span = document.createElement("span");
        span.className = types[offset];
        span.textContent = char;
        if (char === " ") span.dataset.cue = "·";
        if (char === "\t") span.dataset.cue = "⇥";
        source.append(span);
        for (let j = 0; j < char.length; j++) glyphs.push(span);
        offset += char.length;
      }
      const end = document.createElement("span");
      end.className = "eol";
      if (i < lines.length - 1) end.dataset.cue = "↵";
      source.append(end);
      glyphs.push(end);
      row.append(number, source);
      fragment.append(row);
    });
    $("code").replaceChildren(fragment);
    $("editor-scroll").scrollTo(0, 0);
    renderedIndex = -1;
    renderedWrong = null;
  }
  function locate(reveal = false) {
    const target = glyphs[state?.index];
    if (!target || page !== "practice") return;
    const scroll = $("editor-scroll");
    const rect = target.getBoundingClientRect(), area = scroll.getBoundingClientRect();
    const x = rect.left - area.left + scroll.scrollLeft;
    const y = rect.top - area.top + scroll.scrollTop;
    field.style.left = x + "px";
    field.style.top = y + "px";
    if (!reveal) return;
    if (y < scroll.scrollTop) scroll.scrollTop = Math.max(0, y - 12);
    if (y + rect.height > scroll.scrollTop + scroll.clientHeight) scroll.scrollTop = y + rect.height - scroll.clientHeight + 10;
    if (x < scroll.scrollLeft + 4) scroll.scrollLeft = Math.max(0, x - 48);
    if (x + rect.width > scroll.scrollLeft + scroll.clientWidth - 8) scroll.scrollLeft = x + rect.width - scroll.clientWidth + 14;
  }
  function followKey(s) {
    const char = s.wrong ? "\b" : lesson.code.slice(s.index)[Symbol.iterator]().next().value || "";
    TypeKeyboard.update(char, { composing });
    const { key, hand, finger, shift } = TypeKeyboard.describe(char);
    const ime = key === "中文输入法";
    $("key-prompt").textContent = s.wrong ? "先纠错" : ime ? "待输入文字" : char ? "下一键" : "完成";
    $("next-key").textContent = ime ? char : key === "Backspace" ? "⌫" : key === "Enter" ? "↵" : key === "Space" ? "␣" : shift ? char : key || "✓";
    const other = hand === "左手" ? "右" : "左";
    $("next-finger").textContent = ime ? "中文输入法 · 确认候选词" : char ? hand + " · " + finger + (shift ? " ＋ " + other + " Shift" : "") : "本课已完成";
    const upcoming = [...lesson.code.slice(s.index)].slice(0, 7);
    const visibleKey = key => ({ " ": "␣", "\t": "⇥", "\n": "↵", "\b": "⌫" })[key] || key;
    if (s.wrong) upcoming.unshift("\b");
    $("sequence").innerHTML = upcoming.slice(0, 7).map((key, i) => {
      const current = i === 0 ? (s.wrong ? 'class="error"' : 'class="current"') : "";
      return "<kbd " + current + ">" + escape(visibleKey(key)) + "</kbd>";
    }).join("");
  }
  function inputHint(s) {
    if (s.status === "paused") return "已暂停，点击代码继续";
    if (s.status === "complete") return "本课已完成";
    if (composing) return compositionText ? "正在组词　" + compositionText : "确认候选词后，文字会在原位显色";
    if (s.wrong) return "误输「" + s.wrong.slice(-8).replace(/\n/g, "↵") + "」，按退格键纠正";

    const target = String.fromCodePoint(s.text.codePointAt(s.index));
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
    $("wpm").textContent = s.wpm;
    $("accuracy").textContent = s.accuracy;
    $("progress").textContent = [...s.text.slice(0, s.index)].length;
    $("elapsed").textContent = duration(s.elapsedMs);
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
    const bad = Boolean(s.wrong);
    $("editor-footer").classList.toggle("error", bad);
    $("input-hint").textContent = inputHint(s);
    if (renderedIndex === s.index && renderedWrong === s.wrong) return;
    mistake.remove();
    if (renderedIndex >= 0) {
      glyphs[renderedIndex]?.classList.remove("here", "bad");
      glyphs[renderedIndex]?.closest(".code-line").classList.remove("active-line");
    }
    const from = Math.max(0, Math.min(renderedIndex, s.index));
    const to = Math.max(s.index, renderedIndex);
    for (let n = from; n <= to; n++) glyphs[n]?.classList.toggle("typed", n < s.index);
    const target = glyphs[s.index];
    if (target && s.status !== "complete") {
      if (bad) {
        mistake.textContent = [...s.wrong].slice(-6).join("").replace(/ /g, "␣").replace(/\n/g, "↵").replace(/\t/g, "⇥");
        target.before(mistake);
      }
      target.classList.add("here");
      target.classList.toggle("bad", bad);
      target.closest(".code-line").classList.add("active-line");
    }
    const lines = s.text.slice(0, s.index).split("\n");
    const line = lines.length;
    $("position").textContent = "行 " + line + "，列 " + ([...lines.at(-1)].length + 1);
    const stepIndex = lesson.steps.findIndex(step => line >= step.from && line <= step.to);
    const step = lesson.steps[Math.max(0, stepIndex)];
    $("step-label").textContent = "步骤 " + (Math.max(0, stepIndex) + 1) + " / " + lesson.steps.length + " · " + step.title;
    $("step-body").textContent = step.body;
    followKey(s);
    renderedIndex = s.index;
    renderedWrong = s.wrong;
    locate(true);
    field.setAttribute("aria-description", "第 " + line + " 行，" + $("next-finger").textContent + "，目标 " + $("next-key").textContent);
  }
  const draftKey = (id, lang) => "draft." + lang + "." + id;
  function saveDraft() {
    clearTimeout(draftTimer);
    draftTimer = null;
    if (!lesson || !state?.attempts || state.status === "complete") return;
    write(draftKey(lessonId, language), engine.snapshot());
  }
  function clearDraft(id, lang) {
    try { localStorage.removeItem("typecraft." + draftKey(id, lang)); } catch { /* No persistent storage. */ }
  }
  function loadLesson(id, lang, restart = false) {
    const next = getLesson(lang, id);
    if (!next) return;
    saveDraft();
    lessonId = id;
    language = lang;
    lesson = next;
    composing = false;
    compositionText = "";
    $("language").value = lang;
    $("filename").textContent = next.filename;
    $("lesson-title").textContent = next.title;
    const number = allLessons.findIndex(item => item.id === id) + 1;
    $("lesson-no").textContent = number ? String(number).padStart(2, "0") + " / " + allLessons.length :
      id.startsWith("review~") ? "错键复练" : "关键字";
    $("progress-total").textContent = "/ " + [...next.code].length;
    buildCode();
    if (restart) clearDraft(id, lang);
    const draft = read(draftKey(id, lang), null);
    if (draft) engine.restore(next.code, draft);
    else engine.start(next.code);
    write("selection", { language, lessonId });
    updateSidebar();
  }
  function focusEditor(force = true) {
    if (page !== "practice") return;
    if (force || matchMedia("(pointer:fine)").matches) {
      if (force && state.status === "paused") engine.resume();
      field.focus({ preventScroll: true });
    }
    locate(true);
  }
  function navMenu(open) {
    document.body.classList.toggle("nav-open", open);
    $("scrim").hidden = !open;
    $("menu").setAttribute("aria-expanded", String(open));
  }
  function updateSidebar() {
    const selected = page === "practice" ? language : browseLanguage;
    const pathIds = new Set(allLessons.map(item => item.id));
    const count = new Set(history.filter(item => item.language === selected && pathIds.has(item.lessonId)).map(item => item.lessonId)).size;
    $("side-count").textContent = count + " / " + allLessons.length;
    $("side-fill").style.width = (100 * count / allLessons.length) + "%";
    $("side-caption").textContent = langLabel(selected) + " · 已完成 " + count + " 课";
    document.querySelectorAll("[data-unit]").forEach(button => {
      button.classList.toggle("selected", page === "library" && collection === "path" && $("unit-filter").value === button.dataset.unit);
    });
  }
  function navigate(next) {
    if (next !== "practice" && state.status === "running") engine.pause("blur");
    if (next !== "practice") setWide(false);
    if (page === "practice") browseLanguage = language;
    page = next;
    $("language").value = page === "practice" ? language : browseLanguage;
    for (const name of Object.keys(pageNames)) $(name).hidden = name !== page;
    $("page-title").textContent = $("crumb").textContent = pageNames[page];
    $("page-sub").textContent = page === "practice" ? "从光标处照着虚字输入，打对的字符会逐个显色。" : page === "library" ? units.length + " 个单元 · " + allLessons.length + " 门路径课程，另可逐词练习当前语言的关键字。" : "回看每次练习的速度、准确率和易错字符。";
    $("choose").hidden = page !== "practice";
    document.querySelectorAll("[data-page]").forEach(button => {
      if (button.dataset.page === page) button.setAttribute("aria-current", "page");
      else button.removeAttribute("aria-current");
    });
    if (page === "library") renderLibrary();
    if (page === "history") renderHistory();
    if (page === "practice") requestAnimationFrame(() => focusEditor(false));
    updateSidebar();
    navMenu(false);
    window.scrollTo(0, 0);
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
      $("course-list").innerHTML = '<div class="word-count">' + langLabel(browseLanguage) + ' · ' + matches.length + ' 个匹配词条 · 已完成 ' + done + ' 个</div>' +
        (html ? '<div class="word-grid">' + html + '</div>' : '<div class="empty"><h2>没有匹配的词条</h2><p>可以搜索拼写、中文含义或切换编程语言。</p></div>');
      drawIcons($("course-list"));
      updateSidebar();
      return;
    }
    let html = "";
    for (const [index, unit] of units.entries()) {
      if (filter && unit.id !== filter) continue;
      const cards = unit.lessons.flatMap(item => {
        const full = getLesson(browseLanguage, item.id);
        if (![unit.title,item.title,full.description,full.code,item.id].join(" ").toLowerCase().includes(query)) return [];
        const number = allLessons.findIndex(other => other.id === item.id) + 1;
        return '<button class="unit-card" data-lesson="' + item.id + '"><span class="card-heading"><span class="ordinal">' + String(number).padStart(2,"0") + '</span><strong>' + escape(item.title) + '</strong>' + (finished(item.id, browseLanguage) ? '<i class="done" data-icon="check" title="已完成"></i>' : "") + '</span><p>' + escape(full.description) + '</p></button>';
      });
      if (!cards.length) continue;
      html += '<section class="unit-block"><div class="unit-heading">' + icon(unitIcons[index]) + '<h2>' + escape(unit.title) + '</h2><span>' + cards.length + ' 课</span></div><p>' + escape(unit.description) + '</p><div class="course-grid">' + cards.join("") + '</div></section>';
    }
    $("course-list").innerHTML = html || '<div class="empty">' + icon("search") + '<h2>没有匹配的课程</h2><p>试试“循环”“字符串”或“冒泡”。</p><button class="secondary" id="clear-search">清除筛选</button></div>';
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
  function openLesson(id, lang = language) {
    if (id === lessonId && lang === language && state.status !== "complete") { navigate("practice"); return; }
    loadLesson(id, lang);
    navigate("practice");
  }
  function reportHtml(record) {
    const misses = Object.entries(record.misses || {}).filter(([,count]) => Number.isFinite(count) && count > 0).sort((a,b) => b[1]-a[1]).slice(0,4);
    const readable = char => ({ " ":"空格", "\n":"换行", "\t":"Tab" })[char] || char;
    return '<p><strong>' + escape(getLesson(record.language,record.lessonId)?.title || "") + '</strong> · ' + escape(langLabel(record.language)) + '</p><div class="results"><div><b>' + record.wpm + '</b><span>WPM</span></div><div><b>' + record.accuracy + '%</b><span>准确率</span></div><div><b>' + duration(record.elapsedMs) + '</b><span>用时</span></div></div><p>输入 ' + record.errors + ' 次错误，退格 ' + record.backspaces + ' 次。</p>' +
      (misses.length ? '<p>易错目标键　' + misses.map(([char,count]) => escape(readable(char)) + ' × ' + count).join('　') + '</p>' : '<p>这次练习的每个字符都一次打对了。</p>');
  }
  function complete(result) {
    clearDraft(lessonId, language);
    const uid = crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + "-" + Math.random().toString(36).slice(2);
    const record = { ...result, language, lessonId, id: recordsPrefix + uid };
    history.push(record);
    write("record." + uid, record);
    updateSidebar();
    const list = lessonId.startsWith("kw-") ? keywords(language) : allLessons;
    const index = list.findIndex(item => item.id === lessonId);
    const next = index < 0 ? null : list[index + 1];
    const remedial = reviewId(record);
    const actions = [
      { label:"再练一次", action:() => { loadLesson(lessonId,language,true); focusEditor(); } },
      { label:next ? "下一课" : "返回课程库", primary:!remedial, action:() => next ? openLesson(next.id) : setFilter() }
    ];
    if (remedial) actions.push({ label:"复练易错片段", primary:true, action:() => openLesson(remedial, language) });
    dialog("练习完成", reportHtml(record), actions);
  }
  function renderHistory() {
    const language = browseLanguage;
    const items = history.filter(item => item.language === language).sort((a,b) => String(b.finishedAt).localeCompare(String(a.finishedAt)));
    const highest = items.reduce((best,item) => Math.max(best,item.wpm),0);
    const sumTime = items.reduce((sum,item) => sum + item.elapsedMs,0);
    let html = '<div class="summary-grid">' + [["完成练习",items.length + " 次"],["累计用时",duration(sumTime)],["最快速度",highest + " WPM"]].map(([name,value]) => '<div class="summary-card">' + name + '<b>' + value + '</b></div>').join("") + '</div>';
    if (!items.length) html += '<div class="empty">' + icon("bars") + '<h2>还没有 ' + escape(langLabel(language)) + ' 训练记录</h2><p>完成一课后，这里会保存速度、准确率、退格次数和易错字符。</p><button class="primary" id="first-practice">开始练习</button></div>';
    else {
      html += '<h2 class="history-head">已完成练习</h2>' + items.map(item => '<button class="history-row" data-record="' + history.indexOf(item) + '"><span><b>' + escape(getLesson(language,item.lessonId)?.title || item.lessonId) + '</b><small>' + escape(new Date(item.finishedAt).toLocaleString("zh-CN")) + ' · ' + langLabel(language) + '</small></span><span class="record-score">' + item.wpm + ' WPM<small>准确率 ' + item.accuracy + '%</small></span></button>').join("");
    }
    $("history-content").innerHTML = html;
    drawIcons($("history-content"));
  }
  $("language").innerHTML = languages.map(lang => '<option value="' + lang.id + '">' + lang.label + '</option>').join("");
  $("unit-filter").innerHTML = '<option value="">全部单元</option>' + units.map(unit => '<option value="' + unit.id + '">' + escape(unit.title) + '</option>').join("");
  $("unit-nav").innerHTML = units.map((unit,i) => '<button class="unit-link" data-unit="' + unit.id + '">' + icon(unitIcons[i]) + escape(unit.title) + '<small>' + unit.lessons.length + ' 课</small></button>').join("");
  document.querySelectorAll("[data-page]").forEach(button => button.onclick = () => button.dataset.page === "library" ? setFilter() : navigate(button.dataset.page));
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
    if (button) openLesson(button.dataset.lesson, browseLanguage);
    else if (e.target.id === "clear-search") setFilter();
  };
  $("history-content").onclick = e => {
    if (e.target.id === "first-practice") { openLesson(lessonId, browseLanguage); return; }
    const button = e.target.closest("[data-record]");
    if (!button) return;
    const record = history[Number(button.dataset.record)];
    const remedial = reviewId(record);
    const actions = [{ label:"完成" },{ label:"重练本课", primary:!remedial, action:() => {
      openLesson(record.lessonId,record.language);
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
    } else if (page === "practice") openLesson(lessonId, next);
    else { browseLanguage = next; navigate(page); }
  };
  $("menu").onclick = () => navMenu(true);
  $("scrim").onclick = () => navMenu(false);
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
    requestAnimationFrame(() => focusEditor());
  };
  $("restart").onclick = () => replacePractice(() => { loadLesson(lessonId,language,true); focusEditor(); });
  $("close-dialog").onclick = () => $("dialog").close();
  $("dialog").addEventListener("close", () => {
    if (!$("dialog").open && afterDialog) { const callback = afterDialog; afterDialog = null; callback(); }
  });
  $("help").onclick = () => {
    const restore = () => { if (page === "practice") focusEditor(false); };
    const instructions = [
      "<p><strong>照着虚字跟打。</strong> 光标标出下一个字符。打对后，它会以当前主题的语法颜色显现。光标处的 · 表示空格，↵ 表示回车换行，⇥ 表示 Tab。</p>",
      "<p><strong>看指法，纠正误触。</strong> 下方键盘和手指会同时亮起。大写字母和上档符号用另一只手按 Shift。遇到划掉的错字，按 Backspace 删除，再打原处的虚字。</p>",
      "<p><strong>缩进与中文注释。</strong> 行首按 Tab 可以输入最多四个待练空格。Shift + Tab 可以移出输入框。遇到中文时切换系统输入法，确认候选词后再继续。</p>",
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
      if (document.body.classList.contains("wide")) { setWide(false); locate(true); return; }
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
  window.addEventListener("resize", () => locate());
  window.addEventListener("storage", e => {
    if (e.key === "typecraft.editorTheme" || e.key === null) applyTheme(read("editorTheme", "vscode"));
    if (!e.key?.startsWith(recordsPrefix)) return;
    readRecords();
    updateSidebar();
    if (page === "library") renderLibrary();
    if (page === "history") renderHistory();
  });
  drawIcons();
  loadLesson(lessonId,language);
  navigate("practice");
})();
