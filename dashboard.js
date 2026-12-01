(() => {
  "use strict";

  const modes = [
    { id:"keyboard", name:"键盘基础", note:"从 F、J 定位起步，逐步练到字母、数字和符号混输。", action:"查看章节" },
    { id:"programming", name:"编程练习", note:"用熟悉的语言，跟打循环、工具调用和解题片段。", action:"查看章节" },
    { id:"chinese", name:"中文练习", note:"跟打常用词和生活场景，也能选古文或小说来读。", action:"选择练习" },
    { id:"english", name:"英文练习", note:"逐词连打练拼写，也可以选场景例句或英文短篇。", action:"选择练习" }
  ];

  function create({ host, onMode }) {
    const list = document.createElement("div");
    list.className = "home-topics";
    list.setAttribute("role", "group");
    list.setAttribute("aria-label", "练习主题");
    const cards = modes.map(mode => {
      const button = document.createElement("button");
      button.type = "button";
      button.id = "home-" + mode.id;
      button.className = "home-topic";
      button.dataset.mode = mode.id;
      button.innerHTML = `
        <span class="home-topic-body">
          <span class="home-topic-copy">
            <strong class="home-topic-name">${mode.name}</strong>
            <span class="home-topic-note">${mode.note}</span>
          </span>
          <span class="home-specimen" aria-hidden="true"></span>
        </span>
        <span class="home-topic-footer">
          <span class="home-topic-meta"></span>
          <span class="home-topic-action">${mode.action}<span class="home-chevron" aria-hidden="true"></span></span>
        </span>`;
      button.onclick = () => onMode(mode.id);
      return button;
    });
    list.append(...cards);
    host.replaceChildren(list);

    const keyboard = cards[0].querySelector(".home-specimen");
    keyboard.innerHTML = '<span class="home-keyboard"><span class="home-key-row"></span><span class="home-space"></span></span>';
    for (const key of "FGHJ") {
      const cap = document.createElement("span");
      cap.className = "home-key";
      cap.textContent = key;
      if (key === "F" || key === "J") cap.classList.add("anchor");
      keyboard.querySelector(".home-key-row").append(cap);
    }

    const program = cards[1].querySelector(".home-specimen");
    program.innerHTML = '<span class="home-code"><span class="home-code-file"></span><span class="home-code-lines"></span></span>';
    function showProgram(scope, entry) {
      if (!entry || program.dataset.scope === scope) return;
      program.dataset.scope = scope;
      const first = window.TypeActivities.getLesson(scope, entry.id);
      program.querySelector(".home-code-file").textContent = first.filename;
      const sample = first.example?.source || first.reference || first.code;
      const lines = sample.split("\n").filter(line => line.trim()).slice(0, 3);
      program.querySelector(".home-code-lines").replaceChildren(...lines.map(line => {
        const row = document.createElement("span");
        row.textContent = line;
        return row;
      }));
    }

    for (const [index, locale] of [[2, "zh"], [3, "en"]]) {
      const first = window.TypeArticles.list(locale, "wordlist")[0];
      if (!first) continue;
      const sheet = cards[index].querySelector(".home-specimen");
      sheet.lang = locale;
      sheet.innerHTML = '<span class="home-wordlist"><span class="home-wordlist-title"></span><span class="home-wordlist-words"></span></span>';
      sheet.querySelector(".home-wordlist-title").textContent = first.title;
      sheet.querySelector(".home-wordlist-words").append(...first.targetWords.slice(0, 4).map(word => {
        const item = document.createElement("span");
        item.textContent = word;
        return item;
      }));
    }

    let selected = cards[0];
    function render({ mode, language, counts = {} }) {
      selected = cards.find(card => card.dataset.mode === mode) || cards[0];
      for (const [index, topic] of modes.entries()) {
        const scope = window.TypeActivities.scopeFor(topic.id, language);
        const chapters = window.TypeChapters.forScope(scope);
        const total = chapters.reduce((sum, chapter) => sum + chapter.lessons.length, 0);
        const languagePractice = window.TypeActivities.isArticle(scope);
        const facts = [];
        if (topic.id === "programming") {
          facts.push(window.TypeActivities.labels[scope]);
          showProgram(scope, chapters[0]?.lessons[0]);
        }
        if (languagePractice) {
          const wordCount = window.TypeArticles.list(scope, "wordlist").reduce((sum, item) => sum + item.wordCount, 0);
          facts.push(wordCount + " 个词", window.TypeArticles.list(scope, "vocabulary").length + " 个场景",
            window.TypeArticles.list(scope, "passage").length + (scope === "zh" ? " 篇选文" : " 篇短文"));
          if (counts[topic.id]) facts.push("已完成 " + counts[topic.id] + " / " + total);
        } else {
          facts.push(chapters.length + " 章", counts[topic.id] > 0 ? "已完成 " + counts[topic.id] + " / " + total + " 课" : total + " 课");
        }
        cards[index].querySelector(".home-topic-meta").textContent = facts.join(" · ");
      }
    }

    list.addEventListener("keydown", event => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.isComposing) return;
      const index = cards.indexOf(event.target);
      if (index < 0) return;
      const columns = getComputedStyle(list).gridTemplateColumns.split(" ").length;
      const destinations = { ArrowRight:index + 1, ArrowLeft:index - 1, ArrowDown:index + columns, ArrowUp:index - columns,
        Home:0, End:cards.length - 1 };
      if (!Object.hasOwn(destinations, event.key)) return;
      event.preventDefault();
      cards[Math.max(0, Math.min(cards.length - 1, destinations[event.key]))].focus();
    });

    return { render, focusPrimary() { selected.focus({preventScroll:true}); } };
  }

  window.TypeDashboard = { create };
})();
