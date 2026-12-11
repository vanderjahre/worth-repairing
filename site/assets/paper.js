/* ==========================================================================
   WORTH REPAIRING — paper.js
   1. Flows a document onto fixed-size sheets (850 × 1100, US Letter) and
      stacks them on a pile: you scroll through a sheet, it stops, and the
      next one slides over it. Native scrolling only — nothing is hijacked.
   2. Marginalia: handwritten notes, red-pencil marks and pencil doodles,
      authored as data-attributes, shown with the MARGINALIA switch.
   3. Then loads toys.js (dial, gear, insignias, stamps, diagram).

   Authoring (this is what the Markdown → HTML step would emit):
     <span data-note="took three tries">the words it is about</span>  (a margin note;
       on a block, it points at the block's first line)
     <span data-mark="circle|underline" data-mark-note="!!">phrase</span>
     <div data-doodle="star|spiral|cube|gear|bolt|anvil" data-doodle-at="x,y"
          data-doodle-cap="optional caption">…</div>
   ========================================================================== */
(() => {
  const PAGE_W = 850, PAGE_H = 1100, NARROW = 720;
  const root = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const NS = "http://www.w3.org/2000/svg";

  const pile = $(".pile");
  // a document with handwritten notes gets a margin to write them in (site.css)
  if (document.querySelector(".flow [data-note]")) document.body.classList.add("has-margin");
  const proto = $(".sheet", pile);
  const paged = innerWidth >= NARROW;
  let z = 1;

  // Two columns of text: entries ask for them with <body data-cols="2">.
  // Mockup only: ?cols=1 / ?cols=2, or the checkbox on the controls slip,
  // overrides that to compare. Only on a wide screen; a phone keeps one column.
  const colsAsked = new URLSearchParams(location.search).get("cols");
  const twoCol = colsAsked ? colsAsked === "2" : document.body.dataset.cols === "2";
  if (twoCol && paged) document.body.classList.add("two-col");
  document.addEventListener("change", (e) => {
    if (!e.target.matches("[data-cols-toggle]")) return;
    const u = new URL(location.href);
    u.searchParams.set("cols", e.target.checked ? "2" : "1");
    location.replace(u);
  });
  addEventListener("DOMContentLoaded", () => $$("[data-cols-toggle]").forEach((c) => (c.checked = twoCol)));

  // small seeded random, so every page gets the same smudges on every visit
  const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  // kept to 32 bits: a plain a * 31 runs past float precision on a long doc id,
  // and then every sheet's seed (docSeed + i * 101) comes out the same
  const docSeed = [...(document.body.dataset.doc || "ff")].reduce((a, c) => (Math.imul(a, 31) + c.charCodeAt(0)) | 0, 7);

  /* ---------------------------------------------------------------- scale */
  // The site's own zoom, kept for every page on the domain. Browser zoom changes
  // the viewport, and a page-to-page transition is skipped when the two pages'
  // viewports differ (some browsers zoom each page separately), so Ctrl +/-/0
  // and Ctrl+wheel (a trackpad pinch) scale the sheets here instead.
  const ZOOM = "wr.zoom", ZMIN = 0.5, ZMAX = 2;
  let zoom = Math.max(ZMIN, Math.min(ZMAX, +localStorage.getItem(ZOOM) || 1));
  function setZoom(v) {
    v = Math.round(Math.max(ZMIN, Math.min(ZMAX, v)) * 100) / 100;
    if (v === zoom) return;
    zoom = v;
    if (zoom === 1) localStorage.removeItem(ZOOM); else localStorage.setItem(ZOOM, zoom);
    dispatchEvent(new Event("resize")); // everything that follows the sheet's size listens for this
  }
  if (paged) {
    const STEPS = [0.5, 0.67, 0.75, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2];
    addEventListener("keydown", (e) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      const k = e.key;
      // Ctrl+0 resets ours, and is let through so it also clears any browser zoom left over
      if (k === "0") return setZoom(1);
      if (k === "=" || k === "+") setZoom(STEPS.find((s) => s > zoom + 0.001) || ZMAX);
      else if (k === "-" || k === "_") setZoom([...STEPS].reverse().find((s) => s < zoom - 0.001) || ZMIN);
      else return;
      e.preventDefault();
    });
    addEventListener("wheel", (e) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      setZoom(zoom * Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0025)));
    }, { passive: false });
    // another tab changed it
    addEventListener("storage", (e) => { if (e.key === ZOOM) { zoom = 0; setZoom(+e.newValue || 1); } });
  }

  function layout() {
    if (!paged) return;
    const avail = Math.min(innerWidth - 24 - 36 - 16, 1000);
    z = Math.max(0.55, Math.min(1.15, avail / PAGE_W)) * zoom;
    const pageH = PAGE_H * z;
    root.style.setProperty("--z", z.toFixed(4));
    root.toggleAttribute("data-wide", PAGE_W * z + 24 + 44 > innerWidth);
    root.style.setProperty("--stick", Math.min(24, innerHeight - pageH - 24) + "px");
  }

  /* ------------------------------------------------- dirt, by division */
  // RMD: grease and thumbs · AMR: scorches and spark burns · SFD: water and
  // fading · TNR: felt fibres and pin holes · RCD: erasures and pencil
  const DIRT = {
    hq:  ["ring", "thumb", "oil", "smear", "thumb", "ring"],
    rmd: ["thumb", "oil", "smear", "thumb", "oil"],
    amr: ["scorch", "pocks", "pocks", "thumb"],
    sfd: ["water", "water", "fade", "ring"],
    tnr: ["fibres", "fibres", "pinholes", "fibres"],
    rcd: ["erasure", "pencil", "erasure", "pencil"],
  };
  const DIRT_W = { ring: 170, thumb: 85, oil: 260, smear: 230, scorch: 190, pocks: 150, water: 300, fade: 320, fibres: 130, pinholes: 70, erasure: 240, pencil: 110 };

  /* ----------------------------------------------------------- pagination */
  const KEEP_WITH_NEXT = "h2, .section-head, [data-keep-next]";
  // ?fit on the address shows how each sheet was filled (fitOverlay, below)
  const FIT = new URLSearchParams(location.search).has("fit");
  const fitLog = [];
  function paginate() {
    const flow0 = $(".flow", proto);
    const blocks = [...flow0.children];
    const decalsProto = $$(".decal", proto);
    decalsProto.forEach((d) => d.remove());
    flow0.innerHTML = "";
    proto.remove();
    pile.classList.remove("unpaged"); // sheets need their fixed height while we measure

    const pages = [];
    const newPage = () => {
      const s = proto.cloneNode(true);
      pile.appendChild(s);
      pages.push(s);
      return $(".flow", s);
    };
    let flow = newPage();
    // in two columns, too much text spills sideways into a third column: look
    // for a piece of a block past the right edge (not just a tilted photo poking out)
    const spillsSideways = (f) => {
      const right = f.getBoundingClientRect().right;
      return [...f.children].some((k) => [...k.getClientRects()].some((r) => r.left >= right - 2));
    };
    // where the content ends: in columns the last block isn't always the lowest
    const contentBottom = (f) => Math.max(...[...f.children].map((k) => k.getBoundingClientRect().bottom));
    // Over the foot of the sheet? In one column, measured to where the last block
    // ends: scrollHeight also counts the gap after it, which pushed blocks that
    // fit with room to spare. In columns, the browser's own overflow says it.
    const overflows = (f) => twoCol
      ? f.scrollHeight > f.clientHeight + 1 || spillsSideways(f)
      : contentBottom(f) > f.getBoundingClientRect().bottom + 1;

    // Fitting controls, written in the Markdown and arriving as attributes:
    //   data-space="+1" / "-0.5"   push a block down / pull it up, in grid squares (24px)
    //   data-shrink / ="85%"       a photo, figure or video may scale down (to 70%, or
    //                              the limit given) rather than jump to the next sheet
    //   <div data-keep>…</div>     a group of blocks that stays together (::: keep)
    // What happened at each sheet's foot is logged for the ?fit overlay.
    fitLog.length = 0;
    blocks.forEach((b) => [b, ...b.querySelectorAll("[data-space]")].forEach((e) => {
      if (e.dataset.space) e.style.marginTop = parseFloat(e.dataset.space) * 24 + "px";
    }));
    const tryShrink = (b, f) => {
      const v = b.dataset.shrink;
      const min = v ? parseFloat(v) / (v.includes("%") ? 100 : 1) : 0.7;
      const w0 = parseFloat(getComputedStyle(b).width);
      for (let s = 0.97; s >= min - 1e-6; s -= 0.03) {
        b.style.width = (w0 * s).toFixed(1) + "px"; b.style.maxWidth = "none";
        if (!overflows(f)) { b.dataset.shrunk = Math.round(s * 100); return true; }
      }
      b.style.width = b.style.maxWidth = "";
      return false;
    };
    for (const b of blocks) {
      // a block marked data-page-break starts a fresh sheet
      if (b.matches("[data-page-break]") && flow.children.length) flow = newPage();
      flow.appendChild(b);
      if (overflows(flow) && flow.children.length > 1) {
        const fr = flow.getBoundingClientRect(), br = b.getBoundingClientRect();
        const entry = { sheet: pages.length - 1, block: b, miss: Math.ceil((br.bottom - fr.bottom) / z), h: br.height / z, room: (fr.bottom - br.top) / z };
        if (b.matches("[data-shrink]") && tryShrink(b, flow)) { entry.shrunk = +b.dataset.shrunk; fitLog.push(entry); continue; }
        b.remove();
        const prev = flow;
        flow = newPage();
        // don't strand a heading at the bottom of a sheet
        const last = prev.lastElementChild;
        if (last && last.matches(KEEP_WITH_NEXT) && prev.children.length > 1) { flow.appendChild(last); entry.carried = last; }
        flow.appendChild(b);
        entry.pushed = true;
        fitLog.push(entry);
      }
    }

    pinEndMatter();

    // a sheet that broke early says so, like the real manuals: the indie pages
    // mark the gap "section left intentionally blank"; the detailed ones rule
    // it off as a NOTES area
    const blankNotice = document.body.classList.contains("indie");
    pages.slice(0, -1).forEach((s) => {
      const f = $(".flow", s);
      const left = f.getBoundingClientRect().bottom - contentBottom(f);
      const free = Math.floor(left / z / 24) * 24 - 24;
      if (free < BLANK_MIN) return;
      const nf = document.createElement("div");
      nf.className = "notes-fill";
      nf.setAttribute("aria-hidden", "true");
      nf.style.height = free + "px";
      if (blankNotice) {
        nf.className = "blank-fill";
        nf.innerHTML = `<span>Section left intentionally blank</span>`;
      } else nf.innerHTML = `<span class="label">Notes</span>`;
      f.appendChild(nf);
    });

    // number the sheets, vary how each one landed on the pile, add smudges
    const n = pages.length;
    pages.forEach((s, i) => {
      const r = rng(docSeed + i * 101);
      $$('[data-f="sheet"]', s).forEach((el) => (el.textContent = `${String(i + 1).padStart(2, "0")} of ${String(n).padStart(2, "0")}`));
      $$('[data-f="pg"]', s).forEach((el) => (el.textContent = `${i + 1}/${n}`));
      if (i > 0) s.classList.add("cont");
      s.style.setProperty("--rot", ((r() - 0.5) * 1.1).toFixed(2) + "deg");
      s.style.setProperty("--dx", ((r() - 0.5) * 14).toFixed(1) + "px");
      s.style.setProperty("--mottle", `${Math.round(r() * 900)}px ${Math.round(r() * 900)}px`);
      const inner = $(".sheet-inner", s);
      // each division's papers get dirty their own way
      const kinds = DIRT[document.body.dataset.division] || DIRT.hq;
      const count = 1 + Math.floor(r() * 2.4);
      for (let k = 0; k < count; k++) {
        const d = document.createElement("div");
        const kind = kinds[Math.floor(r() * kinds.length)];
        const w = DIRT_W[kind];
        d.className = "decal";
        d.dataset.decal = kind;
        d.style.cssText = `--t:${(0.3 + r() * 0.5).toFixed(2)}; --max:${(0.55 + r() * 0.25).toFixed(2)}; width:${w}px; left:${Math.round(r() * (PAGE_W - w * 0.6) - w * 0.2)}px; top:${Math.round(120 + r() * (PAGE_H - 260))}px;`;
        inner.appendChild(d);
      }
    });
    return pages;
  }

  /* ------------------------------------------------------ hand-drawn paths */
  function wobblyEllipse(w, h, r) {
    const pts = [], turns = 1.12, steps = 40, cx = w / 2, cy = h / 2, a0 = -2.2 + r() * 0.6;
    for (let i = 0; i <= steps; i++) {
      const t = a0 + (i / steps) * Math.PI * 2 * turns;
      const j = 1 + (r() - 0.5) * 0.07 + (i / steps) * 0.06;
      pts.push([cx + Math.cos(t) * (w / 2) * j, cy + Math.sin(t) * (h / 2) * j]);
    }
    return smooth(pts);
  }
  function smooth(pts) {
    let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
    for (let i = 1; i < pts.length - 1; i++) {
      const [x, y] = pts[i], [nx, ny] = pts[i + 1];
      d += ` Q${x.toFixed(1)} ${y.toFixed(1)} ${((x + nx) / 2).toFixed(1)} ${((y + ny) / 2).toFixed(1)}`;
    }
    const l = pts[pts.length - 1];
    return d + ` L${l[0].toFixed(1)} ${l[1].toFixed(1)}`;
  }
  function wavyLine(w, r) {
    const pts = [];
    for (let x = -4; x <= w + 6; x += 9) pts.push([x, 4 + Math.sin(x / 7) * 2.2 + (r() - 0.5) * 1.6]);
    return smooth(pts);
  }
  const ARROW = {
    // a note under its paragraph on a phone, pointing back up at it
    up: "M44 24 C 32 22, 14 17, 8 4 M8 4 L 6 13 M8 4 L 15 9",
  };
  // A leader from a margin note (sx, sy) to the words it's about (ex, ey):
  // one loose pen stroke that leaves the note sideways and comes in to the
  // words sideways, with the arrowhead along the way it arrives.
  function leader(sx, sy, ex, ey, delay, r) {
    const bend = Math.max(14, Math.min(70, (sx - ex) * 0.45));
    const c1 = [sx - bend, sy + (r() - 0.5) * 6], c2 = [ex + bend, ey + (r() - 0.5) * 4];
    const ang = Math.atan2(ey - c2[1], ex - c2[0]);
    const head = (a) => [ex - 9 * Math.cos(ang + a), ey - 9 * Math.sin(ang + a)];
    const pts = [[sx, sy], c1, c2, [ex, ey], head(0.5), head(-0.5)];
    const x0 = Math.floor(Math.min(...pts.map((p) => p[0]))) - 3, y0 = Math.floor(Math.min(...pts.map((p) => p[1]))) - 3;
    const w = Math.ceil(Math.max(...pts.map((p) => p[0]))) + 3 - x0, h = Math.ceil(Math.max(...pts.map((p) => p[1]))) + 3 - y0;
    const P = (p) => `${(p[0] - x0).toFixed(1)} ${(p[1] - y0).toFixed(1)}`;
    const m = document.createElement("div");
    m.className = "marg leader";
    m.style.cssText = `left:${x0}px;top:${y0}px;--r:0deg;--d:${delay}`;
    m.innerHTML = svg(w, h, `<path d="M${P(pts[0])} C ${P(c1)}, ${P(c2)}, ${P(pts[3])} M${P(pts[4])} L ${P(pts[3])} L ${P(pts[5])}" pathLength="1"/>`);
    return m;
  }
  const DOODLES = {
    star:   { w: 60, h: 60, d: "M30 4 L37 23 L57 24 L41 36 L47 56 L30 44 L13 56 L19 36 L3 24 L23 23 Z M28 6 L36 25" },
    spiral: { w: 64, h: 64, d: "M32 32 C 36 30, 37 36, 32 37 C 25 38, 24 28, 32 26 C 42 24, 44 38, 33 42 C 20 46, 16 28, 30 20 C 46 12, 54 36, 42 48 C 30 58, 10 50, 10 32" },
    cube:   { w: 66, h: 66, d: "M14 22 L36 12 L58 22 L36 32 Z M14 22 L14 48 L36 58 L36 32 M58 22 L58 48 L36 58 M15 23 L37 33" },
    gear:   { w: 64, h: 64, d: "M32 14 A18 18 0 1 1 31.9 14 M32 24 A8 8 0 1 1 31.9 24 M32 6 L32 13 M32 51 L32 58 M6 32 L13 32 M51 32 L58 32 M13 13 L18 18 M46 46 L51 51 M51 13 L46 18 M13 51 L18 46" },
    bolt:   { w: 44, h: 70, d: "M28 2 L8 38 L22 38 L14 68 L38 28 L24 28 L30 2" },
    anvil:  { w: 90, h: 50, d: "M4 12 C 20 9, 30 9, 38 10 L 44 6 L 86 6 L 86 14 C 74 16, 68 22, 66 30 L 74 40 L 34 40 L 42 30 C 40 22, 34 18, 24 17 C 16 16, 10 15, 4 12 M30 44 L 78 44" },
  };
  const svg = (w, h, inner) => `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true" filter="url(#ff-hand)">${inner}</svg>`;

  /* ------------------------------------------------------------ marginalia */
  function renderMarginalia(sheets) {
    $$(".marg-layer, .marg.note").forEach((el) => el.remove());
    // measure the sheets square: a tilted sheet's bounding box skews every position
    sheets.forEach((s) => (s.style.transform = "none"));
    let order = 0;
    sheets.forEach((s, si) => {
      const inner = $(".sheet-inner", s);
      const layer = document.createElement("div");
      layer.className = "marg-layer";
      layer.setAttribute("aria-hidden", "true");
      inner.appendChild(layer);
      const ir = inner.getBoundingClientRect();
      const scale = paged ? z : 1;
      const pos = (rect) => ({ x: (rect.left - ir.left) / scale, y: (rect.top - ir.top) / scale, w: rect.width / scale, h: rect.height / scale });
      const r = rng(docSeed + si * 7 + 3);
      const W = inner.offsetWidth, H = inner.offsetHeight;

      // --- keep scribbles off the typing: every line of text on the sheet is
      // an obstacle, and each scribble moves to the nearest clear spot
      const obstacles = [];
      const collectObstacles = () => {
        const range = document.createRange();
        const tw = document.createTreeWalker(inner, NodeFilter.SHOW_TEXT, {
          acceptNode: (t) => !t.data.trim() || t.parentElement.closest(".marg, .marg-layer, .grime, .decal")
            ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT,
        });
        while (tw.nextNode()) {
          range.selectNodeContents(tw.currentNode);
          for (const rc of range.getClientRects()) if (rc.width > 0) obstacles.push(pos(rc));
        }
        $$(".i-title, .i-verdict, svg.diagram, .insignia, .barcode, .brand-mark, .photo, .video, .i-code, .i-attach, .i-orbit, .i-portrait, .flow .marg.note", inner).forEach((e) => {
          const rc = e.getBoundingClientRect();
          if (rc.width > 0) obstacles.push(pos(rc));
        });
      };
      const overlap = (a) => obstacles.reduce((sum, b) => {
        const ix = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
        const iy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
        return ix > 0 && iy > 0 ? sum + ix * iy : sum;
      }, 0);
      // try base + each offset in order; take the first clear one, else the least covered
      // pad covers the corners a slightly rotated scribble sweeps past its box
      const fit = (base, w, h, offsets, pad = 6) => {
        let best = null;
        for (const [dx, dy] of offsets) {
          const c = { x: base.x + dx, y: base.y + dy, w, h };
          const p = { x: c.x - pad, y: c.y - pad, w: w + pad * 2, h: h + pad * 2 };
          if (c.x < 2 || c.y < 2 || c.x + w > W - 2 || c.y + h > H - 2) continue;
          c.a = overlap(p);
          if (!best || c.a < best.a) best = c;
          if (c.a === 0) break;
        }
        best = best || { x: base.x, y: base.y, w, h };
        obstacles.push(best);
        return best;
      };
      const grid = (xs, ys, wx = 1, wy = 1) => xs.flatMap((dx) => ys.map((dy) => [dx, dy]))
        .sort((a, b) => Math.hypot(a[0] * wx, a[1] * wy) - Math.hypot(b[0] * wx, b[1] * wy));
      const span = (n, step) => Array.from({ length: n * 2 + 1 }, (_, i) => (i - n) * step);
      const DOODLE_MOVES = grid(span(8, 16), span(10, 16));

      // notes in the margin: each one level with the words it's about, stacked
      // down the margin when two would collide, with a leader drawn back to
      // those words, so it points at the right thing wherever it ended up
      const flowEl = $(".flow", s), gp = $(".grid-paper", s);
      const fr = pos(flowEl.getBoundingClientRect()), gr = pos(gp.getBoundingClientRect());
      const MX = fr.x + fr.w + 22, MW = Math.max(90, gr.x + gr.w - MX - 4);
      // Where a note points: the end of the line its words are on, so the
      // leader never crosses any typing. A phrase also gets underlined in pen,
      // so it's clear which words on that line are meant; a whole block is
      // pointed at by its first line.
      const lineRects = (node) => {
        const rg = document.createRange(); rg.selectNodeContents(node);
        return [...rg.getClientRects()].filter((rc) => rc.width > 0 && rc.height > 0 && rc.height < 48).map(pos);
      };
      const anchorOf = (el) => {
        const rs = lineRects(el);
        if (!rs.length) { const b = pos(el.getBoundingClientRect()); return { x: b.x + b.w, y: b.y + 12, frags: [] }; }
        const inline = getComputedStyle(el).display.startsWith("inline");
        let host = el;
        while (inline && host.parentElement && getComputedStyle(host).display.startsWith("inline")) host = host.parentElement;
        const ref = inline ? rs[rs.length - 1] : rs.reduce((a, q) => (q.y < a.y ? q : a));
        const end = lineRects(host).filter((q) => Math.abs(q.y + q.h / 2 - (ref.y + ref.h / 2)) < 6).reduce((m, q) => Math.max(m, q.x + q.w), ref.x + ref.w);
        // the phrase, one span per line it sits on
        const frags = [];
        if (inline) rs.forEach((q) => {
          const f = frags.find((o) => Math.abs(o.y + o.h / 2 - (q.y + q.h / 2)) < 6);
          if (!f) frags.push({ ...q });
          else { const r2 = Math.max(f.x + f.w, q.x + q.w); f.x = Math.min(f.x, q.x); f.w = r2 - f.x; }
        });
        return { x: end, y: ref.y + ref.h / 2, frags };
      };
      collectObstacles();
      const notes = [];
      $$("[data-note]", s).forEach((el) => {
        const n = document.createElement("div");
        n.className = "marg note";
        n.style.setProperty("--d", (order++ * 0.12).toFixed(2) + "s");
        n.textContent = el.dataset.note;
        if (!paged) {
          // one long sheet: the note goes under its paragraph, pointing back up
          n.style.setProperty("--r", "1deg");
          n.insertAdjacentHTML("afterbegin", svg(54, 26, `<path d="${ARROW.up}" stroke-width="2" pathLength="1" fill="none"/>`).replace("<svg", '<svg class="arrow"'));
          const host = getComputedStyle(el).display.startsWith("inline") ? el.parentElement.closest("li, p, td, dd, blockquote, figcaption, .i-careful") || el : el;
          host.tagName === "LI" ? host.append(n) : host.after(n);
          return;
        }
        n.style.setProperty("--r", ((r() - 0.5) * 4).toFixed(1) + "deg");
        n.style.left = MX + "px"; n.style.width = MW + "px";
        layer.appendChild(n);
        notes.push({ n, a: anchorOf(el), h: n.offsetHeight });
      });
      notes.sort((p, q) => p.a.y - q.a.y);
      const GAP = 10;
      // never beside the title (it runs across the margin) or the verdict box
      const title = $(".i-title", s), vbox = $(".i-verdict", s);
      const tr = title && pos(title.getBoundingClientRect());
      let below = tr ? Math.max(fr.y, tr.y + tr.h + GAP) : fr.y;
      notes.forEach((o) => { o.top = Math.max(o.a.y - 13, below); below = o.top + o.h + GAP; });
      // ran off the foot of the sheet: push the stack back up
      let limit = vbox ? pos(vbox.getBoundingClientRect()).y - 2 * GAP : fr.y + fr.h;
      for (let i = notes.length - 1; i >= 0; i--) { const o = notes[i]; o.top = Math.min(o.top, limit - o.h); limit = o.top - GAP; }
      notes.forEach((o) => {
        o.n.style.top = o.top + "px";
        o.n.dataset.off = Math.round(o.top - (o.a.y - 13)); // how far the stack pushed it below its line (?fit)
        obstacles.push({ x: MX, y: o.top, w: MW, h: o.h });
        const sx = MX - 4, sy = o.top + 12;
        const d = o.n.style.getPropertyValue("--d");
        o.a.frags.forEach((f) => {
          const u = document.createElement("div");
          u.className = "marg mark pen";
          u.style.cssText = `left:${f.x}px;top:${f.y + f.h - 3}px;--r:0deg;--d:${d}`;
          u.innerHTML = svg(Math.ceil(f.w), 10, `<path d="${wavyLine(f.w, r)}" pathLength="1"/>`);
          layer.appendChild(u);
        });
        layer.appendChild(leader(sx, sy, Math.min(o.a.x + 6, sx - 12), o.a.y, d, r));
      });

      // red-pencil marks on phrases
      $$("[data-mark]", s).forEach((el) => {
        // measure the words, not the box: a grid cell or block can be far wider than its text
        const rg = document.createRange(); rg.selectNodeContents(el);
        const p = pos([...rg.getClientRects()].find((rc) => rc.width > 0) || el.getBoundingClientRect());
        const kind = el.dataset.mark;
        const m = document.createElement("div");
        m.className = "marg mark";
        m.style.setProperty("--r", "0deg");
        m.style.setProperty("--d", (order++ * 0.12).toFixed(2) + "s");
        let inner = "", w, h;
        if (kind === "underline") {
          w = p.w; h = 10;
          inner = `<path d="${wavyLine(w, r)}" pathLength="1"/>`;
          m.style.left = p.x + "px"; m.style.top = p.y + p.h - 2 + "px";
        } else {
          w = p.w + 26; h = p.h + 16;
          inner = `<path d="${wobblyEllipse(w, h, r)}" pathLength="1"/>`;
          m.style.left = p.x - 13 + "px"; m.style.top = p.y - 8 + "px";
        }
        m.innerHTML = svg(Math.ceil(w), Math.ceil(h), inner) + (el.dataset.markNote ? `<span class="mark-note" style="left:${w + 4}px;top:${-14}px;transform:rotate(-6deg)">${el.dataset.markNote}</span>` : "");
        layer.appendChild(m);
        const mx = parseFloat(m.style.left), my = parseFloat(m.style.top);
        obstacles.push({ x: mx, y: my, w, h });
        // the note beside the mark: right, left, above or below, wherever is clear
        const mn = $(".mark-note", m);
        if (mn) {
          const sw = mn.offsetWidth, sh = mn.offsetHeight;
          const spots = [[w + 4, -14], [-(sw + 4), -14], [w + 4, h - 10], [-(sw + 4), h - 10], [(w - sw) / 2, -sh], [(w - sw) / 2, h], [w + 4, -sh - 6], [-(sw + 4), -sh - 6]];
          const near = grid(span(5, 14), span(5, 14)).map(([dx, dy]) => [w + 4 + dx, -14 + dy]);
          const b = fit({ x: mx, y: my }, sw, sh, spots.concat(near));
          mn.style.left = b.x - mx + "px"; mn.style.top = b.y - my + "px";
        }
      });

      // pencil doodles
      $$("[data-doodle]", s).forEach((el) => {
        const dd = DOODLES[el.dataset.doodle];
        if (!dd) return;
        const p = pos(el.getBoundingClientRect());
        const [ox, oy] = (el.dataset.doodleAt || "0,0").split(",").map(Number);
        const m = document.createElement("div");
        m.className = "marg doodle";
        m.style.setProperty("--r", ((r() - 0.5) * 14).toFixed(1) + "deg");
        m.style.setProperty("--d", (order++ * 0.12).toFixed(2) + "s");
        // offsets are authored for the 850px sheet; keep them on a narrow one
        m.style.left = Math.max(0, Math.min(p.x + ox, W - dd.w - 6)) + "px";
        m.style.top = p.y + oy + "px";
        m.innerHTML = svg(dd.w, dd.h, `<path d="${dd.d}" pathLength="1"/>`) + (el.dataset.doodleCap ? `<span class="cap">${el.dataset.doodleCap}</span>` : "");
        layer.appendChild(m);
        const b = fit({ x: parseFloat(m.style.left), y: parseFloat(m.style.top) }, m.offsetWidth, m.offsetHeight, DOODLE_MOVES);
        m.style.left = b.x + "px"; m.style.top = b.y + "px";
      });
    });
    sheets.forEach((s) => (s.style.transform = ""));
  }

  /* ------------------------------------------------------------- ?fit */
  // How each sheet was filled, drawn over it: the empty space, the block that
  // didn't fit and by how much it missed, what was shrunk or spaced, notes the
  // stack pushed off their line, and what to try. Mockup / authoring aid only.
  function fitOverlay(sheets) {
    $$(".fit-layer").forEach((e) => e.remove());
    if (!paged) return;
    sheets.forEach((s) => (s.style.transform = "none"));
    const MEDIA = ".photo, .photos, .video, .i-fig";
    const what = (b) =>
      b.matches(".photos") ? "the photo pair" : b.matches(".photo") ? "the photo" : b.matches(".video") ? "the video"
      : b.matches(".i-fig") ? "the figure" : b.matches("table") ? "the table" : b.matches("ol, ul") ? "the list"
      : b.matches(".i-code") ? "the code listing" : b.matches("[data-keep]") ? "the kept group" : b.matches("h1, h2, h3") ? "the heading"
      : b.matches(".i-careful") ? "the careful box" : b.matches(".i-pull") ? "the pull quote" : b.matches("aside") ? "the attachments"
      : b.matches(".i-endmatter") ? "the end matter (footnotes, previous / next)"
      : b.matches("p") ? `the paragraph "${b.textContent.trim().slice(0, 28)}…"` : "the next block";
    sheets.forEach((s, si) => {
      const inner = $(".sheet-inner", s), flow = $(".flow", s);
      const ir = inner.getBoundingClientRect();
      const P = (el) => { const r = el.getBoundingClientRect(); return { x: (r.left - ir.left) / z, y: (r.top - ir.top) / z, w: r.width / z, h: r.height / z }; };
      const layer = document.createElement("div");
      layer.className = "fit-layer"; layer.setAttribute("aria-hidden", "true");
      inner.appendChild(layer);
      const add = (cls, r, html) => {
        const d = document.createElement("div");
        d.className = cls;
        d.style.cssText = `left:${r.x}px;top:${r.y}px;` + (r.w != null ? `width:${r.w}px;height:${r.h}px` : "");
        if (html) d.innerHTML = html;
        layer.appendChild(d);
        return d;
      };
      const fr = P(flow);
      // the empty space: below the last block, or above end matter pinned to the foot
      let used = fr.y, end = fr.y + fr.h;
      for (const k of flow.children) {
        if (k.matches(".blank-fill, .notes-fill")) continue;
        if (k.matches(".i-endmatter")) { const c = [...k.children].find((c) => !c.matches(".blank-fill")); if (c) end = P(c).y; break; }
        const r = P(k); used = Math.max(used, r.y + r.h);
      }
      const free = Math.max(0, Math.round(end - used));
      if (free > 6) add("fit-box free", { x: fr.x, y: used, w: fr.w, h: end - used });
      const lines = [`<b>sheet ${si + 1}</b> · ${Math.round(100 * (1 - free / fr.h))}% full · ${free}px free`];
      // what happened at this sheet's foot
      fitLog.filter((e) => e.sheet === si).forEach((e) => {
        const b = e.block, name = what(b);
        if (e.shrunk) { lines.push(`${name} shrank to ${e.shrunk}% to stay here`); add("fit-box shrunk", P(b)); return; }
        const tips = [];
        if (e.h > fr.h - 4) tips.push("it's taller than a whole sheet: shrink it, or split it");
        const need = Math.floor((100 * (e.room - 6)) / e.h);
        if (b.matches("[data-shrink]")) tips.push(need > 20 ? `{shrink} couldn't save it: it would need about ${need}%. Try <code>{shrink=${need}%}</code>, or let it go` : "{shrink} couldn't save it: there's almost no room left");
        if (b.matches(MEDIA) && !b.matches("[data-shrink]")) {
          const at = Math.floor((100 * (e.room - 6)) / e.h);
          if (at >= 60) tips.push(`add <code>{shrink}</code> and it stays here at about ${at}%`);
        }
        if (e.miss <= 48) tips.push(`it missed by only ${e.miss}px: <code>{space=-${e.miss <= 12 ? "0.5" : e.miss <= 24 ? "1" : "2"}}</code> on a block above, or trim this sheet`);
        if (e.carried) tips.push(`${what(e.carried)} went with it, so it isn't left alone at the foot`);
        if (!tips.length) tips.push("put a <code>{break}</code> earlier to even the sheets out, or leave it");
        lines.push(`<span class="bad">${name} didn't fit</span>, missed by ${e.miss}px → ${tips.join("; ")}`);
        // and on the sheet it went to
        const ns = sheets[si + 1];
        if (ns) ns.dataset.fitFrom = name;
        b.dataset.fitMoved = si + 1;
      });
      $$("[data-fit-moved]", flow).forEach((b) => {
        const r = P(b);
        add("fit-box moved", r);
        add("fit-tag red", { x: r.x, y: r.y - 20 }, `moved here from sheet ${b.dataset.fitMoved}`);
      });
      $$("[data-space]", flow).forEach((b) => { const r = P(b); add("fit-tag", { x: r.x - 64, y: r.y }, `space ${b.dataset.space}`); });
      $$(".marg.note", inner).forEach((n) => {
        const off = +n.dataset.off || 0;
        if (off <= 40) return;
        const r = P(n);
        add("fit-box moved", r);
        add("fit-tag red", { x: r.x, y: r.y + r.h + 6, w: undefined }, `${off}px below its line: notes crowd here`);
      });
      if (si === sheets.length - 1 && free / fr.h > 0.75) lines.push(`<span class="bad">the last sheet is mostly empty</span> → shrink a photo or tighten earlier sheets to save it`);
      add("fit-tag sum", { x: fr.x, y: Math.min(used + 6, fr.y + fr.h - 20) }, lines.join("<br>"));
    });
    sheets.forEach((s) => (s.style.transform = ""));
  }

  // End matter (footnotes, previous / next) settles at the foot of its sheet,
  // just above the form footer, however much room the entry left. Padding,
  // not margin, so the block above can't swallow part of the push; measured
  // with the sheet untilted; redone whenever the content above changes size.
  // On the indie pages a big gap above it gets the "left intentionally blank"
  // notice, same as a sheet that broke early.
  const BLANK_MIN = 168;
  function pinEndMatter() {
    $$(".i-endmatter").forEach((em) => {
      em.style.paddingTop = "";
      $$(":scope > .blank-fill", em).forEach((b) => b.remove());
      const f = em.parentElement, sh = em.closest(".sheet");
      if (pile.classList.contains("unpaged") || !f.matches(".flow") || em !== f.lastElementChild) return;
      const tilt = sh.style.transform;
      sh.style.transform = "none";
      const base = parseFloat(getComputedStyle(em).paddingTop) || 0;
      const left = Math.floor((f.getBoundingClientRect().bottom - em.getBoundingClientRect().bottom) / z) - 1;
      sh.style.transform = tilt;
      if (left <= 0) return;
      if (document.body.classList.contains("indie") && left >= BLANK_MIN) {
        const nf = document.createElement("div");
        nf.className = "blank-fill";
        nf.setAttribute("aria-hidden", "true");
        nf.style.cssText = `height:${left}px;margin:0`;
        nf.innerHTML = `<span>Section left intentionally blank</span>`;
        em.prepend(nf);
      } else em.style.paddingTop = base + left + "px";
    });
  }

  // Anything that changes a sheet's layout after the first pass (fonts, barcodes,
  // a narrower window, the livery switch) re-places the marginalia.
  function keepMarginaliaInPlace(sheets) {
    const seen = new Map();
    let t;
    const ro = new ResizeObserver((entries) => {
      let changed = false;
      for (const e of entries) {
        const size = `${Math.round(e.contentRect.width)}x${Math.round(e.contentRect.height)}`;
        if (seen.has(e.target) && seen.get(e.target) !== size) changed = true;
        seen.set(e.target, size);
      }
      if (!changed) return;
      clearTimeout(t);
      t = setTimeout(() => { pinEndMatter(); renderMarginalia(sheets); if (FIT) fitOverlay(sheets); }, 80);
    });
    // paged flows are fixed-height, so watch the blocks inside them too
    $$(".flow, .flow > :not(.marg)").forEach((f) => ro.observe(f));
  }

  /* -------------------------------------------------------- the switch */
  function wireToggle() {
    const btn = $(".marg-toggle, [data-marg-toggle]");
    const set = (on) => {
      root.classList.toggle("marginalia", on);
      if (btn && btn.type === "checkbox") btn.checked = on;
      else if (btn) btn.setAttribute("aria-checked", on);
    };
    set(false); // off, and there's no switch for them any more
    if (btn) btn.addEventListener("click", () => set(!root.classList.contains("marginalia")));
  }

  /* -------------------------------------------------------------- boot */
  function addHandFilter() {
    const d = document.createElement("div");
    d.innerHTML = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="ff-hand" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="2" seed="9"/><feDisplacementMap in="SourceGraphic" scale="2.2" xChannelSelector="R" yChannelSelector="G"/></filter></svg>`;
    document.body.prepend(d.firstElementChild);
  }

  /* -------------------------------------------------------------- anchors */
  // The browser jumps to #about before the sheets are dealt out, and its sums
  // don't allow for the sticky pile. Work out where the heading really sits:
  // measure with the pile unstuck, then don't scroll so far that the next
  // sheet slides over it (the last sheet has nothing coming over it).
  function anchorY(el) {
    const sheets = $$(".pile .sheet");
    const sheet = el.closest(".sheet");
    const stick = sheet ? parseFloat(getComputedStyle(sheet).top) || 0 : 0;
    sheets.forEach((s) => (s.style.position = "static"));
    const want = el.getBoundingClientRect().top + scrollY - 28;
    const sheetTop = sheet ? sheet.getBoundingClientRect().top + scrollY : 0;
    sheets.forEach((s) => (s.style.position = ""));
    const last = !sheet || sheet === sheets[sheets.length - 1];
    return Math.max(0, last ? want : Math.min(want, sheetTop - stick));
  }
  const hashTarget = (hash) => {
    try { return hash.length > 1 && document.getElementById(decodeURIComponent(hash.slice(1))); } catch { return null; }
  };
  let anchored = null; // where we put the reader, so a late re-pin can follow if they haven't moved
  function goToHash(smooth) {
    const el = hashTarget(location.hash);
    if (!el) return;
    anchored = Math.round(anchorY(el));
    scrollTo({ top: anchored, behavior: smooth && !matchMedia("(prefers-reduced-motion: reduce)").matches ? "smooth" : "instant" });
  }
  // after late layout shifts (toys, images), land again unless the reader has scrolled away
  const settleHash = () => { if (anchored !== null && Math.abs(scrollY - anchored) < 4) goToHash(false); };
  // links to a spot on this same page go through the same sums
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[href*='#']");
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target) return;
    const u = new URL(a.href);
    if (u.origin + u.pathname + u.search !== location.origin + location.pathname + location.search || !hashTarget(u.hash)) return;
    e.preventDefault();
    if (u.hash !== location.hash) history.pushState(null, "", u.hash);
    goToHash(true);
  });
  addEventListener("popstate", () => goToHash(false));

  // An entry's title stays on one line: a title too long for the sheet comes
  // down in size until it fits, but no smaller than 70% (past that it wraps).
  // "title_size:" in the front matter sets it by hand and is left alone.
  // Run after pagination: a smaller title only ever frees space.
  function fitTitles() {
    $$("h1.i-title").forEach((h) => {
      if (h.closest(".i-hero") || h.style.fontSize) return;
      const base = parseFloat(getComputedStyle(h).fontSize);
      h.style.whiteSpace = "nowrap";
      const need = h.scrollWidth, room = h.clientWidth;
      h.style.whiteSpace = "";
      if (need <= room) return;
      h.style.fontSize = Math.max(base * 0.7, Math.floor(base * room / need * 10) / 10 - 0.5) + "px";
    });
  }

  const toysSrc = document.currentScript && document.currentScript.dataset.toys;

  // the handwriting face is only requested once a note exists, so ask for it up front
  const fontsReady = document.fonts
    ? Promise.all([document.fonts.load('24px "Reenie Beanie"').catch(() => {}), document.fonts.ready])
    : Promise.resolve();
  fontsReady.then(() => {
    addHandFilter();
    wireToggle();
    let sheets;
    if (paged) {
      layout();
      sheets = paginate();
      addEventListener("resize", () => {
        if (innerWidth < NARROW) location.reload(); else layout();
      });
    } else {
      sheets = [proto];
      addEventListener("resize", () => { if (innerWidth >= NARROW) location.reload(); });
    }
    fitTitles();
    renderMarginalia(sheets);
    if (FIT) fitOverlay(sheets);
    keepMarginaliaInPlace(sheets);
    goToHash(false);
    // the page is in its final shape: a page-to-page transition waiting on it can run (vt.js)
    root.dataset.paged = "";
    document.dispatchEvent(new Event("ff:paged"));
    const s = document.createElement("script");
    s.src = toysSrc || "assets/toys.js";
    // toys and late images can still nudge the layout: settle the end matter again
    s.onload = () => requestAnimationFrame(() => { pinEndMatter(); settleHash(); });
    document.body.appendChild(s);
    if (document.readyState === "complete") { pinEndMatter(); settleHash(); }
    else addEventListener("load", () => { pinEndMatter(); settleHash(); });
  });
})();
