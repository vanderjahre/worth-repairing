/* ==========================================================================
   WORTH REPAIRING — orbit.js
   Fig. 1 on the index: a wireframe globe on a tilted axis (cracked, and taped
   up with yellow tape: it was worth repairing), and a double-ended
   wrench and three hex bolts on an inclined orbit around it (drawn as
   solids, only their visible edges inked), like a plate in a manual.
   The mouse tilts the view (anywhere on the page); hovering over the figure
   hurries the orbit along, and a click gives it a push. Pauses when it's off
   screen; a still drawing when motion is reduced.
   ========================================================================== */
(() => {
  const fig = document.querySelector(".i-orbit");
  const canvas = fig && fig.querySelector("canvas");
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext("2d");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  let W = 0, H = 0, ink = "#1c1b18", paper = "#ece6d6", accent = "#e8571e";
  function size(pxW, pxH) {
    canvas.width = Math.max(1, Math.round(pxW));
    canvas.height = Math.max(1, Math.round(pxH));
    W = canvas.clientWidth; H = canvas.clientHeight;
    ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    const cs = getComputedStyle(canvas);
    ink = cs.getPropertyValue("--ink").trim() || ink;
    paper = cs.getPropertyValue("--paper").trim() || paper;
    accent = cs.getPropertyValue("--accent").trim() || accent;
    if (reduce) draw(0);
  }
  // real device pixels, sheet zoom and screen density included
  new ResizeObserver(([e]) => {
    const d = e.devicePixelContentBoxSize && e.devicePixelContentBoxSize[0];
    if (d) size(d.inlineSize, d.blockSize);
    else { const r = canvas.getBoundingClientRect(); size(r.width * devicePixelRatio, r.height * devicePixelRatio); }
  }).observe(canvas);

  /* ------------------------------------------------------------- 3D bits */
  const rotY = ([x, y, z], a) => [x * Math.cos(a) + z * Math.sin(a), y, -x * Math.sin(a) + z * Math.cos(a)];
  const rotX = ([x, y, z], a) => [x, y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)];
  const rotZ = ([x, y, z], a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), z];

  // the view: turned by yaw, tipped by pitch; +z comes toward the reader
  let yaw = 0.5, pitch = 0.32, tYaw = yaw, tPitch = pitch;
  const view = (p) => rotX(rotY(p, yaw), pitch);
  function project(p, R) {
    const f = R * 7, s = f / (f - p[2]);
    return [W / 2 + p[0] * s, H / 2 - p[1] * s, p[2]];
  }

  // a polyline in 3D, drawn in two passes: the far side faint, the near side firm
  function strokeSplit(pts, near, style) {
    ctx.beginPath();
    let pen = false;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      if ((a[2] + b[2] > 0) === near) {
        if (!pen) { ctx.moveTo(a[0], a[1]); pen = true; }
        ctx.lineTo(b[0], b[1]);
      } else pen = false;
    }
    Object.assign(ctx, style);
    ctx.stroke();
  }

  /* ------------------------------------------------- the crack and the tape
     Both live on the globe's surface, in its own frame (unit sphere), so they
     turn with it and go round the back. Worked out once; the same every visit. */
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const onSphere = (lat, lon) => { const p = lat * Math.PI / 180, l = lon * Math.PI / 180; return [Math.cos(p) * Math.cos(l), Math.sin(p), Math.cos(p) * Math.sin(l)]; };
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  // a jagged line between two points: along the great circle, kicked sideways
  function jagged(from, to, n, kick) {
    const side = unit(cross(from, to)), pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, k = i === 0 || i === n ? 0 : (rnd() - 0.5) * 2 * kick * Math.sin(Math.PI * t) ** 0.4;
      const lerp = from.map((x, j) => x * (1 - t) + to[j] * t);
      pts.push(unit(add(lerp, side, k)));
    }
    return pts;
  }
  const CRACK = [jagged(onSphere(50, 108), onSphere(-36, 146), 26, 0.06)];
  CRACK.push(jagged(CRACK[0][9], onSphere(30, 152), 7, 0.04));   // two short branches
  CRACK.push(jagged(CRACK[0][17], onSphere(-18, 114), 5, 0.035));

  // tape: a strip laid across the crack, torn at both ends. Built as a grid of
  // small patches so the part round the back can be left out.
  function tapeStrip(centre, along, angle, len, wid) {
    const n = unit(centre);
    const a0 = unit(add(along, n, -(along[0] * n[0] + along[1] * n[1] + along[2] * n[2])));
    const b0 = cross(n, a0);
    const ca = Math.cos(angle), sa = Math.sin(angle);
    const u = add(a0.map((x) => x * ca), b0, sa), v = add(a0.map((x) => x * -sa), b0, ca);
    const at = (s, t) => unit(add(add(n, u, s), v, t));
    const N = 14, rows = [];
    const tear = [0, 1, 2].map(() => (rnd() - 0.5) * 0.1), tear2 = [0, 1, 2].map(() => (rnd() - 0.5) * 0.1);
    for (let i = 0; i <= N; i++) {
      const s = -len + (2 * len * i) / N;
      // the ends are torn: a small zigzag instead of a straight cut
      const end = i === 0 ? tear : i === N ? tear2 : null;
      rows.push([-1, 0, 1].map((k, j) => at(s + (end ? end[j] : 0), k * wid)));
    }
    return rows;
  }
  const mid = CRACK[0][13], dir = add(CRACK[0][15], CRACK[0][11], -1);
  const TAPE = [
    tapeStrip(mid, dir, Math.PI / 2 + 0.12, 0.42, 0.1),
    tapeStrip(CRACK[0][5], add(CRACK[0][7], CRACK[0][3], -1), Math.PI / 2 - 0.2, 0.3, 0.09),
  ];

  /* ------------------------------------------------------------ the wrench
     The body in orbit: a double-ended open wrench, a bigger jaw at one end
     and a smaller one at the other. Its outline is drawn flat (x along the
     handle, y across), then given thickness: one outline on each face and
     edges joining them at the corners. Points flagged true get those edges. */
  const JAW = 0.28; // the big jaw's opening, in wrench units (the wrench is ~2 long)
  const WRENCH = (() => {
    const hw = 0.095; // half the handle's width
    function head(cx, r, half, dir) {
      const a1 = Math.asin(hw / r), a2 = Math.asin(half / r), out = [];
      const P = (x, y, corner) => out.push([cx + dir * x, y, corner]);
      // round the back of the head, from where it meets the handle to the jaw
      for (let i = 0; i <= 10; i++) { const a = Math.PI - a1 - ((Math.PI - a1 - a2) * i) / 10; P(r * Math.cos(a), r * Math.sin(a), i === 0 || i === 10); }
      // into the jaw and round its rounded throat
      const sx = r * 0.1;
      for (let i = 0; i <= 8; i++) { const f = Math.PI / 2 + (Math.PI * i) / 8; P(sx + half * Math.cos(f), half * Math.sin(f), i === 0 || i === 8); }
      // and back out round the other side
      for (let i = 0; i <= 10; i++) { const a = -a2 - ((Math.PI - a1 - a2) * i) / 10; P(r * Math.cos(a), r * Math.sin(a), i === 0 || i === 10); }
      return out;
    }
    // the big jaw (JAW wide) fits the bolts below; the small end is the next size down
    return [...head(0.76, 0.3, JAW / 2, 1), ...head(-0.8, 0.24, 0.11, -1).reverse()];
  })();

  // A hex bolt, as lines: the hexagonal head (top, bottom, the six edges
  // between), then the shank (a ring where it leaves the head, two thread
  // rings, the tip) with four lines down its sides. Head radius 1, along -y.
  const BOLT = (() => {
    const lines = [], ring = (r, y, n) => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI * 2 + Math.PI / 6; return [r * Math.cos(a), y, r * Math.sin(a)]; });
    const HEAD = 0.6, SH = 0.48, LEN = 3.4;
    lines.push(ring(1, 0, 6), ring(1, -HEAD, 6));
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + Math.PI / 6; lines.push([[Math.cos(a), 0, Math.sin(a)], [Math.cos(a), -HEAD, Math.sin(a)]]); }
    for (const y of [-HEAD, -HEAD - 1.5, -LEN]) lines.push(ring(SH, y, 16));
    for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2; lines.push([[SH * Math.cos(a), -HEAD, SH * Math.sin(a)], [SH * Math.cos(a), -LEN, SH * Math.sin(a)]]); }
    // centred on its middle, so it tumbles about that
    return lines.map((ln) => ln.map(([x, y, z]) => [x, y + LEN / 2, z]));
  })();
  // where the bolts ride, relative to the wrench, and how fast each one tumbles
  const BOLTS = [
    { at: -0.62, spinA: 2.3, spinB: 1.3, phase: 0.4 },
    { at: -1.02, spinA: -1.7, spinB: 2.1, phase: 2.1 },
    { at: 0.78, spinA: 1.9, spinB: -1.5, phase: 4.0 },
  ];

  /* ------------------------------------------- solids: only the edges you see
     The wrench and bolts can be drawn as solid objects instead of see-through
     wireframes: each face is filled with paper (shaded a touch by which way it
     faces), faces turned away are skipped, and the rest are painted far to
     near, so an edge is only inked where you could actually see it. Curved
     surfaces are cut into strips; the lines between strips are "soft" and
     only inked where the surface turns away from you, which is its outline.
     SOLID = false goes back to the wireframes. */
  const SOLID = true;
  const LIGHT = unit([-0.45, 0.6, 0.65]);
  // a flat outline (u, v, and a corner flag) given thickness from w0 to w1
  function extrude(outline, w0, w1, mapP, mapN, caps = [true, true]) {
    const n = outline.length, P = (q, w) => mapP([q[0], q[1], w]), faces = [];
    let area = 0;
    for (let i = 0; i < n; i++) { const a = outline[i], b = outline[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
    const sg = area > 0 ? 1 : -1;
    for (let i = 0; i < n; i++) {
      const a = outline[i], b = outline[(i + 1) % n], du = b[0] - a[0], dv = b[1] - a[1], l = Math.hypot(du, dv) || 1;
      faces.push({ p: [P(a, w1), P(b, w1), P(b, w0), P(a, w0)], n: mapN([(sg * dv) / l, (-sg * du) / l, 0]), hard: [true, !!b[2], true, !!a[2]], marks: [] });
    }
    if (caps[1]) faces.push({ p: outline.map((q) => P(q, w1)), n: mapN([0, 0, 1]), hard: outline.map(() => true), marks: [] });
    if (caps[0]) faces.push({ p: outline.map((q) => P(q, w0)), n: mapN([0, 0, -1]), hard: outline.map(() => true), marks: [] });
    return faces;
  }
  // which face is on the other side of each edge
  function mesh(faces) {
    const key = (a, b) => [a, b].map((p) => p.map((c) => c.toFixed(4)).join(",")).sort().join("|");
    const owners = new Map(), edgeKey = (fc, e) => key(fc.p[e], fc.p[(e + 1) % fc.p.length]);
    faces.forEach((fc, i) => fc.p.forEach((_, e) => { const k = edgeKey(fc, e); if (!owners.has(k)) owners.set(k, []); owners.get(k).push(i); }));
    faces.forEach((fc, i) => (fc.nb = fc.p.map((_, e) => { const j = owners.get(edgeKey(fc, e)).find((o) => o !== i); return j === undefined ? -1 : j; })));
    return faces;
  }
  const WRENCH_SOLID = mesh(extrude(WRENCH, -0.045, 0.045, (p) => p, (n) => n));
  const BOLT_SOLID = (() => {
    const HEAD = 0.6, SH = 0.48, LEN = 3.4, mid = LEN / 2;
    const mapP = ([u, v, w]) => [u, w + mid, v], mapN = ([u, v, w]) => [u, w, v];
    const hex = Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * Math.PI * 2 + Math.PI / 6; return [Math.cos(a), Math.sin(a), true]; });
    const round = Array.from({ length: 18 }, (_, i) => { const a = (i / 18) * Math.PI * 2; return [SH * Math.cos(a), SH * Math.sin(a), false]; });
    const shank = extrude(round, -LEN, -HEAD, mapP, mapN, [true, false]);
    // two thread lines round the shank, drawn on whichever strips face you
    shank.slice(0, round.length).forEach((fc, i) => {
      const a = round[i], b = round[(i + 1) % round.length];
      fc.marks = [-HEAD - 1.2, -HEAD - 1.9].map((w) => [mapP([a[0], a[1], w]), mapP([b[0], b[1], w])]);
    });
    return mesh([...extrude(hex, -HEAD, 0, mapP, mapN), ...shank]);
  })();

  /* ---------------------------------------------------------------- draw */
  const TILT = 0.41, INCL = 0.5, NODE = -0.35;
  let spin = 0, theta = 0.6;

  function draw() {
    if (!W) return;
    ctx.clearRect(0, 0, W, H);
    const R = Math.min(W, H) * 0.24;
    const A = R * 1.78; // orbit radius (a touch in, so the bigger wrench stays on the plate)

    // the globe's lines, in its own frame (axis tilted, turning)
    const globe = (p) => view(rotZ(rotY(p, spin), TILT));
    const lines = [];
    for (const lat of [-60, -30, 0, 30, 60]) {
      const ph = lat * Math.PI / 180, pts = [];
      for (let i = 0; i <= 72; i++) { const l = i / 72 * Math.PI * 2; pts.push([R * Math.cos(ph) * Math.cos(l), R * Math.sin(ph), R * Math.cos(ph) * Math.sin(l)]); }
      lines.push({ pts, eq: lat === 0 });
    }
    for (let m = 0; m < 6; m++) {
      const l = m / 6 * Math.PI, pts = [];
      for (let i = 0; i <= 72; i++) { const ph = i / 72 * Math.PI * 2; pts.push([R * Math.cos(ph) * Math.cos(l), R * Math.sin(ph), R * Math.cos(ph) * Math.sin(l)]); }
      lines.push({ pts });
    }
    const globeLines = lines.map((ln) => ({ ...ln, pts: ln.pts.map((p) => project(globe(p), R)) }));

    // the orbit, inclined and turned
    const inOrbit = (p) => view(rotY(rotX(p, INCL), NODE));
    const ring = [];
    for (let i = 0; i <= 120; i++) { const a = i / 120 * Math.PI * 2; ring.push(project(inOrbit([A * Math.cos(a), 0, A * Math.sin(a)]), R)); }

    // a solid, painted far to near: toView places a point, orient turns a normal
    const cam = [0, 0, R * 7];
    function drawSolid(faces, toView, orient, colour, width) {
      const seen = faces.map((fc) => {
        const pv = fc.p.map(toView), n = orient(fc.n);
        const c = pv.reduce((m, p) => add(m, p, 1 / pv.length), [0, 0, 0]);
        return { pv, c, n, vis: n[0] * (cam[0] - c[0]) + n[1] * (cam[1] - c[1]) + n[2] * (cam[2] - c[2]) > 0 };
      });
      const order = seen.map((_, i) => i).filter((i) => seen[i].vis).sort((a, b) => seen[a].c[2] - seen[b].c[2]);
      for (const i of order) {
        const fc = faces[i], sc = seen[i].pv.map((p) => project(p, R));
        ctx.beginPath(); ctx.moveTo(sc[0][0], sc[0][1]); for (const p of sc.slice(1)) ctx.lineTo(p[0], p[1]); ctx.closePath();
        Object.assign(ctx, { fillStyle: paper, globalAlpha: 1 }); ctx.fill();
        const lit = Math.max(0, seen[i].n[0] * LIGHT[0] + seen[i].n[1] * LIGHT[1] + seen[i].n[2] * LIGHT[2]);
        Object.assign(ctx, { fillStyle: colour, globalAlpha: 0.05 + 0.3 * (1 - lit) }); ctx.fill();
        ctx.beginPath();
        sc.forEach((p, e) => {
          const nb = fc.nb[e];
          if (fc.hard[e] || nb < 0 || !seen[nb].vis) { const q = sc[(e + 1) % sc.length]; ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); }
        });
        for (const [m0, m1] of fc.marks) { const a = project(toView(m0), R), b = project(toView(m1), R); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); }
        Object.assign(ctx, { strokeStyle: colour, globalAlpha: 0.9, lineWidth: width });
        ctx.stroke();
      }
    }

    // the body: the wrench, turning as it goes
    const c3 = inOrbit([A * Math.cos(theta), 0, A * Math.sin(theta)]);
    const k = R * 0.46, T = 0.045;
    // it turns flat in its own plane, rocking a little, so its face stays readable
    const wOrient = (v) => view(rotY(rotX(rotX(rotY(rotZ(v, theta * 1.6), Math.sin(theta * 0.8) * 0.6), -0.8), INCL), NODE));
    const wView = (p) => add(wOrient(p.map((c) => c * k)), c3);
    const place = ([x, y], z) => project(wView([x, y, z]), R);
    const faces = [T, -T].map((z) => WRENCH.map((q) => place(q, z)));

    // the bolts, smaller, tumbling end over end in the same orbit
    // sized so the head's flats (√3 × its radius) just fit the wrench's big jaw
    const kb = (k * JAW) / Math.sqrt(3) * 0.96;
    const bolts = BOLTS.map((b) => {
      const a = theta + b.at, centre = inOrbit([A * Math.cos(a), 0, A * Math.sin(a)]);
      const bOrient = (v) => view(rotY(rotX(rotX(rotY(v, a * b.spinA + b.phase), a * b.spinB + b.phase), INCL), NODE));
      const bView = (p) => add(bOrient(p.map((c) => c * kb)), centre);
      if (SOLID) return { z: centre[2], draw: () => drawSolid(BOLT_SOLID, bView, bOrient, ink, 0.8) };
      const lines = BOLT.map((ln) => ln.map((p) => project(bView(p), R)));
      return { z: centre[2], draw: () => {
        ctx.beginPath();
        for (const ln of lines) { ctx.moveTo(ln[0][0], ln[0][1]); for (const p of ln.slice(1)) ctx.lineTo(p[0], p[1]); }
        Object.assign(ctx, { strokeStyle: ink, globalAlpha: 0.72, lineWidth: 0.8 });
        ctx.stroke();
      } };
    });

    const faint = { strokeStyle: ink, globalAlpha: 0.22, lineWidth: 0.8 };
    const firm = { strokeStyle: ink, globalAlpha: 0.78, lineWidth: 1 };
    ctx.lineCap = "round"; ctx.lineJoin = "round";

    // far side first: the back of the orbit, the body if it's round the back
    ctx.setLineDash([2, 4]);
    strokeSplit(ring, false, { ...faint, globalAlpha: 0.35 });
    ctx.setLineDash([]);
    const drawWrench = () => {
      if (SOLID) return drawSolid(WRENCH_SOLID, wView, wOrient, accent, 1.1);
      ctx.beginPath();
      for (const face of faces) {
        ctx.moveTo(face[0][0], face[0][1]);
        for (const p of face.slice(1)) ctx.lineTo(p[0], p[1]);
        ctx.closePath();
      }
      WRENCH.forEach((q, i) => {
        if (!q[2]) return;
        ctx.moveTo(faces[0][i][0], faces[0][i][1]); ctx.lineTo(faces[1][i][0], faces[1][i][1]);
      });
      Object.assign(ctx, { strokeStyle: accent, globalAlpha: 0.95, lineWidth: 1.2 });
      ctx.stroke();
    };
    // everything in orbit, nearest last, so they cover each other properly
    const bodies = [{ z: c3[2], draw: drawWrench }, ...bolts].sort((p, q) => p.z - q.z);
    bodies.filter((o) => o.z < 0).forEach((o) => o.draw());

    // the globe is solid: paper over whatever is behind it, then its far lines faintly
    const c = project(view([0, 0, 0]), R);
    ctx.globalAlpha = 0.93; ctx.fillStyle = paper;
    ctx.beginPath(); ctx.arc(c[0], c[1], R, 0, Math.PI * 2); ctx.fill();
    for (const ln of globeLines) strokeSplit(ln.pts, false, faint);
    for (const ln of globeLines) strokeSplit(ln.pts, true, ln.eq ? { ...firm, lineWidth: 1.4 } : firm);
    Object.assign(ctx, { strokeStyle: ink, globalAlpha: 0.9, lineWidth: 1.4 });
    ctx.beginPath(); ctx.arc(c[0], c[1], R, 0, Math.PI * 2); ctx.stroke();

    // the crack: a dark split with a hairline of paper down the middle, faint
    // where it runs round the back
    const surf = (p, lift = 1) => project(globe(p.map((x) => x * R * lift)), R);
    const cracks = CRACK.map((ln) => ln.map((p) => surf(p)));
    cracks.forEach((pts, i) => strokeSplit(pts, false, { ...faint, lineWidth: i ? 0.8 : 1.1 }));
    cracks.forEach((pts, i) => strokeSplit(pts, true, { strokeStyle: ink, globalAlpha: 0.9, lineWidth: i ? 1.2 : 2.2 }));
    strokeSplit(cracks[0], true, { strokeStyle: paper, globalAlpha: 0.9, lineWidth: 0.6 });

    // the tape over it: see-through yellow, only the part facing us
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    for (const strip of TAPE) {
      const rows = strip.map((row) => row.map((p) => surf(p, 1.01)));
      ctx.beginPath();
      for (let i = 1; i < rows.length; i++) for (let j = 1; j < 3; j++) {
        const q = [rows[i - 1][j - 1], rows[i - 1][j], rows[i][j], rows[i][j - 1]];
        if (q.reduce((s, p) => s + p[2], 0) <= 0) continue; // round the back
        ctx.moveTo(q[0][0], q[0][1]); for (const p of q.slice(1)) ctx.lineTo(p[0], p[1]); ctx.closePath();
      }
      Object.assign(ctx, { fillStyle: "#f2c838", globalAlpha: 0.42 });
      ctx.fill("nonzero");
      // its two long edges, a little darker where the tape lifts
      for (const j of [0, 2]) strokeSplit(rows.map((r) => r[j]), true, { strokeStyle: "#b8901c", globalAlpha: 0.55, lineWidth: 0.7 });
    }
    ctx.restore();

    // the axis, sticking out past each pole
    ctx.setLineDash([3, 3]);
    for (const s of [1, -1]) {
      const a = project(globe([0, s * R * 1.02, 0]), R), b = project(globe([0, s * R * 1.32, 0]), R);
      Object.assign(ctx, { strokeStyle: ink, globalAlpha: a[2] > 0 ? 0.7 : 0.3, lineWidth: 1 });
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    }

    // near side last: the front of the orbit, the body if it's in front
    ctx.setLineDash([2, 4]);
    strokeSplit(ring, true, { ...firm, globalAlpha: 0.65 });
    ctx.setLineDash([]);
    bodies.filter((o) => o.z >= 0).forEach((o) => o.draw());

    ctx.globalAlpha = 1;
  }

  /* --------------------------------------------------------------- input */
  addEventListener("pointermove", (e) => {
    const r = canvas.getBoundingClientRect();
    const dx = (e.clientX - (r.left + r.width / 2)) / innerWidth;
    const dy = (e.clientY - (r.top + r.height / 2)) / innerHeight;
    tYaw = 0.5 + dx * 1.6;
    tPitch = Math.max(-0.15, Math.min(0.95, 0.32 + dy * 1.1));
    if (reduce) { yaw = tYaw; pitch = tPitch; draw(); }
  }, { passive: true });
  let hover = 0, hovering = false, kick = 0;
  canvas.addEventListener("pointerenter", () => (hovering = true));
  canvas.addEventListener("pointerleave", () => (hovering = false));
  canvas.addEventListener("click", () => (kick = 6));

  if (reduce) return;

  /* ---------------------------------------------------------------- loop */
  let visible = true, last = performance.now(), raf = 0;
  new IntersectionObserver(([en]) => {
    visible = en.isIntersecting;
    if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
  }).observe(canvas);

  function tick(now) {
    raf = 0;
    if (!visible || document.hidden) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    hover += ((hovering ? 1 : 0) - hover) * Math.min(1, dt * 3);
    kick *= Math.exp(-dt * 1.6);
    yaw += (tYaw - yaw) * Math.min(1, dt * 2.5);
    pitch += (tPitch - pitch) * Math.min(1, dt * 2.5);
    spin += dt * 0.18;
    theta += dt * (0.55 + hover * 0.9 + kick);
    draw();
    raf = requestAnimationFrame(tick);
  }
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && visible && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
  });
  raf = requestAnimationFrame(tick);
})();
