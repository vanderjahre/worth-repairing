/* The Random box under an entry: on each visit it points at a different entry
   (never this one), so it works as an ordinary link, page turn and all. */
(() => {
  document.querySelectorAll("a[data-random]").forEach((a) => {
    let pool = [];
    try { pool = JSON.parse(a.dataset.random); } catch {}
    if (!pool.length) return;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    a.href = pick.url;
    if (pick.demo) a.setAttribute("data-demo", "");
  });
})();
