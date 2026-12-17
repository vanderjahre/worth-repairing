/* ==========================================================================
   Fig. 1 for "Letting a Design Stew": a brain soaking in a bowl of stew,
   everything drawn flat, side on, like the plate on the index. The brain is
   seen from its left side, front to the left, sitting down in the stew; the
   bowl is glass, drawn in outline, so all of it shows; the stew comes up to the rim,
   bits of carrot, potato and pea showing at the top.

   The steam always drifts. Move the mouse over it (or tap) and the brain
   bobs and tilts in the stew, sending little waves out along the surface;
   it settles again when you leave. Pauses off screen; a still drawing when
   motion is reduced.
   ========================================================================== */
(() => {
  const fig = document.currentScript && document.currentScript.closest("figure");
  const canvas = fig && fig.querySelector("canvas");
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext("2d");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // the drawing lives in a 240 x 186 box, scaled to the canvas
  const BW = 240, BH = 186;
  let W = 0, H = 0, k = 1, ink = "#1c1b18", paper = "#ece6d6";
  function size(pxW, pxH) {
    canvas.width = Math.max(1, Math.round(pxW));
    canvas.height = Math.max(1, Math.round(pxH));
    W = canvas.clientWidth; H = canvas.clientHeight;
    k = W / BW;
    const cs = getComputedStyle(canvas);
    ink = cs.getPropertyValue("--ink").trim() || ink;
    paper = cs.getPropertyValue("--paper").trim() || paper;
    draw();
  }

  /* ------------------------------------------------------------ the parts */
  const TABLE = 174;
  const RIM = { x0: 36, x1: 204, y: 110 };   // the bowl's lip, side on
  const LEVEL = RIM.y - 2;                    // the top of the stew, heaped a touch over the rim
  const B = { x: 118, y: LEVEL };             // where the brain sits in it
  // what's showing at the top of the stew
  const BITS = [
    { kind: "carrot", x: 50, a: 0.25 }, { kind: "pea", x: 62 }, { kind: "potato", x: 72, a: -0.15 },
    { kind: "pea", x: 82 }, { kind: "carrot", x: 160, a: -0.3 }, { kind: "potato", x: 172, a: 0.2 },
    { kind: "pea", x: 184 }, { kind: "carrot", x: 194, a: 0.15 },
  ];

  /* -------------------------------------------------------------- drawing */
  function line(p, width, alpha = 1) {
    ctx.beginPath();
    p.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.lineWidth = width; ctx.globalAlpha = alpha; ctx.stroke(); ctx.globalAlpha = 1;
  }

  function table() {
    line([[4, TABLE], [BW - 4, TABLE]], 1.3);
    for (let x = 6; x < BW - 8; x += 7) line([[x, TABLE], [x + 6, TABLE + 6]], 0.6, 0.35);
  }

  // the surface of the stew: a gentle simmer, and the waves the brain makes
  function surface(x, t) {
    let y = LEVEL + 0.35 * Math.sin(x * 0.17 + t * 2.1);
    for (const w of waves) {
      const d = Math.abs(x - B.x) - w.r;
      y -= 2.4 * w.life * Math.exp(-(d * d) / 26);
    }
    return y;
  }
  function surfacePath(t) {
    const pts = [];
    for (let x = RIM.x0 + 4; x <= RIM.x1 - 4; x += 2) pts.push([x, surface(x, t)]);
    return pts;
  }

  function bowlBody() {
    ctx.beginPath();
    ctx.moveTo(RIM.x0 + 4, RIM.y + 3);
    ctx.bezierCurveTo(42, 150, 80, 165, 120, 165);
    ctx.bezierCurveTo(160, 165, 198, 150, RIM.x1 - 4, RIM.y + 3);
    ctx.closePath();
  }
  // the bowl is glass: outlines only, so you can see what's in it
  function bowl() {
    // its foot
    ctx.beginPath();
    ctx.moveTo(98, 163); ctx.lineTo(95, TABLE); ctx.lineTo(145, TABLE); ctx.lineTo(142, 163); ctx.closePath();
    ctx.lineWidth = 1.2; ctx.stroke();
    line([[100, 167], [140, 167]], 0.5, 0.4);
    // the body, and the inside of the glass a little in from it
    bowlBody(); ctx.lineWidth = 1.4; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(RIM.x0 + 8, RIM.y + 3);
    ctx.bezierCurveTo(47, 146, 82, 160, 120, 160);
    ctx.bezierCurveTo(158, 160, 193, 146, RIM.x1 - 8, RIM.y + 3);
    ctx.lineWidth = 0.5; ctx.globalAlpha = 0.45; ctx.stroke(); ctx.globalAlpha = 1;
    // a couple of glints on the glass
    line([[50, 122], [56, 136]], 0.7, 0.5);
    line([[54, 120], [57, 127]], 0.5, 0.4);
    // the lip, a rounded band
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(RIM.x0, RIM.y - 2, RIM.x1 - RIM.x0, 5, 2.5) : ctx.rect(RIM.x0, RIM.y - 2, RIM.x1 - RIM.x0, 5);
    ctx.lineWidth = 1.4; ctx.stroke();
  }
  // the stew: a faint wash inside the glass below its surface, over
  // whatever's sitting in it
  function stew(t) {
    ctx.save();
    const inside = new Path2D();
    inside.rect(RIM.x0 + 3, LEVEL - 6, RIM.x1 - RIM.x0 - 6, RIM.y + 3 - (LEVEL - 6));
    inside.moveTo(RIM.x0 + 4, RIM.y + 3);
    inside.bezierCurveTo(42, 150, 80, 165, 120, 165);
    inside.bezierCurveTo(160, 165, 198, 150, RIM.x1 - 4, RIM.y + 3);
    inside.closePath();
    ctx.clip(inside);
    const s = surfacePath(t);
    ctx.beginPath();
    s.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.lineTo(RIM.x1, 170); ctx.lineTo(RIM.x0, 170); ctx.closePath();
    ctx.fillStyle = ink; ctx.globalAlpha = 0.07; ctx.fill(); ctx.globalAlpha = 1;
    ctx.restore();
  }

  function bit(b, t, stir) {
    const y = surface(b.x, t) + 1 + Math.sin(t * 1.7 + b.x * 0.3) * (0.3 + stir * 0.9);
    ctx.save();
    ctx.translate(b.x, y); ctx.rotate((b.a || 0) + Math.sin(t * 1.2 + b.x) * 0.06 * (1 + stir * 2));
    ctx.beginPath();
    if (b.kind === "carrot") ctx.roundRect ? ctx.roundRect(-5, -1.8, 10, 3.6, 1.6) : ctx.rect(-5, -1.8, 10, 3.6);
    else if (b.kind === "potato") ctx.roundRect ? ctx.roundRect(-3.5, -4, 7, 6.5, 1.4) : ctx.rect(-3.5, -4, 7, 6.5);
    else ctx.arc(0, -1, 2, 0, Math.PI * 2);
    ctx.fillStyle = paper; ctx.fill(); ctx.lineWidth = 0.85; ctx.stroke();
    if (b.kind === "carrot") line([[-1.8, -1.8], [-1.8, 1.8]], 0.4, 0.6);
    ctx.restore();
  }


  /* the brain, the textbook view: from its left side, front to the left.
     Drawn in its own units (about 445 across) and scaled down: the
     cerebrum, with the temporal lobe tucked under it behind the lateral
     fissure, the striped cerebellum under the back, and the brainstem
     going down into the stew. Its folds meander, generated once from a
     fixed seed so they're the same every time. */
  const S = 0.21, O = { x: 490, y: 405 };   // its scale, and the point on it that sits at the waterline
  // a smooth closed (or open) curve through points
  function smooth(pts, closed, path = new Path2D()) {
    const n = pts.length, at = (i) => pts[closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))];
    path.moveTo(...pts[0]);
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
      path.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6,
        p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
    }
    if (closed) path.closePath();
    return path;
  }
  const CEREBRUM = smooth([[300, 408], [276, 340], [292, 262], [345, 212], [420, 190], [500, 184], [580, 193],
    [646, 226], [693, 282], [713, 340], [702, 386], [662, 408], [600, 425], [520, 432], [440, 428], [360, 422]], true);
  const TEMPORAL = smooth([[398, 436], [416, 404], [466, 376], [536, 344], [600, 314], [642, 334], [652, 382],
    [628, 430], [572, 464], [492, 478], [428, 470]], true);
  // its outline drawn round the bottom and along the lateral fissure on top, open at the back where it runs into the occipital lobe
  const TEMPORAL_EDGE = smooth([[630, 428], [572, 464], [492, 478], [428, 470], [398, 436], [416, 404], [466, 376], [536, 344], [596, 318]], false);
  const CEREBELLUM = new Path2D(); CEREBELLUM.ellipse(614, 466, 78, 50, -0.28, 0, Math.PI * 2);
  const STEM = smooth([[488, 466], [545, 462], [566, 520], [598, 560], [596, 600], [552, 600], [520, 560], [496, 514]], true);
  const CENTRAL = smooth([[480, 187], [468, 226], [490, 268], [464, 308], [474, 352], [458, 384]], false);
  // the folds: wandering lines, each kept inside its lobe
  const FOLDS = (() => {
    let seed = 11;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const tc = document.createElement("canvas").getContext("2d");
    const inside = (p, x, y) => tc.isPointInPath(p, x, y);
    const out = [];
    // a fold starts at the lobe's edge and winds inward in smooth bends,
    // never crossing another (each keeps a little room around it)
    const taken = [];
    const clear = (x, y) => taken.every(([a, b]) => (a - x) ** 2 + (b - y) ** 2 > 15 * 15);
    const grow = (inLobe, n, len0, len1) => {
      for (let made = 0, tries = 0; made < n && tries < 6000; tries++) {
        const x = 270 + rnd() * 450, y = 180 + rnd() * 300;
        if (!inLobe(x, y) || !clear(x, y)) continue;
        // near an edge? head away from it
        let ox = 0, oy = 0;
        for (let k = 0; k < 12; k++) {
          const a = (k / 12) * Math.PI * 2;
          if (!inLobe(x + Math.cos(a) * 16, y + Math.sin(a) * 16)) { ox += Math.cos(a); oy += Math.sin(a); }
        }
        const edge = ox || oy;
        if (!edge && rnd() < 0.7) continue; // most folds start at the edge
        let a = edge ? Math.atan2(-oy, -ox) + (rnd() - 0.5) * 0.6 : rnd() * Math.PI * 2;
        const pts = [[x, y]], len = len0 + Math.floor(rnd() * (len1 - len0));
        const f = 0.5 + rnd() * 0.5, ph = rnd() * 6, amp = 0.22 + rnd() * 0.2;
        let px = x, py = y;
        for (let i = 0; i < len; i++) {
          a += Math.sin(i * f + ph) * amp;
          const nx = px + Math.cos(a) * 9, ny = py + Math.sin(a) * 9;
          if (!inLobe(nx, ny) || !clear(nx, ny)) break;
          px = nx; py = ny; pts.push([px, py]);
        }
        if (pts.length >= 4) { out.push(pts); pts.forEach((p) => taken.push(p)); made++; }
      }
    };
    grow((x, y) => inside(TEMPORAL, x, y), 9, 5, 12);
    grow((x, y) => inside(CEREBRUM, x, y) && !inside(TEMPORAL, x, y) && !tc.isPointInStroke(CENTRAL, x, y), 40, 4, 11);
    return out;
  })();

  function brain(bob, tilt, t) {
    // all of it, the part under the stew seen through the glass
    ctx.save();
    ctx.translate(B.x, B.y + bob); ctx.rotate(tilt);
    ctx.scale(S, S); ctx.translate(-O.x, -O.y);
    const w = (px) => px / S; // a line width given in the drawing's own units
    const fill = (p) => { ctx.fillStyle = paper; ctx.fill(p); };
    // back to front: brainstem, cerebellum, cerebrum, temporal lobe
    fill(STEM); ctx.lineWidth = w(1.2); ctx.stroke(STEM);
    fill(CEREBELLUM);
    ctx.save(); ctx.clip(CEREBELLUM);
    for (let r = 60; r < 190; r += 13) { // its stripes, fanning from the front
      ctx.beginPath(); ctx.arc(520, 590, r, -1.35, -0.1);
      ctx.lineWidth = w(0.6); ctx.globalAlpha = 0.8; ctx.stroke(); ctx.globalAlpha = 1;
    }
    ctx.restore();
    ctx.lineWidth = w(1.2); ctx.stroke(CEREBELLUM);
    fill(CEREBRUM);
    fill(TEMPORAL);
    // the folds, then the central sulcus over the top
    ctx.lineWidth = w(0.85); ctx.globalAlpha = 0.9;
    for (const f of FOLDS) {
      ctx.beginPath(); smooth(f, false, ctx); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.save(); ctx.clip(CEREBRUM); ctx.lineWidth = w(1); ctx.stroke(CENTRAL); ctx.restore();
    ctx.lineWidth = w(1.4); ctx.stroke(CEREBRUM);
    ctx.lineWidth = w(1.2); ctx.stroke(TEMPORAL_EDGE); // its top edge is the lateral fissure
    ctx.restore();
  }

  // steam: wavy lines drifting up either side of the brain and over it
  const STEAM = [{ x: 52, y: 100, h: 62, ph: 0 }, { x: 114, y: 56, h: 44, ph: 2.1 }, { x: 180, y: 96, h: 60, ph: 4.2 }];
  function steam(t) {
    for (const s of STEAM) {
      const n = 26;
      for (let i = 0; i < n; i++) {
        const u0 = i / n, u1 = (i + 1) / n;
        const at = (u) => [s.x + Math.sin(u * 7 - t * 1.6 + s.ph) * (2 + u * 5), s.y - u * s.h];
        const fade = Math.sin(Math.PI * Math.min(1, u0 * 1.25 + 0.05));
        line([at(u0), at(u1)], 1.2 - u0 * 0.6, 0.55 * fade);
      }
    }
  }

  /* -------------------------------------------------------------- motion */
  let t = 0, stir = 0, want = 0, lastDip = 0;
  const waves = [];
  function step(dt) {
    t += dt;
    stir += (want - stir) * Math.min(1, dt * (want ? 2.5 : 1.2));
    // a wave each way each time the brain comes down into the stew
    const dip = Math.sin(t * 2.4);
    if (stir > 0.25 && lastDip > 0 && dip <= 0) waves.push({ r: 36, life: 1 });
    lastDip = dip;
    for (let i = waves.length - 1; i >= 0; i--) {
      const w = waves[i];
      w.r += dt * 24; w.life -= dt * 0.8;
      if (w.life <= 0) waves.splice(i, 1);
    }
  }

  function draw() {
    if (!W) return;
    ctx.setTransform(canvas.width / W * k, 0, 0, canvas.height / H * k, 0, 0);
    ctx.clearRect(0, 0, BW, BH);
    ctx.strokeStyle = ink; ctx.fillStyle = ink; ctx.lineCap = "round"; ctx.lineJoin = "round";
    const bob = 0.7 * Math.sin(t * 1.1) + stir * 5 * Math.sin(t * 2.4);
    const tilt = stir * 0.2 * Math.sin(t * 1.7 + 0.6);

    table();
    steam(t);
    brain(bob, tilt, t);
    stew(t);
    for (const b of BITS) bit(b, t, stir);
    line(surfacePath(t), 1);
    bowl();
  }

  /* -------------------------------------------------------------- the loop */
  let running = false, visible = true, lastT = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - (lastT || now)) / 1000); lastT = now;
    step(dt);
    draw();
    if (visible) requestAnimationFrame(frame);
    else { running = false; lastT = 0; }
  }
  const go = () => { if (!running && !reduce) { running = true; requestAnimationFrame(frame); } };
  canvas.addEventListener("pointerenter", () => { want = 1; go(); });
  canvas.addEventListener("pointerleave", () => { want = 0; });
  canvas.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse") want = want ? 0 : 1; go(); });

  // real device pixels, sheet zoom and screen density included
  new ResizeObserver(([e]) => {
    const d = e.devicePixelContentBoxSize && e.devicePixelContentBoxSize[0];
    if (d) size(d.inlineSize, d.blockSize);
    else { const r = canvas.getBoundingClientRect(); size(r.width * devicePixelRatio, r.height * devicePixelRatio); }
  }).observe(canvas);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) go(); }).observe(canvas);
})();
