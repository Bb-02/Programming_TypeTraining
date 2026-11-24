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
    return { key: definition.label, hand: hands[definition.side], finger: digitNames[definition.digit], shift,
      code:definition.code, modifier:shift ? (definition.side === 0 ? "ShiftRight" : "ShiftLeft") : null };
  }

  const svgNS = "http://www.w3.org/2000/svg";
  let handsVisible = true;
  let drawingId = 0;

  function svg(tag, attributes = {}) {
    const node = document.createElementNS(svgNS, tag);
    for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
    return node;
  }

  function createHand(side, defs) {
    const group = svg("g", {class:"tk-hand"});
    const gradientId = "tk-fingertip-" + drawingId + "-" + side;
    const ink = svg("linearGradient", {id:gradientId, gradientUnits:"userSpaceOnUse"});
    for (const [offset, opacity] of [[0, 1], [.26, .88], [.67, .32], [1, .02]]) {
      ink.append(svg("stop", {offset, "stop-opacity":opacity}));
    }
    defs.append(ink);
    group.style.setProperty("--tk-finger-ink", "url(#" + gradientId + ")");
    const skin = svg("path", {class:"tk-skin"});
    const tendons = svg("path", {class:"tk-tendons"});
    group.append(skin, tendons);
    const digits = digitNames.map((name, digit) => {
      const finger = svg("g", {class:"tk-finger", "data-hand":side, "data-digit":digit});
      const region = svg("path", {class:"tk-region"});
      const edge = svg("path", {class:"tk-edge"});
      const crease = svg("path", {class:"tk-crease"});
      // This marker is the real point of contact on the key, also used by the nail outline.
      const contact = svg("circle", {class:"tk-contact", r:0});
      finger.append(region, edge, crease, contact);
      group.append(finger);
      return { finger, region, edge, crease, contact };
    });
    return { group, skin, tendons, digits, ink, lastCode:null };
  }

  const point = (x, y) => ({ x, y });
  const coords = p => p.x.toFixed(2) + " " + p.y.toFixed(2);
  const mix = (a, b, amount) => point(a.x + (b.x - a.x) * amount, a.y + (b.y - a.y) * amount);
  // Resting knuckles and finger widths are measured in key pitches or palm depth.
  const knuckleX = [.35, 1.15, 1.98, 2.76, 2.96];
  const knuckleY = [.39, .51, .54, .47, .84];
  const fingerRadius = [.225, .255, .263, .26, .275];
  const fingerBend = [.65, .48, .34, .15, -.38];
  const fingerTravel = [.32, .36, .40, .49, .35];

  // Describe the two sides of a tapered finger, a rounded fingertip, and two
  // knuckle creases. All distances are derived from the live key pitch.
  function fingerContour(base, tip, radius, bend) {
    const length = Math.hypot(tip.x - base.x, tip.y - base.y);
    const dx = (tip.x - base.x) / (length || 1);
    const dy = (tip.y - base.y) / (length || 1);
    const offset = (from, along, across) => point(
      from.x + dx * along + dy * across, from.y + dy * along - dx * across
    );
    const outer = offset(base, 0, radius * 1.22);
    const inner = offset(base, 0, -radius * 1.22);
    const knuckle = offset(mix(base, tip, .48), 0, bend * radius);
    const outerTip = offset(tip, 0, radius * .8);
    const innerTip = offset(tip, 0, -radius * .8);
    const edges = "C" + coords(offset(base, length * .22, radius * 1.16)) + " " +
      coords(offset(knuckle, length * .05, radius)) + " " + coords(outerTip) +
      "C" + coords(offset(tip, radius * 1.28, radius * .8)) + " " +
      coords(offset(tip, radius * 1.28, -radius * .8)) + " " + coords(innerTip) +
      "Q" + coords(offset(knuckle, 0, -radius)) + " " + coords(inner);
    const joints = [.39, .67].map(fraction => {
      const joint = offset(mix(base, tip, fraction), 0, bend * radius * .4);
      return "M" + coords(offset(joint, 0, radius * .42)) + "Q" +
        coords(offset(joint, -radius * .24, 0)) + " " + coords(offset(joint, 0, -radius * .42));
    }).join("");
    return {outer, inner, edges, joints, tip, radius};
  }

  function capPoint(code, side) {
    const { centers, width } = board.geometry;
    const key = centers.get(code);
    // Both thumbs rest on the same wide bar, one on each side of its midpoint.
    const x = key.x + (code === "Space" ? (side ? .16 : -.12) * key.width : 0);
    return point(side ? width - x : x, key.y);
  }

  // A near key can be reached by a finger alone. Past its comfortable sweep
  // the entire hand travels, keeping the resting fingers and the wrist together.
  function handTravel(home, base, target, digit) {
    const dx = target.x - home.x;
    const dy = target.y - home.y;
    const distance = Math.hypot(dx, dy);
    const restLength = Math.hypot(base.x - home.x, base.y - home.y);
    const remaining = distance ? Math.max(0, 1 - restLength * fingerTravel[digit] / distance) : 0;
    return point(dx * remaining, dy * remaining);
  }

  function paintHand(side, active) {
    if (!board.geometry) return;
    const hand = board.hands[side];
    const target = active?.code || "";
    if (target === hand.lastCode) return;
    hand.lastCode = target;

    const { width, height, pitchX, pitchY } = board.geometry;
    const resting = homeCodes[side].map(code => capPoint(code, side));
    const rest = resting[0];
    const depth = height - rest.y;
    const reach = active ? capPoint(active.code, side) : null;
    const bases = knuckleX.map((x, digit) => point(rest.x + pitchX * x, rest.y + depth * knuckleY[digit]));
    const travel = active ? handTravel(resting[active.digit], bases[active.digit], reach, active.digit) : point(0, 0);
    const mirror = side ? "translate(" + width + " 0) scale(-1 1) " : "";
    hand.group.setAttribute("transform", mirror + "translate(" + coords(travel) + ")");
    const scale = Math.min(pitchX, pitchY * 1.45);
    const shapes = resting.map((home, digit) => {
      const tip = active?.digit === digit ? point(reach.x - travel.x, reach.y - travel.y) : home;
      const base = bases[digit];
      if (digit === active?.digit) {
        hand.ink.setAttribute("x1", tip.x);
        hand.ink.setAttribute("y1", tip.y);
        hand.ink.setAttribute("x2", base.x);
        hand.ink.setAttribute("y2", base.y);
      }
      const shape = fingerContour(base, tip, fingerRadius[digit] * scale, fingerBend[digit]);
      const {finger, region, edge, crease, contact} = hand.digits[digit];
      finger.dataset.code = active?.digit === digit ? active.code : homeCodes[side][digit];
      const path = "M" + coords(shape.outer) + shape.edges;
      edge.setAttribute("d", path);
      region.setAttribute("d", path + "Q" + coords(point(base.x, base.y + shape.radius*.9)) + " " + coords(shape.outer) + "Z");
      crease.setAttribute("d", shape.joints);
      contact.setAttribute("cx", tip.x);
      contact.setAttribute("cy", tip.y);
      contact.setAttribute("r", shape.radius * .38);
      return shape;
    });

    const outerWrist = point(rest.x + pitchX * .72, height + pitchY * .12);
    const innerWrist = point(rest.x + pitchX * 2.48, outerWrist.y);
    let outline = "M" + coords(outerWrist) + "Q" +
      coords(point(rest.x + pitchX * .04, rest.y + depth * .73)) + " " + coords(shapes[0].outer);
    for (let i = 0; i < shapes.length; i++) {
      outline += shapes[i].edges;
      if (i + 1 < shapes.length) {
        const web = mix(shapes[i].inner, shapes[i+1].outer, .48);
        web.y += pitchY * (i === 3 ? .19 : .22);
        outline += "Q" + coords(web) + " " + coords(shapes[i+1].outer);
      }
    }
    // Reaching toward the number row reveals the wrist. Extend the forearm
    // through the bottom of the board instead of drawing a cut edge in midair.
    const forearmDepth = Math.max(0, -travel.y);
    const forearmLean = -travel.x * Math.min(.38, forearmDepth / height);
    outline += "Q" + coords(point(innerWrist.x + pitchX * .10, height)) + " " + coords(innerWrist) +
      "l" + coords(point(forearmLean, forearmDepth)) + "h" + (outerWrist.x - innerWrist.x).toFixed(2) +
      "l" + coords(point(-forearmLean, -forearmDepth)) + "Z";
    hand.skin.setAttribute("d", outline);
    hand.tendons.setAttribute("d", [1, 2, 3].map(digit => {
      const base = mix(shapes[digit].outer, shapes[digit].inner, .5);
      const wrist = mix(outerWrist, innerWrist, .20 + digit * .15);
      return "M" + coords(mix(base, wrist, .16)) + "Q" + coords(mix(base, wrist, .43)) + " " + coords(mix(base, wrist, .66));
    }).join(""));
  }

  function drawPose() {
    if (!board.geometry || !handsVisible) return;
    const active = board.match?.definition;
    for (let side = 0; side < 2; side++) {
      const finger = active?.side === side ? active : board.match?.shift ? byCode.get(side ? "ShiftRight" : "ShiftLeft") : null;
      paintHand(side, finger);
    }
  }

  function measure() {
    const { keys, caps, overlay } = board;
    const rect = overlay.getBoundingClientRect();
    if (!handsVisible || !rect.width || !rect.height) { board.geometry = null; return; }
    const centers = new Map();
    for (const [code, cap] of caps) {
      // Read layout offsets rather than transforms: a held key can be visually depressed.
      centers.set(code, {x: cap.offsetLeft + cap.offsetWidth/2, y: cap.offsetTop + cap.offsetHeight/2, width:cap.offsetWidth});
    }
    const pitchX = centers.get("KeyS").x - centers.get("KeyA").x;
    const pitchY = centers.get("KeyA").y - centers.get("KeyQ").y;
    const width = keys.clientWidth;
    const height = keys.clientHeight;
    board.geometry = { centers, width, height, pitchX, pitchY };
    overlay.setAttribute("viewBox", "0 0 " + width + " " + height);
    for (const hand of board.hands) hand.lastCode = null;
    drawPose();
  }

  function setHandsVisible(visible) {
    handsVisible = Boolean(visible);
    if (!board) return;
    board.overlay.toggleAttribute("hidden", !handsVisible);
    board.host.classList.toggle("has-hand-guide", handsVisible);
    if (handsVisible) {
      if (board.geometry) drawPose();
      else measure();
    }
  }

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
    const overlay = svg("svg", {
      class:"tk-overlay tk-drawing", "aria-hidden":"true", focusable:"false",
      preserveAspectRatio:"none"
    });
    drawingId++;
    const defs = svg("defs");
    const handNodes = [createHand(0, defs), createHand(1, defs)];
    overlay.append(defs, handNodes[0].group, handNodes[1].group);
    keys.append(overlay);
    graphics.append(keys);
    graphics.setAttribute("role", "img");
    if (board) board.observer.disconnect();
    host.replaceChildren(graphics);
    board = {
      host: graphics, keys, caps, overlay, hands:handNodes, input:options.input,
      highlighted:[], geometry:null, match:null,
      observer:new ResizeObserver(measure)
    };
    board.observer.observe(keys);
    setHandsVisible(handsVisible);
    if (!listening) {
      window.addEventListener("keydown", physical);
      window.addEventListener("keyup", physical);
      window.addEventListener("blur", releaseKeys);
      listening = true;
    }
    update("");
  }

  function illuminate(definition, state) {
    const { side, digit } = definition;
    const cap = board.caps.get(definition.code);
    const finger = board.hands[side].digits[digit].finger;
    cap.classList.add(state);
    finger.classList.add(state);
    board.highlighted.push(cap, finger);
    const home = homeCodes[side][digit];
    if (home !== definition.code) {
      const origin = board.caps.get(home);
      origin.classList.add("is-home-origin");
      board.highlighted.push(origin);
    }
  }

  function update(char, options = {}) {
    if (!board) return;
    if (handsVisible && !board.geometry) measure();
    const composing = Boolean(options.composing);
    if (board.char === char && board.composing === composing) return;
    board.char = char;
    board.composing = composing;
    board.highlighted.forEach(node => node.classList.remove("is-target", "is-modifier", "is-shifted", "is-home-origin"));
    board.highlighted.length = 0;
    const match = composing ? null : lookup(char);
    board.match = match;
    board.overlay.dataset.pose = match ? "typing" : (composing || char ? "ime" : "rest");
    drawPose();
    if (!match) {
      board.host.setAttribute("aria-label", composing ? "输入法组词中，确认候选词后继续" :
        char ? "使用中文输入法输入目标字符" : "标准键盘与左右手指法图");
      return;
    }
    const { definition, shift } = match;
    illuminate(definition, "is-target");
    let modifier = "";
    if (shift) {
      board.caps.get(definition.code).classList.add("is-shifted");
      const shiftKey = byCode.get(definition.side === 0 ? "ShiftRight" : "ShiftLeft");
      illuminate(shiftKey, "is-modifier");
      modifier = "，同时用" + hands[shiftKey.side] + "小指按 Shift";
    }
    const home = byCode.get(homeCodes[definition.side][definition.digit]);
    const reach = home === definition ? "" : "从 " + home.label + " 基准位移到 ";
    board.host.setAttribute("aria-label", hands[definition.side] + digitNames[definition.digit] +
      (reach ? reach : "按 ") + (shift ? char : definition.label) + modifier);
  }

  function layout() {
    return rows.map(row => row.map(({ code, label, shortLabel, units }) => ({ code, label, shortLabel, units })));
  }
  window.TypeKeyboard = { mount, update, describe, layout, setHandsVisible };
})();
