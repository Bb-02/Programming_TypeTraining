/* US ANSI keyboard and touch-typing fingering. Can run directly from file://. */
(() => {
  "use strict";

  const digitNames = ["小指", "无名指", "中指", "食指", "拇指"];
  const hands = ["左手", "右手"];
  const rows = [];
  const byCharacter = new Map();
  const byCode = new Map();
  let board;
  let sequence = 0;
  let listening = false;

  function key(code, label, units, side, digit, plain, shifted, shortLabel) {
    const definition = { code, label, shortLabel, units, side, digit, shifted };
    byCode.set(code, definition);
    if (plain) byCharacter.set(plain, { definition, shift: false });
    if (shifted) byCharacter.set(shifted, { definition, shift: true });
    return definition;
  }

  function letters(text, fingers) {
    return Array.from(text, (letter, i) => {
      const [side, digit] = fingers[i];
      return key("Key" + letter, letter, 1, side, digit, letter.toLowerCase(), letter);
    });
  }

  const lp = [0, 0], lr = [0, 1], lm = [0, 2], li = [0, 3];
  const ri = [1, 3], rm = [1, 2], rr = [1, 1], rp = [1, 0];

  rows.push([
    key("Backquote", "`", 1, ...lp, "`", "~"),
    ...Array.from("1234567890", (label, i) => {
      const finger = [lp, lr, lm, li, li, ri, ri, rm, rr, rp][i];
      return key("Digit" + label, label, 1, ...finger, label, "!@#$%^&*()"[i]);
    }),
    key("Minus", "-", 1, ...rp, "-", "_"), key("Equal", "=", 1, ...rp, "=", "+"),
    key("Backspace", "Backspace", 2, ...rp, "\b", null, "⌫"),
  ]);
  rows.push([
    key("Tab", "Tab", 1.5, ...lp, "\t"),
    ...letters("QWERTYUIOP", [lp, lr, lm, li, li, ri, ri, rm, rr, rp]),
    key("BracketLeft", "[", 1, ...rp, "[", "{"), key("BracketRight", "]", 1, ...rp, "]", "}"),
    key("Backslash", "\\", 1.5, ...rp, "\\", "|"),
  ]);
  rows.push([
    key("CapsLock", "Caps", 1.75, ...lp),
    ...letters("ASDFGHJKL", [lp, lr, lm, li, li, ri, ri, rm, rr]),
    key("Semicolon", ";", 1, ...rp, ";", ":"), key("Quote", "'", 1, ...rp, "'", '"'),
    key("Enter", "Enter", 2.25, ...rp, "\n", null, "↵"),
  ]);
  rows.push([
    key("ShiftLeft", "Shift", 2.25, ...lp),
    ...letters("ZXCVBNM", [lp, lr, lm, li, li, ri, ri]),
    key("Comma", ",", 1, ...rm, ",", "<"), key("Period", ".", 1, ...rr, ".", ">"),
    key("Slash", "/", 1, ...rp, "/", "?"), key("ShiftRight", "Shift", 2.75, ...rp),
  ]);
  rows.push([
    key("ControlLeft", "Ctrl", 1.25, ...lp), key("MetaLeft", "Win", 1.25, ...lp),
    key("AltLeft", "Alt", 1.25, 0, 4), key("Space", "Space", 6.25, 1, 4, " "),
    key("AltRight", "Alt", 1.25, 1, 4), key("MetaRight", "Win", 1.25, ...rp),
    key("ContextMenu", "Menu", 1.25, ...rp), key("ControlRight", "Ctrl", 1.25, ...rp),
  ]);

  function lookup(char) {
    return byCharacter.get(char === "\r" ? "\n" : char);
  }

  function describe(char) {
    const match = lookup(char);
    if (!match) return { key: char ? "中文输入法" : "", finger: "", hand: "", shift: false };
    const { definition, shift } = match;
    return { key: definition.label, hand: hands[definition.side], finger: digitNames[definition.digit], shift };
  }

  // Each finger region shares the silhouette's clip and has its own knuckle crease.
  const silhouette = [
    "M32 139 C32 133 32 128 28 121 C22 112 17 102 14.2 92",
    "L6.7 64.8 C5.7 60.8 6.7 57.8 9.9 56.8 C13.1 55.8 15.6 58.1 17 62.4",
    "L24.9 83.1 Q26.1 86.5 27.1 85.9 Q28 85.6 27.5 82.3",
    "L21.9 44.3 C21.2 39.8 22.6 36.7 26 36.2 C29.7 35.5 32.1 38.1 33 42.8",
    "L40.4 77.7 Q41.4 81.4 42.2 80.7 Q42.9 80.2 42.6 77",
    "L39.7 30 C39.4 24.6 41 21 44.9 20.7 C49 20.2 51.4 23.5 52.1 29",
    "L56.4 75.4 Q56.6 78.1 57.6 78.1 Q58.3 78 58.5 75.3",
    "L61.4 40 C61.8 35 64.1 31.9 67.8 32.2 C71.4 32.5 73.7 35.6 73.2 40.4",
    "L71.1 84.2 C70.8 89.9 72.6 91.5 75.2 88.6 L88.6 73.1",
    "C92.2 69 95.1 68.7 97.9 71.1 C100.6 73.5 99.5 77.2 96.8 81.3",
    "L84.3 101.3 C80.4 107.6 78.4 115.3 73.1 121.7 C67 129.3 65.4 133.3 65 139",
  ].join(" ");
  const zones = [
    "M0 49 17 48 28 84.5 Q28.7 87.7 25.7 89 L13.4 94 1 77Z",
    "M17 31 33.9 28 42.5 79.7 Q41.4 82.6 36.5 83.9 L27.8 86.7 21.7 65Z",
    "M35 14 54 14 58 76.7 Q57 79.8 52.4 80.2 L42.7 81.8 38.5 62Z",
    "M60.1 24 80 24 77 80 72.4 89.6 Q70.3 88.9 68 86.2 Q64.7 82.1 57.9 80.3Z",
    "M76 88 89 66 106 64 106 85 84.7 104.7 Q78.5 100.1 73.8 97.4 Q72.8 94.2 76 88Z",
  ];
  const creases = [
    "M10.4 70.5 Q13.6 68.6 17.4 68.2 M13.5 80 Q16.8 77.9 20.5 77.5",
    "M24.5 52.1 Q28.1 50.9 32.2 50.8 M27.7 67.1 Q31.2 65.9 35.3 65.6",
    "M41.7 40.5 Q45.7 39.5 50.3 39.7 M43.4 58.1 Q48 57.3 52.2 57.4",
    "M62.9 49 Q67 48.5 71 49.6 M61 66.1 Q65.1 65.7 69.7 66.6",
    "M85.2 81.7 Q88.9 82.4 91.6 85.8",
  ];

  function handDrawing(side, id) {
    const clip = "tk-clip-" + id + "-" + side;
    const regions = zones.map((path, digit) =>
      '<g data-hand="' + side + '" data-digit="' + digit + '"><path class="tk-digit" d="' + path +
      '"/><path class="tk-crease" d="' + creases[digit] + '"/></g>'
    ).join("");
    return '<g transform="' + (side ? 'translate(227,0) scale(-1,1)' : 'translate(3,0)') + '">' +
      '<defs><clipPath id="' + clip + '"><path d="' + silhouette + 'Z"/></clipPath></defs>' +
      '<path class="tk-palm" d="' + silhouette + 'Z"/><g clip-path="url(#' + clip + ')">' +
      regions + '</g><path class="tk-hand-outline" d="' + silhouette + '"/>' +
      '<path class="tk-wrist" d="M32 139 Q47 142 65 139"/>' +
      '<path class="tk-knuckle" d="M28 91 Q31 90 33 90 M42 86 Q46 84.9 49 85.4 M58 84.7 Q62 84.4 65 86.5 M73.3 99 Q69.4 101 67.7 105.7"/>' +
      '</g>';
  }

  // Each callout stays above its finger in the diagram's original coordinate system.
  const fingertips = [[9.9, 56.8], [26, 36.2], [44.9, 20.7], [67.8, 32.2], [95, 69.4]];
  const keySymbols = { Backspace: "⌫", Enter: "↵", Shift: "⇧", Tab: "⇥", Space: "␣" };
  const calloutDrawing = '<g class="tk-callout"><path d="M0 -9v7"/><rect x="-8.5" y="-19" width="17" height="12" rx="3"/><text y="-10.5"></text></g>';

  function physical(event) {
    if (!board) return;
    if (event.type === "keydown" && board.input && event.target !== board.input) return;
    const cap = board.caps.get(event.code);
    if (cap) cap.classList.toggle("is-down", event.type === "keydown");
  }

  function releaseKeys() {
    if (board) board.host.querySelectorAll(".is-down").forEach(cap => cap.classList.remove("is-down"));
  }

  function addCap(row, definition, caps) {
    const cap = document.createElement("span");
    cap.className = "tk-key";
    cap.dataset.code = definition.code;
    // A 15-unit row has 14 gaps. Wide keys also absorb the gaps they span.
    cap.style.setProperty("--key-units", definition.units);
    const label = document.createElement("span");
    label.className = "tk-legend";
    label.textContent = definition.label;
    if (definition.label.length > 1) cap.classList.add("tk-wide-label");
    if (definition.shortLabel) cap.dataset.short = definition.shortLabel;
    if (definition.code === "KeyF" || definition.code === "KeyJ") cap.classList.add("tk-home-key");
    cap.append(label);
    if (definition.shifted && !definition.code.startsWith("Key")) {
      const alternate = document.createElement("span");
      alternate.className = "tk-alternate";
      alternate.textContent = definition.shifted;
      cap.classList.add("tk-pair");
      cap.append(alternate);
    }
    caps.set(definition.code, cap);
    row.append(cap);
  }

  function mount(element, options = {}) {
    const host = typeof element === "string" ? document.querySelector(element) : element;
    if (!host) return;
    const graphics = document.createElement("div");
    graphics.className = "tk-training";
    const keys = document.createElement("div");
    keys.className = "tk-keyboard";
    keys.setAttribute("aria-hidden", "true");
    const caps = new Map();
    rows.forEach(definitions => {
      const row = document.createElement("div");
      row.className = "tk-row";
      definitions.forEach(definition => addCap(row, definition, caps));
      keys.append(row);
    });
    const fingers = document.createElement("div");
    fingers.className = "tk-hands";
    fingers.setAttribute("aria-hidden", "true");
    const id = ++sequence;
    fingers.innerHTML =
      '<svg class="tk-drawing" viewBox="-1 0 232 145" focusable="false" aria-hidden="true">' +
      handDrawing(0, id) + handDrawing(1, id) + calloutDrawing + calloutDrawing + '</svg>' +
      '<div class="tk-hand-labels"><span>左手</span><span>右手</span></div>';
    graphics.append(keys, fingers);
    graphics.setAttribute("role", "img");
    host.replaceChildren(graphics);
    board = {
      host: graphics,
      caps,
      input: options.input,
      labels: [...fingers.querySelector(".tk-hand-labels").children],
      digits: [0, 1].map(side => [...fingers.querySelectorAll('g[data-hand="' + side + '"]')]),
      callouts: [...fingers.querySelectorAll(".tk-callout")],
      highlighted: []
    };
    if (!listening) {
      window.addEventListener("keydown", physical);
      window.addEventListener("keyup", physical);
      window.addEventListener("blur", releaseKeys);
      listening = true;
    }
    update("");
  }

  function illuminate(definition, primary, symbol) {
    const state = primary ? "is-target" : "is-modifier";
    const { side, digit } = definition;
    const cap = board.caps.get(definition.code);
    const finger = board.digits[side][digit];
    const label = board.labels[side];
    const callout = board.callouts[side];
    const [x, y] = fingertips[digit];
    callout.setAttribute("transform", "translate(" + (side ? 227 - x : x + 3) + " " + y + ")");
    callout.lastElementChild.textContent = symbol;
    for (const node of [cap, finger, label, callout]) {
      node.classList.add(state);
      board.highlighted.push(node);
    }
    label.textContent = hands[side] + " · " + digitNames[digit];
  }

  function update(char, options = {}) {
    if (!board) return;
    const composing = Boolean(options.composing);
    if (board.char === char && board.composing === composing) return;
    board.char = char;
    board.composing = composing;
    board.highlighted.forEach(node => node.classList.remove("is-target", "is-modifier", "is-shifted"));
    board.highlighted.length = 0;
    board.labels.forEach((label, index) => { label.textContent = hands[index]; });
    const match = options.composing ? null : lookup(char);
    if (!match) {
      board.host.setAttribute("aria-label", char ? "使用中文输入法输入目标字符" : "标准键盘与左右手指法图");
      return;
    }
    const { definition, shift } = match;
    illuminate(definition, true, keySymbols[definition.label] || (shift ? char : definition.label));
    let modifier = "";
    if (shift) {
      board.caps.get(definition.code).classList.add("is-shifted");
      const shiftKey = byCode.get(definition.side === 0 ? "ShiftRight" : "ShiftLeft");
      illuminate(shiftKey, false, keySymbols.Shift);
      modifier = "，同时用" + hands[shiftKey.side] + "小指按 Shift";
    }
    board.host.setAttribute("aria-label", hands[definition.side] + digitNames[definition.digit] + "按 " + definition.label + modifier);
  }

  window.TypeKeyboard = { mount, update, describe };
})();
