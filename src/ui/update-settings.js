(() => {
  "use strict";
  const bridge = window.chrome?.webview;
  if (!bridge) return;
  const get = id => document.getElementById(id);
  const automatic = get("auto-update"), check = get("check-update"), download = get("download-update");
  const status = get("update-status"), settingsButton = get("open-settings");
  const key = "typecraft.updates", day = 86400000;
  let prefs = {};
  try { prefs = JSON.parse(localStorage.getItem(key)) || {}; } catch {}
  if (typeof prefs !== "object" || Array.isArray(prefs)) prefs = {};
  let installed = "", busy = false;
  let phase = "idle", restartToken = "";
  const session = window.TypeUpdateSession;
  function save() {
    try { localStorage.setItem(key, JSON.stringify(prefs)); } catch {}
  }
  function newer(version) {
    if (typeof version !== "string" || !/^\d+\.\d+\.\d+$/.test(version)) return false;
    const current = installed.split(".").map(Number);
    const parts = version.split(".").map(Number);
    for (let i = 0; i < 3; i++) {
      if (parts[i] !== current[i]) return parts[i] > current[i];
    }
    return false;
  }
  function render(message) {
    const available = newer(prefs.latest);
    check.disabled = busy || phase !== "idle";
    check.textContent = busy ? "正在检查…" : "检查更新";
    const hasNotes = available && prefs.release?.version === prefs.latest && typeof prefs.release.notes === "string";
    get("update-notes").hidden = !hasNotes;
    get("update-heading").textContent = hasNotes ? "v" + prefs.latest + " 更新内容" : "";
    get("update-changes").textContent = hasNotes ? prefs.release.notes : "";
    download.hidden = !hasNotes;
    download.disabled = busy || phase !== "idle";
    download.textContent = phase === "loading" ? "正在下载…" : phase === "waiting" ? "已下载" :
      phase === "restarting" ? "正在重启…" : "下载并更新";
    settingsButton.classList.toggle("has-update", available);
    settingsButton.setAttribute("aria-label", available ? "设置，有可用更新" : "设置");
    status.textContent = message || (available ? (hasNotes ? "下载后自动重启，正在练习时会等本轮结束。" : "请检查更新以获取本版说明。")
      : "通过 GitHub 检查。开启自动检查后，每天最多检查一次。");
  }
  function start() {
    if (!installed || busy || phase !== "idle") return;
    busy = true;
    prefs.lastAttempt = Date.now();
    save();
    render("正在连接 GitHub…");
    bridge.postMessage("update:check");
  }
  function checkIfDue() {
    const age = Date.now() - Number(prefs.lastAttempt);
    if (automatic.checked && (!Number.isFinite(age) || age < 0 || age >= day)) start();
  }
  automatic.addEventListener("change", () => {
    prefs.auto = automatic.checked;
    save();
    checkIfDue();
  });
  check.addEventListener("click", start);
  function restartWhenReady() {
    if (phase !== "waiting") return;
    if (session.inRound()) { render("新版已准备好，本轮练完并保存成绩后自动重启。"); return; }
    try {
      restartToken = crypto.randomUUID().replaceAll("-", "");
      session.checkpoint(restartToken);
    } catch {
      fail("进度暂未保存，已暂停更新。请保留当前窗口，稍后重试。");
      return;
    }
    phase = "restarting";
    render("进度已保存，正在打开新版…");
    document.body.inert = true;
    bridge.postMessage("update:restart:" + restartToken);
  }
  function fail(message) {
    const wasUpdating = phase !== "idle";
    busy = false;
    phase = "idle";
    document.body.inert = false;
    if (wasUpdating) session.hold(false);
    if (restartToken) {
      try { localStorage.removeItem("typecraft.updateResume." + restartToken); } catch {}
      restartToken = "";
    }
    render(message);
    if (wasUpdating && get("settings").hidden) session.notify(message);
  }
  window.addEventListener("typecraft-round-saved", restartWhenReady);
  window.addEventListener("typecraft-left-practice", restartWhenReady);
  download.addEventListener("click", () => {
    if (busy || phase !== "idle" || !newer(prefs.latest) || prefs.release?.version !== prefs.latest) return;
    phase = "loading";
    session.hold(true);
    render(session.inRound() ? "正在后台下载，可以继续练习。本轮结束后更新。" : "正在下载安装包，完成后自动重启。");
    bridge.postMessage("update:download:" + prefs.latest);
    session.continueTyping();
  });
  bridge.addEventListener("message", ({data}) => {
    if (data?.channel !== "updates") return;
    if (data.state === "ready") {
      installed = data.value;
      get("installed-version").textContent = "v" + installed;
      automatic.checked = prefs.auto === true;
      get("app-updates").hidden = false;
      render();
      checkIfDue();
    } else if (data.state === "checked") {
      // The host is still fetching notes for a newer tag.
      busy = newer(data.value);
      prefs.latest = data.value;
      save();
      render(busy ? "正在获取更新说明…" : data.value ? "当前已是最新版本。" : "GitHub 暂无正式版本。");
    } else if (data.state === "release" && data.value?.version === prefs.latest) {
      busy = false;
      prefs.release = {version:data.value.version, notes:data.value.notes};
      save();
      render();
    } else if (data.state === "staged" && phase === "loading") {
      phase = "waiting";
      restartWhenReady();
    } else if (data.state === "resume") {
      try { session.resume(data.value); } catch { render("更新已完成，可从课程页继续练习。"); }
    } else if (data.state === "error") {
      fail(data.value);
    }
  });
  bridge.postMessage("update:init");
})();
