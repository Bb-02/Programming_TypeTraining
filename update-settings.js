(() => {
  "use strict";
  const bridge = window.chrome?.webview;
  if (!bridge) return;
  const get = id => document.getElementById(id);
  const automatic = get("auto-update"), check = get("check-update"), download = get("download-update");
  const status = get("update-status"), settings = get("display-options");
  const key = "typecraft.updates", day = 86400000;
  let prefs = {};
  try { prefs = JSON.parse(localStorage.getItem(key)) || {}; } catch {}
  if (typeof prefs !== "object" || Array.isArray(prefs)) prefs = {};
  let installed = "", busy = false;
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
    check.disabled = busy;
    check.textContent = busy ? "正在检查…" : "检查更新";
    download.hidden = !available;
    settings.classList.toggle("has-update", available);
    settings.querySelector("summary").setAttribute("aria-label", available ? "练习设置，有可用更新" : "练习设置");
    status.textContent = message || (available ? "可更新至 v" + prefs.latest + "。下载后关闭旧版，替换程序即可保留进度。"
      : "通过 GitHub 检查。开启自动检查后，每天最多检查一次。");
  }
  function start() {
    if (!installed || busy) return;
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
  download.addEventListener("click", () => {
    if (newer(prefs.latest)) bridge.postMessage("update:download:" + prefs.latest);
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
      busy = false;
      prefs.latest = data.value;
      save();
      render(data.value ? (newer(data.value) ? "" : "当前已是最新版本。") : "GitHub 暂无正式版本。");
    } else if (data.state === "error") {
      busy = false;
      render(data.value);
    }
  });
  bridge.postMessage("update:init");
})();
