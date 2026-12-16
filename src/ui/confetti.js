(() => {
  "use strict";

  const colors = ["#96f1d3", "#50cdb8", "#ffcd6d", "#ff907b", "#95bcff", "#c6a8ff"];
  const between = (lo, hi) => lo + Math.random() * (hi - lo);

  function burst() {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    if (document.hidden || reduced.matches || document.documentElement.dataset.motion === "reduced") return;
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    canvas.className = "race-confetti";
    canvas.setAttribute("aria-hidden", "true");
    const width = innerWidth, height = innerHeight, scale = Math.min(devicePixelRatio, 2);
    canvas.width = width * scale;
    canvas.height = height * scale;
    ctx.scale(scale, scale);
    document.body.append(canvas);

    const pieces = [];
    for (const side of [-1, 1]) {
      for (let i = 0; i < 60; i++) {
        pieces.push({
          side, delay:between(0, .15), vx:between(.09, 1.04), vy:between(1.24, 2.55),
          phase:between(0, Math.PI * 2), spin:between(-9, 9), size:between(.7, 1.25),
          ribbon:i % 7 === 0, color:colors[i % colors.length]
        });
      }
    }
    let frame, start;
    function cancel() {
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", cancel);
      canvas.remove();
    }
    function draw(now) {
      start ??= now;
      const elapsed = (now - start) / 1000;
      if (elapsed >= 2.15 || reduced.matches) return cancel();
      ctx.clearRect(0, 0, width, height);
      for (const p of pieces) {
        const t = elapsed - p.delay;
        if (t < 0) continue;
        // Launch from both corners, lose momentum quickly and flutter back down.
        const travel = (1 - Math.exp(-1.8 * t)) / 1.8;
        const angle = p.phase + p.spin * t;
        const y = height * (1.02 - p.vy * travel + .38 * t * t);
        if (y > height + 24) continue;
        const x = width * (.5 + p.side * (.47 - p.vx * travel)) + 15 * t * Math.sin(angle);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);
        ctx.scale(p.size, p.size * (.2 + .8 * Math.abs(Math.cos(9 * t + p.phase))));
        ctx.globalAlpha = Math.min(1, Math.max(0, (2 - t) * 2));
        if (p.ribbon) {
          ctx.lineWidth = 4;
          ctx.strokeStyle = p.color;
          ctx.beginPath();
          ctx.moveTo(-18, -3);
          ctx.bezierCurveTo(-5, 14, 4, -14, 18, 3);
          ctx.stroke();
        } else {
          ctx.fillStyle = p.color;
          ctx.fillRect(-6, -3, 12, 6);
        }
        ctx.restore();
      }
      frame = requestAnimationFrame(draw);
    }
    document.addEventListener("visibilitychange", cancel);
    frame = requestAnimationFrame(draw);
    return cancel;
  }
  window.TypeConfetti = {burst};
})();
