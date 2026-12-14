(() => {
  "use strict";

  const wordCharacter = /[\p{L}\p{N}_]/u;
  const whitespaceMarks = { " ": "·", "\t": "⇥", "\n": "↵" };

  function element(name, className) {
    const node = document.createElement(name);
    node.className = className;
    return node;
  }

  function create({ code, scroll, field }) {
    const caret = element("span", "editor-caret");
    const annotation = element("span", "editor-annotation");
    const annotationLabel = element("span", "annotation-label");
    const annotationValue = element("span", "annotation-value");
    caret.setAttribute("aria-hidden", "true");
    annotation.setAttribute("aria-hidden", "true");
    annotation.append(annotationLabel, annotationValue);
    caret.hidden = annotation.hidden = true;
    scroll.append(caret, annotation);
    scroll.classList.add("with-editor-view");

    let glyphs = [];
    let lastIndex = -1;
    let target = null;
    let activeRow = null;
    let activeWord = null;
    let activeStage = null;
    let previous = null;
    let lastX, lastY;

    function load(material) {
      glyphs = [];
      lastIndex = -1;
      previous = target = activeRow = activeWord = activeStage = null;
      lastX = lastY = undefined;
      caret.hidden = annotation.hidden = true;
      caret.classList.remove("can-glide");
      const isArticle = material.kind === "article";
      const isWordlist = material.format === "wordlist" && Boolean(material.targetWords?.length);
      const wordStarts = isWordlist ? new Set(window.TypeArticles.wordStarts(material)) : null;
      code.classList.toggle("statement-drill", Boolean(material.statementDrill));
      scroll.classList.toggle("article-reader", isArticle);
      scroll.classList.toggle("wordlist-reader", isWordlist);
      if (isArticle) {
        reflowObserver.observe(code);
        code.lang = material.locale === "zh" ? "zh-CN" : "en";
        code.removeAttribute("aria-hidden");
        field.setAttribute("aria-details", code.id);
      } else {
        reflowObserver.unobserve(code);
        code.removeAttribute("lang");
        code.setAttribute("aria-hidden", "true");
        field.removeAttribute("aria-details");
      }
      const fragment = document.createDocumentFragment();
      const lines = material.text.replace(/\r\n?/g, "\n").split("\n");
      if (material.statementDrill) {
        // Reserve space once per lesson, including wide comments and the Enter cue.
        const columns = lines.map(line => line.replace(/[^\x00-\x7f]/gu, "  ").length + 1);
        code.style.setProperty("--statement-measure", Math.max(...columns) + "ch");
      } else code.style.removeProperty("--statement-measure");
      const stageStarts = lines.length === 1 && material.stages?.length > 1
        ? new Set(material.stages.map(stage => stage.start)) : null;
      lines.forEach((line, lineIndex) => {
        const row = isArticle ? element("p", "code-line article-paragraph") : element("div", "code-line");
        if (material.statementDrill) row.hidden = lineIndex > 0;
        if (!isArticle) {
          const number = element("span", "ln");
          number.textContent = lineIndex + 1;
          row.append(number);
        }
        const source = element("span", "source");
        if (isWordlist) source.setAttribute("role", "list");
        const types = material.highlightLine?.(line, lineIndex) || [];
        let offset = 0;
        let word = null;
        let passage = source;
        for (const char of line) {
          if (stageStarts && (offset === 0 || stageStarts.has(offset))) {
            passage = element("span", "practice-stage");
            passage.hidden = offset !== 0;
            if (offset === 0) activeStage = passage;
            source.append(passage);
            word = null;
          }
          const glyph = element("span", types[offset] || "");
          glyph.textContent = char;
          if (whitespaceMarks[char]) glyph.dataset.cue = whitespaceMarks[char];
          if (isWordlist) {
            if (wordStarts.has(glyphs.length)) {
              word = element("span", "code-word");
              word.setAttribute("role", "listitem");
              source.append(word);
            }
          } else if ((!isArticle || material.locale !== "zh") && wordCharacter.test(char)) {
            if (!word) {
              word = element("span", "code-word");
              passage.append(word);
            }
          } else {
            word = null;
          }
          (word || passage).append(glyph);
          // The engine exposes UTF-16 offsets; a supplementary character has one visual cell.
          for (let i = 0; i < char.length; i++) glyphs.push(glyph);
          offset += char.length;
        }
        const end = element("span", "eol");
        if (lineIndex < lines.length - 1) end.dataset.cue = whitespaceMarks["\n"];
        (isWordlist && word || passage).append(end);
        glyphs.push(end);
        row.append(source);
        fragment.append(row);
      });
      code.replaceChildren(fragment);
      scroll.scrollTo(0, 0);
    }

    function updateTarget(next, wrong) {
      if (target !== next) {
        target?.classList.remove("here", "bad");
        target = next;
        target?.classList.add("here");
        const row = target?.closest(".code-line") || null;
        const word = target?.closest(".code-word") || null;
        const stage = activeStage && target?.closest(".practice-stage");
        if (stage && stage !== activeStage) {
          activeStage.hidden = true;
          stage.hidden = false;
          activeStage = stage;
        }
        if (activeRow !== row) {
          if (row && code.classList.contains("statement-drill")) {
            (activeRow || code.firstElementChild).hidden = true;
            row.hidden = false;
          }
          activeRow?.classList.remove("active-line");
          row?.classList.add("active-line");
          activeRow = row;
        }
        if (activeWord !== word) {
          activeWord?.classList.remove("current-word");
          word?.classList.add("current-word");
          activeWord = word;
        }
      }
      target?.classList.toggle("bad", Boolean(wrong));
    }

    function setAnnotation(wrong, composing, compositionText) {
      const mode = composing && compositionText ? "composition" : wrong ? "error" : "";
      annotation.hidden = !mode;
      if (!mode) {
        annotationValue.textContent = "";
        annotationValue.className = "annotation-value";
        return;
      }
      const isError = mode === "error";
      annotation.dataset.kind = mode;
      annotationLabel.textContent = isError ? "误输" : "组词";
      annotationValue.className = "annotation-value " + (isError ? "mistyped" : "preedit-text");
      if (isError) {
        const chars = Array.from(wrong);
        const tail = chars.slice(-12).map(char => whitespaceMarks[char] || char).join("");
        annotationValue.textContent = (chars.length > 12 ? "…" : "") + tail;
      } else {
        annotationValue.textContent = compositionText;
      }
    }

    function positionAnnotation(x, y, width, height) {
      if (annotation.hidden) return;
      const left = scroll.scrollLeft;
      const top = scroll.scrollTop;
      const right = left + scroll.clientWidth;
      const bottom = top + scroll.clientHeight;
      const inView = x + width >= left && x <= right && y + height >= top && y <= bottom;
      annotation.style.visibility = inView ? "" : "hidden";
      if (!inView) return;
      const boxWidth = annotation.offsetWidth;
      const boxHeight = annotation.offsetHeight;
      const tipX = Math.max(left + 4, Math.min(x - 4, right - boxWidth - 4));
      const above = y - boxHeight - 3;
      const tipY = above >= top ? above : Math.min(y + height + 3, bottom - boxHeight);
      annotation.style.transform = "translate(" + tipX + "px," + Math.max(top, tipY) + "px)";
    }

    function position(reveal, glide) {
      if (!target || scroll.clientWidth === 0) {
        caret.hidden = true;
        annotation.style.visibility = "hidden";
        lastX = lastY = undefined;
        return;
      }
      const rect = target.getBoundingClientRect();
      const viewport = scroll.getBoundingClientRect();
      const x = rect.left - viewport.left - scroll.clientLeft + scroll.scrollLeft;
      const y = rect.top - viewport.top - scroll.clientTop + scroll.scrollTop;
      const width = rect.width;
      const height = rect.height;
      const oldLeft = scroll.scrollLeft;
      const oldTop = scroll.scrollTop;

      // Windows positions its candidate window from the real textarea, not the painted caret.
      // Align the bottom of the native editing line; its own height otherwise adds a second gap.
      const imeGap = 6;
      const below = previous?.imeBelow;
      field.style.left = x + "px";
      field.style.top = (below ? y + height + imeGap - field.offsetHeight : y) + "px";
      if (reveal) {
        const pad = 12;
        const verticalPreview = scroll.classList.contains("article-reader") ? Math.min(height + 6, scroll.clientHeight / 5) : 2;
        const bottomSpace = Math.max(verticalPreview, below ? imeGap : 0);
        if (y < oldTop + 2) scroll.scrollTop = Math.max(0, y - pad);
        else if (y + height > oldTop + scroll.clientHeight - bottomSpace) {
          scroll.scrollTop = y + height + Math.max(pad, bottomSpace) - scroll.clientHeight;
        }
        // A drill may exceed the width of a phone even one stage at a time.
        // Leave a few upcoming letters visible while the learner is moving right.
        const lookahead = activeStage ? Math.min(scroll.clientWidth / 4, width * 4) : 4;
        if (x < oldLeft + 2) scroll.scrollLeft = Math.max(0, x - 40);
        else if (x + width > oldLeft + scroll.clientWidth - lookahead) {
          scroll.scrollLeft = x + width + Math.max(pad, lookahead) - scroll.clientWidth;
        }
      }

      caret.hidden = false;
      if (x !== lastX || y !== lastY) {
        const sameViewport = oldLeft === scroll.scrollLeft && oldTop === scroll.scrollTop;
        const nearby = Math.abs(x - lastX) <= Math.max(60, 4 * width) && Math.abs(y - lastY) < 2;
        caret.classList.toggle("can-glide", glide && sameViewport && nearby);
        caret.style.transform = "translate3d(" + (x - 1) + "px," + y + "px,0)";
        lastX = x;
        lastY = y;
      }
      caret.style.height = height + "px";
      positionAnnotation(x, y, width, height);
    }

    function render(state, { composing = false, compositionText = "", imeBelow = false } = {}) {
      const { index, wrong, status } = state;
      // Ignore timer-only updates. Geometry is read once per visual input change.
      if (previous && index === lastIndex && wrong === previous.wrong &&
          status === previous.status && composing === previous.composing &&
          compositionText === previous.compositionText && imeBelow === previous.imeBelow) return;

      scroll.dataset.inputState = status;
      scroll.classList.toggle("has-typing-error", Boolean(wrong));
      const oldRow = activeRow;
      const oldStage = activeStage;
      const rangeStart = Math.max(0, Math.min(lastIndex, index));
      const rangeEnd = Math.max(lastIndex, index);
      for (let i = rangeStart; i < rangeEnd; i++) glyphs[i].classList.toggle("typed", i < index);
      updateTarget(status === "complete" ? null : glyphs[index], wrong);
      setAnnotation(wrong, composing, compositionText);
      const moved = index !== lastIndex;
      const reveal = moved || wrong !== previous?.wrong || compositionText !== previous?.compositionText || imeBelow !== previous?.imeBelow;
      const glide = moved && oldRow === activeRow && oldStage === activeStage && Math.abs(index - lastIndex) <= 4 &&
        status === "running" && !composing && !previous?.composing;
      lastIndex = index;
      previous = { wrong, status, composing, compositionText, imeBelow };
      field.classList.toggle("ime-below", imeBelow);
      position(reveal, glide);
    }

    function locate(reveal = false) {
      position(reveal, false);
    }

    // If the learner scrolls away to read the code, only the annotation follows.
    scroll.addEventListener("scroll", () => {
      if (!annotation.hidden) locate();
    }, { passive: true });
    const followReflow = () => locate(document.activeElement === field);
    const reflowObserver = new ResizeObserver(followReflow);
    reflowObserver.observe(scroll);
    document.fonts?.ready.then(followReflow);
    return { load, render, locate };
  }

  window.TypeEditorView = { create };
})();
