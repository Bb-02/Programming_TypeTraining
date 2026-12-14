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
    wordlist:{unit:"张", count:"张词表", preview:"预览词表", sample:"词表示例", browse:"查看词表"},
    vocabulary:{unit:"节", count:"节场景练习", preview:"预览场景", sample:"场景选段", browse:"查看场景"},
    passage:{unit:"篇", count:"篇短文", preview:"试读", sample:"原文选读", browse:"查看篇目"}
  };

  function renderLanguageSample(container, lesson) {
    container.lang = lesson.locale === "zh" ? "zh-CN" : "en";
    if (container.tagName === "BLOCKQUOTE") {
      if (lesson.sourceUrl) container.cite = lesson.sourceUrl;
      else container.removeAttribute("cite");
    }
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

  function create({host, onStart, onLanguage, onBrowse, onChapter}) {
    host.innerHTML = `
      <div class="topic-tools">
        <div class="topic-progress"><label for="dashboard-progress">学习进度</label>
          <progress id="dashboard-progress" value="0" max="1"></progress><span id="topic-progress-count"></span></div>
        <label class="topic-language" hidden>编程语言 <select id="dashboard-language"></select></label>
      </div>
      <div class="topic-columns">
        <div class="topic-navigation">
        <nav class="topic-index" aria-labelledby="topic-index-title">
          <div class="topic-panel-heading"><h2 id="topic-index-title">章节目录</h2><small id="topic-chapter-count"></small></div>
          <div id="topic-chapters"></div>
        </nav>
        <section class="topic-route" aria-labelledby="topic-route-heading">
          <div class="topic-route-meta"><h2 id="topic-route-heading">按顺序学</h2><span id="topic-route-position"></span></div>
          <div id="dashboard-lesson-title"></div>
          <p id="dashboard-rounds"></p>
          <div class="topic-route-actions">
            <button type="button" id="dashboard-start" class="primary"><span></span><span aria-hidden="true">→</span></button>
            <button type="button" id="dashboard-first" hidden>定位第 1 课</button>
          </div>
        </section>
        </div>
        <section class="topic-detail" id="topic-detail" aria-labelledby="topic-chapter-title">
          <header class="topic-detail-head">
            <small id="topic-lesson-range"></small>
            <h2 id="topic-chapter-title" tabindex="-1"></h2>
            <p id="topic-chapter-description"></p>
          </header>
          <div class="topic-preview" id="topic-preview">
            <p class="topic-preview-label"></p>
            <div class="topic-keyboard" aria-hidden="true" hidden></div>
            <pre class="topic-material-sample" dir="ltr"></pre>
            <p class="topic-preview-outline"></p>
          </div>
          <ol id="topic-lessons"></ol>
          <figure class="topic-excerpt" hidden><figcaption>原文选读</figcaption><blockquote></blockquote></figure>
          <footer class="topic-detail-footer"><div class="topic-preview-actions"></div><button type="button" id="topic-library">在目录中查看本章 <span aria-hidden="true">→</span></button><button type="button" id="topic-chapter-picker">返回选章 ↑</button></footer>
        </section>
      </div>
      <div class="topic-extra">
        <button type="button" id="dashboard-resume-pick" hidden><span>上次自选</span><strong></strong><b>继续练习 →</b></button>
        <form id="topic-keywords-form" hidden>
          <label for="dashboard-query">关键字专练</label><input type="search" id="dashboard-query" autocomplete="off" spellcheck="false" aria-keyshortcuts="/">
          <button type="submit" id="dashboard-keywords">查找词条</button>
        </form>
      </div>`;
    const find = selector => host.querySelector(selector);
    const language = find("#dashboard-language");
    const search = find("#dashboard-query");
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
    resume.onclick = () => launch(view.pickedDraft.id, "resume-pick", "#dashboard-resume-pick");
    find("#topic-library").onclick = () => onBrowse({unit:current.id, collection:"path", query:""});
    find("#topic-keywords-form").onsubmit = event => {
      event.preventDefault();
      onBrowse({collection:"keywords", query:search.value.trim(), unit:""});
    };
    host.addEventListener("keydown", event => {
      if (event.repeat && event.key === "Enter" && event.target.closest("button")) {
        event.preventDefault();
        return;
      }
      if (event.key !== "/" || view?.mode !== "programming" || event.isComposing || event.defaultPrevented ||
          event.ctrlKey || event.altKey || event.metaKey || event.target.closest("input,textarea,select,button[aria-expanded=true]")) return;
      event.preventDefault();
      search.focus();
    });

    function showChapter(id) {
      if (id !== current.id || view.chapterId !== id) onChapter(id);
    }
    function selectChapter(id) {
      locatedFirst = false;
      showChapter(id);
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
      const buttons = [...chaptersList.querySelectorAll("button")];
      const from = buttons.indexOf(event.target);
      if (from < 0) return;
      const index = {ArrowDown:from + 1, ArrowUp:from - 1, Home:0, End:buttons.length - 1}[event.key];
      if (index === undefined) return;
      event.preventDefault();
      buttons[Math.max(0, Math.min(index, buttons.length - 1))].focus();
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
    function renderChapters(article) {
      chaptersList.replaceChildren(...groups.map((group, index) => {
        const selected = view.chapterId === group.id;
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
        const suggested = !view.chapterId && current.id === group.id;
        button.classList.toggle("is-suggested", suggested);
        const progress = done ? done + "/" + group.lessons.length : group.lessons.length + " 课";
        const caption = view.mode === "programming" ? progress : suggested && !article ? count + " · 推荐章节" : count;
        title.append(node("strong", "", group.title), node("small", "", caption));
        const arrow = node("span", "topic-chapter-arrow");
        arrow.setAttribute("aria-hidden", "true");
        button.append(number, title, arrow);
        button.setAttribute("aria-label", (article ? "查看" : "查看第 " + (index + 1) + " 章，") + group.title + "，已完成 " + done + " / " + group.lessons.length);
        return button;
      }));
    }
    function renderPreview(article, lesson) {
      const keyboard = view.scope === "keyboard";
      const board = find(".topic-keyboard");
      board.hidden = !keyboard;
      if (keyboard) {
        if (!board.firstChild) {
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
        }
        const stage = window.TypeCatalog.stageText(lesson, 0);
        const keys = new Set();
        for (const char of stage) {
          const key = window.TypeKeyboard.describe(char);
          keys.add(key.code);
          if (key.modifier) keys.add(key.modifier);
        }
        board.querySelectorAll("[data-code]").forEach(cap => cap.classList.toggle("lit", keys.has(cap.dataset.code)));
        find(".topic-material-sample").textContent = stage;
      } else if (!article) {
        find(".topic-material-sample").textContent = (lesson.phrases || lesson.code.split("\n").slice(0, 5)).join("\n").trimEnd();
      }
      find(".topic-preview-label").textContent = (keyboard ? "键位预览" : "代码预览") + " · " + lesson.title;
      const index = current.lessons.findIndex(item => item.id === lesson.id);
      const following = current.lessons.slice(index + 1, index + 3).map(item => item.title);
      find(".topic-preview-outline").textContent = following.length ? "后续课程　" + following.join("　→　") : "";
    }
    function renderLessons(offset, article) {
      const rows = current.lessons.map((item, index) => {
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
        if (article) {
          const sample = node("details", "topic-article-sample");
          const summary = node("summary", "", labels.preview);
          summary.setAttribute("aria-label", summary.textContent + " " + item.title);
          const passage = node("p", "");
          renderLanguageSample(passage, full);
          sample.append(summary, passage);
          row.append(sample);
        }
        return row;
      });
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
    function render(next) {
      if (current?.sections && lessonList.childElementCount && !lessonList.hidden) {
        openSections.set(view.scope + "/" + current.id, new Set(
          [...lessonList.querySelectorAll("details[open]")].map(details => details.dataset.section)));
      }
      const changedScope = next.scope !== view?.scope;
      const previousChapter = view && !changedScope ? current.id : null;
      // A storage update can redraw this screen while someone is navigating it.
      const focused = host.contains(document.activeElement) ? document.activeElement.dataset : {};
      const chapterFocus = focused.topicChapter;
      const lessonFocus = focused.topicLesson;
      const sectionFocus = focused.topicSection;
      view = next;
      groups = window.TypeChapters.forScope(view.scope);
      const recommended = groups.find(group => group.lessons.some(course => course.id === view.lesson.id)) || groups[0];
      current = groups.find(group => group.id === view.chapterId) || recommended;
      if (changedScope || previousChapter !== current.id) locatedFirst = false;
      const article = window.TypeActivities.isArticle(view.scope);
      const preview = current.id !== view.chapterId;
      const suffix = article ? " 项" : " 课";
      const chapters = groups.flatMap(group => group.lessons);
      const position = chapters.findIndex(item => item.id === view.lesson.id) + 1;
      const offset = chapters.findIndex(item => item.id === current.lessons[0].id);
      const chapterNo = groups.indexOf(current) + 1;
      const complete = view.completedCount === view.total;
      host.dataset.mode = view.mode;
      host.dataset.phase = preview ? "preview" : "lessons";
      progress.max = view.total;
      progress.value = view.completedCount;
      const count = view.completedCount + " / " + view.total + suffix;
      progress.setAttribute("aria-valuetext", "已完成 " + count);
      find("#topic-progress-count").textContent = count;
      language.closest("label").hidden = view.mode !== "programming";
      if (view.mode === "programming") {
        language.value = view.scope;
        if (changedScope) search.value = "";
        search.placeholder = "例如 " + ({cpp:"constexpr", c:"struct", java:"throw", python:"yield"})[view.scope];
      }
      find("#topic-keywords-form").hidden = view.mode !== "programming";
      find("#topic-index-title").textContent = article ? "练习类型" : "章节目录";
      find("#topic-chapter-count").textContent = groups.length + (article ? " 类" : " 章");
      const range = article ? current.lessons.length + " " + languageLabels[current.lessons[0].format].count : "第 " + chapterNo + " 章　·　第 " +
        (offset + 1) + (current.lessons.length > 1 ? "–" + (offset + current.lessons.length) : "") + " 课";
      find("#topic-lesson-range").textContent = (preview && !article ? "推荐章节预览　/　" : "") + range;
      find("#topic-chapter-title").textContent = current.title;
      find("#topic-chapter-description").textContent = current.description;
      const excerpt = find(".topic-excerpt");
      excerpt.hidden = !article || !preview;
      if (!excerpt.hidden) {
        excerpt.querySelector("figcaption").textContent = [view.lesson.title, view.lesson.attribution,
          languageLabels[view.lesson.format].sample].filter(Boolean).join(" · ");
        renderLanguageSample(excerpt.querySelector("blockquote"), view.lesson);
      }
      renderChapters(article);
      lessonList.hidden = preview;
      if (preview) lessonList.replaceChildren();
      else renderLessons(offset, article);
      find("#topic-preview").hidden = !preview || article;
      if (preview && !article) renderPreview(article, view.lesson);
      find("#topic-library").hidden = preview;
      find("#topic-library").firstChild.textContent = article ? "在目录中查看本类练习 " : "在目录中查看本章 ";
      find("#topic-chapter-picker").hidden = preview;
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
      start.firstElementChild.textContent = article ? languageLabels[view.lesson.format].browse : "查看第 " + (groups.indexOf(recommended) + 1) + " 章课程";
      const destination = find(preview ? ".topic-preview-actions" : ".topic-route-actions");
      if (start.parentElement !== destination) destination.prepend(start);
      first.hidden = article || position <= 1;
      resume.hidden = !view.pickedDraft;
      resume.querySelector("strong").textContent = view.pickedDraft?.title || "";
      if (!changedScope && previousChapter === current.id) {
        const target = chapterFocus ? '[data-topic-chapter="' + CSS.escape(chapterFocus) + '"]' :
          lessonFocus ? '[data-topic-lesson="' + CSS.escape(lessonFocus) + '"]' :
          sectionFocus ? '[data-topic-section="' + CSS.escape(sectionFocus) + '"]' : null;
        if (target) find(target)?.focus({preventScroll:true});
      }
    }

    function focusOverview() {
      chaptersList.querySelector('[data-topic-chapter="' + CSS.escape(current.id) + '"]')?.focus({preventScroll:true});
    }
    function focusLesson(id) {
      const group = groups.find(item => item.lessons.some(lesson => lesson.id === id));
      if (!group) { focusOverview(); return; }
      showChapter(group.id);
      const button = lessonList.querySelector('[data-topic-lesson="' + CSS.escape(id) + '"]');
      const section = button?.closest("details");
      if (section) section.open = true;
      button?.focus();
    }
    return {render, focusOverview, focusLesson};
  }

  window.TypeTopicDashboard = {create};
})();
