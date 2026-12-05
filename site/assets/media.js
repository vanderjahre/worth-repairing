/* ==========================================================================
   WORTH REPAIRING — media.js
   Taped video stills: nothing loads from YouTube until the play stamp is
   pressed. Then the print straightens and the player takes the still's place
   (youtube-nocookie, so no cookies until someone actually watches).
   Also: the copy button on code listings, and footnotes lighting up.
   Markup: <figure class="video" data-yt="VIDEO_ID"> … <div class="frame">
   <button class="play">…</button></div> …
   ========================================================================== */
(() => {
  document.addEventListener("click", (e) => {
    const btn = e.target.closest(".video .play");
    if (!btn) return;
    const fig = btn.closest(".video");
    const id = encodeURIComponent(fig.dataset.yt);
    // YouTube refuses to play an embed that can't say which site it's on
    // (error 153). A page opened straight from disk (file://) has no site to
    // name, so there the video opens on YouTube instead.
    if (location.protocol === "file:") { open(`https://www.youtube.com/watch?v=${id}`, "_blank", "noopener"); return; }
    const f = document.createElement("iframe");
    f.referrerPolicy = "strict-origin-when-cross-origin";
    f.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`;
    f.title = btn.getAttribute("aria-label") || "Video";
    f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    f.allowFullscreen = true;
    fig.classList.add("playing");
    btn.replaceWith(f);
    f.focus();
  });

  // photos: click one and the print comes up off the sheet, straightens, and
  // fills the screen while the papers behind fade back. Click again, press Esc
  // or scroll, and it goes back down where it came from. An <img data-full>
  // swaps in a sharper copy once it's up.
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let lifted = null;
  const zoomOf = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--z")) || 1;

  function lift(fig) {
    if (lifted) return;
    const r = fig.getBoundingClientRect();
    const z = zoomOf();
    const w = fig.offsetWidth, h = fig.offsetHeight; // its size on the sheet, before the sheet's zoom
    const tilt = getComputedStyle(fig).getPropertyValue("--tilt").trim() || "0deg";
    // fit the print and the tape hanging off its top corners on screen
    const k = Math.min((innerWidth * 0.9) / (w + 60), (innerHeight * 0.86) / (h + 40));

    const shade = document.createElement("div");
    shade.className = "photo-shade";
    const copy = fig.cloneNode(true);
    copy.classList.add("photo-up");
    if (fig.closest(".photos")) copy.classList.add("from-row"); // keeps its one strip of tape
    copy.removeAttribute("tabindex");
    copy.setAttribute("role", "dialog");
    copy.setAttribute("aria-label", (fig.querySelector("img") || {}).alt || "Photo");
    Object.assign(copy.style, { width: w + "px", margin: "0", left: (innerWidth - w) / 2 + "px", top: (innerHeight - h) / 2 + "px" });
    document.body.append(shade, copy);

    const from = `translate(${r.left + r.width / 2 - innerWidth / 2}px, ${r.top + r.height / 2 - innerHeight / 2}px) scale(${z}) rotate(${tilt})`;
    const to = `translate(0, 0) scale(${k}) rotate(0deg)`;
    const ms = reduce ? 0 : 420;
    fig.style.visibility = "hidden";
    copy.animate([{ transform: from }, { transform: to }], { duration: ms, easing: "cubic-bezier(.2, .8, .25, 1)", fill: "forwards" });
    shade.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms, fill: "forwards" });

    const img = copy.querySelector("img");
    if (img && img.dataset.full) {
      const big = new Image();
      big.onload = () => { img.src = big.src; };
      big.src = img.dataset.full;
    }
    lifted = { fig, copy, shade, from, ms };
    copy.tabIndex = -1;
    copy.focus();
  }

  function drop() {
    if (!lifted) return;
    const { fig, copy, shade, from, ms } = lifted;
    lifted = null;
    const a = copy.animate([{ transform: getComputedStyle(copy).transform }, { transform: from }], { duration: ms * 0.8, easing: "cubic-bezier(.5, 0, .75, .35)", fill: "forwards" });
    shade.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms * 0.8, fill: "forwards" });
    const done = () => { copy.remove(); shade.remove(); fig.style.visibility = ""; fig.focus({ preventScroll: true }); };
    if (ms) a.finished.then(done); else done();
  }

  const liftable = (el) => el && el.closest(".photo:not(.photo-up)");
  document.querySelectorAll(".photo").forEach((f) => {
    f.tabIndex = 0;
    f.setAttribute("role", "button");
    f.setAttribute("aria-label", `Enlarge photo: ${(f.querySelector("img") || {}).alt || ""}`);
  });
  document.addEventListener("click", (e) => {
    if (lifted) { drop(); return; }
    const f = liftable(e.target);
    if (f) lift(f);
  });
  document.addEventListener("keydown", (e) => {
    if (lifted && (e.key === "Escape" || e.key === "Enter" || e.key === " ")) { e.preventDefault(); drop(); return; }
    const f = liftable(document.activeElement);
    if (f && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); lift(f); }
  });
  addEventListener("scroll", () => drop(), { passive: true });
  addEventListener("resize", () => drop());

  // code listings: the copy button on the bar takes the code, not the line numbers
  document.addEventListener("click", (e) => {
    const btn = e.target.closest(".i-code .copy");
    if (!btn) return;
    const text = [...btn.closest(".i-code").querySelectorAll(".ln")].map((l) => l.textContent).join("\n");
    navigator.clipboard.writeText(text).then(() => {
      btn.classList.add("done");
      setTimeout(() => btn.classList.remove("done"), 1400);
    });
  });

  // footnotes: point at a number and its note lights up
  const noteFor = (a) => a && document.getElementById(a.hash.slice(1));
  for (const type of ["pointerover", "focusin"]) document.addEventListener(type, (e) => {
    const n = noteFor(e.target.closest(".fn a"));
    if (n) n.classList.add("lit");
  });
  for (const type of ["pointerout", "focusout"]) document.addEventListener(type, (e) => {
    const n = noteFor(e.target.closest(".fn a"));
    if (n) n.classList.remove("lit");
  });
})();
