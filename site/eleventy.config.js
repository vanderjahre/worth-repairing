// worth repairing: the Eleventy build.
//   npm start        dev server on http://localhost:8080, rebuilds on save
//   npm run build    writes _site/
// Entries are Markdown (content/entries/<slug>/index.md); every page
// is printed on _includes/layouts/base.njk. paper.js paginates in the browser,
// exactly as in the mockup. Setup: README.md. Writing: ../mockup/AUTHORING.md.

import fs from "node:fs";
import path from "node:path";
import rss from "@11ty/eleventy-plugin-rss";
import { createMarkdown, parseAttrs, shorthand, attrString } from "./lib/markdown.js";

const readJSON = (f) => JSON.parse(fs.readFileSync(new URL(f, import.meta.url), "utf8"));

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const oneBlock = (html) => html.replace(/\n\s*\n/g, "\n"); // a blank line would end Markdown's HTML block

// an entry's "verdict:" front matter: was it worth repairing? The stamp under
// the title, the Verdict box in the header and the mark in the lists.
const VERDICTS = {
  yes:    { key: "yes",    word: "Worth repairing", stamp: ["Worth", "repairing"], tiny: "worth it", box: "Worth it" },
  no:     { key: "no",     word: "Not worth it",    stamp: ["Not worth", "repairing"], tiny: "not worth it", box: "Not worth it" },
  barely: { key: "barely", word: "Barely worth it", stamp: ["Barely", "worth it"], tiny: "barely", box: "Barely" },
};
const verdict = (v) => {
  if (v === undefined || v === null || v === "") return null;
  const k = v === true ? "yes" : v === false ? "no" : String(v).trim().toLowerCase();
  if (!VERDICTS[k]) throw new Error(`verdict: "${v}" isn't one of yes, no, barely`);
  return VERDICTS[k];
};

