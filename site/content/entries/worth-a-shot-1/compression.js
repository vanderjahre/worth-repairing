/* ==========================================================================
   A figure for "Worth a Shot": compression set, in three panels.

     1  a rubber seal as made, its height marked
     2  squeezed under a plate. Rubber doesn't shrink when you squeeze it,
        it bulges out at the sides
     3  after the load comes off: it springs back, but not all the way.
        The original outline dashed behind it, the height it lost in red

   Hover (or tap) the figure and the plate in the middle panel lifts off:
   the seal comes back only as far as the third panel. Leave and it presses
   down again. Pauses off screen; still when motion is reduced.
   ========================================================================== */
(() => {
  const fig = document.currentScript && document.currentScript.closest("figure");
  const canvases = fig ? [...fig.querySelectorAll("canvas")] : [];
  if (canvases.length < 3 || !canvases[0].getContext) return;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let ink = "#1c1b18", accent = "#e8571e", paper = "#ece6d6";

  const BW = 160, BH = 160;      // each panel's drawing box
  const BENCH = 134, CX = 88;    // the bench line, and the seal's centre
  // a seal shape: its height, its half-width where it touches top and
  // bottom, and its half-width at the middle (more than that is bulge)
  const MADE = { h: 76, c: 22, b: 22 };
  const SQUEEZED = { h: 46, c: 31, b: 42 };
  const SET = { h: 60, c: 25, b: 29 };
  const mix = (a, b, u) => ({ h: a.h + (b.h - a.h) * u, c: a.c + (b.c - a.c) * u, b: a.b + (b.b - a.b) * u });

  function line(ctx, pts, w, alpha = 1) {
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.lineWidth = w; ctx.globalAlpha = alpha; ctx.stroke(); ctx.globalAlpha = 1;
  }
  function bench(ctx) {
    line(ctx, [[6, BENCH], [BW - 6, BENCH]], 1.3);
    for (let x = 8; x < BW - 10; x += 7) line(ctx, [[x, BENCH], [x + 6, BENCH + 6]], 0.6, 0.35);
  }
  function sealPath(ctx, s) {
    const top = BENCH - s.h, mid = BENCH - s.h / 2;
    ctx.beginPath();
    ctx.moveTo(CX - s.c, BENCH);
    ctx.lineTo(CX + s.c, BENCH);
    ctx.quadraticCurveTo(CX + 2 * s.b - s.c, mid, CX + s.c, top);
    ctx.lineTo(CX - s.c, top);
    ctx.quadraticCurveTo(CX - (2 * s.b - s.c), mid, CX - s.c, BENCH);
    ctx.closePath();
  }
  // rubber, in section: solid, cross-hatched close
  function seal(ctx, s) {
    sealPath(ctx, s); ctx.fillStyle = paper; ctx.fill();
    ctx.save(); sealPath(ctx, s); ctx.clip();
    for (let k = -BH; k < BW; k += 4.5) {
      line(ctx, [[k, BENCH], [k + 90, BENCH - 90]], 0.55, 0.3);
      line(ctx, [[k, BENCH - 90], [k + 90, BENCH]], 0.55, 0.18);
    }
    ctx.restore();
    sealPath(ctx, s); ctx.lineWidth = 1.4; ctx.lineJoin = "round"; ctx.stroke();
  }
  function ghost(ctx, s, alpha) {
    if (alpha <= 0) return;
    ctx.save(); ctx.setLineDash([3, 3]);
    sealPath(ctx, s); ctx.lineWidth = 0.9; ctx.globalAlpha = 0.45 * alpha; ctx.stroke();
    ctx.restore();
  }
  // a dimension line: ticks at both ends, arrowheads on the line
  function dim(ctx, x, y0, y1, colour, w = 0.9) {
    ctx.save(); ctx.strokeStyle = colour; ctx.fillStyle = colour;
    line(ctx, [[x - 5, y0], [x + 5, y0]], w); line(ctx, [[x - 5, y1], [x + 5, y1]], w);
    line(ctx, [[x, y0 + 1], [x, y1 - 1]], w);
    const head = (y, d) => { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 2.6, y + 6 * d); ctx.lineTo(x + 2.6, y + 6 * d); ctx.closePath(); ctx.fill(); };
    head(y0 + 0.5, -1); head(y1 - 0.5, 1);
    ctx.restore();
  }
  // the steel plate pressing down, in section, with an arrow over it
  function plate(ctx, bottom, arrow) {
    ctx.beginPath(); ctx.rect(CX - 56, bottom - 11, 112, 11);
    ctx.fillStyle = paper; ctx.fill();
    ctx.save(); ctx.clip();
    for (let k = CX - 70; k < CX + 70; k += 5) line(ctx, [[k, bottom], [k + 11, bottom - 11]], 0.6, 0.55);
    ctx.restore();
    ctx.beginPath(); ctx.rect(CX - 56, bottom - 11, 112, 11); ctx.lineWidth = 1.3; ctx.stroke();
    if (arrow > 0) {
      ctx.globalAlpha = arrow; ctx.fillStyle = ink;
      const t = bottom - 15;
      ctx.beginPath();
      ctx.moveTo(CX - 4, t - 22); ctx.lineTo(CX + 4, t - 22); ctx.lineTo(CX + 4, t - 9);
      ctx.lineTo(CX + 10, t - 9); ctx.lineTo(CX, t); ctx.lineTo(CX - 10, t - 9); ctx.lineTo(CX - 4, t - 9);
      ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
    }
  }

  const ease = (u) => (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2);
  function draw(i, lift) {
    const canvas = canvases[i], ctx = canvas.getContext("2d");
    const W = canvas.clientWidth;
    if (!W) return;
    ctx.setTransform(canvas.width / BW, 0, 0, canvas.height / BH, 0, 0);
    ctx.clearRect(0, 0, BW, BH);
    ctx.strokeStyle = ink; ctx.lineCap = "round";
    bench(ctx);
    if (i === 0) {
      seal(ctx, MADE);
      dim(ctx, CX - 46, BENCH - MADE.h, BENCH, ink);
    } else if (i === 1) {
      // lift 0: pressed; 1: the plate up and away, the seal back to its set
      const u = ease(lift);
      const s = mix(SQUEEZED, SET, Math.min(1, u * 1.6));
      ghost(ctx, MADE, u);
      seal(ctx, s);
      plate(ctx, BENCH - SQUEEZED.h - u * 34, 1 - u);
      dim(ctx, CX - 62, BENCH - s.h, BENCH, ink);
    } else {
      ghost(ctx, MADE, 1);
      seal(ctx, SET);
      dim(ctx, CX - 46, BENCH - SET.h, BENCH, ink);
      dim(ctx, CX + 40, BENCH - MADE.h, BENCH - SET.h, accent, 1.1); // what it lost
    }
  }

  /* -------------------------------------------------------------- motion */
  let lift = 0, want = 0, running = false, visible = true, lastT = 0;
  const drawAll = () => canvases.forEach((_, i) => draw(i, lift));
  function tick(t) {
    const dt = Math.min(0.05, (t - (lastT || t)) / 1000); lastT = t;
    const step = dt / 1.4; // about a second and a half each way
    lift = want ? Math.min(1, lift + step) : Math.max(0, lift - step);
    draw(1, lift);
    if (visible && lift !== want) requestAnimationFrame(tick);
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
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && lift !== want) go(); }).observe(fig);
})();
