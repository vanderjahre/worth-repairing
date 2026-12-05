/* ==========================================================================
   WORTH REPAIRING — toys.js
   Small, interactive, never choreographed. Everything here responds to the
   visitor and otherwise sits still.
   ========================================================================== */
(() => {
  const root = document.documentElement;
  const body = document.body;
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const NS = "http://www.w3.org/2000/svg";
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* ---- division registry (in the real site this comes from data/divisions.json) */
  const DIVISIONS = {
    hq:  { code: "WR",  name: "Worth Repairing",                 factor: 1.0  },
    rmd: { code: "RMD", name: "Reconstructive Maintenance Division", factor: 1.05, spin: "60deg"  },
    amr: { code: "AMR", name: "Applied Matter Research",           factor: 1.15, spin: "120deg" },
    sfd: { code: "SFD", name: "Synthetic Folklore Division",       factor: 0.95, spin: "-30deg" },
    tnr: { code: "TNR", name: "Tactile Novelty Research",          factor: 0.85, spin: "180deg" },
    rcd: { code: "RCD", name: "Residual Calibration Division",     factor: 0.6,  spin: "45deg"  },
  };

  /* ==========================================================================
     INSIGNIAS
     ========================================================================== */
  function insignia(code) {
    const s = 'fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"';
    let inner = "";
    switch (code) {
      case "rmd": // hex nut
        inner = `<polygon ${s} points="58,32 45,54.5 19,54.5 6,32 19,9.5 45,9.5"/>
                 <circle ${s} cx="32" cy="32" r="11"/>
                 <path ${s} d="M32 17v6M32 41v6M17 32h6M41 32h6"/>`;
        break;
      case "amr": // crucible triangle
        inner = `<circle ${s} cx="32" cy="32" r="28"/>
                 <polygon ${s} points="32,10 53,46 11,46"/>
                 <path ${s} d="M19 36h26"/>
                 <circle cx="32" cy="28" r="3.5" fill="currentColor"/>`;
        break;
      case "sfd": { // sunburst
        let rays = "";
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * Math.PI * 2;
          const r1 = 14, r2 = i % 2 ? 22 : 29;
          rays += `M${32 + r1 * Math.sin(a)} ${32 - r1 * Math.cos(a)}L${32 + r2 * Math.sin(a)} ${32 - r2 * Math.cos(a)}`;
        }
        inner = `<circle cx="32" cy="32" r="9" fill="currentColor"/><path ${s} d="${rays}"/>`;
        break;
      }
      case "tnr": { // pinwheel
        let blades = "";
        for (let i = 0; i < 4; i++) {
          blades += `<path ${s} transform="rotate(${i * 90} 32 32)" d="M32 32 L32 5 Q50 12 32 32Z"/>`;
        }
        inner = blades + `<circle cx="32" cy="32" r="3.5" fill="currentColor"/>`;
        break;
      }
      case "rcd": { // calibration target, slightly off-centre
        let ticks = "";
        for (let i = 0; i < 24; i++) {
          const a = (i / 24) * Math.PI * 2, r1 = i % 6 ? 25 : 21, r2 = 29;
          ticks += `M${32 + r1 * Math.sin(a)} ${32 - r1 * Math.cos(a)}L${32 + r2 * Math.sin(a)} ${32 - r2 * Math.cos(a)}`;
        }
        inner = `<path fill="none" stroke="currentColor" stroke-width="2" d="${ticks}"/>
                 <circle ${s} cx="32" cy="32" r="15"/>
                 <path fill="none" stroke="currentColor" stroke-width="1.5" d="M32 13v38M13 32h38"/>
                 <circle cx="37" cy="27" r="3.5" fill="currentColor"/>`;
        break;
      }
      default: // HQ cog
        inner = `<circle ${s} cx="32" cy="32" r="26"/><circle ${s} cx="32" cy="32" r="8"/>`;
    }
    return `<svg viewBox="0 0 64 64" aria-hidden="true">${inner}</svg>`;
  }

  function paintInsignias() {
    $$("[data-insignia]").forEach((el) => {
      const code = el.dataset.insignia === "auto" ? body.dataset.division : el.dataset.insignia;
      el.innerHTML = insignia(code);
      const d = DIVISIONS[code];
      if (d && d.spin) el.style.setProperty("--spin", d.spin);
    });
  }

  /* ==========================================================================
     SHARED SVG FILTERS (ink wear + rough decals)
     ========================================================================== */
  const defs = document.createElement("div");
  defs.innerHTML = `
  <svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">
    <filter id="ff-wear" x="-3%" y="-3%" width="106%" height="106%">
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="3" result="n1"/>
      <feDisplacementMap id="ff-wear-disp" in="SourceGraphic" in2="n1" scale="2" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.28" numOctaves="3" seed="11" result="n2"/>
      <feColorMatrix id="ff-wear-holes" in="n2" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0 1" result="holes"/>
      <feComposite in="d" in2="holes" operator="in"/>
    </filter>
    <filter id="ff-rough" x="-10%" y="-10%" width="120%" height="120%">
      <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="3" seed="5" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="9" xChannelSelector="R" yChannelSelector="G"/>
    </filter>
    <filter id="ff-blur"><feGaussianBlur stdDeviation="7"/></filter>
    <radialGradient id="ff-fade"><stop offset="40%" stop-color="#fff"/><stop offset="100%" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <mask id="ff-fade-mask"><rect x="-60" y="-60" width="120" height="120" fill="url(#ff-fade)"/></mask>
  </svg>`;
  body.prepend(defs.firstElementChild);

  /* ---- decals ------------------------------------------------------------ */
  const DECALS = {
    ring: () => `<svg viewBox="-90 -90 180 180"><g filter="url(#ff-rough)" fill="none">
        <circle r="72" stroke="rgb(122,78,32)" stroke-opacity=".55" stroke-width="5"/>
        <circle r="67" stroke="rgb(122,78,32)" stroke-opacity=".22" stroke-width="2"/>
        <path d="M-60 40 A72 72 0 0 0 30 66" stroke="rgb(100,60,20)" stroke-opacity=".5" stroke-width="8"/>
        <circle r="70" fill="rgb(140,95,40)" fill-opacity=".07"/></g></svg>`,
    thumb: () => {
      let p = "";
      for (let r = 4; r < 46; r += 3.6) {
        const dash = `${(8 + Math.random() * 30).toFixed(1)} ${(2 + Math.random() * 6).toFixed(1)}`;
        p += `<ellipse rx="${r}" ry="${r * 1.32}" stroke-dasharray="${dash}" />`;
      }
      return `<svg viewBox="-60 -60 120 120"><g mask="url(#ff-fade-mask)"><g filter="url(#ff-rough)" fill="none" stroke="rgb(35,30,25)" stroke-opacity=".55" stroke-width="1.7" transform="rotate(${-30 + Math.random() * 60})">${p}</g></g></svg>`;
    },
    oil: () => `<svg viewBox="-100 -60 200 120"><g filter="url(#ff-blur)">
        <ellipse rx="70" ry="26" fill="rgb(40,32,22)" fill-opacity=".28" transform="rotate(-8)"/>
        <ellipse cx="-20" cy="4" rx="34" ry="12" fill="rgb(30,24,16)" fill-opacity=".3"/></g></svg>`,
    smear: () => `<svg viewBox="-100 -40 200 80"><g filter="url(#ff-blur)">
        <path d="M-80 10 Q-20 -18 70 -4 Q80 4 60 12 Q-10 20 -80 10Z" fill="rgb(60,58,55)" fill-opacity=".32"/></g></svg>`,

    // ---- by division (paper.js picks from these per division) ----------------
    // AMR: a scorch where something hot was set down, and a spray of spark burns
    scorch: () => `<svg viewBox="-100 -80 200 160"><g transform="rotate(${-20 + Math.random() * 40})">
        <g filter="url(#ff-blur)"><ellipse rx="66" ry="44" fill="rgb(120,66,18)" fill-opacity=".34"/></g>
        <g filter="url(#ff-rough)"><path d="${blob(0, 0, 44, 28, 0.22)}" fill="rgb(70,34,8)" fill-opacity=".26" stroke="rgb(45,20,4)" stroke-opacity=".5" stroke-width="2.4"/>
        <path d="${blob(4, -2, 22, 13, 0.3)}" fill="rgb(35,16,4)" fill-opacity=".32"/></g></g></svg>`,
    pocks: () => {
      let p = "";
      const a = Math.random() * Math.PI * 2;
      for (let i = 0; i < 26; i++) {
        const d = 8 + Math.random() * 62, t = a + (Math.random() - 0.5) * 1.1;
        const x = Math.cos(t) * d, y = Math.sin(t) * d, s = 0.6 + Math.random() * 1.8;
        p += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(s * 2.4).toFixed(1)}" fill="rgb(150,90,30)" fill-opacity=".22"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${s.toFixed(1)}" fill="rgb(30,16,6)" fill-opacity=".75"/>`;
      }
      return `<svg viewBox="-80 -80 160 160">${p}</svg>`;
    },
    // SFD: water damage, a tide line where a puddle dried, and a faded patch
    water: () => `<svg viewBox="-110 -90 220 180"><g filter="url(#ff-rough)">
        <path d="${blob(0, 0, 92, 70, 0.28)}" fill="rgb(150,120,70)" fill-opacity=".09" stroke="rgb(120,88,40)" stroke-opacity=".42" stroke-width="2"/>
        <path d="${blob(-8, 4, 70, 50, 0.3)}" fill="none" stroke="rgb(120,88,40)" stroke-opacity=".22" stroke-width="1.4"/></g></svg>`,
    fade: () => `<svg viewBox="-100 -100 200 200"><g filter="url(#ff-blur)">
        <ellipse rx="80" ry="62" fill="rgb(255,250,235)" fill-opacity=".5"/></g></svg>`,
    // TNR: stray felt fibres and a few pin holes
    fibres: () => {
      const cols = ["90,90,95", "160,50,50", "50,80,140", "120,100,70"];
      let p = "";
      for (let i = 0; i < 6; i++) {
        let x = (Math.random() - 0.5) * 80, y = (Math.random() - 0.5) * 50, d = `M${x.toFixed(1)} ${y.toFixed(1)}`;
        for (let k = 0; k < 3; k++) {
          const nx = x + (Math.random() - 0.5) * 34, ny = y + (Math.random() - 0.5) * 22;
          d += ` Q${(x + (Math.random() - 0.5) * 30).toFixed(1)} ${(y + (Math.random() - 0.5) * 30).toFixed(1)} ${nx.toFixed(1)} ${ny.toFixed(1)}`;
          x = nx; y = ny;
        }
        p += `<path d="${d}" fill="none" stroke="rgb(${cols[i % cols.length]})" stroke-opacity=".7" stroke-width="${(0.5 + Math.random() * 0.6).toFixed(2)}" stroke-linecap="round"/>`;
      }
      return `<svg viewBox="-60 -40 120 80">${p}</svg>`;
    },
    pinholes: () => {
      let p = "";
      for (let i = 0; i < 4; i++) {
        const x = (Math.random() - 0.5) * 40, y = (Math.random() - 0.5) * 26;
        p += `<circle cx="${(x + 0.6).toFixed(1)}" cy="${(y + 0.7).toFixed(1)}" r="1.9" fill="rgb(255,255,255)" fill-opacity=".7"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.4" fill="rgb(25,22,18)" fill-opacity=".85"/>`;
      }
      return `<svg viewBox="-30 -20 60 40">${p}</svg>`;
    },
    // RCD: a rubbed-out patch with ghost pencil underneath, and stray pencil ticks
    erasure: () => {
      let ghost = "";
      for (let i = 0; i < 4; i++) ghost += `<path d="M${-70 + Math.random() * 20} ${-24 + i * 15} q40 ${(Math.random() - 0.5) * 6} ${100 + Math.random() * 30} ${(Math.random() - 0.5) * 4}" stroke="rgb(70,70,75)" stroke-opacity=".28" stroke-width="1.1" fill="none"/>`;
      return `<svg viewBox="-100 -50 200 100"><g filter="url(#ff-blur)"><ellipse rx="82" ry="34" fill="rgb(120,120,126)" fill-opacity=".22"/></g>
        <g filter="url(#ff-rough)">${ghost}</g></svg>`;
    },
    pencil: () => {
      let p = "";
      for (let i = 0; i < 5; i++) {
        const x = -40 + i * 18 + Math.random() * 6, y = (Math.random() - 0.5) * 8;
        p += `<path d="M${x.toFixed(1)} ${(y + 7).toFixed(1)} l${(3 + Math.random() * 2).toFixed(1)} -14" />`;
      }
      return `<svg viewBox="-60 -20 120 40"><g stroke="rgb(60,60,66)" stroke-opacity=".55" stroke-width="1.3" stroke-linecap="round" fill="none">${p}<path d="M-46 14 q46 4 96 -2" stroke-opacity=".35"/></g></svg>`;
    },
  };
  // an irregular closed blob around (cx, cy), radii rx/ry, wobble 0..1
  function blob(cx, cy, rx, ry, wob) {
    const n = 14, pts = [];
    for (let i = 0; i < n; i++) {
      const t = (i / n) * Math.PI * 2, j = 1 + (Math.random() - 0.5) * wob * 2;
      pts.push([cx + Math.cos(t) * rx * j, cy + Math.sin(t) * ry * j]);
    }
    let d = "";
    for (let i = 0; i < n; i++) {
      const p0 = pts[i], p1 = pts[(i + 1) % n];
      const m = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2];
      d += i === 0 ? `M${m[0].toFixed(1)} ${m[1].toFixed(1)}` : "";
      const p2 = pts[(i + 2) % n], m2 = [(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2];
      d += ` Q${p1[0].toFixed(1)} ${p1[1].toFixed(1)} ${m2[0].toFixed(1)} ${m2[1].toFixed(1)}`;
    }
    return d + "Z";
  }
  $$("[data-decal]").forEach((el) => (el.innerHTML = (DECALS[el.dataset.decal] || (() => ""))()));

  /* ==========================================================================
     GRIME — dial × division factor × page factor  →  --g
     ========================================================================== */
  const KEY = "wr.grime"; // renamed from ff.surface when the default changed, so old settings reset
  const prefersLess = matchMedia("(prefers-contrast: more)").matches || reduceMotion;
  // visitors can no longer turn it, so always the default
  let dial = prefersLess ? 0.1 : 0.2; // "serviceable"

  const wearDisp = $("#ff-wear-disp");
  const wearHoles = $("#ff-wear-holes");

  function effective() {
    const d = DIVISIONS[body.dataset.division] || DIVISIONS.hq;
    const page = parseFloat(body.dataset.grime || "1");
    return clamp(dial * d.factor * page, 0, 1.2);
  }

  function conditionWord(v) {
    if (v < 0.08) return "FACTORY NEW";
    if (v < 0.3) return "SERVICEABLE";
    if (v < 0.6) return "FIELD WORN";
    if (v < 0.85) return "HEAVY USE";
    return "CONDEMNED";
  }

  function applyGrime() {
    const g = effective();
    root.style.setProperty("--g", g.toFixed(3));
    wearDisp.setAttribute("scale", (g * 3.2).toFixed(2));
    const K = g * 7, t = 0.66;
    wearHoles.setAttribute("values", `0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  ${-K} 0 0 0 ${1 + K * t}`);
    const w = $("#cond-word"), v = $("#cond-val"), e = $("#cond-eff");
    if (w) w.textContent = conditionWord(dial);
    if (v) v.textContent = dial.toFixed(2);
    if (e) e.textContent = g.toFixed(2);
    drawKnob();
  }

  /* ---- the dial ----------------------------------------------------------- */
  const panel = $(".condition");
  let knob, pointer, arc;
  const CX = 65, CY = 56, R = 25;
  const toAngle = (v) => -135 + 270 * v; // 0 = straight up, clockwise
  const polar = (a, r) => [CX + r * Math.sin((a * Math.PI) / 180), CY - r * Math.cos((a * Math.PI) / 180)];

  function buildDial() {
    if (!panel || !panel.querySelector(".knob-wrap")) return;
    let ticks = "";
    for (let i = 0; i <= 20; i++) {
      const a = toAngle(i / 20), major = i % 5 === 0;
      const [x1, y1] = polar(a, major ? 31 : 33), [x2, y2] = polar(a, 38);
      ticks += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="currentColor" stroke-width="${major ? 2 : 1}"/>`;
    }
    const lbl = (v, t) => { const [x, y] = polar(toAngle(v), 46); return `<text x="${x}" y="${y}" font-size="8" text-anchor="middle" dominant-baseline="central" font-family="IBM Plex Mono" fill="currentColor">${t}</text>`; };
    let grips = "";
    for (let i = 0; i < 18; i++) {
      const a = i * 20, [x1, y1] = [Math.sin(a * Math.PI / 180) * (R - 1), -Math.cos(a * Math.PI / 180) * (R - 1)], [x2, y2] = [Math.sin(a * Math.PI / 180) * (R - 5), -Math.cos(a * Math.PI / 180) * (R - 5)];
      grips += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="var(--ink)" stroke-width="1.2"/>`;
    }
    panel.querySelector(".knob-wrap").innerHTML = `
      <svg viewBox="0 0 130 100">
        <path id="cond-arc" fill="none" stroke="var(--accent)" stroke-width="5"/>
        ${ticks}${lbl(0, "0")}${lbl(0.5, "5")}${lbl(1, "10")}
        <g class="knob" tabindex="0" role="slider" aria-label="Surface condition (grime)" aria-valuemin="0" aria-valuemax="10">
          <circle cx="${CX}" cy="${CY}" r="${R + 6}" fill="transparent"/>
          <g id="knob-rot">
            <circle class="knob-cap" r="${R}" fill="var(--paper-3)" stroke="var(--ink)" stroke-width="2"/>
            ${grips}
            <circle r="${R - 7}" fill="var(--paper)" stroke="var(--ink)" stroke-width="1"/>
            <line x1="0" y1="-4" x2="0" y2="${-(R - 9)}" stroke="var(--ink)" stroke-width="3.5" stroke-linecap="round"/>
          </g>
        </g>
      </svg>`;
    knob = panel.querySelector(".knob");
    pointer = panel.querySelector("#knob-rot");
    arc = panel.querySelector("#cond-arc");

    let dragging = false;
    const setFromEvent = (ev) => {
      const r = knob.ownerSVGElement.getBoundingClientRect();
      const sx = r.width / 130, sy = r.height / 100;
      const dx = ev.clientX - (r.left + CX * sx), dy = ev.clientY - (r.top + CY * sy);
      let a = (Math.atan2(dx, -dy) * 180) / Math.PI; // -180..180, 0 = up
      if (Math.abs(a) > 135) a = dial > 0.5 ? 135 : -135; // dead zone at the bottom
      setDial((a + 135) / 270);
    };
    knob.addEventListener("pointerdown", (e) => { dragging = true; knob.setPointerCapture(e.pointerId); setFromEvent(e); });
    knob.addEventListener("pointermove", (e) => dragging && setFromEvent(e));
    knob.addEventListener("pointerup", () => (dragging = false));
    knob.addEventListener("dblclick", () => setDial(0.45));
    knob.addEventListener("wheel", (e) => { e.preventDefault(); setDial(dial - Math.sign(e.deltaY) * 0.03); }, { passive: false });
    knob.addEventListener("keydown", (e) => {
      const step = e.shiftKey ? 0.1 : 0.05;
      const map = { ArrowUp: step, ArrowRight: step, ArrowDown: -step, ArrowLeft: -step };
      if (e.key in map) { e.preventDefault(); setDial(dial + map[e.key]); }
      if (e.key === "Home") { e.preventDefault(); setDial(0); }
      if (e.key === "End") { e.preventDefault(); setDial(1); }
    });
  }

  function drawKnob() {
    if (!pointer) return;
    const a = toAngle(dial);
    pointer.setAttribute("transform", `translate(${CX} ${CY}) rotate(${a})`);
    const [x0, y0] = polar(-135, 38), [x1, y1] = polar(a, 38);
    arc.setAttribute("d", dial < 0.005 ? "" : `M${x0} ${y0} A38 38 0 ${a + 135 > 180 ? 1 : 0} 1 ${x1} ${y1}`);
    knob.setAttribute("aria-valuenow", (dial * 10).toFixed(1));
    knob.setAttribute("aria-valuetext", `${(dial * 10).toFixed(1)} of 10, ${conditionWord(dial).toLowerCase()}`);
  }

  function setDial(v) {
    dial = clamp(Math.round(v * 100) / 100, 0, 1);
    localStorage.setItem(KEY, dial);
    applyGrime();
  }

  /* ==========================================================================
     HEADER GEAR — turns with scroll, coasts to a stop
     ========================================================================== */
  // Teeth are centred on multiples of the tooth step (gaps on the half-steps),
  // so two gears mesh when one is offset by half a step. m = module (size).
  function gearPath(n = 10, m = 3, hole = 0.33) {
    const r = (m * n) / 2, ro = r + m, ri = r - 1.25 * m, step = (Math.PI * 2) / n, pts = [];
    for (let i = 0; i < n; i++) {
      const a = i * step;
      [[-0.3, ri], [-0.16, ro], [0.16, ro], [0.3, ri]].forEach(([f, rr]) => {
        pts.push(`${(rr * Math.sin(a + f * step)).toFixed(2)},${(-rr * Math.cos(a + f * step)).toFixed(2)}`);
      });
    }
    const h = r * hole;
    return `M${pts.join("L")}Z M${h},0 A${h},${h} 0 1,0 ${-h},0 A${h},${h} 0 1,0 ${h},0Z`;
  }

  // The logo: a manila repair tag on a loop of string, the kind tied to a job
  // waiting on the bench. It hangs from the knot at the top and swings when
  // you mouse over it, then settles. What's written on the tag:
  //   check  a stamped tick, the verdict (default)
  //   wr     the W.R. monogram, one letter inked, one traced in the accent
  const TAG_FACE = {
    check: '<path class="t-tick" d="M-6.2 6.6L-1.6 11.4L7 -0.4"/>',
    wr: '<g transform="translate(-9.4 0.8) scale(0.08)"><path class="t-ink" d="M0 0H26V98H48V34H72V98H94V0H120V124H0Z"/><path class="t-trace" d="M138 0H230V72H204L236 124H206L176 74H166V124H138ZM166 24V50H204V24Z"/></g>',
  };
  const tagMark = (face = "check") => `<svg viewBox="-24 -24 48 48" aria-hidden="true">
      <g class="t-swing">
        <path class="t-body" d="M-6.5 -16H6.5L12.5 -10V21.5H-12.5V-10Z"/>
        <circle class="t-ring" cx="0" cy="-10.2" r="3.6"/>
        <circle class="t-hole" cx="0" cy="-10.2" r="1.5"/>
        ${TAG_FACE[face] || TAG_FACE.check}
        <path class="t-string" d="M0 -11.6C-4.6 -14.4 -4.3 -20.4 0 -23.2C4.3 -20.4 4.6 -14.4 0 -11.6M0 -23.2C2.5 -23.6 4 -22.6 5.2 -24"/>
      </g>
    </svg>`;
  $$(".brand-mark").forEach((host) => {
    host.innerHTML = tagMark(host.dataset.face);
    const swing = $(".t-swing", host);
    const REST = -6; // it hangs a little crooked
    let angle = REST, vel = 0, running = false;
    const draw = () => swing.setAttribute("transform", `rotate(${angle.toFixed(2)} 0 -23.2)`);
    draw();
    const tick = () => {
      vel += (REST - angle) * 0.035; vel *= 0.95; angle += vel; // a damped pendulum
      draw();
      if (Math.abs(vel) > 0.02 || Math.abs(angle - REST) > 0.05) requestAnimationFrame(tick);
      else { angle = REST; draw(); running = false; }
    };
    (host.closest("a") || host).addEventListener("pointerenter", (e) => {
      if (reduceMotion) return;
      const r = host.getBoundingClientRect();
      vel += e.clientX < r.left + r.width / 2 ? -3.2 : 3.2; // pushed away from the side you came in
      if (!running) { running = true; requestAnimationFrame(tick); }
    });
  });

  /* ==========================================================================
     BARCODES — deterministic from text
     ========================================================================== */
  $$("[data-barcode]").forEach((el) => {
    const txt = el.dataset.barcode;
    let x = 0, bars = "";
    const unit = 1.6;
    const seq = [2, 1, 2, 1]; // start guard
    for (const ch of txt) {
      const c = ch.charCodeAt(0);
      for (let b = 0; b < 6; b++) seq.push(((c >> b) & 1) + 1, ((c >> (b + 1)) & 1) + 1);
    }
    seq.push(2, 1, 2);
    seq.forEach((w, i) => { if (i % 2 === 0) bars += `<rect x="${x}" width="${w * unit}" height="30" fill="currentColor"/>`; x += w * unit; });
    el.innerHTML = `<svg viewBox="0 0 ${x} 38" preserveAspectRatio="none" style="width:100%;height:100%"><g>${bars}</g><text x="0" y="37.5" font-family="IBM Plex Mono" font-size="6" fill="currentColor" textLength="${x}" lengthAdjust="spacing">${txt}</text></svg>`;
  });

  /* ==========================================================================
     INSPECTION STAMPS
     ========================================================================== */
  const insp = $(".inspection");
  if (insp) {
    const words = ["INSPECTED", "PASSED", "SERVICEABLE", "RE-TEST", "APPROVED"];
    let i = 0;
    insp.addEventListener("click", (e) => {
      const r = insp.getBoundingClientRect();
      const s = document.createElement("div");
      s.className = "stamp worn";
      const zz = insp.getBoundingClientRect().width / insp.offsetWidth || 1;
      s.style.left = (e.clientX - r.left) / zz + "px";
      s.style.top = (e.clientY - r.top) / zz + "px";
      s.style.setProperty("--r", (-14 + Math.random() * 22).toFixed(1) + "deg");
      s.innerHTML = `<span class="big">${words[i++ % words.length]}</span><span class="small">2026.12.03 · OP-01</span>`;
      insp.appendChild(s);
      const all = $$(".stamp", insp);
      if (all.length > 8) all[0].remove();
      const hint = $(".hint", insp);
      if (hint) hint.style.opacity = 0;
    });
  }

  /* ==========================================================================
     VERDICT STAMP — comes down the first time its box scrolls into view on a
     visit, then stays put. Coming back to the page (back button included)
     stamps it again.
     ========================================================================== */
  const vStamps = $$(".i-verdict .v-stamp");
  if (vStamps.length) {
    const land = (st) => { st.classList.remove("stamping"); st.classList.add("down"); st.closest(".i-verdict").classList.remove("jolt"); };
    if (reduceMotion || !("IntersectionObserver" in window)) vStamps.forEach(land);
    else {
      const io = new IntersectionObserver((seen) => seen.forEach((en) => {
        if (!en.isIntersecting) return;
        const st = en.target;
        io.unobserve(st);
        st.classList.add("stamping");
        st.closest(".i-verdict").classList.add("jolt");
        st.addEventListener("animationend", () => land(st), { once: true });
        setTimeout(() => land(st), 700); // in case animationend never comes (a background tab)
      }), { threshold: 0.9, rootMargin: "0px 0px -40px 0px" }); // wholly on screen, a little clear of the bottom
      const arm = () => vStamps.forEach((st) => { st.classList.remove("down", "stamping"); io.observe(st); });
      arm();
      addEventListener("pageshow", (e) => { if (e.persisted) arm(); });
    }
  }

  /* ==========================================================================
     EXPLODED DIAGRAM — hover parts, callouts lean toward the cursor
     ========================================================================== */
  const diagram = $("svg.diagram");
  if (diagram) {
    const cos = $$(".co", diagram);
    const tip = $(".tip", diagram);
    const rows = $$("[data-part]", document).filter((el) => el.tagName === "TR");
    const state = cos.map((co) => {
      const c = $("circle", co), t = $("text", co), l = $("line", co);
      return { co, c, t, l, lx: +c.getAttribute("cx"), ly: +c.getAttribute("cy"), ox: 0, oy: 0, tx: 0, ty: 0 };
    });
    const light = (id, on) => {
      $$(`[data-part="${id}"]`).forEach((el) => el.classList.toggle("on", on));
      if (tip) {
        const row = rows.find((r) => r.dataset.part === id);
        tip.textContent = on && row ? `${row.cells[1].textContent} — P/N ${row.cells[2].textContent}` : "HOVER A CALLOUT";
      }
    };
    [...cos, ...$$(".part", diagram), ...rows].forEach((el) => {
      el.addEventListener("pointerenter", () => light(el.dataset.part, true));
      el.addEventListener("pointerleave", () => light(el.dataset.part, false));
    });

    let running = false;
    const step = () => {
      let moving = false;
      state.forEach((s) => {
        s.ox += (s.tx - s.ox) * 0.15; s.oy += (s.ty - s.oy) * 0.15;
        if (Math.abs(s.tx - s.ox) > 0.05 || Math.abs(s.ty - s.oy) > 0.05) moving = true;
        const x = s.lx + s.ox, y = s.ly + s.oy;
        s.c.setAttribute("cx", x); s.c.setAttribute("cy", y);
        s.t.setAttribute("x", x); s.t.setAttribute("y", y);
        s.l.setAttribute("x2", x); s.l.setAttribute("y2", y);
      });
      if (moving) requestAnimationFrame(step); else running = false;
    };
    const go = () => { if (!running && !reduceMotion) { running = true; requestAnimationFrame(step); } };
    diagram.addEventListener("pointermove", (e) => {
      const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(diagram.getScreenCTM().inverse());
      state.forEach((s) => {
        const dx = pt.x - s.lx, dy = pt.y - s.ly, d = Math.hypot(dx, dy) || 1;
        const pull = clamp(1400 / (d + 40), 0, 14);
        s.tx = (dx / d) * pull; s.ty = (dy / d) * pull;
      });
      go();
    });
    diagram.addEventListener("pointerleave", () => { state.forEach((s) => (s.tx = s.ty = 0)); go(); });
  }

  /* ==========================================================================
     MOCKUP ONLY — preview a document in another division's livery
     ========================================================================== */
  $$(".mock-ctl button").forEach((btn) => {
    btn.addEventListener("click", () => {
      const code = btn.dataset.set, d = DIVISIONS[code];
      body.dataset.division = code;
      $$(".mock-ctl button").forEach((b) => b.setAttribute("aria-pressed", b === btn));
      $$('[data-bind="code"]').forEach((el) => (el.textContent = d.code));
      $$('[data-bind="name"]').forEach((el) => (el.textContent = d.name));
      $$('[data-bind="docno"]').forEach((el) => (el.textContent = d.code + el.dataset.suffix));
      paintInsignias();
      applyGrime();
    });
  });

  /* ---- boot */
  paintInsignias();
  buildDial();
  // the plain version: an ordinary range input instead of the dial
  const slider = $("input[data-grime-input]");
  if (slider) { slider.value = dial; slider.addEventListener("input", () => setDial(+slider.value)); }
  applyGrime();
})();
