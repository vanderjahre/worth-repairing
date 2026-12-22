/* ==========================================================================
   Fig. 1 for "Worth a Shot": the 1858 CO2 pistol, side on, drawn like the
   plate on the index, traced from the maker's side-on photo, muzzle to the
   right: the octagonal barrel with its web underneath, the brass frame and
   the fluted cylinder, the hammer, and the big walnut grip raked well back.
   It hangs on a finger (seen end on) through the trigger guard.

   Move the mouse over it (or tap) and it spins around the finger, three
   quick turns like a gunfighter's, and settles level again. Still when
   motion is reduced.
   ========================================================================== */
(() => {
  const fig = document.currentScript && document.currentScript.closest("figure");
  const canvas = fig && fig.querySelector("canvas");
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext("2d");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const BW = 240, BH = 186;
  let ink = "#1c1b18", accent = "#e8571e", paper = "#ece6d6";

  /* ------------------------------------------------------------ the parts
     Traced from Barra's own side-on photo of the gun, flipped so the muzzle
     points right. The points are in that photo's pixels (the gun about 540
     across); o() puts the finger at the origin and turns them round. SC
     scales them down: as big as it can be and still spin clear of the edges. */
  const FX = 338, FY = 150;           // the finger, in the photo
  const SC = 0.255;
  const PIVOT = { x: 118, y: 93 };
  const o = (px, py) => [FX - px, py - FY];
  const O = (pts) => pts.map(([x, y]) => o(x, y));

  const BARREL = O([[12, 18], [252, 18], [252, 55], [12, 55]]);
  const SIGHT = O([[38, 18], [52, 18], [49, 11], [41, 11]]);
  // the web under the barrel, sweeping down into the frame
  const WEB = O([[95, 55], [252, 55], [256, 112], [215, 100], [165, 82], [120, 66]]);
  const FRAME = O([[250, 14], [366, 14], [390, 21], [403, 38], [405, 64], [399, 88], [500, 99], [509, 108],
    [421, 116], [404, 134], [382, 124], [330, 119], [300, 117], [256, 112]]);
  const CYL = O([[284, 27], [362, 27], [368, 40], [368, 88], [362, 101], [284, 101], [279, 90], [279, 38]]);
  const HAMMER = O([[391, 48], [397, 30], [414, 19], [438, 14], [428, 24], [411, 38], [406, 58]]);
  // the grip: a brass strap round a big walnut panel, raked well back
  const GRIP = O([[410, 112], [500, 104], [513, 116], [532, 172], [551, 232], [557, 263], [549, 272],
    [444, 274], [436, 263], [428, 200], [414, 150], [406, 128]]);
  const PANEL = O([[420, 117], [496, 111], [506, 121], [524, 174], [542, 232], [547, 259], [454, 264],
    [445, 254], [437, 200], [423, 150], [416, 130]]);

  /* -------------------------------------------------------------- drawing */
  function line(pts, w, alpha = 1) {
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.lineWidth = w; ctx.globalAlpha = alpha; ctx.stroke(); ctx.globalAlpha = 1;
  }
  // a closed shape through points; rounded, its corners eased into curves
  function shape(pts, round) {
    ctx.beginPath();
    if (!round) { pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); return; }
    const n = pts.length, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    ctx.moveTo(...mid(pts[n - 1], pts[0]));
    for (let i = 0; i < n; i++) { const q = mid(pts[i], pts[(i + 1) % n]); ctx.quadraticCurveTo(pts[i][0], pts[i][1], q[0], q[1]); }
    ctx.closePath();
  }
  const W = 5.5; // an outline, in photo pixels
  function part(pts, solid, { round = false, w = W, shade = 0 } = {}) {
    shape(pts, round);
    if (solid) {
      ctx.fillStyle = paper; ctx.fill();
      if (shade) { ctx.fillStyle = ink; ctx.globalAlpha = shade; ctx.fill(); ctx.globalAlpha = 1; }
    }
    ctx.lineWidth = w; ctx.stroke();
  }
  // a bent bar, two lines with paper between, like a wire
  function bar(path, width, solid) {
    path(); ctx.lineWidth = width; ctx.stroke();
    if (solid) { ctx.strokeStyle = paper; path(); ctx.lineWidth = width - 2 * W * 0.8; ctx.stroke(); ctx.strokeStyle = ink; }
  }
  const dot = (px, py, r = 4) => { ctx.beginPath(); ctx.arc(...o(px, py), r, 0, Math.PI * 2); ctx.lineWidth = 2.2; ctx.stroke(); };

  // the gun, the finger at the origin. Ghosts (the blur of a fast spin)
  // are outlines only.
  function gun(solid) {
    // the grip, behind the frame
    part(GRIP, solid, { round: true });
    part(PANEL, solid, { round: true, w: 2.6, shade: 0.07 });
    if (solid) {
      ctx.save(); shape(PANEL, true); ctx.clip();
      for (let i = 0; i < 9; i++) { // the walnut's grain, running down the grip
        const x = 405 + i * 17;
        line([o(x, 100), o(x + 10, 170), o(x + 26, 280)], 1.6, 0.35);
      }
      ctx.restore();
      dot(482, 190, 5); line([o(477, 190), o(487, 190)], 1.6);
    }
    // the hammer, its spur checkered
    part(HAMMER, solid, { round: true });
    if (solid) for (let i = 0; i < 3; i++) line([o(414 + i * 7, 22 + i * 3), o(418 + i * 7, 31 + i * 3)], 1.5, 0.6);
    // the trigger guard and the trigger
    bar(() => {
      ctx.beginPath(); ctx.moveTo(...o(323, 117));
      ctx.bezierCurveTo(...o(312, 160), ...o(335, 182), ...o(362, 178));
      ctx.bezierCurveTo(...o(392, 174), ...o(404, 150), ...o(400, 126));
    }, 15, solid);
    bar(() => { ctx.beginPath(); ctx.moveTo(...o(358, 121)); ctx.quadraticCurveTo(...o(374, 140), ...o(364, 162)); }, 12, solid);
    // the barrel, its web, the frame
    part(WEB, solid);
    part(BARREL, solid);
    if (solid) {
      line([o(20, 29), o(248, 29)], 1.6, 0.5); // the octagon's flats
      line([o(20, 44), o(248, 44)], 1.6, 0.5);
      line([o(12, 22), o(12, 51)], 1.6, 0.6);  // the muzzle's crown
    }
    part(SIGHT, solid);
    part(FRAME, solid);
    // the cylinder: fluted, a bolt notch, the recoil shield behind it
    part(CYL, solid, { shade: 0.05 });
    if (solid) {
      for (const [y0, y1] of [[40, 52], [76, 88]]) {
        ctx.beginPath(); const [a, b] = o(296, y0), [c, d] = o(350, y1);
        ctx.roundRect ? ctx.roundRect(Math.min(a, c), Math.min(b, d), Math.abs(c - a), Math.abs(d - b), 6) : ctx.rect(Math.min(a, c), Math.min(b, d), Math.abs(c - a), Math.abs(d - b));
        ctx.lineWidth = 2.2; ctx.stroke();
      }
      line([o(322, 61), o(330, 61)], 3.5, 0.7);
      line([o(372, 32), o(376, 46), o(376, 84), o(372, 96)], 2.2, 0.7);
      dot(266, 40); dot(296, 110); dot(392, 100); dot(484, 104, 3.5);
    }
  }

  // the finger, end on, through the guard
  function finger() {
    const r = 11 * SC * 1.1 + 1.2;
    ctx.beginPath(); ctx.arc(PIVOT.x, PIVOT.y, r, 0, Math.PI * 2);
    ctx.fillStyle = paper; ctx.fill(); ctx.lineWidth = 1.2; ctx.stroke();
    ctx.beginPath(); ctx.arc(PIVOT.x, PIVOT.y, r - 1.2, 0.5, 2.3);
    ctx.lineWidth = 1; ctx.globalAlpha = 0.3; ctx.stroke(); ctx.globalAlpha = 1;
  }

  /* -------------------------------------------------------------- motion */
  const TURNS = 3, SPIN = 1.7, SETTLE = 1.2;
  let since = -1, angle = 0, running = false, visible = true, lastT = 0;
  const trail = [];
  function angleAt(s) {
    if (s < 0) return 0;
    if (s < SPIN) {
      const u = s / SPIN;
      // a quick flick up to speed, then easing down
      const e = u < 0.12 ? 0.5 * (u / 0.12) ** 2 * 0.12 * 2.2 : 0.132 + (1 - 0.132) * (1 - Math.pow(1 - (u - 0.12) / 0.88, 3));
      return e * TURNS * Math.PI * 2;
    }
    const v = s - SPIN; // a little rock as it comes to rest
    return TURNS * Math.PI * 2 + 0.16 * Math.exp(-v * 4) * Math.sin(v * 11);
  }

  function draw() {
    ctx.setTransform(canvas.width / BW, 0, 0, canvas.height / BH, 0, 0);
    ctx.clearRect(0, 0, BW, BH);
    ctx.strokeStyle = ink; ctx.lineJoin = "round"; ctx.lineCap = "round";
    // the blur of a fast spin: faint outlines where it just was, and
    // speed lines round the muzzle's path
    const speed = trail.length > 1 ? Math.abs(trail[trail.length - 1] - trail[0]) : 0;
    if (speed > 0.3) {
      const a = Math.min(1, (speed - 0.3) / 1.2);
      ctx.save(); ctx.translate(PIVOT.x, PIVOT.y); ctx.scale(SC, SC);
      trail.slice(0, -1).forEach((t, i) => {
        ctx.save(); ctx.rotate(t); ctx.globalAlpha = 0.1 * a * (i + 1) / trail.length;
        gun(false); ctx.restore();
      });
      ctx.restore(); ctx.globalAlpha = 1;
      for (const [r, w] of [[91, 1], [85, 0.7]]) {
        ctx.beginPath(); ctx.arc(PIVOT.x, PIVOT.y, r, angle - 0.15 - 1.1 * a - 0.18, angle - 0.18);
        ctx.lineWidth = w; ctx.globalAlpha = 0.45 * a; ctx.stroke(); ctx.globalAlpha = 1;
      }
    }
    ctx.save(); ctx.translate(PIVOT.x, PIVOT.y); ctx.rotate(angle); ctx.scale(SC, SC);
    ctx.strokeStyle = ink;
    gun(true);
    ctx.restore();
    finger();
  }

  function tick(t) {
    const dt = Math.min(0.05, (t - (lastT || t)) / 1000); lastT = t;
    since += dt;
    angle = angleAt(since);
    trail.push(angle); if (trail.length > 5) trail.shift();
    draw();
    if (since < SPIN + SETTLE && visible) requestAnimationFrame(tick);
    else { running = false; lastT = 0; since = -1; angle = 0; trail.length = 0; draw(); }
  }
  function spin() {
    if (reduce || running) return;
    since = 0; running = true; requestAnimationFrame(tick);
  }
  fig.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") spin(); });
  fig.addEventListener("pointerdown", spin);

  new ResizeObserver(([e]) => {
    const d = e.devicePixelContentBoxSize && e.devicePixelContentBoxSize[0];
    if (d) { canvas.width = d.inlineSize; canvas.height = d.blockSize; }
    else { const r = canvas.getBoundingClientRect(); canvas.width = Math.round(r.width * devicePixelRatio); canvas.height = Math.round(r.height * devicePixelRatio); }
    const cs = getComputedStyle(canvas);
    ink = cs.getPropertyValue("--ink").trim() || ink;
    accent = cs.getPropertyValue("--accent").trim() || accent;
    paper = cs.getPropertyValue("--paper").trim() || paper;
    draw();
  }).observe(canvas);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(fig);
})();
