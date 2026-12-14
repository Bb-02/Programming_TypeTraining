(() => {
  const host = window.chrome?.webview;
  if (!host || location.origin !== "https://typecraft.example") return;

  const root = document.documentElement;
  const bar = document.querySelector(".topbar");
  const path = bar.querySelector(".crumbs");
  const actions = bar.querySelector(".top-actions");
  root.classList.add("desktop");
  let previous;

  // Windows receives physical pixels. Measure the actual free space after
  // font loading, route changes, zoom and moving between monitors.
  function sync() {
    const px = n => Math.max(0, Math.round(n * devicePixelRatio));
    const style = getComputedStyle(bar);
    const width = px(parseFloat(style.getPropertyValue("--caption-button")));
    const height = px(parseFloat(style.getPropertyValue("--caption-height")) - 1);
    const start = path.getBoundingClientRect();
    const end = actions.getBoundingClientRect();
    const left = start.width ? px(start.right + 3) : 0;
    const right = end.width && end.top < start.bottom ? px(end.left - 3) : px(innerWidth);
    const frame = ["frame", width, height, left, right, px(100)].join(":");
    if (frame !== previous) host.postMessage(frame);
    previous = frame;
  }

  const resize = new ResizeObserver(sync);
  for (const el of [bar, path, actions]) resize.observe(el);
  const state = new MutationObserver(sync);
  state.observe(document.body, { attributeFilter: ["class"] });
  window.addEventListener("resize", sync);
  sync();
})();