export default function (cfg) {
  const md = createMarkdown();
  cfg.setLibrary("md", md);
  cfg.addFilter("md", (s = "") => md.render(s, { noLede: true })); // Markdown kept in _includes (the about text)
  // no single word left alone on the last line of a paragraph: the last two
  // words are joined by a non-breaking space
  cfg.addFilter("nowidow", (html = "") => html.replace(/ ([^ <>]+)(\s*<\/p>)/g, " $1$2"));
  cfg.addFilter("head", (a = [], n) => a.slice(0, n));
  // the date the site was built: what the header boxes show while nothing is on file
  cfg.addGlobalData("built", () => new Date());
  cfg.addPlugin(rss); // absoluteUrl, htmlToAbsoluteUrls, dateToRfc3339 for feed.njk
  const site = readJSON("./_data/site.json");

  // Stylesheets, scripts and the logo. They live here in site/assets (the
  // mockup's server borrows them). Keep everything the build reads inside
  // site/: a watched folder outside it makes the dev server miss layout edits.
  cfg.addPassthroughCopy("assets");
  // Drafts: an entry with "draft: true" in its front matter shows on the dev
  // server (npm start) with a DRAFT stamp, but the published build (npm run
  // build) leaves its whole folder out: no page, no photos, no place in the
  // lists, the feed or the document numbers.
  const publishing = process.env.ELEVENTY_RUN_MODE === "build";
  const ENTRIES = "content/entries";
  const isDraft = (dir) => {
    for (const f of ["index.md", "index.html"]) {
      const p = path.join(ENTRIES, dir, f);
      if (!fs.existsSync(p)) continue;
      const fm = fs.readFileSync(p, "utf8").match(/^---\r?\n([\s\S]*?)\r?\n---/);
      return !!fm && /^draft:\s*(true|yes)\s*$/im.test(fm[1]);
    }
    return false;
  };
  const folders = fs.readdirSync(ENTRIES, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
  const drafts = publishing ? folders.filter(isDraft) : [];
  for (const d of drafts) cfg.ignores.add(`${ENTRIES}/${d}/**`);
  const live = publishing ? folders.filter((d) => !drafts.includes(d)) : ["*"];
  for (const d of live) {
    // Photos, diagrams and attachments that sit next to an entry
    cfg.addPassthroughCopy(`${ENTRIES}/${d}/**/*.{jpg,jpeg,png,webp,gif,svg,pdf,py,ino,zip,stl,step,txt,csv}`);
    // Scripts, data and media for interactive figures, next to the entry that
    // uses them (only inside an entry's own folder, so entries.11tydata.json
    // stays out of the site)
    cfg.addPassthroughCopy(`${ENTRIES}/${d}/**/*.{js,mjs,json,css,glb,gltf,mp3,wav,mp4,webm}`);
  }
  // The dev server only copies those files when it starts, so it also serves
  // them straight from the entry folders: a photo dropped in while it runs
  // shows up without a restart. (The published build is unaffected.)
  const MIME = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif",
    svg: "image/svg+xml", pdf: "application/pdf", js: "text/javascript", mjs: "text/javascript", json: "application/json",
    css: "text/css", txt: "text/plain", csv: "text/csv", mp3: "audio/mpeg", wav: "audio/wav", mp4: "video/mp4", webm: "video/webm" };
  cfg.setServerOptions({
    middleware: [(req, res, next) => {
      let url;
      try { url = decodeURIComponent((req.url || "").split("?")[0]); } catch { return next(); }
      if (url.startsWith("/entries/") && url.includes("..")) { res.statusCode = 404; return res.end("Not found"); }
      const m = url.match(/^\/entries\/([^/]+)\/(.+\.([a-z0-9]+))$/i);
      const type = m && MIME[m[3].toLowerCase()];
      const file = type && path.resolve(ENTRIES, m[1], m[2]);
      if (!file || !file.startsWith(path.resolve(ENTRIES) + path.sep) || !fs.existsSync(file)) return next();
      res.setHeader("Content-Type", type);
      res.setHeader("Cache-Control", "no-store");
      fs.createReadStream(file).pipe(res);
    }],
  });
  if (drafts.length) console.log(`[worth repairing] drafts left out: ${drafts.join(", ")}`);

  // every entry, oldest first (document numbers count up in this order).
  // index.md for written entries, index.html for demos.
  cfg.addCollection("entries", (c) =>
    c.getFilteredByGlob("content/entries/*/index.{md,html}").sort((a, b) => a.date - b.date));

  // the register: one row per entry, newest first. While site.json has
  // "placeholders": true, the mockup's dummy rows (_data/placeholders.json)
  // are mixed in, unlinked, so the lists look full; set it false to drop them.
  const register = (c) => {
    const real = c.getFilteredByGlob("content/entries/*/index.{md,html}").map((e) => ({
      date: e.date, division: e.data.division, title: e.data.title, kind: e.data.kind,
      url: e.url, demo: e.data.kind === "interactive demo", mark: e.data.index_mark, draft: !!e.data.draft,
      verdict: verdict(e.data.verdict),
    }));
    const fake = site.placeholders
      ? readJSON("./_data/placeholders.json").map((r) => ({ ...r, date: new Date(r.date + "T00:00:00Z"), url: "", placeholder: true }))
      : [];
    return [...real, ...fake].sort((a, b) => b.date - a.date);
  };
  cfg.addCollection("register", register);


  // ---- filters ---------------------------------------------------------------
  cfg.addFilter("ymd", (d) => {
    const x = new Date(d);
    return `${x.getUTCFullYear()}.${String(x.getUTCMonth() + 1).padStart(2, "0")}.${String(x.getUTCDate()).padStart(2, "0")}`;
  });

  // document number: the division and a count within it (RCD-0001)
  const docNo = (entry, all) => {
    if (entry.data.doc) return entry.data.doc;
    const div = entry.data.division;
    const n = all.filter((e) => e.data.division === div).indexOf(entry) + 1;
    return `${div.toUpperCase()}-${String(n).padStart(4, "0")}`;
  };
  cfg.addFilter("entryInfo", (all = [], url) => {
    const me = all.find((e) => e.url === url);
    if (!me) return {};
    const card = (e) => e && { url: e.url, title: e.data.title, doc: docNo(e, all), date: e.date, demo: e.data.kind === "interactive demo" };
    // previous / next run through every entry, whatever the division
    const j = all.indexOf(me);
    return {
      doc: docNo(me, all),
      first: j > 0 ? card(all[0]) : null,
      prev: card(all[j - 1]),
      next: card(all[j + 1]),
      latest: j < all.length - 1 ? card(all[all.length - 1]) : null,
      others: all.filter((e) => e !== me).map((e) => ({ url: e.url, demo: e.data.kind === "interactive demo" })),
    };
  });

  cfg.addFilter("verdict", verdict);
  cfg.addFilter("pad2", (n) => String(n).padStart(2, "0"));
  cfg.addFilter("byDivision", (rows = [], code) => rows.filter((r) => r.division === code));

  // the footnotes section is lifted out of the body into the end matter
  cfg.addFilter("splitNotes", (html = "") => {
    const at = html.indexOf('<section class="i-notes"');
    return at < 0 ? [html, ""] : [html.slice(0, at), html.slice(at)];
  });

  // attachments: size and type from the file next to the entry, unless the
  // front matter gives them
  cfg.addFilter("attachments", (list = [], inputPath) =>
    list.map((a, i) => {
      let size = a.size;
      if (!size) {
        try {
          const b = fs.statSync(path.resolve(path.dirname(inputPath), a.file)).size;
          size = b < 1024 ? "1 KB" : b < 1024 * 1024 ? `${Math.round(b / 1024)} KB` : `${(b / 1048576).toFixed(1)} MB`;
        } catch { size = ""; }
      }
      return { ...a, ix: String.fromCharCode(65 + i), type: path.extname(a.file).slice(1).toUpperCase(), size };
    }));

  // ---- shortcodes ------------------------------------------------------------
  // {% youtube "aqz-KE-bpKQ", "start-up, before and after" %}
  // {% youtube "aqz-KE-bpKQ", "caption", "shrink space=-1" %}
  cfg.addShortcode("youtube", (id, caption = "", opts = "") => {
    const a = shorthand(parseAttrs(opts));
    return `<figure class="video" data-yt="${esc(id)}"${attrString(a)}><div class="print"><div class="frame">` +
      `<img src="https://i.ytimg.com/vi/${esc(id)}/hqdefault.jpg" alt="" loading="lazy">` +
      `<button class="play" type="button" aria-label="Play video: ${esc(caption.replace(/\s*\(.*\)\s*$/, "") || "video")}">` +
      `<span class="disc"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.5v17l14-8.5z"/></svg></span>` +
      `<span class="slip">video · youtube</span></button></div></div>` +
      `<figcaption>${esc(caption)} <small>Plays from YouTube; nothing loads until you press play. ` +
      `<a href="https://www.youtube.com/watch?v=${esc(id)}">Watch on YouTube</a></small></figcaption></figure>`;
  });

  // {% figure "anvil-parts.svg", "fig. 1 · side view" %}: an SVG plate from the
  // entry's folder, inlined so its parts can be hovered. Other files become <img>.
  cfg.addShortcode("figure", function (file, caption = "", opts = "") {
    const a = shorthand(parseAttrs(opts));
    const cls = (a.find(([k]) => k === "class") || [])[1];
    const rest = a.filter(([k]) => k !== "class");
    let inner;
    if (file.endsWith(".svg")) {
      inner = fs.readFileSync(path.resolve(path.dirname(this.page.inputPath), file), "utf8")
        .replace(/<\?xml[^>]*>\s*/, "").trim();
    } else {
      inner = `<img src="${esc(file)}" alt="${esc(caption)}">`;
    }
    return oneBlock(`<figure class="i-fig${cls ? " " + cls : ""}"${attrString(rest)}>\n${inner}\n` +
      (caption ? `<figcaption>${esc(caption)}</figcaption>\n` : "") + `</figure>`);
  });

  return {
    dir: { input: "content", includes: "../_includes", data: "../_data", output: "_site" },
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
  };
}
