(() => {
  "use strict";

  function element(tag, className, value) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (value !== undefined) node.textContent = value;
    return node;
  }

  function create({ onHome, onTopic, onChapter, onLibrary, onHistory, onLesson, onBack }) {
    const byId = id => document.getElementById(id);
    const list = byId("unit-nav");
    const back = byId("workspace-back");
    let view;
    let groups = [];
    let expanded = null;

    byId("workspace-home").onclick = onHome;
    byId("workspace-topic").onclick = onTopic;
    byId("workspace-chapter").onclick = onChapter;
    byId("home-history").onclick = onHistory;
    byId("nav-library").onclick = onLibrary;
    back.onclick = onBack;

    function makeLesson(item, number) {
      const selected = item.id === view.lessonId;
      const done = view.completed.has(item.id);
      const row = element("button", "directory-lesson");
      row.type = "button";
      row.dataset.navLesson = item.id;
      row.classList.toggle("is-selected", selected);
      if (selected && view.page === "practice") row.setAttribute("aria-current", "page");
      const index = element("span", "directory-index", String(number).padStart(2, "0"));
      index.setAttribute("aria-hidden", "true");
      const title = element("span", "directory-name", item.title);
      row.append(index, title);
      const partial = view.rounds?.[item.id];
      if (done) {
        const mark = element("span", "directory-done");
        mark.setAttribute("aria-hidden", "true");
        row.append(mark);
      }
      const status = selected ? (view.page === "practice" ? "当前课" : "已选") :
        !done && partial ? "已练 " + partial + " 轮" : "";
      if (status) row.append(element("span", "directory-state", status));
      const label = "第 " + number + " 课，" + item.title + (done ? "，已完成" : "") + (status ? "，" + status : "");
      row.setAttribute("aria-label", label);
      row.title = label;
      return row;
    }

    function renderRows() {
      const single = groups.length === 1;
      const fragment = document.createDocumentFragment();
      let pathOffset = 0;
      groups.forEach((group, position) => {
        const section = element("section", "directory-unit");
        const lessonsId = "directory-lessons-" + position;
        const open = single || group.id === expanded;
        if (single) {
          section.append(element("h3", "directory-unit-label", group.title));
        } else {
          const toggle = element("button", "directory-toggle");
          toggle.type = "button";
          toggle.dataset.navUnit = group.id;
          toggle.setAttribute("aria-expanded", String(open));
          toggle.setAttribute("aria-controls", lessonsId);
          const count = element("span", "directory-unit-count", group.lessons.length + " 课");
          toggle.append(element("span", "directory-name", group.title), count, element("span", "directory-chevron"));
          section.append(toggle);
        }
        const rows = element("div", "directory-rows");
        rows.id = lessonsId;
        rows.hidden = !open;
        const offset = group.id === "keyword-index" ? 0 : pathOffset;
        if (open) rows.append(...group.lessons.map((lesson, i) => makeLesson(lesson, offset + i + 1)));
        pathOffset += group.lessons.length;
        section.append(rows);
        fragment.append(section);
      });
      list.replaceChildren(fragment);
    }

    list.onclick = event => {
      const row = event.target.closest("[data-nav-lesson]");
      if (row) return onLesson(row.dataset.navLesson);
      const toggle = event.target.closest("[data-nav-unit]");
      if (!toggle) return;
      const id = toggle.dataset.navUnit;
      expanded = expanded === id ? null : id;
      renderRows();
      list.querySelector('[data-nav-unit="' + CSS.escape(id) + '"]').focus();
    };
    list.addEventListener("keydown", event => {
      const keys = ["ArrowDown", "ArrowUp", "Home", "End"];
      if (!keys.includes(event.key) || event.altKey || event.ctrlKey || event.metaKey) return;
      const controls = [...list.querySelectorAll("button")].filter(button => button.offsetWidth);
      const index = controls.indexOf(event.target);
      if (index < 0) return;
      event.preventDefault();
      const next = { Home:0, End:controls.length - 1, ArrowUp:index - 1, ArrowDown:index + 1 }[event.key];
      controls[Math.max(0, Math.min(next, controls.length - 1))].focus();
    });

    function render(next) {
      const changed = next.scope !== view?.scope || next.lessonId !== view?.lessonId || next.collection !== view?.collection;
      view = next;
      const words = next.keywords || [];
      const keywordId = "keyword-index";
      groups = words.length ? [...next.units, { id:keywordId, title:"关键字专练", lessons:words }] : next.units;
      const owner = next.page === "library" && next.libraryChapter ? groups.find(group => group.id === next.libraryChapter) :
        groups.find(group => group.lessons.some(item => item.id === (next.originalId || next.lessonId)));
      if (changed) {
        expanded = next.page === "library" && next.collection === "keywords" ? keywordId : owner?.id || groups[0]?.id;
      }
      const name = words.length ? "编程练习 · " + next.topicLabel : next.topicLabel;
      byId("sidebar").dataset.mode = ({keyboard:"keyboard", zh:"chinese", en:"english"})[next.scope] || "programming";
      byId("workspace-topic").textContent = name;
      const selectedChapter = next.page === "topic" && next.units.find(unit => unit.id === next.chapterId);
      byId("workspace-topic").hidden = next.page === "topic" && !selectedChapter || next.page === "dashboard" || next.page === "settings" || next.allHistory;
      byId("workspace-topic").title = "查看" + name + "的章节";
      const chapter = byId("workspace-chapter");
      chapter.hidden = (next.page !== "practice" && !next.libraryChapter) || !owner || owner.id === keywordId;
      chapter.textContent = owner?.title || "";
      chapter.title = "返回" + chapter.textContent + "选课";
      const leaf = {topic:selectedChapter?.title || name, library:"课程目录", history:"训练记录", practice:next.lessonTitle, settings:"设置"}[next.page] || "练习大厅";
      byId("crumb").textContent = leaf;
      byId("crumb").title = leaf;
      back.hidden = next.page !== "practice" || !next.backLabel;
      back.querySelector("span").textContent = next.backLabel || "";
      back.title = next.backLabel || "";
      byId("directory-title").textContent = name;
      byId("menu").hidden = next.page !== "practice" && (next.page !== "history" || next.allHistory);
      byId("home-history").hidden = next.page === "history" || next.page === "settings";
      byId("open-settings").hidden = next.page === "settings";
      const path = next.units.flatMap(group => group.lessons);
      const count = path.filter(item => next.completed.has(item.id)).length;
      byId("side-count").textContent = count + " / " + path.length + " 课";
      byId("side-fill").style.width = (path.length ? count / path.length * 100 : 0) + "%";
      renderRows();
    }

    function focusCurrent() {
      const current = groups.find(group => group.lessons.some(lesson => lesson.id === view.lessonId));
      if (current && current.id !== expanded) {
        expanded = current.id;
        renderRows();
      }
      const target = list.querySelector(".is-selected") || list.querySelector("button[data-nav-lesson]") ||
        list.querySelector("button") || byId("close-menu");
      target.focus({ preventScroll:true });
      target.scrollIntoView({block:"nearest", inline:"nearest"});
    }

    return { render, focusCurrent };
  }
  window.TypeWorkspaceNav = { create };
})();
