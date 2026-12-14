(() => {
  "use strict";

  const modes = [
    { id:"keyboard", name:"键盘基础", note:"从 F、J 开始，练到全键混输" },
    { id:"programming", name:"编程练习", note:"C++、Python、Java、C" },
    { id:"chinese", name:"中文练习", note:"常用词、生活场景、古文与小说" },
    { id:"english", name:"英文练习", note:"单词拼写、场景例句与短篇" }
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
        <span class="home-topic-copy">
          <strong class="home-topic-name">${mode.name}<span aria-hidden="true">→</span></strong>
          <span class="home-topic-note">${mode.note}</span>
          <span class="home-topic-meta"></span>
        </span>
        <span class="home-specimen" aria-hidden="true"></span>`;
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
    program.classList.add("home-code");
    const samples = {
      cpp: ["int main() {", "  return 0;", "}"],
      c: ["int main(void) {", "  return 0;", "}"],
      java: ["class Main {", "  int count = 0;", "}"],
      python: ["def add(x, y):", "    return x + y", "print(add(2, 3))"]
    };

    for (const [index, locale] of [[2, "zh"], [3, "en"]]) {
      const first = window.TypeArticles.list(locale, "wordlist")[0];
      if (!first) continue;
      const sheet = cards[index].querySelector(".home-specimen");
      sheet.lang = locale;
      sheet.classList.add("home-wordlist");
      sheet.append(...first.targetWords.slice(0, 3).map(word => {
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
        const facts = [];
        if (topic.id === "programming") {
          facts.push(window.TypeActivities.labels[scope]);
          program.replaceChildren(...samples[scope].map(line => {
            const row = document.createElement("span");
            row.textContent = line;
            return row;
          }));
        }
        if (counts[topic.id]) facts.push("已完成 " + counts[topic.id] + " / " + total);
        else if (window.TypeActivities.isArticle(scope)) {
          const words = window.TypeArticles.list(scope, "wordlist").reduce((sum, item) => sum + item.wordCount, 0);
          facts.push(words + " 个词", window.TypeArticles.list(scope, "passage").length + (scope === "zh" ? " 篇选文" : " 篇短文"));
        } else facts.push(chapters.length + " 章", total + " 课");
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
