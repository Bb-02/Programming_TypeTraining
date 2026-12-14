(() => {
  "use strict";

  function node(tag, className, text) {
    const item = document.createElement(tag);
    item.className = className;
    if (text !== undefined) item.textContent = text;
    return item;
  }

  function passageOpening(lesson) {
    const [opening, next] = lesson.text.split("\n");
    return opening.length < 12 && next ? opening + "\n" + next : opening;
  }

  const languageLabels = {
    wordlist:{unit:"张", count:"张词表", preview:"预览词表", browse:"查看词表"},
    vocabulary:{unit:"节", count:"节场景练习", preview:"预览场景", browse:"查看场景"},
    passage:{unit:"篇", count:"篇短文", preview:"试读", browse:"查看篇目"}
  };

  function renderLanguageSample(container, lesson) {
    container.lang = lesson.locale === "zh" ? "zh-CN" : "en";
    if (lesson.format === "passage") {
      container.textContent = passageOpening(lesson);
      return;
    }
    const words = node("span", "topic-sample-words");
    words.setAttribute("role", "list");
    const wordlist = lesson.format === "wordlist";
    words.classList.toggle("is-wordlist", wordlist);
    const preview = wordlist ? lesson.targetWords.slice(0, 8) : lesson.targetWords;
    for (const word of preview) {
      const entry = node("span", "", word);
      entry.setAttribute("role", "listitem");
      words.append(entry);
    }
    container.replaceChildren(words);
    if (!wordlist) container.append(node("span", "topic-sample-sentence", lesson.text.split("\n")[2]));
  }

  function create({host, draftPosition, onStart, onLanguage, onFilter, onChapter}) {
    host.innerHTML = `
      <div class="topic-tools">
        <div class="collection-switch" role="group" aria-label="练习内容" hidden>
          <button id="path-tab" aria-pressed="true">按章选课 <span></span></button>
          <button id="keywords-tab" aria-pressed="false">关键字专练 <span></span></button>
        </div>
        <label class="search-box">
          <i data-icon="search"></i>
          <input id="search" type="search" autocomplete="off" spellcheck="false" aria-keyshortcuts="/">
          <kbd aria-hidden="true">/</kbd>
        </label>
        <button id="clear-search" type="button" hidden>清除搜索</button>
        <label class="topic-language" hidden>编程语言 <select id="dashboard-language"></select></label>
      </div>
      <button type="button" id="dashboard-resume-pick" hidden><span>上次自选</span><strong></strong><b>继续练习 →</b></button>
      <div id="course-list" hidden>
        <p class="word-count" role="status"></p>
        <div class="word-grid"></div>
      </div>
      <div class="topic-columns">
        <div class="topic-navigation">
        <section class="topic-route" aria-labelledby="topic-route-heading">
          <div class="topic-progress"><label for="dashboard-progress">学习进度</label>
            <progress id="dashboard-progress" value="0" max="1"></progress><span id="topic-progress-count"></span></div>
          <div class="topic-route-meta"><h2 id="topic-route-heading">按顺序学</h2><span id="topic-route-position"></span></div>
          <div id="dashboard-lesson-title"></div>
          <p id="dashboard-rounds"></p>
          <div class="topic-route-actions">
            <button type="button" id="dashboard-start" class="primary"><span></span><span aria-hidden="true">→</span></button>
            <button type="button" id="dashboard-first" hidden>定位第 1 课</button>
          </div>
        </section>
        <nav class="topic-index" aria-labelledby="topic-index-title">
          <div class="topic-panel-heading"><h2 id="topic-index-title">章节目录</h2><small id="topic-chapter-count"></small></div>
          <div id="topic-chapters"></div>
        </nav>
        </div>
        <section class="topic-detail" id="topic-detail" aria-labelledby="topic-chapter-title">
          <header class="topic-detail-head">
            <small id="topic-lesson-range"></small>
            <h2 id="topic-chapter-title" aria-live="polite" tabindex="-1"></h2>
            <p id="topic-chapter-description"></p>
          </header>
          <ol id="topic-lessons"></ol>
          <footer class="topic-detail-footer"><button type="button" id="topic-chapter-picker">返回选章 ↑</button></footer>
        </section>
      </div>`;
    const find = selector => host.querySelector(selector);
    const language = find("#dashboard-language");
    const search = find("#search");
    const chaptersList = find("#topic-chapters");
    const lessonList = find("#topic-lessons");
    const start = find("#dashboard-start");
    const first = find("#dashboard-first");
    const resume = find("#dashboard-resume-pick");
    const progress = find("#dashboard-progress");
    let view, groups, current, locatedFirst = false;
    const openSections = new Map();

    for (const item of window.TypeCatalog.languages) language.add(new Option(item.label, item.id));
    language.onchange = () => onLanguage(language.value);
    function launch(id, action, selector) {
      onStart(id, view.scope, action, selector);
    }
    start.onclick = () => { locatedFirst = false; focusLesson(view.lesson.id); };
    first.onclick = () => { focusLesson(groups[0].lessons[0].id); locatedFirst = true; };
    resume.onclick = () => launch(resume.dataset.lesson, "resume-pick", "#dashboard-resume-pick");
    const keywordList = find("#course-list");
    const clear = find("#clear-search");
    const columns = find(".topic-columns");
    const keywordMode = () => view.listing.collection === "keywords";
    const query = () => view.listing.query.trim().toLowerCase();
    const setCollection = collection => {
      if (collection !== view.listing.collection) onFilter({collection, query:"", unit:""});
    };
    find("#path-tab").onclick = () => setCollection("path");
    find("#keywords-tab").onclick = () => setCollection("keywords");
    keywordList.onclick = event => {
      const id = event.target.closest("[data-lesson]")?.dataset.lesson;
      if (id) launch(id, id === view.keywordDraft?.id ? "resume-pick" : "pick",
        '#course-list [data-lesson="' + CSS.escape(id) + '"]');
    };
    search.oninput = () => onFilter({...view.listing, query:search.value, unit:""});
    clear.onclick = () => {
      onFilter({...view.listing, query:"", unit:""});
      search.focus();
    };
    search.onkeydown = event => {
      if (event.isComposing || event.keyCode === 229) return;
      if (event.key === "Escape" && search.value) {
        event.preventDefault();
        clear.click();
      } else if (event.key === "Enter") {
        event.preventDefault();
        if (!event.repeat) (keywordMode() ? keywordList : lessonList).querySelector("button")?.focus();
      }
    };
    host.addEventListener("keydown", event => {
      if (event.repeat && event.key === "Enter" && event.target.closest("button")) {
        event.preventDefault();
        return;
      }
      if (event.key !== "/" || event.isComposing || event.defaultPrevented ||
          event.ctrlKey || event.altKey || event.metaKey || event.target.closest("input,textarea,select,button[aria-expanded=true]")) return;
      event.preventDefault();
      search.focus();
    });

    function showChapter(id) {
      if (id !== current.id || query() || keywordMode()) onChapter(id);
    }
    function selectChapter(id) {
      locatedFirst = false;
      if (query()) onFilter({...view.listing, unit:id});
      else showChapter(id);
      const stacked = find(".topic-columns").getBoundingClientRect().width <= 650;
      if (stacked) {
        const heading = find("#topic-chapter-title");
        heading.focus({preventScroll:true});
        find("#topic-detail").scrollIntoView({block:"start", behavior:"instant"});
      } else {
        chaptersList.querySelector('[data-topic-chapter="' + CSS.escape(id) + '"]')?.focus({preventScroll:true});
        if (view.mode === "programming" && find("#topic-detail").getBoundingClientRect().top < 60) {
          find("#topic-detail").scrollIntoView({block:"start", behavior:"instant"});
        }
      }
    }
    find("#topic-chapter-picker").onclick = () => {
      focusOverview();
      find(".topic-index").scrollIntoView({block:"start", behavior:"instant"});
    };
    chaptersList.onclick = event => {
      const button = event.target.closest("[data-topic-chapter]");
      if (button) selectChapter(button.dataset.topicChapter);
    };
    chaptersList.onkeydown = event => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
      if (event.key === "ArrowRight") {
        event.preventDefault();
        selectChapter(event.target.dataset.topicChapter);
        const next = lessonList.querySelector(".is-next");
        (next?.offsetWidth ? next : lessonList.querySelector("summary,button"))?.focus();
        return;
      }
      const buttons = [...chaptersList.querySelectorAll("button")];
      const from = buttons.indexOf(event.target);
      if (from < 0) return;
      const index = {ArrowDown:from + 1, ArrowUp:from - 1, Home:0, End:buttons.length - 1}[event.key];
      if (index === undefined) return;
      event.preventDefault();
      buttons[Math.max(0, Math.min(index, buttons.length - 1))].focus();
    };
    lessonList.onkeydown = event => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        chaptersList.querySelector('[aria-pressed="true"]')?.focus();
      } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        const rows = [...lessonList.querySelectorAll("button, [data-topic-section]")].filter(item => item.offsetWidth);
        const index = rows.indexOf(event.target);
        if (index < 0) return;
        event.preventDefault();
        rows[index + (event.key === "ArrowDown" ? 1 : -1)]?.focus();
      }
    };
    lessonList.onclick = event => {
      const button = event.target.closest("[data-topic-lesson]");
      if (!button) return;
      const id = button.dataset.topicLesson;
      const action = locatedFirst && id === groups[0].lessons[0].id ? "first" :
        id === view.lesson.id ? (view.draft ? "resume" : "guided") : view.pickedDraft?.id === id ? "resume-pick" : "pick";
      locatedFirst = false;
      launch(id, action, '[data-topic-lesson="' + CSS.escape(id) + '"]');
    };
    function renderChapters(article, matches) {
      const buttons = groups.flatMap((group, index) => {
        const selected = matches ? view.listing.unit === group.id : current.id === group.id;
        if (matches && !matches.get(group.id).length) return [];
        const done = group.lessons.filter(item => view.completed.has(item.id)).length;
        const button = node("button", "topic-chapter");
        button.type = "button";
        button.dataset.topicChapter = group.id;
        button.setAttribute("aria-controls", "topic-detail");
        button.setAttribute("aria-pressed", String(selected));
        const number = node("span", "topic-index-number", String(index + 1).padStart(2,"0"));
        number.setAttribute("aria-hidden", "true");
        const title = node("span", "topic-index-copy");
        const count = done ? "已完成 " + done + " / " + group.lessons.length :
          group.lessons.length + (article ? " " + languageLabels[group.lessons[0].format].count : " 节课");
        const progress = done ? done + "/" + group.lessons.length : group.lessons.length + " 课";
        const caption = matches ? matches.get(group.id).length + " 项" : view.mode === "programming" ? progress : count;
        title.append(node("strong", "", group.title), node("small", "", caption));
        const arrow = node("span", "topic-chapter-arrow");
        arrow.setAttribute("aria-hidden", "true");
        button.append(number, title, arrow);
        button.setAttribute("aria-label", (article ? "查看" : "查看第 " + (index + 1) + " 章，") + group.title + "，已完成 " + done + " / " + group.lessons.length);
        return button;
      });
      if (matches && buttons.length) {
        const all = node("button", "topic-chapter", "全部搜索结果");
        all.dataset.topicChapter = "";
        all.setAttribute("aria-pressed", String(!view.listing.unit));
        buttons.unshift(all);
      }
      chaptersList.replaceChildren(...buttons);
    }
    function keyboardSample(lesson) {
      const board = node("div", "topic-keyboard");
      board.setAttribute("aria-hidden", "true");
      for (const row of window.TypeKeyboard.layout()) {
        const line = node("div", "topic-key-row");
        for (const key of row) {
          const cap = node("span", "", key.shortLabel || key.label);
          cap.dataset.code = key.code;
          cap.style.flexGrow = key.units;
          line.append(cap);
        }
        board.append(line);
      }
      const stage = window.TypeCatalog.stageText(lesson, 0);
      const keys = new Set();
      for (const char of stage) {
        const key = window.TypeKeyboard.describe(char);
        keys.add(key.code);
        if (key.modifier) keys.add(key.modifier);
      }
      board.querySelectorAll("[data-code]").forEach(cap => cap.classList.toggle("lit", keys.has(cap.dataset.code)));
      return [board, node("pre", "topic-material-sample", stage)];
    }
    function lessonRow(item, index, offset, article) {
      const full = window.TypeActivities.getLesson(view.scope, item.id);
      const done = view.completed.has(item.id);
      const drafted = view.pickedDraft?.id === item.id;
      const partial = view.rounds?.[item.id] === 1;
      const number = (article ? 0 : offset) + index + 1;
      const labels = article && languageLabels[full.format];
      const unit = article ? labels.unit : "课";
      const row = document.createElement("li");
      const button = node("button", "topic-lesson");
      button.type = "button";
      button.dataset.topicLesson = item.id;
      const ordinal = node("span", "topic-ordinal", String(number).padStart(2,"0"));
      ordinal.setAttribute("aria-hidden", "true");
      const copy = node("span", "topic-lesson-copy");
      copy.append(node("strong", "", item.title));
      if (view.mode === "programming") {
        const sample = node("code", "topic-line-preview", full.preview);
        sample.dir = "ltr";
        copy.append(sample);
        button.title = full.phrases.join("\n");
        ordinal.append(node("small", "topic-line-count", full.steps.at(-1).to + " 句"));
      } else {
        const length = full.targetWords ? full.targetWords.length + " 个词 · " :
          article ? (view.scope === "zh" ? full.characterCount + " 字符" : full.wordCount + " 词") + " · " : "";
        const contents = full.format === "wordlist" ? full.targetWords.slice(0, 4).join("　") + " …" : full.description;
        copy.append(node("small", "", (full.attribution ? full.attribution + " · " : "") + length + contents));
      }
      const next = view.lesson.id === item.id && !done;
      const action = drafted || next && view.draft ? "续练" : done ? "重练" : next ? "开始练习" : "单练";
      const state = partial && !done ? "已达标 1 轮" : done ? "已完成" : next ? "下一" + unit : "";
      const affordance = node("span", "topic-lesson-action", action);
      button.classList.toggle("is-next", next);
      const chevron = node("span", "topic-chapter-arrow");
      chevron.setAttribute("aria-hidden", "true");
      affordance.append(chevron);
      button.append(ordinal, copy);
      if (state) button.append(node("span", "topic-lesson-state", state));
      button.append(affordance);
      button.setAttribute("aria-label", action + "第 " + number + " " + unit + "，" + item.title + (state ? "，" + state : ""));
      row.append(button);
      if (article || view.scope === "keyboard") {
        const sample = node("details", "topic-article-sample");
        const summary = node("summary", "", article ? labels.preview : "预览键位");
        summary.setAttribute("aria-label", summary.textContent + " " + item.title);
        sample.append(summary);
        if (article) {
          const passage = node("p", "");
          renderLanguageSample(passage, full);
          sample.append(passage);
        } else {
          sample.ontoggle = () => {
            if (sample.open && sample.childElementCount === 1) sample.append(...keyboardSample(full));
          };
        }
        row.append(sample);
      }
      return row;
    }
    function renderLessons(offset, article) {
      const rows = current.lessons.map((item, index) => lessonRow(item, index, offset, article));
      if (!current.sections) { lessonList.replaceChildren(...rows); return; }
      const saved = openSections.get(view.scope + "/" + current.id);
      const fragment = document.createDocumentFragment();
      current.sections.forEach((section, index) => {
        const start = current.lessons.findIndex(item => item.id === section.start);
        const end = index + 1 < current.sections.length ?
          current.lessons.findIndex(item => item.id === current.sections[index + 1].start) : rows.length;
        const group = node("li", "topic-drill-group");
        const details = document.createElement("details");
        details.dataset.section = section.start;
        details.open = saved ? saved.has(section.start) : index === 0;
        const summary = document.createElement("summary");
        summary.dataset.topicSection = section.start;
        summary.append(node("strong", "", section.title), node("small", "", (end - start) + " 段"));
        const list = node("ol", "topic-drill-rows");
        list.start = offset + start + 1;
        list.append(...rows.slice(start, end));
        details.append(summary, list);
        group.append(details);
        fragment.append(group);
      });
      lessonList.replaceChildren(fragment);
    }
    function rememberSections() {
      if (current?.sections && !query() && !keywordMode()) {
        openSections.set(view.scope + "/" + current.id, new Set(
          [...lessonList.querySelectorAll("details[open][data-section]")].map(details => details.dataset.section)));
      }
    }
    function focusSelector(element) {
      if (!element || !host.contains(element)) return null;
      for (const name of ["data-topic-chapter", "data-topic-lesson", "data-topic-section", "data-lesson"]) {
        if (element.hasAttribute(name)) return '#topic [' + name + '="' + CSS.escape(element.getAttribute(name)) + '"]';
      }
      return null;
    }
    function renderKeywords(term) {
      const matches = view.words.filter(item => [item.title, item.description, item.category].join(" ").toLowerCase().includes(term));
      const done = view.words.filter(item => view.typedWords.has(item.id)).length;
      find(".word-count").textContent = matches.length ?
        matches.length + " 个词条　·　已完成 " + done + " / " + view.words.length : "没有匹配的关键字，试试其他拼写或中文含义。";
      find(".word-grid").replaceChildren(...matches.map(item => {
        const card = node("button", "word-card");
        card.dataset.lesson = item.id;
        const title = node("span", "");
        title.append(node("b", "", item.title));
        if (view.typedWords.has(item.id)) title.append(node("small", "", "已完成"));
        card.append(title, node("small", "", item.category || "关键字"));
        return card;
      }));
    }
    let searchIndex;
    function renderMatches(term, article) {
      searchIndex ||= groups.map(group => group.lessons.map(item => {
        const full = window.TypeActivities.getLesson(view.scope, item.id);
        return [item.title, full.attribution, full.description, full.text || full.code, item.id].join(" ").toLowerCase();
      }));
      const matches = new Map(groups.map((group, i) => [group.id,
        group.lessons.filter((_, j) => searchIndex[i][j].includes(term))]));
      // A chapter-name match is useful for discovery, but shouldn't swamp a specific lesson.
      if (![...matches.values()].some(items => items.length)) {
        for (const group of groups) if (group.title.toLowerCase().includes(term)) matches.set(group.id, group.lessons);
      }
      const byTitle = item => item.title.toLowerCase().includes(term);
      const rows = [];
      let offset = 0;
      let count = 0;
      for (const group of groups) {
        const items = matches.get(group.id);
        if (items.length && (!view.listing.unit || view.listing.unit === group.id)) {
          const section = node("li", "topic-match-group");
          const list = node("ol", "topic-drill-rows");
          const ordered = [...items].sort((a, b) => Number(byTitle(b)) - Number(byTitle(a)));
          list.append(...ordered.map(item => lessonRow(item, group.lessons.indexOf(item), offset, article)));
          section.append(node("h3", "", group.title), list);
          if (items.some(byTitle)) rows.unshift(section);
          else rows.push(section);
          count += items.length;
        }
        offset += group.lessons.length;
      }
      renderChapters(article, matches);
      find("#topic-chapter-count").textContent = "";
      find("#topic-lesson-range").textContent = "搜索结果";
      find("#topic-chapter-title").textContent = count ? "找到 " + count + " 项练习" : "没有找到匹配的练习";
      find("#topic-chapter-description").textContent = count ? "" : "试试更短的词，或清除搜索回到选课。";
      lessonList.replaceChildren(...rows);
    }
    function renderListing() {
      const article = window.TypeActivities.isArticle(view.scope);
      const words = keywordMode();
      const term = query();
      const programming = view.mode === "programming";
      find(".collection-switch").hidden = !programming;
      find("#path-tab").setAttribute("aria-pressed", String(!words));
      find("#keywords-tab").setAttribute("aria-pressed", String(words));
      find("#path-tab span").textContent = view.total;
      find("#keywords-tab span").textContent = view.words.length;
      if (search.value !== view.listing.query) search.value = view.listing.query;
      search.placeholder = words ? "搜索关键字或用法，如 return" : article ? "搜索篇名、作者或原文" :
        programming ? "搜索全部章节、课程或代码" : "搜索课程或练习内容";
      search.setAttribute("aria-label", search.placeholder);
      clear.hidden = !term;
      columns.hidden = words;
      keywordList.hidden = !words;
      const draft = words ? view.keywordDraft : view.pickedDraft;
      resume.hidden = !draft || !!term;
      if (draft) {
        resume.dataset.lesson = draft.id;
        resume.querySelector("strong").textContent = draft.title + " · " + draftPosition(draft);
      } else delete resume.dataset.lesson;
      if (words) {
        lessonList.replaceChildren();
        renderKeywords(term);
        return;
      }
      find(".word-grid").replaceChildren();
      find("#topic-index-title").textContent = term ? "按章节筛选" : article ? "练习类型" : "章节目录";
      columns.classList.toggle("is-searching", !!term);
      if (term) return renderMatches(term, article);
      const offset = groups.slice(0, groups.indexOf(current)).reduce((count, group) => count + group.lessons.length, 0);
      const chapterNo = groups.indexOf(current) + 1;
      find("#topic-chapter-count").textContent = groups.length + (article ? " 类" : " 章");
      find("#topic-lesson-range").textContent = article ? current.lessons.length + " " + languageLabels[current.lessons[0].format].count :
        "第 " + chapterNo + " 章　·　第 " + (offset + 1) + (current.lessons.length > 1 ? "–" + (offset + current.lessons.length) : "") + " 课";
      find("#topic-chapter-title").textContent = current.title;
      find("#topic-chapter-description").textContent = current.description;
      renderChapters(article);
      renderLessons(offset, article);
    }
    function filter(listing) {
      rememberSections();
      locatedFirst = false;
      view = {...view, listing};
      renderListing();
    }
    function render(next) {
      rememberSections();
      const changedScope = next.scope !== view?.scope;
      const previousChapter = view && !changedScope ? current.id : null;
      // A storage update can redraw this screen while someone is navigating it.
      const focus = focusSelector(document.activeElement);
      if (changedScope) searchIndex = null;
      view = next;
      groups = window.TypeChapters.forScope(view.scope);
      const recommended = groups.find(group => group.lessons.some(course => course.id === view.lesson.id)) || groups[0];
      current = groups.find(group => group.id === view.chapterId) || recommended;
      if (changedScope || previousChapter !== current.id) locatedFirst = false;
      const article = window.TypeActivities.isArticle(view.scope);
      const suffix = article ? " 项" : " 课";
      const chapters = groups.flatMap(group => group.lessons);
      const position = chapters.findIndex(item => item.id === view.lesson.id) + 1;
      const complete = view.completedCount === view.total;
      host.dataset.mode = view.mode;
      progress.max = view.total;
      progress.value = view.completedCount;
      const count = view.completedCount + " / " + view.total + suffix;
      progress.setAttribute("aria-valuetext", "已完成 " + count);
      find("#topic-progress-count").textContent = count;
      language.closest("label").hidden = view.mode !== "programming";
      if (view.mode === "programming") language.value = view.scope;
      renderListing();
      find("#topic-chapter-picker").textContent = article ? "返回练习类型 ↑" : "返回选章 ↑";
      find("#topic-route-heading").textContent = view.scope === "keyboard" ? "按顺序学" : "按顺序练";
      const recommendedPosition = article ? recommended.lessons.findIndex(item => item.id === view.lesson.id) + 1 : position;
      const recommendedUnit = article ? " " + languageLabels[view.lesson.format].unit : suffix;
      find("#topic-route-position").textContent = complete ? "已学完" : (view.draft ? "上次跟课 · " : "") +
        (article ? recommended.title + " · " : "") + "第 " + recommendedPosition + recommendedUnit;
      find("#dashboard-lesson-title").textContent = view.lesson.title;
      find("#dashboard-rounds").textContent = view.scope === "keyboard" ? "第 " + view.round + " / " + window.TypeCatalog.requiredRounds + " 轮 · " +
        (view.lesson.roundTitle || (view.round === 2 ? "巩固练习" : "定位练习")) + " · 目标准确率 " + window.TypeCatalog.minAccuracy + "%" :
        view.lesson.format === "wordlist" ? view.lesson.targetWords.length + " 个词 · 逐词连打" :
        view.lesson.format === "vocabulary" ? view.lesson.targetWords.length + " 个词 · 搭配与例句" :
        article ? view.lesson.paragraphCount + " 段 · " + (view.scope === "zh" ? view.lesson.characterCount + " 字符" : view.lesson.wordCount + " 个英文词") :
        view.lesson.phrases.length + " 种写法 · 每句练 3 遍";
      start.firstElementChild.textContent = article ? languageLabels[view.lesson.format].browse : "定位第 " + position + " 课";
      first.hidden = article || position <= 1;
      if (focus && !changedScope && previousChapter === current.id) find(focus)?.focus({preventScroll:true});
    }

    function focusOverview() {
      const target = keywordMode() || query() ? search : chaptersList.querySelector('[aria-pressed="true"]');
      target?.focus({preventScroll:true});
    }
    function focusLesson(id) {
      if (keywordMode()) {
        keywordList.querySelector('[data-lesson="' + CSS.escape(id) + '"]')?.focus();
        return;
      }
      const group = groups.find(item => item.lessons.some(lesson => lesson.id === id));
      if (!group) { focusOverview(); return; }
      showChapter(group.id);
      const button = lessonList.querySelector('[data-topic-lesson="' + CSS.escape(id) + '"]');
      const section = button?.closest("details");
      if (section) section.open = true;
      button?.focus();
    }
    return {render, filter, focusOverview, focusLesson, focusSelector};
  }

  window.TypeTopicDashboard = {create};
})();
