// Local hand coordinates: one key pitch per axis, pinky at (0,0), thumb to the right.
// Mirroring and scaling to the actual layout happen only at the SVG boundary.
(() => {
  "use strict";
  const pt = (x, y) => ({x, y});
  const xy = p => p.x.toFixed(3) + " " + p.y.toFixed(3);
  const curve = (a, b, end) => "C" + xy(a) + " " + xy(b) + " " + xy(end);
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(n, hi));
  const roots = [pt(.21, 1.45), pt(1.07, 1.29), pt(1.93, 1.21), pt(2.78, 1.34)];
  const relaxed = [pt(.02,.16), pt(1,-.03), pt(1.99,-.14), pt(2.98,.04)];
  const radii = [.263, .3, .312, .304];

  // Split the movement between finger extension, the knuckle and the wrist.
  // A lower-row key curls the finger. Only a distant key lifts the entire hand.
  function palm(digit, target) {
    if (!target || digit === 4) return pt(0, 0);
    const dx = target.x - digit;
    // Only the two outside fingers have room to splay away from their neighbors.
    const outward = digit === 0 && dx < 0 || digit === 3 && dx > 0;
    const pinkySpread = target.y > .5 ? .98 : .65;
    const spread = outward ? (digit === 3 ? .94 : pinkySpread) : .26;
    const x = dx - clamp(dx * .79, -spread, spread);
    const lateral = target.x - roots[digit].x - x;
    const limit = [1.66, 1.82, 1.93, 1.83][digit];
    const extension = Math.sqrt(Math.max(0, limit * limit - lateral * lateral));
    const y = target.y < 0 ? Math.min(0, target.y - roots[digit].y + extension) : target.y * .25;
    return pt(x, y);
  }

  // Taper from the finger web to the pad. The tip follows the last joint
  // rather than pointing rigidly along the line from wrist to key.
  function finger(base, tip, radius, digit) {
    const dx = tip.x - base.x, dy = tip.y - base.y;
    const length = Math.hypot(dx, dy);
    const bend = clamp(dx * .09 + [.045, .025, 0, -.036][digit], -.09, .09);
    const center = t => pt(base.x + dx * t + bend * 4 * t * (1-t), base.y + dy * t);
    const at = (t, across, along = 0) => {
      const slope = dx + bend * 4 * (1-2*t);
      const scale = radius / Math.hypot(slope, dy);
      const c = center(t);
      return pt(c.x + (dy * across + slope * along) * scale, c.y + (dy * along - slope * across) * scale);
    };
    const outer = pt(base.x - radius, base.y);
    const inner = pt(base.x + radius, base.y);
    const edges = curve(pt(outer.x + dx * .19, base.y + dy * .32), at(.65,.91), at(1,.8)) +
      curve(at(1,.8,1.16), at(1,-.8,1.16), at(1,-.8)) +
      curve(at(.65,-.91), pt(inner.x + dx * .19, base.y + dy * .32), inner);
    const joints = (length < 1 ? [.55] : [.36,.71]).map(t =>
      "M" + xy(at(t,.38)) + "Q" + xy(at(t,0,-.18)) + " " + xy(at(t,-.38))).join("");
    return {base, tip, outer, inner, edges, joints};
  }

  function thumb(move, target) {
    // The thumb branches from the side of the palm, with one visible fold.
    const tip = target || pt(3.88 + move.x, 1.97 + move.y);
    const outer = pt(3.06 + move.x, 1.94 + move.y);
    const inner = pt(2.85 + move.x, 2.72 + move.y);
    const edge = pt(tip.x - .15, tip.y - .22);
    const edges = curve(pt(outer.x + .2, outer.y + .08), pt(edge.x - .25, edge.y + .12), edge) +
      curve(pt(tip.x + .16, tip.y - .37), pt(tip.x + .38, tip.y + .02), pt(tip.x + .11, tip.y + .23)) +
      curve(pt(tip.x - .25, tip.y + .51), pt(inner.x + .51, inner.y - .35), inner);
    const joints = "M" + xy(pt(tip.x - .37, tip.y + .03)) + "q.01 .13 .12 .2";
    return {base:inner, tip, outer, inner, edges, joints};
  }

  function pose(digit, target) {
    const move = palm(digit, target);
    const lateralFollow = move.y > .1 && digit === 0 ? .38 : .94;
    const fingers = roots.map((root, i) => {
      const active = i === digit;
      const distance = target ? Math.abs(i - digit) : 0;
      const home = relaxed[i];
      const follow = 1 - distance * .035;
      const tip = active ? target : pt(home.x + move.x * follow * lateralFollow,
        home.y + move.y * (move.y < 0 ? follow * .9 : .24));
      const base = pt(root.x + move.x, root.y + move.y);
      if (active && target.y > .5) base.y += .16;
      return finger(base, tip, radii[i], i);
    });
    fingers.push(thumb(move, digit === 4 ? target : null));

    // Keep the wrist below the keyboard even when the hand reaches for a number.
    const little = fingers[0].outer;
    const wrist = pt(.57 + move.x * .61, 3.35);
    let skin = "M" + xy(wrist) + curve(pt(wrist.x, 2.52 + move.y * .35),
      pt(little.x - .1, little.y + .84), little);
    for (let i = 0; i < fingers.length; i++) {
      const {edges, inner} = fingers[i];
      skin += edges;
      if (i < 3) {
        const next = fingers[i+1].outer;
        const y = Math.max(inner.y, next.y) + .24;
        skin += curve(pt(inner.x + .04, y), pt(next.x - .04, y), next);
      } else if (i === 3) {
        const next = fingers[4].outer;
        skin += curve(pt(inner.x, inner.y + .23), pt(next.x - .19, next.y - .08), next);
      } else {
        const x = wrist.x + 1.97;
        skin += curve(pt(inner.x - .26, inner.y + .22), pt(x, 3.01 + move.y * .49), pt(x, wrist.y)) + "Z";
      }
    }
    return {skin, fingers};
  }

  window.TypeHandPose = {pose, xy};
})();
