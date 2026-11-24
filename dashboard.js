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
    list:"M9 6h11M9 12h11M9 18h11M4 6h.1M4 12h.1M4 18h.1",
    route:"M6 6v8a4 4 0 0 0 4 4h8m-4-4 4 4-4 4M8 5a2 2 0 1 1-4 0 2 2 0 0 1 4 0",
    chevron:"m9 6 6 6-6 6",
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
        <div class="hub-scope">
          <div class="hub-scope-title"><h2 class="hub-mode-name"></h2><label class="hub-language" hidden><select id="dashboard-language" aria-label="编程语言"></select></label></div>
          <div class="hub-progress"><span>已完成</span><progress id="dashboard-progress" aria-label="已完成课程"></progress><span class="hub-count"></span></div>
        </div>
        <div class="hub-routes">
        <section class="hub-course" aria-labelledby="dashboard-lesson-title">
          <div class="hub-copy">
            <div class="hub-course-context">${icon("route")}<span class="hub-route-name"></span><span class="hub-location"></span></div>
            <h3 id="dashboard-lesson-title"></h3>
            <p class="hub-description"></p>
            <div id="dashboard-rounds" class="hub-facts"></div>
            <div class="hub-actions">
              <button id="dashboard-start" class="primary" type="button"><span></span><kbd aria-hidden="true">Enter</kbd></button>
              <button id="dashboard-first" class="hub-text-button" type="button" hidden>从第 1 课复习</button>
              <button id="dashboard-jump" class="hub-text-button" type="button">自选课程${icon("arrow")}</button>
            </div>
          </div>
          <figure class="hub-preview">
            <figcaption><span class="hub-preview-kind"></span><small></small></figcaption>
            <div class="hub-board" aria-hidden="true"></div>
            <div class="hub-sample"></div>
          </figure>
        </section>
        <section class="hub-picker" aria-labelledby="hub-picker-heading">
          <div class="hub-picker-head"><h3 id="hub-picker-heading">${icon("list")}自选课程</h3><label class="hub-unit-label" hidden><select id="dashboard-unit" aria-label="预览课程章节"></select></label></div>
          <ol class="hub-lessons"></ol>
          <div class="hub-picker-bottom">
            <button id="hub-directory" class="hub-directory" type="button"><span></span>${icon("arrow")}</button>
            <button id="dashboard-browse" class="hub-directory" type="button" hidden><span></span>${icon("arrow")}</button>
          </div>
          <form id="dashboard-keyword-form" hidden><label for="dashboard-query">关键字专练</label><div class="hub-search">${icon("search")}<input id="dashboard-query" type="search" aria-label="搜索关键字" spellcheck="false" autocomplete="off" aria-keyshortcuts="/"><button id="dashboard-keywords" type="submit" aria-label="查找关键字">${icon("arrow")}</button></div></form>
        </section>
        </div>
        <button class="hub-resume" id="dashboard-resume-pick" type="button" hidden><span>上次自选</span><strong></strong><span class="hub-resume-action">继续练习 ${icon("arrow")}</span></button>
      </section>`;

    const find = selector => host.querySelector(selector);
    const tabs = Array.from(host.querySelectorAll('[role="tab"]'));
    const start = find("#dashboard-start");
    const progress = find("#dashboard-progress");
    const directory = find("#hub-directory");
    const browse = find("#dashboard-browse");
    const first = find("#dashboard-first");
    const resumePick = find("#dashboard-resume-pick");
    const lessonList = find(".hub-lessons");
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
    function rememberUnit(id) {
      lastUnit.set(view.language, id);
      try { localStorage.setItem("typecraft.homeUnit." + view.language, id); } catch { /* Session selection remains usable. */ }
    }
    unitChoice.onchange = () => {
      rememberUnit(unitChoice.value);
      renderPicker();
    };
    start.onclick = () => onStart(view.lesson.id, view.language, view.draft ? "resume" : view.completedCount === view.total ? "first" : "guided");
    first.onclick = () => onStart(view.units[0].lessons[0].id, view.language, "first");
    resumePick.onclick = () => onStart(view.pickedDraft.id, view.language, "resume-pick");
    find("#dashboard-jump").onclick = () => focusPicker();
    lessonList.onclick = event => {
      const entry = event.target.closest("[data-home-lesson]");
      if (entry) onStart(entry.dataset.homeLesson, view.language, "pick");
    };
    directory.onclick = () => onBrowse({language:view.language, unit:"", collection:"path", query:""});
    browse.onclick = () => {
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

    function renderPicker(anchor = view.lesson.id) {
      const all = view.units.flatMap(unit => unit.lessons);
      const selected = mode.id === "programming" && view.units.find(unit => unit.id === unitChoice.value);
      const pool = selected ? selected.lessons : all;
      const article = mode.id === "chinese" || mode.id === "english";
      const count = article ? " 篇" : " 课";
      const offset = all.indexOf(pool[0]);
      const previewSize = mode.id === "keyboard" ? 5 : 4;
      const startIndex = Math.max(0, Math.min(pool.findIndex(item => item.id === anchor) - 1, pool.length - previewSize));
      const rows = pool.slice(startIndex, startIndex + previewSize).map((course, index) => {
        const position = offset + startIndex + index + 1;
        const done = view.completed?.has(course.id);
        const current = course.id === view.lesson.id && !done;
        const item = document.createElement("li");
        const button = document.createElement("button");
        button.type = "button";
        button.className = "hub-lesson";
        button.dataset.homeLesson = course.id;
        button.classList.toggle("is-guided", current);
        button.innerHTML = '<span class="hub-lesson-number" aria-hidden="true"></span><span class="hub-lesson-title"></span><span class="hub-lesson-state"></span>' + icon("chevron");
        button.querySelector(".hub-lesson-number").textContent = String(position).padStart(2, "0");
        button.querySelector(".hub-lesson-title").textContent = course.title;
        const state = done ? "已完成" : current ? view.draft || view.round > 1 ? "在学" : position === 1 ? "起点" : "下一课" : "";
        button.querySelector(".hub-lesson-state").textContent = state;
        button.setAttribute("aria-label", "自选第 " + position + (article ? " 篇，" : " 课，") + course.title + (state ? "，" + state : ""));
        item.append(button);
        return item;
      });
      lessonList.replaceChildren(...rows);
      directory.querySelector("span").textContent = "查看全部 " + all.length + count;
      browse.querySelector("span").textContent = selected ? "查看本章全部 " + pool.length + count : "查看全部 " + all.length + count;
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
      find(".hub-unit-label").hidden = !programming;
      find("#dashboard-keyword-form").hidden = !programming;
      directory.hidden = programming;
      browse.hidden = !programming;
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
      const position = view.units.flatMap(unit => unit.lessons).findIndex(item => item.id === lesson.id) + 1;
      const single = article && total === 1;
      host.classList.toggle("single-article", single);
      find(".hub-picker").hidden = single;
      find(".hub-mode-name").textContent = mode.name;
      find(".hub-route-name").textContent = article ? "文章跟打" : "按顺序学";
      find(".hub-location").textContent = done === total ? "已学完" : "第 " + position + (article ? " 篇" : " 课");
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
      const itemLabel = "第 " + position + (article ? " 篇" : " 课");
      start.querySelector("span").textContent = view.draft ? article ? "继续跟打" : "继续" + itemLabel :
        done === total ? article ? "重新跟打" : "从第 1 课复习" :
        article ? "开始跟打" : round > 1 ? "继续" + itemLabel : "开始" + itemLabel;
      first.hidden = position <= 1;
      find("#dashboard-jump").hidden = single;
      resumePick.hidden = !view.pickedDraft;
      resumePick.querySelector("strong").textContent = view.pickedDraft?.title || "";
      if (view.pickedDraft) {
        if (single) find(".hub-routes").after(resumePick);
        else lessonList.before(resumePick);
      }
      preview(lesson, source, offset);
      progress.max = total;
      progress.value = done;
      const quantity = done + " / " + total + (article ? " 篇" : " 课");
      progress.setAttribute("aria-valuetext", quantity);
      find(".hub-count").textContent = quantity;
      if (!single) renderPicker();
    }
    function focusPicker(lessonId) {
      const picker = find(".hub-picker");
      let requested;
      if (lessonId && !picker.hidden) {
        const unit = view.units.find(chapter => chapter.lessons.some(course => course.id === lessonId));
        if (unit) {
          if (mode.id === "programming" && unitChoice.value !== unit.id) {
            unitChoice.value = unit.id;
            rememberUnit(unit.id);
          }
          renderPicker(lessonId);
          requested = lessonList.querySelector('[data-home-lesson="' + CSS.escape(lessonId) + '"]');
        }
      }
      const target = picker.hidden ? start : requested || lessonList.querySelector(".is-guided") || lessonList.querySelector("button");
      target?.focus({preventScroll:true});
      if (!target) return;
      const bounds = target.getBoundingClientRect();
      if (bounds.bottom > window.innerHeight || bounds.top < 60) {
        (picker.hidden ? target : picker).scrollIntoView({block:"start"});
      }
    }
    return { render, focusPicker, focusPrimary() { (start.offsetWidth ? start : tabs.find(tab => tab.tabIndex === 0)).focus({preventScroll:true}); } };
  }

  window.TypeDashboard = { create };
})();
