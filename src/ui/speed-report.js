(() => {
  "use strict";
  const {labels, challenges, eventFor} = TypeSpeedTest;
  const {unit, chars, rate, fastest} = TypeSpeedRecords;
  const signed = value => value > 0 ? "+" + value : String(value);
  const tone = gain => gain > 0 ? "improved" : gain < 0 ? "declined" : "";
  const mode = (r, unlocked) => labels[r.scope] + " · " + (r.challenge ? challenges[r.challenge].name : r.duration + " 秒" +
    (unlocked && r.scope === "zh" ? " · " + TypeSpeedTest.levels[r.level ?? 0] : ""));
  const describe = r => "正确 " + r.count + " " + chars(r.scope) + "　误输 " + r.errors + " 次　退格 " + r.backspaces + " 次";
  const speed = r => r.score + " " + unit(r.scope, r.challenge);
  const metric = (label, value, suffix = "", color = "") => '<div><small>' + label + '</small><b' +
    (color ? ' class="' + color + '"' : '') + '>' + value + '</b> ' + suffix + '</div>';

  function accuracyChange(result, previous, duel) {
    if (!result || !previous) return {color:"", hint:""};
    const diff = result.accuracy - previous.accuracy;
    const hint = (duel ? "原局" : "上局") + "准确率 " + previous.accuracy + "% · " +
      (diff ? signed(diff) + " 个百分点" : "持平");
    return {color:tone(diff), hint};
  }

  function headline(r, old, opponent, previous) {
    if (r.challenge === "streak") {
      const best = old?.best ?? 0;
      return [old && r.count > best ? "刷新连击纪录" : "挑战结束",
        old && r.count <= best ? "再多打对 " + (best + 1 - r.count) + " " + chars(r.scope) + " 就能突破" : ""];
    }
    const delta = opponent ? r.count - opponent.count : 0;
    const duel = opponent ? (delta === 0 ? "与原局打平" : (delta > 0 ? "领先原局 " : "落后原局 ") +
      Math.abs(delta) + " " + chars(r.scope)) : "";
    if (!old) return ["首次完成", "已记录个人最佳。"];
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
      '<polyline points="' + path + '"/></svg><output hidden><b><span></span><span></span></b></output></div><div class="graph-axis"><span>1 秒</span><span>' +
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
      const [current, difference] = output.firstChild.children;
      current.textContent = (i + 1) + " 秒 · " + line[i] + " " + svg.dataset.unit;
      if (old) {
        const delta = line[i] - old[i];
        difference.className = tone(delta);
        difference.textContent = " (" + signed(delta) + ")";
      }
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
    const delta = compare == null ? 0 : r.score - compare;
    const diff = compare == null ? metric("输入次数", r.attempts, "次") :
      metric(duel ? "相比原局" : "相比上局", signed(delta), unit(r.scope, r.challenge), tone(delta));
    if (r.challenge === "streak") {
      return '<div class="race-streak-details">' + metric("用时", (r.elapsedMs / 1000).toFixed(1), "秒") +
        (compare == null ? "" : diff) + metric("退格", r.backspaces, "次") + '</div>';
    }
    const frequency = (label, count) => metric(label, count, "次", count * 30 > 5 * r.duration ? "frequent" : "");
    const split = r.challenge === "endurance"
      ? metric("首分钟", rate(r.scope, r.counts[59], 60), unit(r.scope)) +
        metric("末分钟", rate(r.scope, r.count - r.counts[239], 60), unit(r.scope)) : "";
    return '<div class="race-breakdown">' + graph(r, previous, duel) +
      '<div class="race-numbers"><div class="race-speeds">' + diff + metric("最快 5 秒", fastest(r), unit(r.scope)) + split +
      '</div><div class="race-counts">' + metric("正确输入", r.count, chars(r.scope)) +
      frequency("误输", r.errors) + frequency("退格", r.backspaces) + '</div></div></div>';
  }

  function trend(values) {
    if (values.length < 2) return '<span class="single-run">首局</span>';
    const min = Math.min(...values), max = Math.max(...values);
    const xy = values.slice().reverse().map((n,i) => [4 + i * 152 / (values.length - 1),
      min === max ? 18 : 31 - 26 * (n - min) / (max - min)]);
    return '<svg class="race-trend" viewBox="0 0 160 36" role="img" aria-label="从早到晚的成绩 ' +
      values.slice().reverse().join("、") + '"><polyline points="' + xy.join(" ") + '"/>' +
      xy.map(([x,y],i) => '<circle fill="currentColor" cx="' + x + '" cy="' + y + '" r="' +
        (i === xy.length - 1 ? 3.5 : 2) + '"/>').join("") + '</svg>';
  }

  function comparisonHtml(metrics) {
    return '<div class="comparison-metrics">' +
      metrics.map(([label, before, after, suffix]) => {
        const gain = label === "退格" ? before - after : after - before;
        return '<div><small>' + label + '</small><span>' + before + ' → <b class="' +
          tone(gain) + '">' + after + '</b> ' + suffix + '</span></div>';
      }).join("") + '</div>';
  }

  function overview(summary, rows, unlocked, drill) {
    const columns = TypeSpeedRecords.overview(rows).map(({scope, rounds, accuracy, perHundred, progress, common}) => {
      let html = '<h3>' + labels[scope] + '<small>近 ' + rounds + ' 局</small></h3>' +
        '<p>准确率 ' + accuracy + '%　每百次输入退格 ' + perHundred + ' 次</p>';
      if (progress) {
        const {duration, level, size, metrics} = progress;
        const bank = scope === "zh" && unlocked ? TypeSpeedTest.levels[level] + '词库 · ' : '';
        html += '<p class="overview-period">常测 · ' + bank + duration + ' 秒 · 此前 ' + size + ' 局 → 最近 ' + size +
          ' 局</p>' + comparisonHtml(metrics);
      }
      if (common) {
        const issue = common.reason === "slow" ? common.slowSessions + " 局偏慢" : common.missSessions + " 局出错";
        html += drill(common, common.durations.join("、") + " 秒测速 · 共 " + issue, true);
      }
      return '<div>' + html + '</div>';
    });
    return '<details id="speed-overview"><summary class="summary-grid">' + summary +
      '<span class="group-link">整体分析</span></summary><div class="overview-columns">' +
      columns.join("") + '</div></details>';
  }

  function groupAnalysis(g, patterns) {
    const {pace, shift, rounds, metrics, findings} = TypeSpeedRecords.analyze(g.sample);
    const u = unit(g.scope);
    const peak = Math.max(1, ...pace.map(Math.abs));
    const comparison = metrics.length ? comparisonHtml(metrics) : '<p>再测一局，就能对比速度、准确率和退格次数。</p>';
    const change = g.change === null ? "" : '<p>最近 5 局均速' +
      (g.change === 0 ? '与前 5 局持平' : '比前 5 局' + (g.change > 0 ? '快 ' : '慢 ') + Math.abs(g.change) + ' ' + u) + '</p>';
    const note = shift ? '<p>近 ' + rounds + ' 局' +
      (Math.abs(shift) === rounds ? '的后段都' : '中有 ' + Math.abs(shift) + ' 局，后段') +
      '比前段' + (shift > 0 ? '快' : '慢') + '了至少 20%。</p>' : "";
    const rhythm = pace.map((value, i) => '<div><small>' + ["前段","中段","后段"][i] +
      '</small><b>' + value + '</b><meter aria-hidden="true" min="0" max="' + peak + '" value="' + Math.max(0,value) + '"></meter></div>').join("");
    return '<section class="speed-analysis"><div class="group-breakdown">' +
      '<div><h3>' + (metrics.length ? '上局 → 最新一局' : '首次测速') + '</h3>' + comparison + change + '</div>' +
      '<div><h3>分段速度 <small>' + (rounds === 1 ? '本局' : '近 ' + rounds + ' 局平均') + ' · ' + u +
      '</small></h3><div class="pace-split">' + rhythm + '</div>' + note + '</div></div>' +
      patterns(findings, true) +
      '<button class="group-test" data-scope="' + g.scope + '" data-duration="' + eventFor(g) +
      '" data-level="' + g.level + '">再测一局 →</button></section>';
  }

  function groups(stats, records, patterns) {
    const unlocked = records.unlockedLevel();
    const limit = 3;
    function group(g) {
      const u = unit(g.scope, g.challenge);
      const key = g.scope + "-" + eventFor(g) + "-" + g.level;
      const score = g.sample[0].accuracy;
      return '<details class="speed-set" id="set-' + key + '"' + (stats.length === 1 ? " open" : "") +
        '><summary class="speed-group">' +
        '<span><strong>' + labels[g.scope] + ' · ' + (g.challenge ? challenges[g.challenge].name : g.duration + " 秒") + '</strong><small>' +
        (unlocked && !g.challenge && g.scope === "zh" ? TypeSpeedTest.levels[g.level] + ' · ' : '') + g.total + ' 局</small></span>' + trend(g.recent) +
        metric("均速", g.mean, u) + metric("个人最佳", records.personal(g.scope, eventFor(g), g.level).best, u) +
        metric("最新准确率", score, "%") + '<span class="group-link"><span>查看分析</span><span>收起</span></span></summary>' +
        groupAnalysis(g, patterns) + '</details>';
    }
    const more = stats.length > limit ? '<details id="speed-more"><summary class="group-link">' +
      '<span>展开其余 ' + (stats.length - limit) + ' 组</span><span>只看最近 ' + limit + ' 组</span></summary>' +
      stats.slice(limit).map(group).join("") + '</details>' : "";
    return '<section class="speed-groups"><h2>测速趋势</h2><p>曲线与均速取同组最近 10 局，包含重打原题。</p>' +
      stats.slice(0, limit).map(group).join("") + more + '</section>';
  }
  function row(r, index, time, arrow, unlocked) {
    return '<button class="history-row speed-row" data-race="' + index + '"><time>' + time +
      '</time><span class="record-name"><b>打字测速 · ' + mode(r, unlocked) + (r.opponentId ? " · 原题" : "") +
      '</b><small>' + describe(r) + '</small></span><span class="record-score">' + speed(r) +
      '<small>准确率 ' + r.accuracy + '%</small></span>' + arrow + '</button>';
  }
  function detail(r, previous) {
    const duel = !!previous && previous.id === r.opponentId;
    const {color, hint} = accuracyChange(r, previous, duel);
    return '<p class="race-dialog-score">' + speed(r) + '　准确率 <span class="' + color + '" title="' + hint +
      '">' + r.accuracy + '%</span></p>' + analysis(r, previous, null, duel);
  }
  window.TypeSpeedReport = {mode, headline, analysis, accuracyChange, overview, groups, row, detail, bindGraph};
})();
