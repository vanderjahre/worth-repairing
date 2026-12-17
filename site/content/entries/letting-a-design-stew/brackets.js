/* ==========================================================================
   A figure for "Letting a Design Stew": four ways to build the lumber-rack
   bracket, side by side, each drawn the same size from the same corner so
   they compare. A wall behind each; the boards are 2x4s (1.5 x 3.5).

     A  Emil's: one long riser flat on the wall, the shelf flat on its face,
        the brace on edge
     B  every board on edge, with its own short riser under the shelf
     C  Emil's, with a 1x1 block in the corner under the shelf (in red)
     D  riser and shelf on edge between two plywood triangles, screwed
        through (the screws in red)

   Hover (or tap) and all four turn a little in your hand, together. Pauses
   off screen; still when motion is reduced.
   ========================================================================== */
(() => {
  const fig = document.currentScript && document.currentScript.closest("figure");
  const canvases = fig ? [...fig.querySelectorAll("canvas")] : [];
  if (!canvases.length || !canvases[0].getContext) return;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let ink = "#1c1b18", accent = "#e8571e", paper = "#ece6d6";

  /* ------------------------------------------------------------ the boards
     Inches. x runs along the wall, y out from it, z up. Each part is a
     shape in the y-z plane (the bracket's side view) pushed out along x. */
  const part = (x0, x1, poly, kind) => ({ x0, x1, poly, kind });
  const box = (x0, x1, y0, y1, z0, z1, kind) => part(x0, x1, [[y0, z0], [y1, z0], [y1, z1], [y0, z1]], kind);
  const DEPTH = 16; // how far the shelf reaches

  const emil = () => [
    box(0, 3.5, 0, 1.5, 0, 28),                                      // the long riser, flat on the wall
    part(1, 2.5, [[1.5, 4], [14, 16.5], [9, 16.5], [1.5, 9]]),       // the brace, on edge
    box(0, 3.5, 1.5, DEPTH, 16.5, 18),                               // the shelf, flat
  ];
  const DESIGNS = [
    emil(),
    [
      box(1, 2.5, 0, 3.5, 0, 18),                                    // a short riser, on edge
      part(1, 2.5, [[3.5, 6], [15.5, 18], [10.5, 18], [3.5, 11]]),   // the brace
      box(1, 2.5, 0, DEPTH, 18, 21.5),                               // the shelf, sitting on the riser
    ],
    (() => { const p = emil(); p.splice(1, 0, box(0, 3.5, 1.5, 2.5, 15.5, 16.5, "accent")); return p; })(),
    [
      part(0.25, 1, [[0, 21.5], [13, 21.5], [0, 6]], "ply"),          // the far plywood side
      box(1, 2.5, 0, 3.5, 6, 18),                                    // riser, on edge
      box(1, 2.5, 0, DEPTH, 18, 21.5),                               // shelf, on edge
      part(2.5, 3.25, [[0, 21.5], [13, 21.5], [0, 6]], "ply"),        // the near one
    ],
  ];
  // the screws through the near plywood side, into the riser and the shelf
  const SCREWS = [[1.75, 9], [1.75, 12.5], [1.75, 16], [5, 19.75], [8.5, 19.75], [11.5, 19.75]].map(([y, z]) => [3.25, y, z]);
  // the wall behind each bracket
  const WALL = [[-4, 0, -1], [7.5, 0, -1], [7.5, 0, 29], [-4, 0, 29]];

  /* -------------------------------------------------------------- the view
     Turned about the upright (yaw), then looked down on a little (E). */
  const BASE = -2.36, AMP = 0.2, E = 0.52;
  const ce = Math.cos(E), se = Math.sin(E);
  const L = (() => { const v = [0.25, 0.45, 0.85], m = Math.hypot(...v); return v.map((a) => a / m); })();
  function view(yaw) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    return {
      p: ([x, y, z]) => { const xp = x * c - y * s, yp = x * s + y * c; return [xp, -(z * ce + yp * se)]; },
      v: [-ce * s, -ce * c, se], // toward the viewer
    };
  }

  // every face of a part, with its outward normal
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
  const FACES = DESIGNS.map((d) => d.map((pt) => ({ pt, faces: faces(pt) })));

  // one scale and centre for all four, so they compare, room left to turn
  const frame = (() => {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const yaw of [BASE - AMP, BASE, BASE + AMP]) {
      const { p } = view(yaw);
      const pts = [];
      DESIGNS.flat().forEach((pt) => pt.poly.forEach(([y, z]) => pts.push([pt.x0, y, z], [pt.x1, y, z])));
      pts.forEach((q) => { const [a, b] = p(q); x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, b); y1 = Math.max(y1, b); });
    }
    return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, span: Math.max(x1 - x0, y1 - y0) };
  })();

  /* -------------------------------------------------------------- drawing */
  function poly(ctx, pts) {
    ctx.beginPath();
    pts.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b)));
    ctx.closePath();
  }
  function draw(i, yaw) {
    const canvas = canvases[i], ctx = canvas.getContext("2d");
    const W = canvas.clientWidth;
    if (!W) return;
    const k = (W * 0.96) / frame.span, px = canvas.width / W;
    ctx.setTransform(px * k, 0, 0, px * k, px * (W / 2 - frame.cx * k), px * (W / 2 - frame.cy * k));
    ctx.clearRect(frame.cx - frame.span, frame.cy - frame.span, frame.span * 2, frame.span * 2);
    const lw = 1 / k; // one CSS pixel
    ctx.lineJoin = "round"; ctx.lineCap = "round";
    const { p, v } = view(yaw);

    // the wall, faint, a few hatches along its edge
    const w = WALL.map(p);
    poly(ctx, w);
    ctx.fillStyle = ink; ctx.globalAlpha = 0.035; ctx.fill();
    ctx.globalAlpha = 0.28; ctx.strokeStyle = ink; ctx.lineWidth = 0.6 * lw; ctx.stroke();
    for (let z = 1; z < 29; z += 2.4) {
      const [a, b] = p([-4, 0, z]), [c, d] = p([-5.4, 0, z - 1.4]);
      ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // the boards, back to front (each one's own faces never overlap)
    for (const { pt, faces: fs } of FACES[i]) {
      for (const f of fs) {
        const dot = f.n[0] * v[0] + f.n[1] * v[1] + f.n[2] * v[2];
        if (dot <= 1e-6) continue;
        const q = f.pts.map(p);
        poly(ctx, q);
        ctx.fillStyle = pt.kind === "accent" ? accent : paper; ctx.fill();
        const lit = f.n[0] * L[0] + f.n[1] * L[1] + f.n[2] * L[2];
        ctx.fillStyle = ink; ctx.globalAlpha = 0.16 * (1 - Math.max(0, lit)); ctx.fill(); ctx.globalAlpha = 1;
        ctx.strokeStyle = ink; ctx.lineWidth = 1.05 * lw; ctx.stroke();
        // plywood shows its plies along its edges
        if (pt.kind === "ply" && !f.cap) {
          ctx.lineWidth = 0.45 * lw; ctx.globalAlpha = 0.6;
          for (const t of [1 / 3, 2 / 3]) {
            const x = pt.x0 + (pt.x1 - pt.x0) * t;
            const [a, b] = p([x, f.pts[0][1], f.pts[0][2]]), [c, d] = p([x, f.pts[1][1], f.pts[1][2]]);
            ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.stroke();
          }
          ctx.globalAlpha = 1;
        }
        // a 2x4's long faces get a line or two of grain
        if (pt.kind !== "ply" && pt.kind !== "accent" && f.cap) {
          const ys = pt.poly.map((a) => a[0]), zs = pt.poly.map((a) => a[1]);
          const ly = Math.max(...ys) - Math.min(...ys), lz = Math.max(...zs) - Math.min(...zs);
          if (pt.poly.length === 4 && Math.max(ly, lz) > 8) {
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
    // the screws in the plywood
    if (i === 3) {
      ctx.fillStyle = accent;
      for (const s of SCREWS) { const [a, b] = p(s); ctx.beginPath(); ctx.arc(a, b, 0.45, 0, Math.PI * 2); ctx.fill(); }
    }
  }

  /* -------------------------------------------------------------- motion */
  let phase = 0, turn = 0, want = 0, running = false, visible = true, lastT = 0;
  const yaw = () => BASE + AMP * Math.sin(phase) * turn;
  const drawAll = () => canvases.forEach((_, i) => draw(i, yaw()));
  function tick(t) {
    const dt = Math.min(0.05, (t - (lastT || t)) / 1000); lastT = t;
    turn += (want - turn) * Math.min(1, dt * 2.5);
    if (turn > 0.002) phase += dt * 0.9;
    else if (!want) phase = 0;
    drawAll();
    if (visible && (want || turn > 0.002)) requestAnimationFrame(tick);
    else { running = false; lastT = 0; }
  }
  const go = () => { if (!running && !reduce) { running = true; requestAnimationFrame(tick); } };
  fig.addEventListener("pointerenter", () => { want = 1; go(); });
  fig.addEventListener("pointerleave", () => { want = 0; go(); });
  fig.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse") { want = want ? 0 : 1; go(); } });

  // real device pixels, sheet zoom and screen density included
  const ro = new ResizeObserver((entries) => {
    for (const e of entries) {
      const c = e.target, d = e.devicePixelContentBoxSize && e.devicePixelContentBoxSize[0];
      if (d) { c.width = d.inlineSize; c.height = d.blockSize; }
      else { const r = c.getBoundingClientRect(); c.width = Math.round(r.width * devicePixelRatio); c.height = Math.round(r.height * devicePixelRatio); }
    }
    const cs = getComputedStyle(canvases[0]);
    ink = cs.getPropertyValue("--ink").trim() || ink;
    accent = cs.getPropertyValue("--accent").trim() || accent;
    paper = cs.getPropertyValue("--paper").trim() || paper;
    drawAll();
  });
  canvases.forEach((c) => ro.observe(c));
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && want) go(); }).observe(fig);
})();
