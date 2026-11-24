(() => {
  "use strict";

  const { units, languages, getLesson, keywords, foundationIds, minAccuracy, requiredRounds } = window.TypeCatalog;
  const guidedPath = Object.freeze(units.flatMap(unit => unit.lessons));

  function nextGuided(id, completed = new Set()) {
    const index = guidedPath.findIndex(item => item.id === id);
    if (index < 0) return null;
    if (foundationIds.has(id) && !completed.has(id)) return guidedPath[index];
    // Free practice may have completed later lessons or left gaps earlier in the route.
    for (let step = 1; step < guidedPath.length; step++) {
      const candidate = guidedPath[(index + step) % guidedPath.length];
      if (!completed.has(candidate.id)) return candidate;
    }
    return null;
  }

  const icons = {
    route: "M4 6h7a3 3 0 0 1 0 6H8a3 3 0 1 0 0 6h12m-4-4 4 4-4 4",
    target: "M12 3v3m9 6h-3M12 21v-3M3 12h3m6 6a6 6 0 1 0 0-12 6 6 0 0 0 0 12m0-6h.01",
    arrow: "M4 12h15m-6-6 6 6-6 6",
    search: "M15.5 15.5 21 21m-3.6-11a7.4 7.4 0 1 1-14.8 0 7.4 7.4 0 0 1 14.8 0",
    resume: "M5 8a8 8 0 1 1-.4 7.1M5 3v5H1m10 .5 5 3.5-5 3.5z"
  };

  function icon(name) {
    return '<svg class="dash-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="' + icons[name] + '"/></svg>';
  }

  function create({ host, onStart, onBrowse, onLanguage }) {
    host.innerHTML = `
      <div class="dash-language">
        <label for="dashboard-language">练习语言</label>
        <select id="dashboard-language"></select>
      </div>
      <button type="button" id="dashboard-resume" class="dash-resume" hidden>
        ${icon("resume")}
        <span class="dash-resume-copy"><small>继续上次练习</small><strong></strong></span>
        <span class="dash-resume-at"></span><kbd class="dash-enter" aria-hidden="true">Enter</kbd>${icon("arrow")}
      </button>
      <div class="dash-choices">
        <section class="dash-guided" aria-labelledby="dashboard-guided-heading">
          <header class="dash-mode-heading">${icon("route")}<h2 id="dashboard-guided-heading">跟课学习</h2></header>
          <div class="dash-recommend">
            <div class="dash-lesson-location"></div>
            <h3 class="dash-lesson-title" id="dashboard-lesson-title"></h3>
            <p class="dash-lesson-description"></p>
          </div>
          <div class="dash-rounds" id="dashboard-rounds" hidden>
            <strong class="dash-round-name"></strong>
            <span class="dash-round-target"></span>
            <span class="dash-round-count"></span>
          </div>
          <div class="dash-sample">
            <span class="dash-sample-line" aria-hidden="true"></span>
            <code></code>
          </div>
          <div class="dash-guided-action">
            <button class="primary" id="dashboard-start" type="button"><span></span><kbd class="dash-enter" aria-hidden="true">Enter</kbd>${icon("arrow")}</button>
            <span id="dashboard-next"></span>
          </div>
        </section>
        <section class="dash-directed" aria-labelledby="dashboard-directed-heading">
          <header class="dash-mode-heading">${icon("target")}<h2 id="dashboard-directed-heading">定向练习</h2></header>
          <form class="dash-form" id="dashboard-unit-form">
            <label for="dashboard-unit">按章节选课</label>
            <div class="dash-field-row"><select id="dashboard-unit"></select><button class="dash-go" id="dashboard-browse" type="submit">选课${icon("arrow")}</button></div>
          </form>
          <form class="dash-form" id="dashboard-keyword-form">
            <label for="dashboard-query">单练编程关键字</label>
            <div class="dash-field-row">
              <span class="dash-search">${icon("search")}<input id="dashboard-query" type="search" spellcheck="false" autocomplete="off" aria-label="搜索关键字" aria-keyshortcuts="/"><kbd aria-hidden="true">/</kbd></span>
              <button class="dash-go" id="dashboard-keywords" type="submit">查词${icon("arrow")}</button>
            </div>
          </form>
        </section>
      </div>
      <section class="dash-route" aria-labelledby="dashboard-route-heading">
        <header class="dash-route-head"><h2 id="dashboard-route-heading">学习路线</h2><div class="dash-route-progress"><progress id="dashboard-progress" aria-label="当前语言的学习路线进度"></progress><span></span></div></header>
        <ol class="dash-units" aria-label="按学习顺序排列的课程单元"></ol>
      </section>`;

    const find = selector => host.querySelector(selector);
    const languageSelect = find("#dashboard-language");
    const unitSelect = find("#dashboard-unit");
    const query = find("#dashboard-query");
    const resume = find("#dashboard-resume");
    const start = find("#dashboard-start");
    const progress = find("#dashboard-progress");
    const selectedUnits = new Map();
    let language = languages[0].id;
    let displayedLanguage = null;
    let startId = guidedPath[0].id;
    let resumeId = null;

    function rememberUnit(unitId) {
      unitSelect.value = unitId;
      selectedUnits.set(language, unitId);
      try { localStorage.setItem("typecraft.homeUnit." + language, unitId); } catch { /* Keep the selection in this window. */ }
    }
    function restoreUnit() {
      let saved = selectedUnits.get(language);
      if (saved === undefined) {
        try { saved = localStorage.getItem("typecraft.homeUnit." + language); } catch { /* First visit in this window. */ }
      }
      unitSelect.value = units.some(unit => unit.id === saved) ? saved : "";
    }
    for (const entry of languages) languageSelect.add(new Option(entry.label, entry.id));
    unitSelect.add(new Option("全部章节", ""));
    for (const unit of units) unitSelect.add(new Option(unit.title, unit.id));
    const unitButtons = units.map((unit, index) => {
      const item = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.className = "dash-unit";
      button.dataset.dashboardUnit = unit.id;
      button.innerHTML = '<span class="dash-unit-number"></span><span class="dash-unit-name"></span><small></small>' + icon("arrow");
      button.children[0].textContent = String(index + 1).padStart(2, "0");
      button.children[1].textContent = unit.title;
      button.onclick = () => {
        rememberUnit(unit.id);
        onBrowse({ language, unit:unit.id, collection:"path", query:"" });
      };
      item.append(button);
      find(".dash-units").append(item);
      return button;
    });

    languageSelect.onchange = () => onLanguage(languageSelect.value);
    unitSelect.onchange = () => rememberUnit(unitSelect.value);
    host.addEventListener("keydown", event => {
      if (event.key !== "/" || event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey ||
          event.target.closest("input,textarea,select,[contenteditable=true]")) return;
      event.preventDefault();
      query.focus();
    });
    find("#dashboard-unit-form").onsubmit = event => {
      event.preventDefault();
      rememberUnit(unitSelect.value);
      onBrowse({ language, unit:unitSelect.value, collection:"path", query:"" });
    };
    find("#dashboard-keyword-form").onsubmit = event => {
      event.preventDefault();
      onBrowse({ language, unit:"", collection:"keywords", query:query.value.trim() });
    };
    start.onclick = () => onStart(startId, language, "guided");
    resume.onclick = () => { if (resumeId) onStart(resumeId, language, "resume"); };

    function render(view) {
      language = languages.some(entry => entry.id === view.language) ? view.language : languages[0].id;
      languageSelect.value = language;
      if (displayedLanguage !== language) {
        restoreUnit();
        displayedLanguage = language;
      }
      const completed = view.completed || new Set();
      const count = guidedPath.filter(item => completed.has(item.id)).length;
      const next = guidedPath.find(item => !completed.has(item.id));
      const draft = view.draft;
      const draftRound = draft?.round === 2 ? 2 : 1;
      const draftLesson = draft && (!draft.language || draft.language === language) ? getLesson(language, draft.id, draftRound) : null;
      const hasDraft = Boolean(draftLesson && Number.isInteger(draft.index) && draft.index >= 0 && draft.index <= draftLesson.code.length);
      const current = next || guidedPath[0];
      const foundation = foundationIds.has(current.id);
      const passes = completed.has(current.id) ? requiredRounds :
        Math.max(0, Math.min(requiredRounds, Math.trunc(view.rounds?.[current.id]) || 0));
      const round = next ? Math.min(requiredRounds, passes + 1) : 1;
      const source = getLesson(language, current.id, round);
      startId = current.id;
      const continuing = hasDraft && draft.id === current.id && (!foundation || draftRound === round);
      resumeId = hasDraft && !continuing ? draft.id : null;
      resume.hidden = !resumeId;
      if (resumeId) {
        resume.querySelector("strong").textContent = draftLesson.title;
        const roundText = foundationIds.has(draft.id) ? "第 " + draftRound + " 轮 · " : "";
        const stage = window.TypeCatalog.stageIndex(draftLesson, draft.index);
        resume.querySelector(".dash-resume-at").textContent = roundText + (stage >= 0 ? "第 " + (stage + 1) + " 段" :
          "第 " + draftLesson.code.slice(0, draft.index).split("\n").length + " 行");
      }
      const currentUnit = units.find(unit => unit.lessons.some(item => item.id === current.id));
      const order = guidedPath.indexOf(current) + 1;
      const line = continuing ? source.code.slice(0, draft.index).split("\n").length : 1;
      const stage = window.TypeCatalog.stageIndex(source, continuing ? draft.index : 0);
      const step = source.stages?.[stage] || source.steps.find(part => line >= part.from && line <= part.to);
      find(".dash-lesson-location").textContent = (next ? "第 " + order + " 课" : "路线已完成") + " · " + currentUnit.title;
      find(".dash-lesson-title").textContent = source.title;
      find(".dash-lesson-description").textContent = foundation && step ? step.body : source.description;
      find("#dashboard-rounds").hidden = !foundation;
      start.setAttribute("aria-describedby", foundation ?
        "dashboard-lesson-title dashboard-rounds dashboard-next" : "dashboard-lesson-title dashboard-next");
      if (foundation) {
        find(".dash-round-name").textContent = "第 " + round + " 轮 · " + source.roundTitle;
        find(".dash-round-target").textContent = (source.stages ? source.stages.length + " 段连练 · " : "") + "每轮准确率 ≥ " + minAccuracy + "%";
        find(".dash-round-count").textContent = "已达标 " + passes + " / " + requiredRounds + " 轮";
      }
      find(".dash-sample-line").textContent = String(stage >= 0 ? stage + 1 : line).padStart(2, "0");
      const sample = stage >= 0 ? window.TypeCatalog.stageText(source, stage) : source.code.split("\n")[line - 1] || "↵";
      find(".dash-sample code").textContent = sample;
      find(".dash-sample code").title = sample;
      start.querySelector("span").textContent = !next ? "复习首课" : foundation ? (continuing ? "继续" : "开始") + "第 " + round + " 轮" :
        continuing ? "继续本课" : "开始本课";
      if (!next) {
        find("#dashboard-next").textContent = "整条路线已完成，可自由复习。";
      } else if (foundation && round < requiredRounds) {
        const following = getLesson(language, current.id, round + 1);
        find("#dashboard-next").textContent = "本轮达标后，进入" + following.roundTitle + "「" + following.steps[0].title + "」。";
      } else {
        const passed = new Set(completed).add(current.id);
        const following = nextGuided(current.id, passed);
        const after = foundation ? "本轮达标后" : "本课完成后";
        find("#dashboard-next").textContent = after + (following ? "，进入「" + following.title + "」。" : "，整条路线全部完成。");
      }
      progress.max = guidedPath.length;
      progress.value = count;
      const progressText = "已完成 " + count + " / " + guidedPath.length + " 课";
      progress.setAttribute("aria-valuetext", progressText);
      find(".dash-route-progress span").textContent = progressText;

      const example = ({cpp:"constexpr", c:"struct", python:"yield", java:"throw"})[language];
      const wordList = keywords(language);
      const suggestion = wordList.some(item => item.title === example) ? example : "return";
      query.placeholder = "例如 " + suggestion;
      units.forEach((unit, index) => {
        const done = unit.lessons.filter(item => completed.has(item.id)).length;
        const button = unitButtons[index];
        const active = Boolean(next && currentUnit.id === unit.id);
        if (active) button.setAttribute("aria-current", "step");
        else button.removeAttribute("aria-current");
        button.querySelector("small").textContent = done === unit.lessons.length ? "已完成" : done > 0 ? done + " / " + unit.lessons.length : "";
        button.setAttribute("aria-label", unit.title + "，已完成 " + done + " / " + unit.lessons.length + " 课，浏览单元");
      });
    }
    return { render, focusPrimary() { (resume.hidden ? start : resume).focus({preventScroll:true}); } };
  }

  window.TypeDashboard = Object.freeze({ create, guidedPath, nextGuided });
})();
