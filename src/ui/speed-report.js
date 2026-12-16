(() => {
  "use strict";
  const {labels} = TypeSpeedTest;
  const {unit, chars, rate, fastest} = TypeSpeedRecords;
  const signed = value => value > 0 ? "+" + value : String(value);
  const mode = r => labels[r.scope] + " · " + r.duration + " 秒";
  const describe = r => "正确 " + r.count + " " + chars(r.scope) + "　误输 " + r.errors + " 次　退格 " + r.backspaces + " 次";
  const speed = r => r.score + " " + unit(r.scope);
  const metric = (label, value, suffix = "") => '<div><small>' + label + '</small><b>' + value + '</b> ' + suffix + '</div>';

  function headline(r, old, opponent, previous) {
    const delta = opponent ? r.count - opponent.count : 0;
    const duel = opponent ? (delta === 0 ? "与原局打平" : (delta > 0 ? "领先原局 " : "落后原局 ") +
      Math.abs(delta) + " " + chars(r.scope)) : "";
    if (!old) return ["首次完成", "已记录个人最佳，下次可以挑战这次的节奏。"];
    if (r.score > old.best) return ["刷新个人纪录", "比原纪录快 " + (r.score - old.best) + " " + unit(r.scope)];
    const gain = previous && r.accuracy > previous.accuracy ?
      "准确率从 " + previous.accuracy + "% 提高到 " + r.accuracy + "%" : "";
    if (duel) return [duel, gain || "原局 " + speed(opponent)];
    // Find the smallest count whose displayed (rounded) speed beats the PB.
    const needed = Math.ceil((old.best + .5) * r.duration / (r.scope === "zh" ? 60 : 12)) - r.count;
    const goal = needed <= Math.max(3, r.count * .1)
      ? "再多打对 " + needed + " " + chars(r.scope) + " 就能刷新纪录"
      : gain || (r.errors ? "试试原题，少错一次" : "全程零误输");
    return [r.score === old.best ? "追平个人纪录" : "测速完成", goal];
  }

  function graph(r, previous, duel) {
    const series = item => item.counts.map((n,i) => rate(item.scope, n, i + 1));
    const line = series(r), old = previous ? series(previous) : [];
    const max = Math.max(1, ...line, ...old);
    const y = v => 106 - 98 * v / max;
    const points = list => list.map((v,i) => (800 * i / (list.length - 1)) + "," + y(v)).join(" ");
    const path = points(line);
    return '<div class="race-graph"><div class="graph-caption">累计平均速度 · ' + unit(r.scope) +
      '<span class="graph-now">本局</span>' + (previous ? '<span class="graph-prev">' + (duel ? "原局" : "上一局") + '</span>' : '') +
      '</div><div class="graph-plot"><span>' + max + '</span><span>0</span>' +
      '<svg viewBox="0 0 800 110" preserveAspectRatio="none" role="img" aria-label="本局平均速度变化曲线，用左右方向键逐秒查看" tabindex="0" data-unit="' +
      unit(r.scope) + '" data-scores="' + line.join(",") + '" data-old="' + old.join(",") + '">' +
      '<path d="M0 8H800M0 57H800M0 106H800" stroke="var(--border)" vector-effect="non-scaling-stroke"/>' +
      '<polygon fill="currentColor" opacity=".08" points="0,106 ' + path + ' 800,106"/>' +
      (previous ? '<polyline class="past-line" points="' + points(old) + '"/>' : '') +
      '<polyline points="' + path + '"/></svg><output hidden><b></b></output></div><div class="graph-axis"><span>1 秒</span><span>' +
      Math.floor(r.duration / 2) + ' 秒</span><span>' + r.duration + ' 秒</span></div></div>';
  }

  function bindGraph(container) {
    function inspect(event) {
      const svg = event.target.closest("svg[data-scores]");
      if (!svg) return;
      const line = svg.dataset.scores.split(",");
      const old = svg.dataset.old && svg.dataset.old.split(",");
      const rect = svg.getBoundingClientRect();
      const end = line.length - 1;
      let i = Number(svg.dataset.index ?? end);
      if (event.type === "pointermove") i = Math.round(end * (event.clientX - rect.left) / rect.width);
      if (event.type === "keydown") {
        if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
        event.preventDefault();
        i = {ArrowLeft:i - 1, ArrowRight:i + 1, Home:0, End:end}[event.key];
      }
      i = Math.max(0, Math.min(end, i));
      svg.dataset.index = i;
      const output = svg.nextElementSibling;
      output.hidden = false;
      output.firstChild.textContent = (i + 1) + " 秒 · " + line[i] + " " + svg.dataset.unit +
        (old ? " (" + signed(line[i] - old[i]) + ")" : "");
      const x = rect.left - svg.parentNode.getBoundingClientRect().left + rect.width * i / end;
      output.style.left = x + "px";
      output.classList.toggle("flip", x > svg.parentNode.clientWidth / 2);
    }
    for (const name of ["pointermove", "focusin", "keydown"]) container.addEventListener(name, inspect);
    for (const name of ["pointerout", "focusout"]) container.addEventListener(name, e => {
      const svg = e.target.closest("svg[data-scores]");
      if (svg && !svg.contains(e.relatedTarget)) svg.nextElementSibling.hidden = true;
    });
  }

  function analysis(r, previous, last, duel = false) {
    const compare = previous?.score ?? last;
    const diff = compare == null ? metric("输入次数", r.attempts) : metric(duel ? "相比原局" : "相比上局", signed(r.score - compare), unit(r.scope));
    return '<div class="race-breakdown">' + graph(r, previous, duel) +
      '<div class="race-numbers">' + diff + metric("最快 5 秒", fastest(r), unit(r.scope)) +
      metric("正确" + chars(r.scope), r.count) + metric("误输 / 退格", r.errors + " / " + r.backspaces) + '</div></div>';
  }

  function trend(values) {
    if (values.length < 2) return '<span class="single-run">首局</span>';
    const min = Math.min(...values), max = Math.max(...values);
    const xy = values.slice().reverse().map((n,i) => [4 + i * 152 / (values.length - 1),
      min === max ? 18 : 31 - 26 * (n - min) / (max - min)]);
    return '<svg class="race-trend" viewBox="0 0 160 36" role="img" aria-label="从早到晚的速度 ' +
      values.slice().reverse().join("、") + '"><polyline points="' + xy.join(" ") + '"/>' +
      xy.map(([x,y],i) => '<circle fill="currentColor" cx="' + x + '" cy="' + y + '" r="' +
        (i === xy.length - 1 ? 3.5 : 2) + '"/>').join("") + '</svg>';
  }

  function groups(stats, records, canFilter) {
    return '<section class="speed-groups"><h2>测速趋势</h2><p>曲线与均速取最近 10 局，含原题挑战。满 10 局后，对比前后各 5 局的均速。</p>' +
      stats.map(g => {
        const u = unit(g.scope);
        return '<button class="speed-group" data-lang="' + (canFilter ? g.scope : "all") + '" data-seconds="' + (canFilter ? g.duration : 0) + '">' +
          '<span><strong>' + mode(g) + '</strong><small>' + g.total + ' 局</small></span>' + trend(g.recent) +
          metric("均速", g.mean, u) + metric("个人最佳", records.personal(g.scope, g.duration).best, u) +
          metric("近 5 局变化", g.change == null ? "—" : signed(g.change), g.change == null ? "" : u) +
          '<span class="group-link">' + (canFilter ? "筛选 ›" : "全部分组") + '</span></button>';
      }).join("") + '</section>';
  }
  function row(r, index, time, arrow) {
    return '<button class="history-row speed-row" data-race="' + index + '"><time>' + time +
      '</time><span class="record-name"><b>打字测速 · ' + mode(r) + (r.opponentId ? " · 原题" : "") +
      '</b><small>' + describe(r) + '</small></span><span class="record-score">' + speed(r) +
      '<small>准确率 ' + r.accuracy + '%</small></span>' + arrow + '</button>';
  }
  function detail(r, previous) {
    return '<p class="race-dialog-score">' + speed(r) + '　准确率 ' + r.accuracy + '%</p>' +
      analysis(r, previous, null, !!previous && previous.id === r.opponentId);
  }
  window.TypeSpeedReport = {mode, headline, analysis, groups, row, detail, bindGraph};
})();
