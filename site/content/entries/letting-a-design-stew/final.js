/* ==========================================================================
   A figure for "Letting a Design Stew": the bracket as built, drawn the
   same way and from the same corner as the four in the row above it.

   Every 2x4 on edge. The shelf and the brace sit side by side in one
   plane; the riser runs up beside them, against the wall, and is screwed
   into both from its outside face (the 8 deck screws, in red).

   Hover (or tap) and it turns a little in your hand. Pauses off screen;
   still when motion is reduced.
   ========================================================================== */
(() => {
  const fig = document.currentScript && document.currentScript.closest("figure");
  const canvas = fig && fig.querySelector("canvas");
  if (!canvas || !canvas.getContext) return;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let ink = "#1c1b18", accent = "#e8571e", paper = "#ece6d6";

  /* ------------------------------------------------------------ the boards
     Inches. x runs along the wall, y out from it, z up. Each part is a
     shape in the y-z plane (the bracket's side view) pushed out along x. */
  const part = (x0, x1, poly, kind) => ({ x0, x1, poly, kind });
  const box = (x0, x1, y0, y1, z0, z1, kind) => part(x0, x1, [[y0, z0], [y1, z0], [y1, z1], [y0, z1]], kind);
  const DEPTH = 16;
  const PARTS = [
    part(0, 1.5, [[0, 3], [14, 18], [9, 18], [0, 8.5]]),   // the brace, on edge, its foot on the wall
    box(0, 1.5, 0, DEPTH, 18, 21.5),                       // the shelf, on edge
    box(1.5, 3, 0, 3.5, 0, 21.5),                          // the riser, on edge, off to the side
  ];
  // the deck screws, driven through the riser's outside face: four into
  // the end of the shelf, four into the foot of the brace
  const SCREWS = [[0.9, 19], [2.6, 19], [0.9, 20.6], [2.6, 20.6], [1, 5.6], [1, 8.4], [2.5, 7.2], [2.5, 10]].map(([y, z]) => [3, y, z]);
  const WALL = [[-4, 0, -1], [7.5, 0, -1], [7.5, 0, 25], [-4, 0, 25]];

  /* -------------------------------------------------------------- the view
     The same as the row above: turned about the upright, looked down on. */
  const BASE = -2.36, AMP = 0.2, E = 0.52;
  const ce = Math.cos(E), se = Math.sin(E);
  const L = (() => { const v = [0.25, 0.45, 0.85], m = Math.hypot(...v); return v.map((a) => a / m); })();
  function view(yaw) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    return {
      p: ([x, y, z]) => { const xp = x * c - y * s, yp = x * s + y * c; return [xp, -(z * ce + yp * se)]; },
      v: [-ce * s, -ce * c, se],
    };
  }
  function faces(pt) {
    const { x0, x1, poly } = pt, out = [];
    const cap = (x) => poly.map(([y, z]) => [x, y, z]);
    out.push({ pts: cap(x0).reverse(), n: [-1, 0, 0], cap: true });
    out.push({ pts: cap(x1), n: [1, 0, 0], cap: true });
    const cy = poly.reduce((a, p) => a + p[0], 0) / poly.length, cz = poly.reduce((a, p) => a + p[1], 0) / poly.length;
    poly.forEach(([y0, z0], i) => {
      const [y1, z1] = poly[(i + 1) % poly.length];
      let ny = z1 - z0, nz = -(y1 - y0);
      if (ny * ((y0 + y1) / 2 - cy) + nz * ((z0 + z1) / 2 - cz) < 0) { ny = -ny; nz = -nz; }
      const m = Math.hypot(ny, nz);
      out.push({ pts: [[x0, y0, z0], [x0, y1, z1], [x1, y1, z1], [x1, y0, z0]], n: [0, ny / m, nz / m] });
    });
    return out;
  }
  const FACES = PARTS.map((pt) => ({ pt, faces: faces(pt) }));

  // scale and centre from the parts, with room to turn
  const frame = (() => {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const yaw of [BASE - AMP, BASE, BASE + AMP]) {
      const { p } = view(yaw);
      PARTS.forEach((pt) => pt.poly.forEach(([y, z]) => [[pt.x0, y, z], [pt.x1, y, z]].forEach((q) => {
        const [a, b] = p(q); x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, b); y1 = Math.max(y1, b);
      })));
    }
    return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, span: Math.max(x1 - x0, y1 - y0) };
  })();

  /* -------------------------------------------------------------- drawing */
  const ctx = canvas.getContext("2d");
  function poly(pts) {
    ctx.beginPath();
    pts.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b)));
    ctx.closePath();
  }
  function draw(yaw) {
    const W = canvas.clientWidth;
    if (!W) return;
    const k = (W * 0.9) / frame.span, px = canvas.width / W;
    ctx.setTransform(px * k, 0, 0, px * k, px * (W / 2 - frame.cx * k), px * (W / 2 - frame.cy * k));
    ctx.clearRect(frame.cx - frame.span, frame.cy - frame.span, frame.span * 2, frame.span * 2);
    const lw = 1 / k;
    ctx.lineJoin = "round"; ctx.lineCap = "round";
    const { p, v } = view(yaw);

    // the wall, faint, hatched along its edge
    poly(WALL.map(p));
    ctx.fillStyle = ink; ctx.globalAlpha = 0.035; ctx.fill();
    ctx.globalAlpha = 0.28; ctx.strokeStyle = ink; ctx.lineWidth = 0.6 * lw; ctx.stroke();
    for (let z = 1; z < 25; z += 2.4) {
      const [a, b] = p([-4, 0, z]), [c, d] = p([-5.4, 0, z - 1.4]);
      ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // the boards, back to front
    for (const { pt, faces: fs } of FACES) {
      for (const f of fs) {
        const dot = f.n[0] * v[0] + f.n[1] * v[1] + f.n[2] * v[2];
        if (dot <= 1e-6) continue;
        poly(f.pts.map(p));
        ctx.fillStyle = paper; ctx.fill();
        const lit = f.n[0] * L[0] + f.n[1] * L[1] + f.n[2] * L[2];
        ctx.fillStyle = ink; ctx.globalAlpha = 0.16 * (1 - Math.max(0, lit)); ctx.fill(); ctx.globalAlpha = 1;
        ctx.strokeStyle = ink; ctx.lineWidth = 1.05 * lw; ctx.stroke();
        // a line or two of grain on the long faces
        if (f.cap && pt.poly.length === 4) {
          const ys = pt.poly.map((a) => a[0]), zs = pt.poly.map((a) => a[1]);
          const ly = Math.max(...ys) - Math.min(...ys), lz = Math.max(...zs) - Math.min(...zs);
          if (Math.max(ly, lz) > 8) {
            ctx.lineWidth = 0.45 * lw; ctx.globalAlpha = 0.3;
            const along = ly > lz, x = f.pts[0][0];
            for (const t of [0.35, 0.62]) {
              const a = along ? [x, Math.min(...ys) + 1.5, Math.min(...zs) + lz * t] : [x, Math.min(...ys) + ly * t, Math.min(...zs) + 1.5];
              const b = along ? [x, Math.max(...ys) - 2, Math.min(...zs) + lz * (t + 0.06)] : [x, Math.min(...ys) + ly * (t + 0.06), Math.max(...zs) - 2];
              const [s0, s1] = p(a), [e0, e1] = p(b);
              ctx.beginPath(); ctx.moveTo(s0, s1); ctx.lineTo(e0, e1); ctx.stroke();
            }
            ctx.globalAlpha = 1;
          }
        }
      }
    }
    // the deck screws, on the riser's outside face
    ctx.fillStyle = accent;
    for (const s of SCREWS) { const [a, b] = p(s); ctx.beginPath(); ctx.arc(a, b, 0.3, 0, Math.PI * 2); ctx.fill(); }
  }

  /* -------------------------------------------------------------- motion */
  let phase = 0, turn = 0, want = 0, running = false, visible = true, lastT = 0;
  const yaw = () => BASE + AMP * Math.sin(phase) * turn;
  function tick(t) {
    const dt = Math.min(0.05, (t - (lastT || t)) / 1000); lastT = t;
    turn += (want - turn) * Math.min(1, dt * 2.5);
    if (turn > 0.002) phase += dt * 0.9;
    else if (!want) phase = 0;
    draw(yaw());
    if (visible && (want || turn > 0.002)) requestAnimationFrame(tick);
    else { running = false; lastT = 0; }
  }
  const go = () => { if (!running && !reduce) { running = true; requestAnimationFrame(tick); } };
  fig.addEventListener("pointerenter", () => { want = 1; go(); });
  fig.addEventListener("pointerleave", () => { want = 0; go(); });
  fig.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse") { want = want ? 0 : 1; go(); } });

  new ResizeObserver(([e]) => {
    const d = e.devicePixelContentBoxSize && e.devicePixelContentBoxSize[0];
    if (d) { canvas.width = d.inlineSize; canvas.height = d.blockSize; }
    else { const r = canvas.getBoundingClientRect(); canvas.width = Math.round(r.width * devicePixelRatio); canvas.height = Math.round(r.height * devicePixelRatio); }
    const cs = getComputedStyle(canvas);
    ink = cs.getPropertyValue("--ink").trim() || ink;
    accent = cs.getPropertyValue("--accent").trim() || accent;
    paper = cs.getPropertyValue("--paper").trim() || paper;
    draw(yaw());
  }).observe(canvas);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && want) go(); }).observe(fig);
})();
