(() => {
  "use strict";

  const modes = [
    { id:"keyboard", name:"键盘基础", note:"从 F、J 开始熟悉各排键位，<br>再练字母、数字和符号混输。", action:"查看章节" },
    { id:"programming", name:"编程练习", note:"用 C++、Python、Java 或 C，<br>跟打常用语句和算法片段。", action:"查看章节" },
    { id:"chinese", name:"中文练习", note:"练习常用词和日常表达，<br>跟打短文、古文和小说片段。", action:"选择练习" },
    { id:"english", name:"英文练习", note:"从单词拼写到整句连打，<br>在短篇里练习大小写和标点。", action:"选择练习" }
  ];

  // Small, complete examples fit in the illustration even in a narrow window.
  const samples = {
    cpp: ["int main() {", "  return 0;", "}"],
    c: ["int main(void) {", "  return 0;", "}"],
    java: ["class Main {", "  int count = 0;", "}"],
    python: ["def add(x, y):", "    return x + y", "print(add(2, 3))"]
  };

  function showProgram(host, scope) {
    if (host.dataset.scope === scope) return;
    host.dataset.scope = scope;
    const lines = samples[scope];
    const material = window.TypeActivities.materialFor({code:lines.join("\n")}, scope);
    const editor = document.createElement("span");
    editor.className = "home-code";
    const file = document.createElement("span");
    file.className = "home-code-file";
    file.textContent = window.TypeProgrammingCourses.filenames[scope];
    editor.append(file);
    lines.forEach((line, index) => {
      const row = document.createElement("span");
      row.className = "home-code-line";
      const classes = material.highlightLine(line, index);
      for (let start = 0; start < line.length;) {
        let end = start + 1;
        while (end < line.length && classes[end] === classes[start]) end++;
        const token = document.createElement("span");
        token.className = classes[start];
        token.textContent = line.slice(start, end);
        row.append(token);
        start = end;
      }
      editor.append(row);
    });
    host.replaceChildren(editor);
  }

  function showBooks(chinese, english) {
    chinese.innerHTML = `
      <span class="home-book" lang="zh-CN">
        <svg viewBox="0 0 200 116" fill="currentColor">
          <circle cx="99" cy="40" r="16" fill="#d8805c"/>
          <path opacity=".20" d="M0 73 30 62 40 64 64 48 71 51 82 47 107 65 120 61 150 40 200 68V116H0Z"/>
          <path opacity=".42" d="M0 80 18 75 35 67 47 71 58 64 73 74 88 68 101 75 117 70 139 57 157 62 200 49V116H0Z"/>
          <path opacity=".67" d="m0 63 29-12 13 7 13 13 19 8 20 4 20-2 22-13 12-4 23 9 29-17v60H0Z"/>
          <path d="M0 76Q38 65 56 81L91 89 118 86 146 78 200 73V116H0Z"/>
          <g stroke="#f3ba92" stroke-linecap="round" fill="none">
            <path opacity=".6" d="M73 91h43m-28 4h18m-25 5h31m-20 4h8"/>
            <path stroke="#865541" d="M45 27q5 0 7 4 2-6 7-6m4-6q3 0 5 3 1-4 5-5"/>
          </g>
        </svg>
        <span class="book-title"></span><span class="book-thread"></span>
      </span>`;
    english.innerHTML = `
      <span class="home-book" lang="en">
        <span class="book-title"></span>
        <svg viewBox="0 0 140 42" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
          <path opacity=".55" d="M2 21h23m90 0h23M9 18h9m104 6h9"/>
          <path stroke-width="2.2" d="M56 21c5-12-6-18-13-9-11-3-15 13-5 17 6 2 9-1 10-4 1 6 10 3 8-4Z"/>
          <circle cx="42" cy="21" r="4.6" stroke-width="1.5"/>
          <path stroke-width="2.5" d="M57 21h49m-44-5v10m4-9v8m26-4v9h4v-4h4v4h4v-9"/>
        </svg>
        <span class="book-ribbon"></span>
      </span>`;
    chinese.querySelector(".book-title").textContent = window.TypeArticles.getLesson("zh", "classic-humble-room")?.title || "古文";
    english.querySelector(".book-title").textContent = window.TypeArticles.getLesson("en", "the-spare-key")?.title || "Short Stories";
  }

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
          <span class="home-topic-action">${mode.action}<i data-icon="forward"></i></span>
        </span>`;
      button.onclick = () => onMode(mode.id);
      return button;
    });
    list.append(...cards);
    host.prepend(list);

    const previews = Object.fromEntries(cards.map(card => [card.dataset.mode, card.querySelector(".home-specimen")]));
    previews.keyboard.innerHTML = `
      <span class="home-keyboard">
        <span class="home-key anchor">F</span><span class="home-key">G</span>
        <span class="home-key">H</span><span class="home-key anchor">J</span>
        <span class="home-key home-space"></span>
      </span>`;
    showBooks(previews.chinese, previews.english);

    let selected = cards[0];
    function render({ mode, language, counts = {} }) {
      selected = cards.find(card => card.dataset.mode === mode) || cards[0];
      for (const [index, topic] of modes.entries()) {
        const scope = window.TypeActivities.scopeFor(topic.id, language);
        const chapters = window.TypeChapters.forScope(scope);
        const total = chapters.reduce((sum, chapter) => sum + chapter.lessons.length, 0);
        const facts = [];
        if (topic.id === "programming") {
          facts.push(window.TypeActivities.labels[scope]);
          showProgram(previews.programming, scope);
        }
        if (counts[topic.id]) facts.push("已完成 " + counts[topic.id] + " / " + total + (window.TypeActivities.isArticle(scope) ? " 项" : " 课"));
        else if (window.TypeActivities.isArticle(scope)) {
          const words = window.TypeArticles.list(scope, "wordlist").reduce((sum, item) => sum + item.wordCount, 0);
          facts.push(words + " 个词", window.TypeArticles.list(scope, "vocabulary").length + " 个场景",
            window.TypeArticles.list(scope, "passage").length + (scope === "zh" ? " 篇选文" : " 篇短文"));
        } else facts.push(chapters.length + " 章", total + " 课");
        cards[index].querySelector(".home-topic-meta").textContent = facts.join(" · ");
      }
    }

    const extras = Array.from(host.querySelectorAll(".home-extras button"));
    const choices = [...cards, ...extras];
    let lastColumn = 0;
    host.addEventListener("keydown", event => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.isComposing) return;
      const index = choices.indexOf(event.target);
      if (index < 0) return;
      const columns = getComputedStyle(list).gridTemplateColumns.split(" ").length;
      if (index < cards.length) lastColumn = index % columns;
      const destinations = { ArrowRight:index + 1, ArrowLeft:index - 1, ArrowDown:index + columns,
        ArrowUp:index === cards.length ? cards.length - columns + Math.min(lastColumn, columns - 1) : index - columns,
        Home:0, End:choices.length - 1 };
      if (!Object.hasOwn(destinations, event.key)) return;
      event.preventDefault();
      choices[Math.max(0, Math.min(choices.length - 1, destinations[event.key]))].focus();
    });

    return { render, focusPrimary() { selected.focus(); } };
  }

  window.TypeDashboard = { create };
})();
