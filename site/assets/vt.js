/* ==========================================================================
   WORTH REPAIRING — vt.js  (load in <head>, before anything renders)
   Page-to-page transitions, using the browser's cross-document view
   transitions (indie.css opts in with @view-transition):
     forward: the new page's paper slides up and lands on top of the old page
     back:    the current paper falls off the desk, and the index is underneath
   Only the sheets move. They get their own snapshot (a view-transition-name
   on .pile), so nothing around them travels along, not even the divider tabs:
   a whole-page snapshot can't be see-through, and would carry the desk too.
   Browsers without them just navigate. Demos don't opt in, so transit.js
   keeps its own papers-off-the-desk animation for those.
   ========================================================================== */
(() => {
  const root = document.documentElement;
  const BACK = "wr.vt";

  // coming back from a demo: start the pile below the screen (transit.js lifts it)
  if (sessionStorage.getItem("wr.returning")) root.classList.add("arriving");

  const goingBack = (type) => sessionStorage.getItem(BACK) === "back" || type === "traverse";
  const name = (n) => { const p = document.querySelector(".pile"); if (p) p.style.viewTransitionName = n; };

  // the new page: going forward, its paper is the thing that slides in
  addEventListener("pagereveal", (e) => {
    const vt = e.viewTransition;
    const back = goingBack(self.navigation && navigation.activation && navigation.activation.navigationType);
    sessionStorage.removeItem(BACK);
    if (!vt) return;
    vt.types.add(back ? "back" : "forward");
    if (!back) {
      name("incoming");
      vt.finished.finally(() => name(""));
    }
    // The browser shows the new page as soon as it can draw, which can be before
    // paper.js has dealt the text into sheets: a long entry is still one unscaled
    // single-column strip then, and would slide in that way and jump. Hold the
    // transition on its first frame until the sheets are ready (at most a moment).
    if (!root.hasAttribute("data-paged")) {
      vt.ready.then(() => {
        const anims = document.getAnimations().filter((a) => a.effect && a.effect.pseudoElement && a.effect.pseudoElement.startsWith("::view-transition"));
        anims.forEach((a) => a.pause());
        let gone = false;
        const go = () => { if (!gone) { gone = true; requestAnimationFrame(() => anims.forEach((a) => a.play())); } };
        if (root.hasAttribute("data-paged")) go();
        else { document.addEventListener("ff:paged", go, { once: true }); setTimeout(go, 1500); }
      }, () => {});
    }
  });

  // the old page: going back, its paper is the thing that falls away
  addEventListener("pageswap", (e) => {
    const vt = e.viewTransition;
    if (!vt) return;
    const back = goingBack(e.activation && e.activation.navigationType);
    vt.types.add(back ? "back" : "forward");
    if (back) name("outgoing");
  });
  // back again from the browser's page cache: the paper isn't leaving any more
  addEventListener("pageshow", () => name(""));
})();
