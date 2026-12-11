/* ==========================================================================
   Fig. 1 for "Standard Interfaces": the $6 light, drawn like the plate on the
   index. A small black base on the ceiling, the cord swagged over to a hook
   on the left, then down to a woven shade of five drums (narrow, wider,
   widest, wider, narrow). Strands on the near side are inked, the far side
   faint, the bulb a warm spot inside.

   The hanging cord is a real cord: a chain of short links under gravity,
   with the shade's weight on the end. Bump the shade and it swings, the cord
   bending above it, then slows and settles. Pauses off screen and when
   still; a still drawing when motion is reduced.
   ========================================================================== */
(() => {
  const fig = document.currentScript && document.currentScript.closest(".i-lamp");
  const canvas = fig && fig.querySelector("canvas");
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext("2d");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // the drawing lives in a 200 x 204 box, scaled to the canvas
  const BW = 200, BH = 204;
  let W = 0, H = 0, k = 1, ink = "#1c1b18", accent = "#e8571e";
  function size(pxW, pxH) {
    canvas.width = Math.max(1, Math.round(pxW));
    canvas.height = Math.max(1, Math.round(pxH));
    W = canvas.clientWidth; H = canvas.clientHeight;
    k = W / BW;
    const cs = getComputedStyle(canvas);
    ink = cs.getPropertyValue("--ink").trim() || ink;
    accent = cs.getPropertyValue("--accent").trim() || accent;
    draw();
  }

  /* ------------------------------------------------------------ the parts */
  const CEIL = 10;                          // the ceiling line
  const BASE = { x: 166, w: 26, h: 9 };     // the small black base
  const HOOK = { x: 84, y: CEIL + 6 };      // the swag hook: the cord hangs from here
  const DROP = 82;                          // cord from the hook to the top of the shade
  // the shade's drums, top to bottom: radius, top, bottom (below the shade's top)
  const DRUMS = [[26, 0, 14], [35, 11, 32], [45, 29, 66], [38, 62, 82], [26, 79, 96]];
  const TILT = 0.16;                        // seen from a little below: near side rides up
  const STRANDS = 40;                       // woven strands around each drum

  /* ------------------------------------------------------------ the cord
     Verlet links: each point remembers where it was, so its speed is the
     difference. The first point is held by the hook; the last carries the
     shade, which is heavy, so the links pull it far less than it pulls them. */
  const N = 16, LINK = DROP / (N - 1);
  const pts = Array.from({ length: N }, (_, i) => ({ x: HOOK.x, y: HOOK.y + i * LINK, px: HOOK.x, py: HOOK.y + i * LINK }));
  const inv = (i) => (i === 0 ? 0 : i === N - 1 ? 0.06 : 1); // how easily each point is moved
  const GRAV = 900, DRAG = 1.3, STEP = 1 / 120;

  function simulate(dt) {
    for (const p of pts.slice(1)) {
      const vx = (p.x - p.px) * (1 - DRAG * dt), vy = (p.y - p.py) * (1 - DRAG * dt);
      p.px = p.x; p.py = p.y;
      p.x += vx; p.y += vy + GRAV * dt * dt;
    }
    for (let it = 0; it < 12; it++) {
      for (let i = 1; i < N; i++) {
        const a = pts[i - 1], b = pts[i], wa = inv(i - 1), wb = inv(i);
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1e-6;
        const f = (d - LINK) / d / (wa + wb);
        a.x += dx * f * wa; a.y += dy * f * wa;
        b.x -= dx * f * wb; b.y -= dy * f * wb;
      }
    }
  }
  // which way the shade hangs: along the bottom of the cord
  const shadeAngle = () => {
    const a = pts[N - 4], b = pts[N - 1];
    return Math.atan2(b.x - a.x, b.y - a.y);
  };

  /* -------------------------------------------------------------- drawing */
  let twist = 0.4;
  const pt = (r, a, y) => {
    const t = a + twist, x = r * Math.cos(t), z = r * Math.sin(t);
    return [x, y - z * TILT, z];
  };
  function line(p, width, alpha) {
    ctx.beginPath();
    p.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.lineWidth = width; ctx.globalAlpha = alpha; ctx.stroke(); ctx.globalAlpha = 1;
  }
  function rim(r, y, near, width, alpha) {
    const run = [];
    for (let i = 0; i <= 48; i++) {
      const p = pt(r, (i / 48) * Math.PI * 2, y);
      if ((p[2] > 0) === near) run.push(p);
      else if (run.length) { line(run, width, alpha); run.length = 0; }
    }
    if (run.length) line(run, width, alpha);
  }
  function strands(near) {
    for (const [r, top, bot] of DRUMS) {
      for (let i = 0; i < STRANDS; i++) {
        const a = (i / STRANDS) * Math.PI * 2, p = pt(r, a, top), q = pt(r, a, bot);
        if ((p[2] > 0) !== near) continue;
        const edge = 1 - Math.abs(p[2]) / r; // side-on strands read darker
        line([p, q], near ? 0.65 : 0.45, near ? 0.55 + edge * 0.4 : 0.16);
      }
      for (const y of [top, bot]) rim(r, y, near, near ? 1.3 : 0.8, near ? 1 : 0.25);
    }
  }

  function draw() {
    if (!W) return;
    ctx.setTransform(canvas.width / W * k, 0, 0, canvas.height / H * k, 0, 0);
    ctx.clearRect(0, 0, BW, BH);
    ctx.strokeStyle = ink; ctx.fillStyle = ink; ctx.lineCap = "round"; ctx.lineJoin = "round";

    // the ceiling, hatched above like a section
    line([[4, CEIL], [BW - 4, CEIL]], 1.3, 1);
    for (let x = 8; x < BW - 4; x += 7) line([[x, CEIL], [x + 6, CEIL - 6]], 0.6, 0.35);

    // the base, and the cord swagged over to the hook
    ctx.fillRect(BASE.x - BASE.w / 2, CEIL, BASE.w, BASE.h);
    ctx.beginPath(); ctx.ellipse(BASE.x, CEIL + BASE.h, BASE.w / 2, 2.2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(BASE.x, CEIL + BASE.h + 1);
    ctx.bezierCurveTo(BASE.x - 18, CEIL + 52, HOOK.x + 26, CEIL + 50, HOOK.x + 2, HOOK.y);
    ctx.lineWidth = 1.6; ctx.stroke();
    // the hook
    ctx.beginPath(); ctx.moveTo(HOOK.x, CEIL); ctx.lineTo(HOOK.x, HOOK.y - 3);
    ctx.arc(HOOK.x + 2.2, HOOK.y - 1, 2.2, Math.PI, Math.PI * 2.75, true);
    ctx.lineWidth = 1.2; ctx.stroke();

    // the hanging cord, smoothed through its links
    ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < N - 1; i++) ctx.quadraticCurveTo(pts[i].x, pts[i].y, (pts[i].x + pts[i + 1].x) / 2, (pts[i].y + pts[i + 1].y) / 2);
    ctx.lineTo(pts[N - 1].x, pts[N - 1].y);
    ctx.lineWidth = 1.6; ctx.stroke();

    // the shade hangs from the end of the cord, along its last stretch
    ctx.save();
    ctx.translate(pts[N - 1].x, pts[N - 1].y);
    ctx.rotate(-shadeAngle());
    line([[0, 0], [0, 22]], 1.6, 1); // the cord, on down to the socket
    strands(false);
    const g = ctx.createRadialGradient(0, 42, 0, 0, 42, 28);
    g.addColorStop(0, accent); g.addColorStop(0.35, accent + "99"); g.addColorStop(1, accent + "00");
    ctx.fillStyle = g; ctx.globalAlpha = 0.55;
    ctx.beginPath(); ctx.arc(0, 42, 28, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
    ctx.fillStyle = ink; ctx.fillRect(-3, 21, 6, 11); // the socket
    ctx.beginPath(); ctx.ellipse(0, 39, 6, 7.5, 0, 0, Math.PI * 2);
    ctx.lineWidth = 1; ctx.stroke();
    strands(true);
    ctx.restore();
  }

  /* -------------------------------------------------------------- motion */
  let running = false, visible = true, lastT = 0, acc = 0, still = 0;
  function frame(t) {
    const dt = Math.min(0.05, (t - (lastT || t)) / 1000); lastT = t;
    acc += dt;
    let moved = 0;
    while (acc >= STEP) {
      simulate(STEP); acc -= STEP;
      const e = pts[N - 1];
      twist += (e.x - e.px) * 0.004 + 0.02 * STEP; // the shade turns a little as it swings
    }
    for (const p of pts) moved = Math.max(moved, Math.abs(p.x - p.px) + Math.abs(p.y - p.py));
    draw();
    still = moved < 0.003 ? still + 1 : 0;
    if (visible && still < 20) requestAnimationFrame(frame);
    else { running = false; lastT = 0; acc = 0; }
  }
  const go = () => { if (!running && !reduce) { running = true; still = 0; requestAnimationFrame(frame); } };

  /* ------------------------------------------------------------ the mouse
     Only the shade takes a bump: the pointer's speed, as it passes through,
     is handed on to it (a little: it's heavy). The cord just follows. */
  let last = null;
  const speedCap = (v, m) => Math.max(-m, Math.min(m, v));
  canvas.addEventListener("pointermove", (e) => {
    if (reduce) return;
    const r = canvas.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width * BW, y = (e.clientY - r.top) / r.height * BH, t = e.timeStamp;
    if (last && t > last.t) {
      const dt = Math.max(0.008, (t - last.t) / 1000);
      const vx = speedCap((x - last.x) / dt, 900), vy = speedCap((y - last.y) / dt, 900);
      let hit = false;
      // the shade: is the pointer inside its outline?
      const e = pts[N - 1], a = shadeAngle();
      const lx = (x - e.x) * Math.cos(a) - (y - e.y) * Math.sin(a);
      const ly = (x - e.x) * Math.sin(a) + (y - e.y) * Math.cos(a);
      const drum = DRUMS.find(([, top, bot]) => ly >= top && ly <= bot);
      if (drum && Math.abs(lx) <= drum[0]) {
        e.px -= vx * STEP * 0.06; e.py -= vy * STEP * 0.02;
        hit = true;
      }
      if (hit) go();
    }
    last = { x, y, t };
  });
  canvas.addEventListener("pointerleave", () => { last = null; });
  // real device pixels, sheet zoom and screen density included
  new ResizeObserver(([e]) => {
    const d = e.devicePixelContentBoxSize && e.devicePixelContentBoxSize[0];
    if (d) size(d.inlineSize, d.blockSize);
    else { const r = canvas.getBoundingClientRect(); size(r.width * devicePixelRatio, r.height * devicePixelRatio); }
  }).observe(canvas);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && still < 20) go(); }).observe(canvas);
})();
