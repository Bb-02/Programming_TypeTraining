(() => {
  "use strict";

  // Only the programming workspace translates lessons and language dictionaries.
  // Other activities can give the engine and the editor a plain { text } document.
  function createAdapter(listKeywords) {
    const dictionaries = new Map();

    function fromLesson(lesson, language) {
      const material = { text: lesson.code };
      if (lesson.statementDrill) material.statementDrill = true;
      if (lesson.stages) material.stages = lesson.stages;
      if (lesson.kind === "keys" && lesson.firstCodeLine == null) return material;
      const firstCodeLine = lesson.firstCodeLine || 1;
      material.indentWithTab = true;
      if (!dictionaries.has(language)) {
        dictionaries.set(language, new Set(listKeywords(language).map(word => word.title)));
      }
      const keywords = dictionaries.get(language);
      const commentPattern = language === "python" ? "(#.*)" : "(//.*)";
      const otherTokens = /("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|\b([a-zA-Z_]\w*)\b|(\b\d+(?:\.\d+)?\b)|([<>=+&|!:%*\/-]+)/;
      const tokens = new RegExp([commentPattern, otherTokens.source].join("|"), "g");

      material.highlightLine = (line, index) => {
        if (index + 1 < firstCodeLine) return [];
        const classes = Array(line.length).fill("");
        for (const match of line.matchAll(tokens)) {
          const [token, comment, string, word, number] = match;
          let style = "";
          if (comment) style = "comment";
          else if (string) style = "string";
          else if (number) style = "number";
          else if (!word) style = "op";
          else if (keywords.has(word)) style = "key";
          else if (/^(std|String|string|int|float|bool|boolean|char|double|long|vector|List|System|Integer|size_t)$/.test(word)) style = "type";
          else if (/^\s*\(/.test(line.slice(match.index + token.length)) || /^(cout|cin|out)$/.test(word)) style = "fn";
          if (style) classes.fill("tok-" + style, match.index, match.index + token.length);
        }
        return classes;
      };
      return material;
    }
    return { fromLesson };
  }

  // Only an exact, published predecessor is eligible for migration. Key drills
  // replaced the old line breaks with equal-width spaces when stages were added.
  function compatibleDraft(lesson, saved) {
    if (!saved) return null;
    if (saved.text === lesson.code) return TypeEngine.validCheckpoint(lesson.code, saved) ? saved : null;
    if (!lesson.legacyText || saved.text !== lesson.legacyText ||
        !TypeEngine.validCheckpoint(lesson.legacyText, saved)) return null;
    const prefix = lesson.stages ? saved.text.replace(/\n/g, " ") : saved.text;
    if (!lesson.code.startsWith(prefix)) return null;
    const misses = { ...saved.misses };
    if (lesson.stages && misses["\n"]) {
      misses[" "] = (misses[" "] || 0) + misses["\n"];
      delete misses["\n"];
    }
    const migrated = { ...saved, text: lesson.code, misses };
    return TypeEngine.validCheckpoint(lesson.code, migrated) ? migrated : null;
  }
  window.TypeProgrammingMaterial = { createAdapter, compatibleDraft };
})();
