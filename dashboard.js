(() => {
  "use strict";

  const modes = [
    { id:"keyboard", name:"键盘基础", note:"键位与指法", icon:"keys" },
    { id:"programming", name:"编程练习", note:"语言与代码", icon:"code" },
    { id:"chinese", name:"中文文章", note:"组词与标点", icon:"han" },
    { id:"english", name:"英文文章", note:"单词与句子", icon:"latin" }
  ];
  const paths = {
    keys:"M3 6h18v12H3z M6 9h1m2 0h1m2 0h1m2 0h1m2 0h.1M6 12h1m2 0h1m2 0h1m2 0h1m2 0h.1M8 15h8",
    code:"m8 7-5 5 5 5m8-10 5 5-5 5m-3-13-2 16",
    han:"M3 7h3m-1-4 2 1m-1 7L4 20M9 7h12m-7-3h2m-5 7h8c-1 5-5 8-10 10m2-9c2 4 6 7 10 9",
    latin:"m2 18 5-13 5 13m-8-4h6m5-2c.8-1.2 2.5-1.6 3.8-.9 1 .5 1.2 1.4 1.2 2.5V18m0-4c-2.8-.5-5.3.3-5.3 2.1 0 2.1 2.8 2.8 5.3.8",
    arrow:"M4 12h15m-6-6 6 6-6 6",
    list:"M8 6h12M8 12h12M8 18h12M4 6h.1M4 12h.1M4 18h.1",
    search:"m16 16 5 5M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0"
  };

  function icon(name) {
    return '<svg class="hub-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"><path d="' + paths[name] + '"/></svg>';
  }

  function create({ host, onMode, onStart, onBrowse, onLanguage, onHistory }) {
    host.innerHTML = `
      <div class="hub-tabs" role="tablist" aria-label="选择练习类型">
        ${modes.map(mode => '<button type="button" class="hub-tab" role="tab" id="home-' + mode.id + '" data-mode="' + mode.id + '" aria-controls="hub-panel"><span class="hub-symbol">' + icon(mode.icon) + '</span><span class="hub-tab-copy"><strong>' + mode.name + '</strong><small>' + mode.note + '</small></span></button>').join("")}
      </div>
      <section class="hub-panel" id="hub-panel" role="tabpanel">
        <div class="hub-course">
          <div class="hub-copy">
            <div class="hub-course-context"><span class="hub-mode-name"></span><span class="hub-location"></span><label class="hub-language" hidden><select id="dashboard-language" aria-label="编程语言"></select></label></div>
            <h2 id="dashboard-lesson-title"></h2>
            <p class="hub-description"></p>
            <div id="dashboard-rounds" class="hub-facts"></div>
            <div class="hub-actions">
              <button id="dashboard-start" class="primary" type="button"><span></span><kbd aria-hidden="true">Enter</kbd></button>
              <button id="hub-directory" class="hub-directory" type="button">课程目录${icon("arrow")}</button>
            </div>
          </div>
          <figure class="hub-preview">
            <figcaption><span class="hub-preview-kind"></span><small></small></figcaption>
            <div class="hub-board" aria-hidden="true"></div>
            <div class="hub-sample"></div>
          </figure>
          <div class="hub-progress">
            <span class="hub-progress-label"></span>
            <progress id="dashboard-progress" aria-label="已完成课程"></progress>
            <span class="hub-count"></span>
          </div>
        </div>
        <section class="hub-program-tools" aria-label="编程选课" hidden>
          <div class="hub-browse-head"><h3>按内容选练</h3></div>
          <div class="hub-browse-forms">
            <form id="dashboard-unit-form">
              <label for="dashboard-unit">课程章节</label>
              <div class="hub-control"><select id="dashboard-unit"></select><button id="dashboard-browse" type="submit">选课${icon("arrow")}</button></div>
            </form>
            <form id="dashboard-keyword-form">
              <label for="dashboard-query">关键字专练</label>
              <div class="hub-control"><div class="hub-search">${icon("search")}<input id="dashboard-query" type="search" aria-label="搜索关键字" spellcheck="false" autocomplete="off" aria-keyshortcuts="/"><kbd aria-hidden="true">/</kbd></div><button id="dashboard-keywords" type="submit">查词${icon("arrow")}</button></div>
            </form>
          </div>
        </section>
      </section>`;

    const find = selector => host.querySelector(selector);
    const tabs = Array.from(host.querySelectorAll('[role="tab"]'));
    const start = find("#dashboard-start");
    const progress = find("#dashboard-progress");
    const directory = find("#hub-directory");
    const languages = window.TypeCatalog.languages;
    const languageChoice = find("#dashboard-language");
    const unitChoice = find("#dashboard-unit");
    const query = find("#dashboard-query");
    let view, mode, unitLanguage = "";
    let unitIds = [];
    const lastUnit = new Map();
    const board = find(".hub-board");
    for (const row of window.TypeKeyboard.layout()) {
      const line = document.createElement("div");
      for (const key of row) {
        const cap = document.createElement("span");
        cap.textContent = key.shortLabel || key.label;
        cap.dataset.key = key.code;
        cap.style.setProperty("--units", key.units);
        line.append(cap);
      }
      board.append(line);
    }

    for (const lang of languages) languageChoice.add(new Option(lang.label, lang.id));
    const history = document.getElementById("home-history");
    if (history) history.onclick = () => onHistory();
    function useMode(index, focus) {
      onMode(modes[index].id);
      if (focus) tabs[index].focus({ preventScroll:true });
    }
    tabs.forEach((tab, index) => {
      tab.onclick = () => useMode(index, true);
      tab.onkeydown = event => {
        if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
        const size = tabs.length;
        const destinations = { ArrowLeft:(index + size - 1) % size, ArrowRight:(index + 1) % size, Home:0, End:size - 1 };
        if (!Object.hasOwn(destinations, event.key)) return;
        event.preventDefault();
        useMode(destinations[event.key], true);
      };
    });
    host.addEventListener("keydown", event => {
      if (event.key !== "/" || mode?.id !== "programming" || event.isComposing || event.defaultPrevented ||
          event.altKey || event.ctrlKey || event.metaKey || event.target.closest("input,textarea,select,[contenteditable=true]")) return;
      event.preventDefault();
      query.focus();
    });
    languageChoice.onchange = () => onLanguage(languageChoice.value);
    unitChoice.onchange = () => {
      lastUnit.set(view.language, unitChoice.value);
      try { localStorage.setItem("typecraft.homeUnit." + view.language, unitChoice.value); } catch { /* Session selection remains usable. */ }
    };
    start.onclick = () => onStart(view.lesson.id, view.language, view.draft ? "resume" : "guided");
    directory.onclick = () => onBrowse({language:view.language, unit:"", collection:"path", query:""});
    find("#dashboard-unit-form").onsubmit = event => {
      event.preventDefault();
      onBrowse({language:view.language, unit:unitChoice.value, collection:"path", query:""});
    };
    find("#dashboard-keyword-form").onsubmit = event => {
      event.preventDefault();
      onBrowse({language:view.language, unit:"", collection:"keywords", query:query.value.trim()});
    };

    function updateTools() {
      const units = view.units || [];
      const ids = units.map(unit => unit.id);
      if (unitLanguage !== view.language || ids.length !== unitIds.length || ids.some((id, i) => id !== unitIds[i])) {
        unitLanguage = view.language;
        unitIds = ids;
        unitChoice.replaceChildren(new Option("全部章节", ""), ...units.map(unit => new Option(unit.title, unit.id)));
        let unit = lastUnit.get(unitLanguage);
        if (unit === undefined) {
          try { unit = localStorage.getItem("typecraft.homeUnit." + unitLanguage); } catch { /* Storage optional. */ }
        }
        unitChoice.value = ids.includes(unit) ? unit : "";
        query.value = "";
      }
      languageChoice.value = view.language;
      query.placeholder = "例如 " + ({cpp:"constexpr", c:"struct", java:"throw", python:"yield"}[view.language] || "return");
    }

    function preview(lesson, source, offset) {
      const keyboard = mode.id === "keyboard";
      const programming = mode.id === "programming";
      const sample = find(".hub-sample");
      const line = source.slice(0, offset).split("\n").length - 1;
      const lines = source.split("\n");
      let terms = "";
      board.hidden = !keyboard;
      const caption = find(".hub-preview-kind");
      const detail = find(".hub-preview figcaption small");
      sample.replaceChildren();
      if (keyboard) {
        const stage = window.TypeCatalog.stageIndex(lesson, offset);
        terms = stage >= 0 ? window.TypeCatalog.stageText(lesson, stage) : lines[line];
        caption.textContent = "本段键位";
        detail.textContent = stage >= 0 ? "第 " + (stage + 1) + " 段" : "";
        const activeKeys = new Set();
        for (const char of terms) {
          const key = window.TypeKeyboard.describe(char);
          activeKeys.add(key.code);
          if (key.modifier) activeKeys.add(key.modifier);
        }
        board.querySelectorAll("[data-key]").forEach(cap => cap.classList.toggle("lit", activeKeys.has(cap.dataset.key)));
        sample.textContent = terms;
      } else if (programming) {
        caption.textContent = "代码预览";
        detail.textContent = lesson.filename || "";
        const excerpt = lines.slice(line, line + 4);
        excerpt.forEach((item, i) => {
          const row = document.createElement("div");
          const number = document.createElement("span");
          const code = document.createElement("code");
          number.setAttribute("aria-hidden", "true");
          number.textContent = line + i + 1;
          code.textContent = item || " ";
          row.append(number, code);
          sample.append(row);
        });
      } else {
        caption.textContent = "原文选读";
        detail.textContent = "";
        const passage = lines.slice(line).find(item => item.trim()) || source;
        sample.textContent = passage;
        sample.lang = mode.id === "chinese" ? "zh-CN" : "en";
      }
      if (keyboard || programming) sample.removeAttribute("lang");
    }

    function render(nextView) {
      view = nextView;
      mode = modes.find(item => item.id === view.mode) || modes[0];
      host.dataset.mode = mode.id;
      tabs.forEach((tab, index) => {
        const chosen = modes[index] === mode;
        tab.setAttribute("aria-selected", String(chosen));
        tab.tabIndex = chosen ? 0 : -1;
      });
      find("#hub-panel").setAttribute("aria-labelledby", "home-" + mode.id);
      const programming = mode.id === "programming";
      const keyboard = mode.id === "keyboard";
      const article = !programming && !keyboard;
      find(".hub-language").hidden = !programming;
      find(".hub-program-tools").hidden = !programming;
      if (programming) updateTools();
      const lesson = view.lesson;
      if (!lesson) {
        find(".hub-course").hidden = true;
        return;
      }
      find(".hub-course").hidden = false;
      const source = lesson.text || lesson.code || "";
      const offset = Math.min(source.length, Math.max(0, view.draft?.index || 0));
      const done = view.completedCount || 0;
      const total = view.total || 1;
      const round = view.draft?.round || view.round || 1;
      const stages = lesson.stages?.length;
      find(".hub-mode-name").textContent = mode.name;
      const unit = view.units?.find(item => item.lessons.some(course => course.id === lesson.id));
      const location = view.draft ? "继续上次练习" : article ? "示范篇目" : programming ? unit?.title || "跟课学习" : "循序跟课";
      find(".hub-location").textContent = location;
      find("#dashboard-lesson-title").textContent = lesson.title;
      find(".hub-description").textContent = lesson.description || "";
      let facts;
      if (keyboard) {
        facts = [ "第 " + round + " 轮" + (lesson.roundTitle ? " · " + lesson.roundTitle : ""),
          stages ? stages + " 段连练" : "", "目标准确率 " + window.TypeCatalog.minAccuracy + "%" ];
      } else if (programming) {
        facts = [ source.split("\n").length + " 行代码", "逐字跟打" ];
      } else {
        const length = mode.id === "english" ? lesson.wordCount + " 个英文词" : lesson.characterCount + " 个字符";
        facts = [ length, lesson.paragraphCount + " 段" ];
      }
      const factNodes = facts.filter(Boolean).map(value => {
        const item = document.createElement("span");
        item.textContent = value;
        return item;
      });
      find("#dashboard-rounds").replaceChildren(...factNodes);
      start.querySelector("span").textContent = view.draft ? "继续练习" : done === total ? "再练一次" : article ? "开始跟打" : "开始练习";
      directory.hidden = !keyboard && !(article && total > 1);
      preview(lesson, source, offset);
      find(".hub-progress-label").textContent = mode.name + "进度";
      progress.max = total;
      progress.value = done;
      const quantity = done + " / " + total + (article ? " 篇" : " 课");
      progress.setAttribute("aria-valuetext", quantity);
      find(".hub-count").textContent = quantity;
    }
    return { render, focusPrimary() { (start.offsetWidth ? start : tabs.find(tab => tab.tabIndex === 0)).focus({preventScroll:true}); } };
  }

  window.TypeDashboard = { create };
})();
