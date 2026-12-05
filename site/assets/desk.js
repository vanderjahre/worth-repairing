/* ==========================================================================
   WORTH REPAIRING — desk.js
   Leftovers on the cutting mat: a few screws, nuts and washers scattered on
   the desk either side of the paper, left over from whatever was last fixed.
   Move the mouse through them and they get bumped about, slide, spin and
   knock into each other, then settle. They lie on the mat, so they scroll
   with it, and they stay where you left them as you go from page to page
   (for this visit). Under the paper is out of bounds: they bounce off its
   edge. A still drawing when motion is reduced; none on narrow screens.
   ========================================================================== */
(() => {
  if (!document.body.classList.contains("indie")) return;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canvas = document.createElement("canvas");
  canvas.className = "desk-bits";
  canvas.setAttribute("aria-hidden", "true");
  document.body.prepend(canvas);
  const ctx = canvas.getContext("2d");
  const KEY = "wr.desk";

  /* ----------------------------------------------------------- the parts
     Each is a body in the plane: position, velocity, angle, spin. For
     bumping, a screw is a capsule (a segment with a radius); a nut or a
     washer is a disc (a segment of length 0). Sizes are in millimetres and
     drawn at the sheet's own scale (MM px to the mm, the sheet being about
     216 mm wide), at a little over half life size so they stay leftovers and
     not the main event. */
  let seed = 1 + Math.floor(Math.random() * 2147483645); // a fresh scatter every visit
  let MM = 4;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const KINDS = [
    // socket head cap screws, ISO 4762 proportions: head as tall as the thread
    // is wide, about 1.6 times as wide; len is the overall length
    { kind: "screw", len: 35, w: 5, head: 8.5, finish: ["black", "black", "steel"] },   // M5 x 30
    { kind: "screw", len: 29, w: 4, head: 7, finish: ["black", "steel"] },             // M4 x 25
    { kind: "screw", len: 46, w: 6, head: 10, finish: ["black", "black", "steel"] },   // M6 x 40
    { kind: "screw", len: 20, w: 4, head: 7, finish: ["steel", "black"] },             // M4 x 16
    { kind: "screw", len: 15, w: 3, head: 5.5, finish: ["black", "steel"] },           // M3 x 12
    { kind: "nut", r: 7.5, finish: ["steel"] },
    { kind: "nut", r: 5.8, finish: ["steel", "brass"] },
    { kind: "washer", r: 8, finish: ["steel"] },
    { kind: "washer", r: 6, finish: ["steel", "brass"] },
  ];
  // in pixels, for bumping: half the segment's length and its radius
  const shape = (p) => p.kind === "screw" ? { half: (p.len / 2 - p.w / 2) * MM, rad: (p.w / 2) * MM + 1 } : { half: 0, rad: p.r * MM };
  const reach = (p) => (p.kind === "screw" ? p.len / 2 + 1 : p.r) * MM; // a circle round the whole part

  let parts = [], docH = 0, lane = null;

  // the bare mat: left and right of the paper (and its divider tabs)
  function lanes() {
    const pile = document.querySelector(".pile"), tabs = document.querySelector(".tabs");
    if (!pile) return null;
    const a = pile.getBoundingClientRect(), b = tabs ? tabs.getBoundingClientRect() : a;
    const left = a.left + scrollX - 10, right = Math.max(a.right, b.right) + scrollX + 8;
    const W = document.documentElement.clientWidth;
    MM = Math.max(1.4, Math.min(3, (a.width / 216) * 0.61)); // a bit over half life size
    return { left, right, W, room: [left - 8, W - right - 8] };
  }

  // a few at random down both sides, each a little bigger or smaller than the
  // next, none on top of another; a screw too long for its strip of mat lies
  // more or less along it
  function scatter() { parts = []; topUp(); }

  // the page is filled a band at a time, so a page that grows (paper.js
  // dealing out more sheets, or parts carried over from a shorter page) gets
  // hardware further down too; a band already fairly full is left alone
  const BAND = 1200;
  function topUp() {
    for (let y0 = 0; y0 < docH; y0 += BAND) {
      const y1 = Math.min(docH, y0 + BAND), want = Math.round(((y1 - y0) / 340) * (0.75 + rnd() * 0.5));
      const have = parts.filter((p) => p.y >= y0 && p.y < y1).length;
      if (have < want * 0.6) place(want - have, Math.max(60, y0), Math.min(docH - 60, y1));
    }
  }
  function place(n, ylo, yhi) {
    if (yhi <= ylo) return;
    for (let i = 0; i < n; i++) {
      const side = rnd() < 0.5 ? 0 : 1, room = lane.room[side];
      const k = KINDS[Math.floor(rnd() * KINDS.length)], z = 0.88 + rnd() * 0.24;
      const p = { kind: k.kind, finish: k.finish[Math.floor(rnd() * k.finish.length)], side, vx: 0, vy: 0, va: 0 };
      if (k.kind === "screw") Object.assign(p, { len: k.len * z, w: k.w * z, head: k.head * z }); else p.r = k.r * z;
      for (let tries = 0; tries < 12; tries++) {
        const { half, rad } = shape(p), across = room - 20;
        if (2 * rad + 4 > across) break;
        p.a = rnd() * Math.PI * 2;
        let ext = Math.abs(Math.cos(p.a)) * half + rad;
        if (2 * ext > across) { // too wide this way round: turn it towards the vertical
          const c = Math.max(0, (across / 2 - rad) / half);
          p.a = Math.PI / 2 + (rnd() * 2 - 1) * (Math.PI / 2 - Math.acos(Math.min(1, c))) + (rnd() < 0.5 ? 0 : Math.PI);
          ext = Math.abs(Math.cos(p.a)) * half + rad;
        }
        const span = Math.max(0, across - 2 * ext);
        p.x = side ? lane.right + 10 + ext + rnd() * span : lane.left - 10 - ext - rnd() * span;
        p.y = ylo + rnd() * (yhi - ylo);
        if (parts.every((q) => Math.hypot(q.x - p.x, q.y - p.y) > reach(p) + reach(q) + 6)) { parts.push(p); break; }
      }
    }
  }

  // where they were left, if this visit has been on the desk before
  function restore() {
    try {
      const saved = JSON.parse(sessionStorage.getItem(KEY) || "null");
      if (!saved || !saved.parts) return false;
      parts = saved.parts.filter((p) => p.y < docH - 20 && lane.room[p.side] >= 2 * shape(p).rad + 24).map((p) => ({
        ...p,
        // stored as a distance from the paper's edge, so a different window width still works
        x: p.side ? lane.right + p.dx : lane.left - p.dx,
        vx: 0, vy: 0, va: 0,
      }));
      return parts.length > 0;
    } catch { return false; }
  }
  function save() {
    try {
      sessionStorage.setItem(KEY, JSON.stringify({ parts: parts.map((p) => {
        const { vx, vy, va, x, ...rest } = p;
        return { ...rest, dx: p.side ? x - lane.right : lane.left - x };
      }) }));
    } catch {}
  }
  addEventListener("pagehide", save);

  /* -------------------------------------------------------------- drawing */
  const FIN = {
    steel: { lo: "#6f736f", mid: "#b9bdb6", hi: "#eceee8", edge: "#3e413d" },
    black: { lo: "#141413", mid: "#2f2f2c", hi: "#6a6a64", edge: "#0b0b0a" },
    brass: { lo: "#7a5c25", mid: "#c09a4e", hi: "#f0d99a", edge: "#4a3612" },
  };
  // a highlight across the part, as if lit from the upper left
  function sheen(f, w) {
    const g = ctx.createLinearGradient(0, -w / 2, 0, w / 2);
    g.addColorStop(0, f.mid); g.addColorStop(0.3, f.hi); g.addColorStop(0.55, f.mid); g.addColorStop(1, f.lo);
    return g;
  }
  // a socket head cap screw lying on its side: a plain cylindrical head with
  // a knurled band, a flat bearing face, a straight shank with a flat,
  // chamfered end; longer ones have a plain length under the head
  function drawScrew(p, f) {
    const L = p.len, w = p.w, h = p.head, x0 = -L / 2, xh = x0 + w, end = L / 2;
    const hair = 0.8 / MM;
    // shank
    const c = w * 0.16;
    ctx.beginPath();
    ctx.moveTo(xh, -w / 2); ctx.lineTo(end - c, -w / 2); ctx.lineTo(end, -w / 2 + c); ctx.lineTo(end, w / 2 - c); ctx.lineTo(end - c, w / 2); ctx.lineTo(xh, w / 2); ctx.closePath();
    ctx.fillStyle = sheen(f, w); ctx.fill();
    ctx.strokeStyle = f.edge; ctx.lineWidth = hair; ctx.stroke();
    // the thread, from the end back to where the plain shank stops
    const plain = L - w > 6 * w ? (L - w) * 0.32 : w * 0.2;
    ctx.beginPath();
    for (let x = end - c * 0.6; x > xh + plain; x -= w * 0.36) {
      ctx.moveTo(x, -w / 2); ctx.lineTo(x - w * 0.2, w / 2);
    }
    ctx.globalAlpha = 0.5; ctx.lineWidth = 0.9 / MM; ctx.stroke(); ctx.globalAlpha = 1;
    // the head: a short cylinder, edges barely broken
    const r = h * 0.07;
    ctx.beginPath();
    ctx.moveTo(x0 + r, -h / 2); ctx.lineTo(xh, -h / 2); ctx.lineTo(xh, h / 2); ctx.lineTo(x0 + r, h / 2);
    ctx.quadraticCurveTo(x0, h / 2, x0, h / 2 - r); ctx.lineTo(x0, -h / 2 + r); ctx.quadraticCurveTo(x0, -h / 2, x0 + r, -h / 2); ctx.closePath();
    ctx.fillStyle = sheen(f, h); ctx.fill();
    ctx.lineWidth = hair; ctx.stroke();
    // straight knurl round the head, stopping short of the bearing face
    ctx.beginPath();
    for (let k = 1; k < 8; k++) { const y = -h / 2 + (h * k) / 8; ctx.moveTo(x0 + w * 0.12, y); ctx.lineTo(xh - w * 0.28, y); }
    ctx.globalAlpha = 0.3; ctx.lineWidth = 0.7 / MM; ctx.stroke(); ctx.globalAlpha = 1;
  }
  function drawNut(p, f) {
    const r = p.r;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + Math.PI / 6; ctx[i ? "lineTo" : "moveTo"](r * Math.cos(a), r * Math.sin(a)); }
    ctx.closePath();
    ctx.moveTo(r * 0.45, 0); ctx.arc(0, 0, r * 0.45, 0, Math.PI * 2, true);
    const g = ctx.createLinearGradient(-r, -r, r, r);
    g.addColorStop(0, f.hi); g.addColorStop(0.45, f.mid); g.addColorStop(1, f.lo);
    ctx.fillStyle = g; ctx.fill("evenodd");
    ctx.strokeStyle = f.edge; ctx.lineWidth = 0.8 / MM; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2); ctx.globalAlpha = 0.35; ctx.stroke(); ctx.globalAlpha = 1; // the chamfer
  }
  function drawWasher(p, f) {
    const r = p.r;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.moveTo(r * 0.45, 0); ctx.arc(0, 0, r * 0.45, 0, Math.PI * 2, true);
    const g = ctx.createLinearGradient(-r, -r, r, r);
    g.addColorStop(0, f.hi); g.addColorStop(0.5, f.mid); g.addColorStop(1, f.lo);
    ctx.fillStyle = g; ctx.fill("evenodd");
    ctx.strokeStyle = f.edge; ctx.lineWidth = 0.8 / MM; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2); ctx.globalAlpha = 0.25; ctx.stroke(); ctx.globalAlpha = 1;
  }

  let W = 0, H = 0;
  function size() {
    const dpr = devicePixelRatio || 1;
    W = innerWidth; H = innerHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function draw() {
    ctx.clearRect(0, 0, W, H);
    const top = scrollY, left = scrollX;
    for (const p of parts) {
      const sy = p.y - top, sx = p.x - left;
      const out = reach(p) + 12;
      if (sy < -out || sy > H + out) continue;
      const f = FIN[p.finish] || FIN.steel;
      ctx.save();
      ctx.translate(sx, sy); ctx.rotate(p.a); ctx.scale(MM, MM);
      // the shadow is offset in screen space, so it falls the same way whatever the turn
      ctx.shadowColor = "rgba(0,0,0,.45)"; ctx.shadowBlur = MM * 1.3; ctx.shadowOffsetX = MM * 0.5; ctx.shadowOffsetY = MM * 0.9;
      if (p.kind === "screw") drawScrew(p, f); else if (p.kind === "nut") drawNut(p, f); else drawWasher(p, f);
      ctx.restore();
    }
  }

  /* -------------------------------------------------------------- physics */
  const seg = (p) => { const { half } = shape(p), c = Math.cos(p.a), s = Math.sin(p.a); return [p.x - c * half, p.y - s * half, p.x + c * half, p.y + s * half]; };
  function closest(px, py, [x1, y1, x2, y2]) {
    const dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy;
    const t = l2 ? Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / l2)) : 0;
    return [x1 + dx * t, y1 + dy * t];
  }
  // a push at a point: it moves the part and, off-centre, turns it
  function shove(p, cx, cy, jx, jy) {
    const { half, rad } = shape(p), m = Math.max(0.7, Math.min(1.6, Math.sqrt((2 * half + 2 * rad) * rad) / 40)), I = m * ((half * half) / 3 + rad * rad / 2 + 4);
    p.vx += jx / m; p.vy += jy / m;
    p.va += ((cx - p.x) * jy - (cy - p.y) * jx) / I;
  }

  const mouse = { x: 0, y: 0, vx: 0, vy: 0, t: 0, on: false };
  const REACH = 9; // the cursor's own size
  addEventListener("pointermove", (e) => {
    const now = performance.now(), x = e.clientX + scrollX, y = e.clientY + scrollY;
    const dt = Math.max(8, now - mouse.t);
    if (mouse.on && now - mouse.t < 80) { mouse.vx = ((x - mouse.x) / dt) * 16; mouse.vy = ((y - mouse.y) / dt) * 16; } else { mouse.vx = mouse.vy = 0; }
    mouse.x = x; mouse.y = y; mouse.t = now;
    // only the bare mat counts: not over the paper, the tabs or the controls
    mouse.on = e.pointerType !== "touch" && !(e.target.closest && e.target.closest(".pile, .tabs, .i-ctl"));
    if (mouse.on) wake();
  }, { passive: true });
  document.documentElement.addEventListener("pointerleave", () => (mouse.on = false));

  function step(dt) {
    let moving = false;
    // the cursor bumps whatever it runs into
    if (mouse.on) for (const p of parts) {
      const { rad } = shape(p), [cx, cy] = closest(mouse.x, mouse.y, seg(p));
      const dx = cx - mouse.x, dy = cy - mouse.y, d = Math.hypot(dx, dy), reach = rad + REACH;
      if (d >= reach || d === 0) continue;
      const nx = dx / d, ny = dy / d, push = reach - d;
      p.x += nx * push; p.y += ny * push;
      const along = Math.max(0, mouse.vx * nx + mouse.vy * ny);
      shove(p, cx, cy, nx * (along * 0.9 + 0.6) + mouse.vx * 0.15, ny * (along * 0.9 + 0.6) + mouse.vy * 0.15);
    }
    // and they knock into each other: closest points between their segments
    for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) {
      const p = parts[i], q = parts[j];
      const near = reach(p) + reach(q);
      if (Math.abs(p.y - q.y) > near || Math.abs(p.x - q.x) > near) continue;
      const sp = seg(p), sq = seg(q);
      let best = null;
      for (const [x, y, a, s] of [[sp[0], sp[1], q, sq], [sp[2], sp[3], q, sq], [sq[0], sq[1], p, sp], [sq[2], sq[3], p, sp]]) {
        const c = closest(x, y, s), d = Math.hypot(x - c[0], y - c[1]);
        if (!best || d < best.d) best = { d, from: [x, y], to: c, onto: a };
      }
      const mid = closest((sp[0] + sp[2]) / 2, (sp[1] + sp[3]) / 2, sq), dm = Math.hypot((sp[0] + sp[2]) / 2 - mid[0], (sp[1] + sp[3]) / 2 - mid[1]);
      if (dm < best.d) best = { d: dm, from: [(sp[0] + sp[2]) / 2, (sp[1] + sp[3]) / 2], to: mid, onto: q };
      const gap = shape(p).rad + shape(q).rad;
      if (best.d >= gap) continue;
      // normal pointing from q to p
      let nx = best.from[0] - best.to[0], ny = best.from[1] - best.to[1];
      if (best.onto === p) { nx = -nx; ny = -ny; }
      const d = Math.hypot(nx, ny) || 1; nx /= d; ny /= d;
      const over = gap - best.d;
      p.x += nx * over / 2; p.y += ny * over / 2; q.x -= nx * over / 2; q.y -= ny * over / 2;
      const rel = (p.vx - q.vx) * nx + (p.vy - q.vy) * ny;
      if (rel < 0) {
        const J = -rel * 0.6, cx = (best.from[0] + best.to[0]) / 2, cy = (best.from[1] + best.to[1]) / 2;
        shove(p, cx, cy, nx * J, ny * J); shove(q, cx, cy, -nx * J, -ny * J);
      }
    }
    // slide, spin, slow down on the mat, and keep off the paper and the window's edge
    const fr = Math.exp(-dt * 5), fa = Math.exp(-dt * 6);
    for (const p of parts) {
      p.x += p.vx * dt * 60; p.y += p.vy * dt * 60; p.a += p.va * dt * 60;
      p.vx *= fr; p.vy *= fr; p.va *= fa;
      const { half, rad } = shape(p), ext = Math.abs(Math.cos(p.a)) * half + rad;
      const lo = p.side ? lane.right + ext : ext + 2, hi = p.side ? lane.W - ext - 2 : lane.left - ext;
      if (p.x < lo) { p.x = lo; p.vx = Math.abs(p.vx) * 0.4; }
      if (p.x > hi) { p.x = hi; p.vx = -Math.abs(p.vx) * 0.4; }
      if (p.y < 20) { p.y = 20; p.vy = Math.abs(p.vy) * 0.4; }
      if (p.y > docH - 20) { p.y = docH - 20; p.vy = -Math.abs(p.vy) * 0.4; }
      if (Math.abs(p.vx) + Math.abs(p.vy) > 0.02 || Math.abs(p.va) > 0.002) moving = true;
    }
    return moving;
  }

  let raf = 0, last = 0;
  function wake() { if (!raf && !reduce) { last = performance.now(); raf = requestAnimationFrame(tick); } }
  function tick(now) {
    raf = 0;
    const dt = Math.min(0.033, (now - last) / 1000); last = now;
    const moving = step(dt);
    draw();
    if (moving) raf = requestAnimationFrame(tick);
  }

  /* ---------------------------------------------------------------- setup */
  function layout(first) {
    size();
    docH = document.documentElement.scrollHeight;
    const was = lane;
    lane = lanes();
    if (!lane) return;
    if (first) { if (!restore()) scatter(); else topUp(); }
    else if (!parts.length) scatter(); // the window has grown wide enough for some
    else {
      if (was) for (const p of parts) p.x += p.side ? lane.right - was.right : lane.left - was.left; // the paper moved: so do its neighbours
      topUp();
    }
    draw();
  }
  addEventListener("scroll", () => requestAnimationFrame(draw), { passive: true });
  addEventListener("resize", () => layout(false));
  // paper.js lays the sheets out after load; wait for it before scattering
  const start = () => layout(true);
  if (document.readyState === "complete") setTimeout(start, 300); else addEventListener("load", () => setTimeout(start, 300));
  addEventListener("pageshow", (e) => { if (e.persisted) layout(false); });
  // the page gets longer or shorter as paper.js deals out the sheets
  new ResizeObserver(() => {
    if (!lane) return;
    const h = document.documentElement.scrollHeight;
    if (h !== docH) { docH = h; topUp(); draw(); }
  }).observe(document.body);
})();
