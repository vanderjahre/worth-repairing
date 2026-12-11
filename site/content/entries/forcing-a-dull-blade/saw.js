/* ==========================================================================
   Fig. 1 for "Forcing a Dull Blade": the $10 miter saw, side on, drawn like
   the plate on the index. The saw is seen from its left end: the blade in
   true shape, the 2x4 lying flat against the fence and coming straight out
   of the page at you, so only its end shows. The handle is the saw's own:
   a black D with a red trigger, on the plywood spacer that mended it.

   It idles, the blade turning slowly. Move the mouse over it (or tap) and it
   runs up, comes down through the board, the cut-off end drops out of the
   frame, and the head rises, ready for the next cut. Pauses off
   screen; a still drawing when motion is reduced.
   ========================================================================== */
(() => {
  const fig = document.currentScript && document.currentScript.closest("figure");
  const canvas = fig && fig.querySelector("canvas");
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext("2d");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // the drawing lives in a 240 x 186 box, scaled to the canvas
  const BW = 240, BH = 186;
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
     1 inch is 9 units: a 10" blade, a 2x4 (1.5 x 3.5) lying flat. */
  const TABLE = 156;                        // the saw's table top
  const BENCH = TABLE + 22;                 // the bench it sits on
  const R = 45;                             // the blade
  const FENCE = 150;                        // the fence's face
  const BOARD = { x0: FENCE - 31.5, x1: FENCE, y0: TABLE - 13.5, y1: TABLE };
  const P = { x: 203, y: TABLE - 54 };      // the pivot at the back
  const C = { x: 133, y: TABLE + 4 - R };   // the blade's centre, all the way down
  const UP = 0.38;                          // how far the head lifts (radians)
  const TEETH = 40;

  /* -------------------------------------------------------------- drawing */
  function path(p, close) {
    ctx.beginPath();
    p.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    if (close) ctx.closePath();
  }
  function line(p, width, alpha = 1) {
    path(p); ctx.lineWidth = width; ctx.globalAlpha = alpha; ctx.stroke(); ctx.globalAlpha = 1;
  }
  function shape(p, width = 1.3) {
    path(p, true);
    ctx.fillStyle = paper; ctx.fill();
    ctx.lineWidth = width; ctx.stroke();
  }

  // the board, end on: it runs straight out of the page at you, so all you
  // see is its end, with the growth rings on it
  function board() {
    const { x0, x1, y0, y1 } = BOARD;
    shape([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
    ctx.save();
    ctx.beginPath(); ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.clip();
    for (const r of [5, 10, 15, 20, 25]) {
      ctx.beginPath(); ctx.arc(x0 + 21, y1 + 9, r, Math.PI * 1.05, Math.PI * 1.95);
      ctx.lineWidth = 0.5; ctx.globalAlpha = 0.35; ctx.stroke(); ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  // the blade, turned by spin; blur is 0 (still) to 1 (flat out)
  function blade(spin, blur) {
    ctx.save();
    ctx.translate(C.x, C.y);
    ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2);
    ctx.fillStyle = paper; ctx.fill();
    ctx.globalAlpha = 0.05; ctx.fillStyle = ink; ctx.fill(); ctx.globalAlpha = 1;
    ctx.rotate(spin);
    // teeth, raked the way the blade turns
    ctx.beginPath();
    for (let i = 0; i < TEETH; i++) {
      const a = (i / TEETH) * Math.PI * 2, b = a + (Math.PI * 2) / TEETH;
      const tip = a + 0.045;
      ctx.lineTo(Math.cos(a) * (R - 1.5), Math.sin(a) * (R - 1.5));
      ctx.lineTo(Math.cos(tip) * (R + 2.2), Math.sin(tip) * (R + 2.2));
      ctx.lineTo(Math.cos(b) * (R - 1.5), Math.sin(b) * (R - 1.5));
    }
    ctx.closePath();
    ctx.lineWidth = 0.9; ctx.globalAlpha = 1 - blur * 0.8; ctx.stroke();
    // expansion slots
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      line([[Math.cos(a) * (R - 6), Math.sin(a) * (R - 6)], [Math.cos(a + 0.12) * (R - 16), Math.sin(a + 0.12) * (R - 16)]], 1, 1 - blur * 0.7);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    if (blur > 0.02) { // the blur of the teeth, flat out
      ctx.beginPath(); ctx.arc(C.x, C.y, R, 0, Math.PI * 2);
      ctx.lineWidth = 3.2; ctx.globalAlpha = blur * 0.35; ctx.stroke();
      ctx.beginPath(); ctx.arc(C.x, C.y, R - 11, 0, Math.PI * 2);
      ctx.lineWidth = 0.6; ctx.globalAlpha = blur * 0.4; ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  // the head: guard, arm, motor and handle, drawn all the way down and
  // turned up about the pivot by lift
  function head(lift, spin, blur) {
    ctx.save();
    ctx.translate(P.x, P.y); ctx.rotate(lift); ctx.translate(-P.x, -P.y);
    // the arm back to the pivot, and the motor's can behind the guard
    const g = [C.x + 50 * Math.cos(-0.45), C.y + 50 * Math.sin(-0.45)];
    shape([[g[0] - 4, g[1] - 7], [P.x - 2, P.y - 7], [P.x + 4, P.y + 3], [g[0] + 2, g[1] + 8]]);
    shape([[C.x + 14, C.y - 50], [C.x + 40, C.y - 46], [C.x + 46, C.y - 30], [C.x + 30, C.y - 22]]);
    for (let i = 0; i < 4; i++) line([[C.x + 22 + i * 5, C.y - 46 + i * 0.6], [C.x + 18 + i * 5, C.y - 30 + i * 2]], 0.5, 0.45);
    blade(spin, blur);
    // the upper guard over the top of the blade
    ctx.beginPath(); ctx.arc(C.x, C.y, 51, Math.PI - 0.12, Math.PI * 2 + 0.12); ctx.closePath();
    ctx.fillStyle = paper; ctx.fill(); ctx.lineWidth = 1.4; ctx.stroke();
    ctx.beginPath(); ctx.arc(C.x, C.y, 46, Math.PI + 0.25, Math.PI * 2 - 0.25);
    ctx.lineWidth = 0.6; ctx.globalAlpha = 0.4; ctx.stroke(); ctx.globalAlpha = 1;
    // the arbor nut, through a hole in the guard: it turns with the blade
    ctx.beginPath(); ctx.arc(C.x, C.y, 8, 0, Math.PI * 2); ctx.fillStyle = paper; ctx.fill(); ctx.lineWidth = 1; ctx.stroke();
    const hex = Array.from({ length: 6 }, (_, i) => [C.x + 4.6 * Math.cos(spin + (i * Math.PI) / 3), C.y + 4.6 * Math.sin(spin + (i * Math.PI) / 3)]);
    path(hex, true); ctx.fillStyle = ink; ctx.fill();
    // the handle: a black plastic D over the top of the guard, the grip
    // across the top with the red trigger under it, the back of it a broad
    // panel (the label) running down into the housing. Under the back, the
    // plywood spacer that now carries it, its plies showing.
    const at = (r, a) => [C.x + r * Math.cos(a), C.y + r * Math.sin(a)];
    const A0 = -1.9, A1 = -1.22, A2 = -0.62; // front leg, spacer starts, back
    ctx.beginPath(); // the spacer, between the guard (r 51) and the handle (r 56)
    ctx.arc(C.x, C.y, 56, A1, A2); ctx.arc(C.x, C.y, 51, A2, A1, true); ctx.closePath();
    ctx.fillStyle = paper; ctx.fill(); ctx.lineWidth = 0.9; ctx.stroke();
    for (const r of [52.7, 54.3]) { ctx.beginPath(); ctx.arc(C.x, C.y, r, A1 + 0.03, A2 - 0.03); ctx.lineWidth = 0.45; ctx.globalAlpha = 0.6; ctx.stroke(); ctx.globalAlpha = 1; }
    ctx.beginPath();
    ctx.moveTo(...at(51, A0));                       // the front leg, off the guard
    ctx.lineTo(C.x - 26, C.y - 70);
    ctx.quadraticCurveTo(C.x - 28, C.y - 82, C.x - 15, C.y - 83);
    ctx.lineTo(C.x + 22, C.y - 79);                  // the grip, along the top
    ctx.quadraticCurveTo(C.x + 34, C.y - 78, C.x + 38, C.y - 68);
    ctx.lineTo(...at(57, A2 - 0.1));                 // the back panel, down to the housing
    ctx.lineTo(...at(56, A2));
    ctx.arc(C.x, C.y, 56, A2, A1, true);             // over the spacer
    ctx.arc(C.x, C.y, 51, A1, A0, true);             // and along the guard
    ctx.closePath();
    // the hole for your fingers
    ctx.moveTo(C.x - 16, C.y - 63);
    ctx.quadraticCurveTo(C.x - 17, C.y - 73, C.x - 9, C.y - 73);
    ctx.lineTo(C.x + 14, C.y - 71);
    ctx.quadraticCurveTo(C.x + 21, C.y - 70, C.x + 20, C.y - 63);
    ctx.quadraticCurveTo(C.x + 18, C.y - 59, C.x + 12, C.y - 59);
    ctx.lineTo(C.x - 11, C.y - 59);
    ctx.quadraticCurveTo(C.x - 16, C.y - 59, C.x - 16, C.y - 63);
    ctx.closePath();
    ctx.fillStyle = ink; ctx.fill("evenodd");
    // the label on the back panel
    ctx.save(); ctx.translate(C.x + 29, C.y - 62); ctx.rotate(0.95);
    ctx.strokeStyle = paper; ctx.lineWidth = 0.6; ctx.globalAlpha = 0.8;
    ctx.strokeRect(-6, -4, 12, 8);
    for (const y of [-1.8, 0, 1.8]) { ctx.beginPath(); ctx.moveTo(-4.5, y); ctx.lineTo(4.5, y); ctx.stroke(); }
    ctx.restore();
    // the trigger, red, hanging down into the hole
    path([[C.x - 7, C.y - 72], [C.x - 6, C.y - 64], [C.x - 1, C.y - 63.5], [C.x + 3, C.y - 71.5]], true);
    ctx.fillStyle = accent; ctx.fill();
    ctx.restore();
  }

  function base() {
    // the bench, hatched below like a section
    line([[4, BENCH], [BW - 4, BENCH]], 1.3);
    for (let x = 6; x < BW - 8; x += 7) line([[x, BENCH], [x + 6, BENCH + 6]], 0.6, 0.35);
    // feet, base and turntable
    shape([[52, BENCH], [52, TABLE + 12], [66, TABLE + 12], [66, BENCH]]);
    shape([[190, BENCH], [190, TABLE + 12], [204, TABLE + 12], [204, BENCH]]);
    shape([[40, TABLE + 12], [40, TABLE + 3], [46, TABLE], [214, TABLE], [218, TABLE + 4], [218, TABLE + 12]]);
    line([[46, TABLE + 6], [214, TABLE + 6]], 0.5, 0.35);
    // the lock knob out front
    ctx.beginPath(); ctx.arc(34, TABLE + 7, 4.5, 0, Math.PI * 2); ctx.fillStyle = ink; ctx.fill();
    line([[38, TABLE + 7], [42, TABLE + 7]], 2.4);
  }
  function rear() {
    // the fence, and the post the head pivots on
    shape([[FENCE, TABLE], [FENCE, TABLE - 26], [FENCE + 6, TABLE - 26], [FENCE + 6, TABLE]]);
    shape([[P.x - 8, TABLE], [P.x - 8, P.y + 4], [P.x - 4, P.y - 6], [P.x + 6, P.y - 6], [P.x + 10, P.y + 4], [P.x + 10, TABLE]]);
    line([[P.x - 8, TABLE - 14], [P.x - 22, TABLE]], 1);
  }

  /* -------------------------------------------------------------- motion
     One cut, in seconds from the moment it's asked for. */
  const T = { spin: 0.45, down: 1.75, hold: 2.0, up: 2.75, done: 3.1 };
  const ease = (t) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t));
  let cut = -1;                 // seconds into a cut, or -1 when idle
  let spin = 0, omega = 1.4;    // the blade (radians, radians a second)
  let lift = UP;                // the head
  let off = null;               // the falling offcut
  const dust = [];

  function step(dt) {
    let target = 1.4;
    if (cut >= 0) {
      cut += dt;
      const t = cut;
      target = t < T.up ? 34 : 1.4;
      // down slowly through the wood, up briskly
      if (t < T.spin) lift = UP;
      else if (t < T.down) lift = UP * (1 - ease((t - T.spin) / (T.down - T.spin)));
      else if (t < T.hold) lift = 0;
      else lift = UP * ease((t - T.hold) / (T.up - T.hold));
      if (t >= T.down && !off) off = { x: 0, y: 0, vx: -10, vy: 0, a: 0, va: -1.5 };
      if (t >= T.done) { cut = -1; off = null; } // the board's pushed on for the next cut
    }
    // the motor takes a moment to wind up and longer to run down
    omega += (target - omega) * Math.min(1, dt * (target > omega ? 4 : 1.2));
    spin -= omega * dt; // front teeth come down toward the board
    if (off) {
      off.vy += 900 * dt;
      off.x += off.vx * dt; off.y += off.vy * dt; off.a += off.va * dt;
    }
    // sawdust off the back of the blade while it's in the wood
    const bottom = bladeBottom();
    if (bottom > BOARD.y0 && cut < T.down + 0.05 && cut >= 0) {
      for (let i = 0; i < 2; i++) {
        const y = Math.max(BOARD.y0, bottom - 4);
        const x = C.x + Math.sqrt(Math.max(0, R * R - (y - centre().y) ** 2)) - (C.x - centre().x);
        dust.push({ x, y, vx: 40 + Math.random() * 90, vy: -60 - Math.random() * 110, life: 0.5 + Math.random() * 0.4, c: Math.random() < 0.3 });
      }
    }
    for (let i = dust.length - 1; i >= 0; i--) {
      const d = dust[i];
      d.vy += 380 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.life -= dt;
      if (d.life <= 0 || d.y > TABLE) dust.splice(i, 1);
    }
  }
  // where the blade's centre is, with the head lifted
  function centre() {
    const dx = C.x - P.x, dy = C.y - P.y, c = Math.cos(lift), s = Math.sin(lift);
    return { x: P.x + dx * c - dy * s, y: P.y + dx * s + dy * c };
  }
  const bladeBottom = () => centre().y + R;

  function draw() {
    if (!W) return;
    ctx.setTransform(canvas.width / W * k, 0, 0, canvas.height / H * k, 0, 0);
    ctx.clearRect(0, 0, BW, BH);
    ctx.strokeStyle = ink; ctx.fillStyle = ink; ctx.lineCap = "round"; ctx.lineJoin = "round";
    const blur = Math.min(1, Math.max(0, (omega - 4) / 20));

    base();
    rear();
    // once the end's cut off, what's left of the board shows behind the blade
    if (off) board();
    head(lift, spin, blur);
    // the pivot bolt
    ctx.beginPath(); ctx.arc(P.x, P.y, 4, 0, Math.PI * 2); ctx.fillStyle = paper; ctx.fill(); ctx.lineWidth = 1.2; ctx.stroke();
    ctx.beginPath(); ctx.arc(P.x, P.y, 1.4, 0, Math.PI * 2); ctx.fillStyle = ink; ctx.fill();
    // the end of the board, in front of the blade (until it's cut off)
    if (!off) board();
    for (const d of dust) {
      ctx.globalAlpha = Math.min(1, d.life * 2) * 0.7;
      ctx.fillStyle = d.c ? accent : ink;
      ctx.fillRect(d.x - 0.7, d.y - 0.7, 1.4, 1.4);
    }
    ctx.globalAlpha = 1; ctx.fillStyle = ink;
    // the offcut, on its way out of the frame
    if (off && off.y < BH + 60) {
      const cx = (BOARD.x0 + BOARD.x1) / 2, cy = (BOARD.y0 + BOARD.y1) / 2;
      ctx.save();
      ctx.translate(cx + off.x, cy + off.y); ctx.rotate(off.a); ctx.translate(-cx, -cy);
      board();
      ctx.restore();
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
  const start = () => { if (!reduce && cut < 0) { cut = 0; go(); } };
  canvas.addEventListener("pointerenter", start);
  canvas.addEventListener("pointermove", start);
  canvas.addEventListener("pointerdown", start);

  // real device pixels, sheet zoom and screen density included
  new ResizeObserver(([e]) => {
    const d = e.devicePixelContentBoxSize && e.devicePixelContentBoxSize[0];
    if (d) size(d.inlineSize, d.blockSize);
    else { const r = canvas.getBoundingClientRect(); size(r.width * devicePixelRatio, r.height * devicePixelRatio); }
  }).observe(canvas);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) go(); }).observe(canvas);
})();
