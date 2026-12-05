/* ==========================================================================
   WORTH REPAIRING — entries.js (mockup)
   The register of everything on file, newest first, one sheet at a time:
   ?p=2 is the second sheet. In the real site this is an Eleventy collection
   paginated at build time (pagination.size = PER); here it's dummy data.
   Load before paper.js so the list is built before the page is paged.
   ========================================================================== */
(() => {
  // [date, division, title, kind, href]
  const ENTRIES = [
    ["2026.12.03", "AMR", "Restoring a London-pattern anvil", "service report", "indie-report.html"],
    ["2026.11.26", "AMR", "Spark field", "interactive demo", "demo.html"],
    ["2026.11.18", "RCD", "On keeping tools you no longer use", "essay"],
    ["2026.11.09", "TNR", "Felt pincushion hedgehogs", "field report"],
    ["2026.10.30", "RMD", "Bench grinder: bearings and a rewire", "service report", "indie-entry.html"],
    ["2026.10.21", "AMR", "A drift for punching hot holes", "technical note"],
    ["2026.10.12", "RCD", "Notes from a slow month", "essay"],
    ["2026.10.02", "RMD", "Sharpening a hand plane that fought back", "service report"],
    ["2026.09.22", "TNR", "Felted desk creatures, batch 3", "field report"],
    ["2026.09.12", "SFD", "The Lighthouse Ministry reminds you", "public bulletin"],
    ["2026.09.01", "AMR", "Quenching oils, compared badly", "technical note"],
    ["2026.08.24", "RCD", "What the workshop smells like", "essay"],
    ["2026.08.14", "RMD", "Workbench vise: new jaws", "service report"],
    ["2026.08.03", "SFD", "Ration cards for the Moon Colony", "public bulletin"],
    ["2026.07.21", "AMR", "Forge scale and its many colours", "technical note"],
    ["2026.07.10", "TNR", "Tiny cardboard looms", "field report"],
    ["2026.06.29", "RMD", "A drill press that wouldn't stop", "service report"],
    ["2026.06.18", "SFD", "Notice: the river has been rescheduled", "public bulletin"],
    ["2026.06.02", "RMD", "Penetrating oils, ranked", "technical note"],
    ["2026.05.24", "RCD", "Half-finished projects, an inventory", "essay"],
    ["2026.05.10", "AMR", "First forge weld, mostly successful", "field report"],
    ["2026.04.28", "TNR", "Needle felting, a beginner's notes", "technical note"],
    ["2026.04.15", "RMD", "Restoring a cast-iron pan", "service report"],
    ["2026.04.02", "SFD", "Recruitment poster, Department of Fog", "public bulletin"],
    ["2026.03.22", "AMR", "Coal vs. propane: an unfair comparison", "technical note"],
    ["2026.03.11", "RCD", "Why the divisions exist", "essay"],
    ["2026.02.27", "RMD", "Rehandling a hatchet", "service report"],
    ["2026.02.14", "TNR", "Valentine automata, batch 1", "field report"],
    ["2026.02.02", "AMR", "Building a side-blast forge", "field report"],
    ["2026.01.19", "SFD", "A census of imaginary towns", "public bulletin"],
    ["2026.01.01", "RCD", "Recalibration procedure, annual", "essay"],
    ["2025.12.14", "RMD", "Grandfather's oilstone, flattened", "service report"],
    ["2025.12.01", "TNR", "Paper snowflakes, engineered", "technical note"],
    ["2025.11.17", "AMR", "Hardening and tempering, in pictures", "technical note"],
    ["2025.11.02", "TNR", "Paper automata, batch 2", "field report"],
    ["2025.10.20", "RCD", "Tools I was wrong about", "essay"],
    ["2025.10.09", "TNR", "On making small things", "technical note"],
    ["2025.09.24", "RMD", "A bandsaw tyre swap", "service report"],
    ["2025.09.08", "AMR", "Reading the colour of hot steel", "technical note"],
    ["2025.08.21", "TNR", "Paper automata, batch 1", "field report"],
    ["2025.08.05", "RCD", "Starting a workshop log", "essay"],
    ["2025.07.19", "RMD", "Fixing a wobbly stool, properly", "service report"],
    ["2025.07.02", "RCD", "Hello", "essay"],
  ];
  // the list says how many rows fit on its sheet (data-per), and a division
  // page says whose entries it wants (data-division); both are plain attributes
  // so an Eleventy template can set them the same way
  const list = document.querySelector("[data-register]");
  if (!list) return;
  const PER = +list.dataset.per || 15;
  const only = (list.dataset.division || "").toUpperCase();
  const rows = only ? ENTRIES.filter((e) => e[1] === only) : ENTRIES;
  const HREF = { "report.html": "indie-report.html" };

  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const pages = Math.max(1, Math.ceil(rows.length / PER));
  const params = new URLSearchParams(location.search);
  const p = Math.min(pages, Math.max(1, parseInt(params.get("p"), 10) || 1));
  const slice = rows.slice((p - 1) * PER, p * PER);

  list.innerHTML = slice.length
    ? slice.map(([d, div, t, kind, href]) => {
        const url = HREF[href] || href || "#";
        return `<li><span class="d">${d}</span><span><a href="${url}"${url === "demo.html" ? " data-demo" : ""}>${esc(t)}</a><span class="kind">${esc(kind)}</span></span><span class="c" data-division="${div.toLowerCase()}">${div}</span></li>`;
      }).join("")
    : `<li class="none"><span></span><span>nothing on file yet</span><span></span></li>`;

  // the sheet's own particulars
  const first = (p - 1) * PER + 1, last = first + slice.length - 1;
  const set = (k, v) => document.querySelectorAll(`[data-reg="${k}"]`).forEach((e) => (e.textContent = v));
  set("sheet", `${p} of ${pages}`);
  set("pg", `${p}/${pages}`);
  set("range", rows.length ? `entries ${first} to ${last} of ${rows.length}` : "none yet");
  set("count", `${String(rows.length).padStart(2, "0")} document${rows.length === 1 ? "" : "s"} on file`);
  if (p > 1) document.title = document.title.replace(" · ", `, sheet ${p} · `);

  // newer ◂ ▸ older, keeping the rest of the address (a division page keeps its ?d=)
  const route = document.querySelector("[data-reg='route']");
  if (route) {
    const at = (n) => { const q = new URLSearchParams(params); if (n === 1) q.delete("p"); else q.set("p", n); const qs = q.toString(); return location.pathname.split("/").pop() + (qs ? "?" + qs : ""); };
    const span = (n) => { const s = rows.slice((n - 1) * PER, n * PER); return s.length > 1 ? `${s[0][0]} to ${s[s.length - 1][0]}` : s[0][0]; };
    const newer = p > 1
      ? `<a href="${at(p - 1)}" rel="prev"><span class="label">◂ Newer</span><span class="no">sheet ${p - 1} of ${pages}</span><span class="t">${span(p - 1)}</span></a>`
      : `<a class="none" aria-disabled="true"><span class="label">◂ Newer</span><span class="no">nothing newer on file</span><span class="t">this is the latest</span></a>`;
    const older = p < pages
      ? `<a href="${at(p + 1)}" rel="next"><span class="label">Older ▸</span><span class="no">sheet ${p + 1} of ${pages}</span><span class="t">${span(p + 1)}</span></a>`
      : `<a class="none" aria-disabled="true"><span class="label">Older ▸</span><span class="no">nothing older on file</span><span class="t">that's the first one</span></a>`;
    const all = route.dataset.all ? `<div class="all">${route.dataset.all}</div>` : "";
    route.innerHTML = newer + older + all;
  }
})();
