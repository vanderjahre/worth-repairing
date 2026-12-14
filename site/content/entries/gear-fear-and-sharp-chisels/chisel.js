/* ==========================================================================
   Fig. 1 for "Gear Fear and Sharp Chisels": a chisel being sharpened on
   sandpaper stuck to a flat plate, drawn side on like the plate on the index.
   The chisel leans back on its bevel and is worked back and forth, the steel
   it takes off gathering in little heaps at the ends of the stroke.

   Click (or tap) and it's lifted off the paper and tipped up to look at
   the edge, which catches the light, then put back down to carry on. Pauses
   off screen; a still drawing when motion is reduced.
   ========================================================================== */
(() => {
  const fig = document.currentScript && document.currentScript.closest("figure");
  const canvas = fig && fig.querySelector("canvas");
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext("2d");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // the drawing lives in a 240 x 156 box, scaled to the canvas
  const BW = 240, BH = 156;
  let W = 0, H = 0, k = 1, ink = "#1c1b18", accent = "#e8571e", paper = "#ece6d6";
  function size(pxW, pxH) {
    canvas.width = Math.max(1, Math.round(pxW));
    canvas.height = Math.max(1, Math.round(pxH));
    W = canvas.clientWidth; H = canvas.clientHeight;
    k = W / BW;
    const cs = getComputedStyle(canvas);
    ink = cs.getPropertyValue("--ink").trim() || ink;
    accent = cs.getPropertyValue("--accent").trim() || accent;
    paper = cs.getPropertyValue("--paper").trim() || paper;
    draw();
  }

  /* ------------------------------------------------------------ the parts
     1 inch is about 11 units. The chisel is drawn along its own axis: u runs
     from the edge back to the end of the handle, v across it, the back of
     the blade at v = 0 and the bevel side at positive v. */
  const PY = 134;                          // the top of the sandpaper
  const PLATE = { x0: 18, x1: 222, y0: PY + 1.8, y1: PY + 9 };
  const BENCH = PLATE.y1;
  const BETA = 25 * Math.PI / 180;         // the bevel angle
  const T0 = 3.2, T1 = 4;                  // the blade's thickness, edge and neck
  const HEEL = T0 / Math.tan(BETA);        // where the bevel meets the underside
  const BLADE = 52, LEN = 118.5, MID = LEN / 2;
  const VC = 2;                            // the line the handle's turned about
  const XC = 70, A = 22, RATE = 2 * Math.PI * 0.8; // the stroke: centre, reach, speed
  const SHOW = { x: 125, y: 72, a: 0.7 };  // tipped up to the light, edge to the top left

  /* -------------------------------------------------------------- drawing */
  function path(p, close) {
    ctx.beginPath();
    p.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    if (close) ctx.closePath();
  }
  function line(p, width, alpha = 1) {
    path(p); ctx.lineWidth = width; ctx.globalAlpha = alpha; ctx.stroke(); ctx.globalAlpha = 1;
  }
  function shape(p, width = 1.2) {
    path(p, true);
    ctx.fillStyle = paper; ctx.fill();
    ctx.lineWidth = width; ctx.stroke();
  }

  // a cheap random that's the same every time, for the grit
  const grit = Array.from({ length: 70 }, (_, i) => {
    const r = Math.sin(i * 12.9898) * 43758.5453;
    return 27 + (r - Math.floor(r)) * 186;
  });

  function bench() {
    line([[4, BENCH], [BW - 4, BENCH]], 1.3);
    for (let x = 6; x < BW - 8; x += 7) line([[x, BENCH], [x + 6, BENCH + 6]], 0.6, 0.35);
    // the plate, a slab of glass: a glint on its edge
    shape([[PLATE.x0, PLATE.y0], [PLATE.x1, PLATE.y0], [PLATE.x1, PLATE.y1], [PLATE.x0, PLATE.y1]]);
    line([[PLATE.x0 + 4, PLATE.y0 + 2.2], [PLATE.x0 + 30, PLATE.y0 + 2.2]], 0.5, 0.35);
    line([[PLATE.x1 - 50, PLATE.y1 - 2.2], [PLATE.x1 - 12, PLATE.y1 - 2.2]], 0.5, 0.35);
    // the sandpaper on it, red-backed, its grit along the top
    ctx.fillStyle = accent; ctx.fillRect(26, PY, 188, 1.8);
    ctx.fillStyle = ink; ctx.globalAlpha = 0.55;
    for (const x of grit) ctx.fillRect(x, PY - 0.6, 0.8, 0.8);
    ctx.globalAlpha = 1;
  }

  // the chisel, its edge at (x, y), its axis at angle a; shine is how much
  // the fresh edge is catching the light, 0 to 1
  function chisel(x, y, a, shine) {
    ctx.save();
    ctx.translate(x, y); ctx.rotate(a);
    // the handle: turned hornbeam, swelling toward the end, a domed butt
    const h = [[64, 4.8], [72, 5.3], [85, 5.9], [100, 6.4], [110, 6.4], [114, 5.8]];
    ctx.beginPath();
    h.forEach(([u, r], i) => (i ? ctx.lineTo(u, VC - r) : ctx.moveTo(u, VC - r)));
    ctx.quadraticCurveTo(LEN, VC - 5.6, LEN, VC);
    ctx.quadraticCurveTo(LEN, VC + 5.6, 114, VC + 5.8);
    h.slice().reverse().forEach(([u, r]) => ctx.lineTo(u, VC + r));
    ctx.closePath();
    ctx.fillStyle = paper; ctx.fill(); ctx.lineWidth = 1.2; ctx.stroke();
    // its grain
    line([[70, VC - 1.6], [92, VC - 2.6], [112, VC - 2.2]], 0.5, 0.35);
    line([[76, VC + 2.2], [98, VC + 3.4], [110, VC + 3.6]], 0.5, 0.35);
    line([[88, VC + 0.4], [106, VC + 0.6]], 0.5, 0.25);
    // the ferrule, a steel band where the handle meets the blade
    shape([[58, VC - 5], [64, VC - 5], [64, VC + 5], [58, VC + 5]], 1.1);
    line([[61, VC - 5], [61, VC + 5]], 0.5, 0.5);
    // the neck and bolster
    shape([[BLADE, 0], [56, VC - 2.4], [58, VC - 4.6], [58, VC + 4.6], [56, VC + 2.4], [BLADE, T1]], 1.1);
    // the blade, and the bevel at its end
    path([[0, 0], [BLADE, 0], [BLADE, T1], [HEEL, T0]], true);
    ctx.fillStyle = paper; ctx.fill();
    ctx.globalAlpha = 0.08; ctx.fillStyle = ink; ctx.fill(); ctx.globalAlpha = 1;
    ctx.lineWidth = 1.1; ctx.stroke();
    // the back, flattened bright for its first inch
    line([[2, 0.9], [14, 0.9]], 0.45, 0.4);
    if (shine > 0) {
      // the bevel, freshly honed
      ctx.strokeStyle = accent; line([[0, 0], [HEEL, T0]], 1.6, shine); ctx.strokeStyle = ink;
    }
    ctx.restore();
    if (shine > 0) {
      // the glint on the edge
      ctx.save();
      ctx.translate(x, y); ctx.rotate(glintSpin);
      const s = shine;
      for (let i = 0; i < 4; i++) {
        const r = (i % 2 ? 8 : 15) * s, q = (i * Math.PI) / 2;
        line([[Math.cos(q) * 2.5, Math.sin(q) * 2.5], [Math.cos(q) * r, Math.sin(q) * r]], 1.1);
      }
      for (let i = 0; i < 4; i++) {
        const q = Math.PI / 4 + (i * Math.PI) / 2;
        line([[Math.cos(q) * 3, Math.sin(q) * 3], [Math.cos(q) * 6.5 * s, Math.sin(q) * 6.5 * s]], 0.7, 0.6);
      }
      ctx.beginPath(); ctx.arc(0, 0, 2 * s, 0, Math.PI * 2); ctx.fillStyle = accent; ctx.fill();
      ctx.restore();
    }
  }

  /* -------------------------------------------------------------- motion */
  const ease = (t) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t));
  const lerp = (a, b, t) => a + (b - a) * t;
  let phase = 0;              // where in the stroke
  let look = -1;              // seconds into a look at the edge, or -1
  let from = null;            // where the chisel was when it was picked up
  let glintSpin = 0;
  const L = { up: 1.1, hold: 2.5, down: 3.6 };
  const flying = [], heaps = [];

  // the chisel at work: its edge on the paper, the given way through a stroke
  const working = (p) => ({ x: XC + A * Math.sin(p), y: PY, a: -BETA });
  // the middle of the chisel, which it's lifted and turned about
  const mid = (q) => ({ x: q.x + MID * Math.cos(q.a) - VC * Math.sin(q.a), y: q.y + MID * Math.sin(q.a) + VC * Math.cos(q.a) });
  const edge = (m, a) => ({ x: m.x - MID * Math.cos(a) + VC * Math.sin(a), y: m.y - MID * Math.sin(a) - VC * Math.cos(a), a });

  // between pose q (on the paper) and the look (in the air): lifted first,
  // then turned; the same path in reverse to put it down
  function between(q, t) {
    const m0 = mid(q), m1 = { x: SHOW.x, y: SHOW.y };
    const lift = ease(t / 0.55), slide = ease(t / 0.9), turn = ease((t - 0.15) / 0.85);
    const m = { x: lerp(m0.x, m1.x, slide), y: lerp(m0.y, m1.y, lift) };
    return edge(m, lerp(q.a, SHOW.a, turn));
  }

  function pose() {
    if (look < 0) return { ...working(phase), shine: 0 };
    const t = look;
    if (t < L.up) return { ...between(from, t / L.up), shine: 0 };
    if (t < L.hold) {
      const s = Math.sin(Math.PI * Math.min(1, (t - L.up) / (L.hold - L.up - 0.1)));
      return { ...edge(SHOW, SHOW.a), shine: Math.max(0, s) };
    }
    return { ...between(working(0), 1 - (t - L.hold) / (L.down - L.hold)), shine: 0 };
  }

  function step(dt) {
    glintSpin += dt * 0.8;
    if (look >= 0) {
      look += dt;
      if (look >= L.down) { look = -1; phase = 0; }
      // the swarf fades from the paper as the chisel comes up off it
      if (look >= L.up) heaps.length = 0;
      for (const d of flying) d.vx *= 0.9;
    } else {
      const vx = A * RATE * Math.cos(phase);
      phase += RATE * dt;
      // the steel it takes off, pushed out ahead of the edge (going forward)
      // or the heel of the bevel (coming back)
      let n = Math.abs(vx) * dt * 0.3;
      while (n > 0) {
        if (Math.random() < n) {
          const x = XC + A * Math.sin(phase) + (vx < 0 ? -0.5 : HEEL * Math.cos(BETA) + T0 * Math.sin(BETA) + 0.5);
          flying.push({ x, y: PY - 0.8, vx: vx * (0.4 + Math.random() * 0.4), vy: -10 - Math.random() * 22 });
        }
        n -= 1;
      }
    }
    for (let i = flying.length - 1; i >= 0; i--) {
      const d = flying[i];
      d.vy += 260 * dt; d.x += d.vx * dt; d.y += d.vy * dt;
      if (d.y >= PY - 0.5) {
        flying.splice(i, 1);
        if (look < 0) heaps.push({ x: d.x, y: PY - 0.6 - Math.random() * 1.1 });
        if (heaps.length > 160) heaps.shift();
      }
    }
  }

  function draw() {
    if (!W) return;
    ctx.setTransform(canvas.width / W * k, 0, 0, canvas.height / H * k, 0, 0);
    ctx.clearRect(0, 0, BW, BH);
    ctx.strokeStyle = ink; ctx.fillStyle = ink; ctx.lineCap = "round"; ctx.lineJoin = "round";
    bench();
    const fade = look < 0 ? 1 : 1 - ease(look / L.up);
    ctx.fillStyle = ink; ctx.globalAlpha = 0.75 * fade;
    for (const d of heaps) ctx.fillRect(d.x - 0.5, d.y - 0.5, 1, 1);
    ctx.globalAlpha = 1;
    const p = pose();
    chisel(p.x, p.y, p.a, p.shine);
    ctx.fillStyle = ink; ctx.globalAlpha = fade;
    for (const d of flying) ctx.fillRect(d.x - 0.5, d.y - 0.5, 1, 1);
    ctx.globalAlpha = 1;
  }

  // a still drawing has a little steel on the paper already
  if (reduce) {
    for (let i = 0; i < 40; i++) {
      const end = i % 2 ? XC - A - 4 - Math.random() * 6 : XC + A + 9 + Math.random() * 6;
      heaps.push({ x: end, y: PY - 0.6 - Math.random() * 1.1 });
    }
  }

  /* -------------------------------------------------------------- the loop */
  let running = false, visible = true, lastT = 0;
  function frame(t) {
    const dt = Math.min(0.05, (t - (lastT || t)) / 1000); lastT = t;
    step(dt);
    draw();
    if (visible) requestAnimationFrame(frame);
    else { running = false; lastT = 0; }
  }
  const go = () => { if (!running && !reduce) { running = true; requestAnimationFrame(frame); } };
  canvas.addEventListener("pointerdown", () => {
    if (reduce || look >= 0) return;
    from = working(phase); look = 0; go();
  });

  // real device pixels, sheet zoom and screen density included
  new ResizeObserver(([e]) => {
    const d = e.devicePixelContentBoxSize && e.devicePixelContentBoxSize[0];
    if (d) size(d.inlineSize, d.blockSize);
    else { const r = canvas.getBoundingClientRect(); size(r.width * devicePixelRatio, r.height * devicePixelRatio); }
  }).observe(canvas);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) go(); }).observe(canvas);
})();
