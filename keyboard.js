/* US ANSI keyboard and touch-typing fingering. Can run directly from file://. */
(() => {
  "use strict";

  const digitNames = ["小指", "无名指", "中指", "食指", "拇指"];
  const hands = ["左手", "右手"];
  // Digit order follows the drawing, from the little finger in to the thumb.
  const homeCodes = [
    ["KeyA", "KeyS", "KeyD", "KeyF", "Space"],
    ["Semicolon", "KeyL", "KeyK", "KeyJ", "Space"]
  ];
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

  // Dorsal view. The hand contour is continuous through each web space. The
  // articulated fingers are clipped to it so their highlights meet the outline.
  const silhouette = [
    "M32 138 C32.4 130.7 29.7 125.2 25.3 118.7 C20.3 111.5 17.5 103.7 14.4 94.1",
    "L5.1 67.6 C3.8 63.6 4.6 60.1 7.3 58.8 C10.6 57.2 13.7 59.2 15.8 63",
    "L24.8 80.1 C26.2 82.9 27.9 84.2 29.1 83.2 C30 82.5 29 79.1 28.4 76.9",
    "L20.6 46.4 C19.5 42 20.8 38.2 24.3 37 C28 35.9 31 38.5 32.5 42.7",
    "L42 72.7 C42.8 75.2 43.9 77.3 45.4 76.7 C46.6 76.2 46.4 73.9 46.1 71.7",
    "L41.8 34.6 C41.1 29.7 43.4 25.7 47.6 25.2 C51.9 24.7 54.8 27.9 55.7 32.9",
    "L61.7 70.9 C62.2 74.1 63.2 76 64.6 75.8 C66 75.7 66.8 73.4 67 70.8",
    "L69.9 42.5 C70.4 37.5 73.1 34.2 77.4 34.5 C81.7 34.9 84.1 38.4 83.8 43.3",
    "L80.2 81.1 C79.6 87.1 79.5 90.9 82.8 91.3 C86.5 91.7 93.4 84.3 98.5 80.6",
    "C102.1 77.9 106 78.3 108.4 81 C111.1 84.1 110.3 88 107.4 91.5",
    "L95.1 107.2 C91.1 112.4 88.4 118.5 84.2 123 C78.5 128.9 74.1 132.4 73.6 138",
  ].join(" ");
  const fingerShapes = [
    { region: "M0 53 15 52 30.3 82.6 Q26.5 86.3 14.3 91.1 L2 78Z", x: 9.8, y: 61, angle: -22, scale: .83 },
    { region: "M16 31 33 29 45.8 77.8 Q39 80.6 29.2 82.6 L18 60Z", x: 26.3, y: 39, angle: -16, scale: .94 },
    { region: "M37 21 56 19 64.5 76.6 Q56.3 78.2 46.4 78 L39 53Z", x: 48.5, y: 27.8, angle: -7, scale: 1 },
    { region: "M67 28 88 29 83 89.5 Q75.7 81 65.1 80.7 L62 77Z", x: 76.8, y: 37, angle: 6, scale: .99 },
    { region: "M84.4 90.1 100 75 115 75 115 91 94.8 109 Q88.2 101.1 79.6 98.6 Q79.8 95.3 84.4 90.1Z", x: 104.6, y: 81.4, angle: 39, scale: .91 }
  ];
  const leftInset = 6;
  const rightEdge = 248;
  const nail = "M-3.6 4.8 Q-3.8 1.5 -1.2 1 Q1.3 .4 3.2 2 Q4 3.5 3.8 5.7 L3.5 8.4 Q.3 10.3 -3.3 8.7Z";
  const middleJoints = [26, 30, 32, 28, 17];

  function handDrawing(side, id) {
    const clip = "tk-clip-" + id + "-" + side;
    const regions = fingerShapes.map(({ region, x, y, angle, scale }, digit) => {
      const joints = '<path class="tk-crease" d="M-3.5 14.7 Q0 13.4 3.5 14.6"/>' +
        '<path class="tk-crease" transform="translate(0 ' + middleJoints[digit] + ')" d="M-3.8 0 Q0 -1.5 4 -.1 M-2.6 2.3 Q0 1.6 2.4 2.1"/>';
      return '<g data-hand="' + side + '" data-digit="' + digit + '"><path class="tk-digit" d="' + region +
        '"/><g transform="translate(' + x + ' ' + y + ') rotate(' + angle + ') scale(' + scale + ')">' +
        '<path class="tk-nail" d="' + nail + '"/>' + joints + '</g></g>';
    }).join("");
    return '<g transform="' + (side ? 'translate(' + rightEdge + ',0) scale(-1,1)' : 'translate(' + leftInset + ',0)') + '">' +
      '<defs><clipPath id="' + clip + '"><path d="' + silhouette + 'Z"/></clipPath></defs>' +
      '<path class="tk-palm" d="' + silhouette + 'Z"/>' +
      '<path class="tk-tendons" d="M32.6 90.9 C36.7 99.9 42.2 110.1 44.1 119.3 M48.2 84.8 C49 93.5 51 102.4 52.1 111.2 M66.8 85.3 C66.3 93.5 63.7 104.3 61.8 112.4 M79.7 101.3 Q74.1 104.5 72.3 110.3"/>' +
      '<g clip-path="url(#' + clip + ')">' + regions + '</g>' +
      '<path class="tk-hand-outline" d="' + silhouette + '"/>' +
      '<path class="tk-wrist" d="M32 138 C43.5 140.3 61.2 140.9 73.6 138 M35.1 134.4 Q46.2 136.7 54.8 136.2"/>' +
      '</g>';
  }

  const keySymbols = { Backspace: "⌫", Enter: "↵", Shift: "⇧", Tab: "⇥", Space: "␣" };
  const calloutDrawing = '<g class="tk-callout"><path d="M0 -8v4"/><rect x="-9" y="-23" width="18" height="15" rx="4"/><text y="-12.3"></text></g>';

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
    const captions = hands.map(hand =>
      '<div class="tk-caption"><span class="tk-hand-name">' + hand +
      '</span><span class="tk-home-route"></span></div>'
    ).join("");
    fingers.innerHTML =
      '<svg class="tk-drawing" viewBox="0 0 254 143" focusable="false" aria-hidden="true">' +
      handDrawing(0, id) + handDrawing(1, id) + calloutDrawing + calloutDrawing + '</svg>' +
      '<div class="tk-hand-labels">' + captions + '</div>';
    graphics.append(keys, fingers);
    graphics.setAttribute("role", "img");
    host.replaceChildren(graphics);
    board = {
      host: graphics,
      caps,
      input: options.input,
      labels: [...fingers.querySelectorAll(".tk-hand-name")],
      routes: [...fingers.querySelectorAll(".tk-home-route")],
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
    const route = board.routes[side];
    const callout = board.callouts[side];
    const { x, y } = fingerShapes[digit];
    callout.setAttribute("transform", "translate(" + (side ? rightEdge - x : x + leftInset) + " " + y + ")");
    callout.lastElementChild.textContent = symbol;
    for (const node of [cap, finger, label, route, callout]) {
      node.classList.add(state);
      board.highlighted.push(node);
    }
    label.textContent = hands[side] + " · " + digitNames[digit];
    const home = byCode.get(homeCodes[side][digit]);
    const homeLabel = keySymbols[home.label] || home.label;
    if (home === definition) {
      route.textContent = homeLabel + " 基准位";
    } else {
      route.textContent = homeLabel + " → " + symbol;
      const origin = board.caps.get(home.code);
      origin.classList.add("is-home-origin");
      board.highlighted.push(origin);
    }
  }

  function update(char, options = {}) {
    if (!board) return;
    const composing = Boolean(options.composing);
    if (board.char === char && board.composing === composing) return;
    board.char = char;
    board.composing = composing;
    board.highlighted.forEach(node => node.classList.remove("is-target", "is-modifier", "is-shifted", "is-home-origin"));
    board.highlighted.length = 0;
    board.labels.forEach((label, index) => {
      label.textContent = hands[index];
      board.routes[index].textContent = index ? "J  K  L  ;" : "A  S  D  F";
    });
    const match = options.composing ? null : lookup(char);
    if (!match) {
      board.host.setAttribute("aria-label", composing ? "输入法组词中，确认候选词后继续" :
        char ? "使用中文输入法输入目标字符" : "标准键盘与左右手指法图");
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
    const home = byCode.get(homeCodes[definition.side][definition.digit]);
    const reach = home === definition ? "" : "从 " + home.label + " 基准位移到 ";
    board.host.setAttribute("aria-label", hands[definition.side] + digitNames[definition.digit] +
      (reach ? reach : "按 ") + definition.label + modifier);
  }

  window.TypeKeyboard = { mount, update, describe };
})();
