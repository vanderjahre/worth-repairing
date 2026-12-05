/* ==========================================================================
   WORTH REPAIRING — transit.js
   Some things don't belong on paper. A link marked data-demo clears the
   desk: the sheets in view slide off the bottom of the screen, then the demo
   page fades in. Coming back, the pile slides up to where you left it.
   Native navigation underneath, so every demo keeps its own URL.
   ========================================================================== */
(() => {
  const root = document.documentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const SCROLL = "wr.leftAt", RETURNING = "wr.returning";
  let fallen = [];

  const extras = () => [".tabs", ".i-ctl", ".condition", ".mock-ctl"].map((s) => document.querySelector(s)).filter(Boolean);

  function fall() {
    const vh = innerHeight;
    const sheets = [...document.querySelectorAll(".pile .sheet")]
      .filter((s) => { const r = s.getBoundingClientRect(); return r.bottom > 0 && r.top < vh; })
      .reverse(); // the sheet on top goes first
    fallen = [...sheets, ...extras()];
    fallen.forEach((el, i) => {
      const base = getComputedStyle(el).transform;
      el.dataset.base = base === "none" ? "" : base;
      const rot = (Math.random() - 0.5) * 9, dx = (Math.random() - 0.5) * 80;
      el.style.transition = `transform .7s cubic-bezier(.55, 0, .85, .35) ${i * 70}ms`;
      el.style.transform = `translate(${dx}px, ${vh * 1.3}px) rotate(${rot}deg) ${el.dataset.base}`;
    });
    return 700 + fallen.length * 70;
  }

  // back from a demo via the browser's page cache: the fallen sheets are still down there
  function riseFallen() {
    fallen.forEach((el, i) => {
      el.style.transition = `transform .8s cubic-bezier(.2, .75, .25, 1) ${i * 60}ms`;
      el.style.transform = el.dataset.base || "";
    });
    setTimeout(() => fallen.forEach((el) => { el.style.transition = el.style.transform = ""; }), 900 + fallen.length * 60);
    fallen = [];
  }

  // back from a demo with a fresh page load: the head script set html.arriving
  function riseFresh() {
    const y = +sessionStorage.getItem(SCROLL) || 0;
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => requestAnimationFrame(() => requestAnimationFrame(() => {
      scrollTo(0, y);
      root.classList.add("rising");
      root.classList.remove("arriving");
      setTimeout(() => root.classList.remove("rising"), 1000);
    })));
  }

  if (root.classList.contains("arriving")) { sessionStorage.removeItem(RETURNING); riseFresh(); }
  addEventListener("pageshow", (e) => {
    if (e.persisted && fallen.length) { sessionStorage.removeItem(RETURNING); riseFallen(); }
  });

  // the dog-ear: back to the index. With view transitions (vt.js) the page falls away
  // as it leaves; without them, the sheets fall here first, then we go.
  const crossDocVT = "onpagereveal" in window;
  function backToIndex() {
    sessionStorage.setItem("wr.vt", "back");
    const from = document.referrer && new URL(document.referrer);
    const home = new URL(document.body.dataset.home || "indie.html", location.href); // built pages set data-home
    const go = () => {
      if (from && from.origin === location.origin && from.pathname === home.pathname && history.length > 1) history.back();
      else location.href = home.href;
    };
    if (crossDocVT || reduce) return go();
    sessionStorage.setItem(RETURNING, "1"); // the index lifts its pile back up when it loads
    setTimeout(go, fall());
  }
  document.addEventListener("click", (e) => { if (e.target.closest(".ear")) backToIndex(); });

  // a link to the page you're already on (the logo, on the index) doesn't
  // deal out a second copy of it; it just takes you back to the top
  const bare = (u) => { const x = new URL(u, location.href); x.hash = ""; return x.href; };
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[href]");
    if (!a || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target) return;
    if (new URL(a.href).hash || bare(a.href) !== bare(location.href)) return;
    e.preventDefault();
    scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  });

  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[data-demo]");
    if (!a || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    sessionStorage.setItem(SCROLL, scrollY);
    if (reduce) { location.href = a.href; return; }
    const ms = fall();
    setTimeout(() => (location.href = a.href), ms);
  });
})();
