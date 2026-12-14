(() => {
  "use strict";

  function create({ onPolicyChange }) {
    const find = id => document.getElementById(id);
    const panel = find("completion");
    const selector = find("result-policy");
    const countdown = find("finish-countdown");
    const actions = {
      next: find("finish-next"), repeat: find("finish-repeat"),
      review: find("finish-review"), home: find("finish-home")
    };
    selector.replaceChildren(...Array.from(find("after-lesson").options, option => option.cloneNode(true)));
    let session = null;
    let policy = "ask";
    let timer = null;
    let updatePending = false;
    let lastCommit = -Infinity;
    const held = new Set();
    const suppressRepeat = new Set();
    const identity = e => e.code || e.key;

    // Releasing the final key belongs to the old lesson. Autorepeat must not choose
    // a result action or insert extra characters in a freshly opened exercise.
    document.addEventListener("keydown", e => {
      const key = identity(e);
      if (!e.repeat) suppressRepeat.delete(key);
      if (e.repeat && suppressRepeat.has(key)) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
      held.add(key);
    }, true);
    document.addEventListener("keyup", e => {
      held.delete(identity(e));
      suppressRepeat.delete(identity(e));
      if (e.key === "Enter") lastCommit = -Infinity;
    }, true);
    find("typing").addEventListener("compositionend", () => { lastCommit = performance.now(); }, true);

    function stopCountdown() {
      clearInterval(timer);
      timer = null;
      countdown.hidden = true;
    }
    function take(action) {
      const callback = session?.[action];
      if (!callback) return;
      session = null;
      for (const key of held) suppressRepeat.add(key);
      stopCountdown();
      panel.close();
      callback();
    }
    function startCountdown() {
      stopCountdown();
      if (updatePending || !session || policy === "ask" || (policy === "next" && !session.hasNext) ||
          document.hidden || !document.hasFocus()) return;
      const end = performance.now() + 3000;
      const update = () => {
        if (!session || document.hidden || !document.hasFocus()) { stopCountdown(); return; }
        const seconds = Math.ceil((end - performance.now()) / 1000);
        if (seconds <= 0) { take(policy); return; }
        const label = seconds + " 秒后" + (policy === "next" ? session.nextLabel : "重练本课") + " · 按空格停留";
        if (countdown.textContent !== label) countdown.textContent = label;
      };
      countdown.hidden = false;
      timer = setInterval(update, 100);
      update();
    }
    function setPolicy(value) {
      policy = value === "next" || value === "repeat" ? value : "ask";
      selector.value = policy;
      find("after-lesson").value = policy;
      if (session) startCountdown();
    }
    selector.addEventListener("change", () => {
      onPolicyChange(selector.value);
      find("finish-title").focus();
    });
    for (const [action, button] of Object.entries(actions)) button.onclick = () => take(action);
    countdown.addEventListener("click", stopCountdown);
    panel.addEventListener("cancel", e => { e.preventDefault(); take("home"); });
    panel.addEventListener("keydown", e => {
      if (!session) return;
      if (e.repeat || e.isComposing || e.keyCode === 229 ||
          (e.key === "Enter" && performance.now() - lastCommit < 150)) {
        e.preventDefault();
        return;
      }
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      if (e.key === "Tab") { stopCountdown(); return; }
      if (e.target === selector) return;
      const key = e.key.toLowerCase();
      const focusedButton = e.target.closest("button");
      if (key === " " && timer !== null) { e.preventDefault(); stopCountdown(); return; }
      if (key === "enter" && focusedButton) return; // Retain native Tab → Enter activation.
      const action = { enter:"next", r:"repeat", f:"review", escape:"home" }[key];
      if (action && session[action]) { e.preventDefault(); take(action); }
    });
    panel.addEventListener("pointerdown", e => {
      if (e.target !== countdown) stopCountdown();
    });
    window.addEventListener("blur", () => { held.clear(); suppressRepeat.clear(); stopCountdown(); });
    document.addEventListener("visibilitychange", () => { if (document.hidden) stopCountdown(); });
    function show(options) {
      session = options;
      find("finish-title").textContent = options.title;
      find("finish-note").textContent = options.note;
      find("finish-score").innerHTML = options.scoreHtml;
      actions.next.querySelector("span").textContent = options.nextLabel;
      actions.review.hidden = !options.review;
      for (const key of held) suppressRepeat.add(key);
      panel.showModal();
      find("finish-title").focus({ preventScroll:true });
      startCountdown();
    }
    function guardHeldKeys() {
      for (const key of held) suppressRepeat.add(key);
    }
    function dismiss() {
      session = null;
      stopCountdown();
      if (panel.open) panel.close();
    }
    function holdForUpdate(value) {
      updatePending = value;
      if (session) startCountdown();
    }
    return { show, setPolicy, guardHeldKeys, dismiss, holdForUpdate };
  }

  window.TypeCompletion = { create };
})();
