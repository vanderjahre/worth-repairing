// The Markdown library for entries. Standard Markdown, plus:
//   markdown-it-attrs            {…} after an element
//   markdown-it-bracketed-spans  [words]{…}
//   markdown-it-container        ::: careful / photos / pull / keep
//   markdown-it-footnote         text[^1] … [^1]: the note
// and the rules below, which turn the result into the same classes and
// data-attributes the mockup uses, so paper.js, toys.js and media.js work on
// it unchanged. AUTHORING.md lists what you can write.

import fs from "node:fs";
import path from "node:path";
import markdownIt from "markdown-it";
import attrs from "markdown-it-attrs";
import spans from "markdown-it-bracketed-spans";
import container from "markdown-it-container";
import footnote from "markdown-it-footnote";
import { imageSize } from "image-size";
import { highlight } from "./highlight.js";

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// ---- the shorthand ---------------------------------------------------------
// [a drift]{note="…"}   → data-note           (ballpoint note in the margin)
// [76%]{circle="!!"}    → data-mark="circle"  data-mark-note="!!"
// [x]{underline="ha"}   → data-mark="underline" data-mark-note="ha"
// {doodle=gear at="300,-30" cap="next?"} → data-doodle, data-doodle-at, data-doodle-cap
// {break} {keep} {space=-1} {shrink} {shrink=85%}  → the fit controls
// {.steps} on a list    → class i-steps
// {size=60%} {size=300} on a photo → its width (photoHTML)
export function shorthand(list) {
  const out = [];
  for (const [k, v] of list) {
    switch (k) {
      case "note": out.push(["data-note", v]); break;
      case "circle": case "underline":
        out.push(["data-mark", k]);
        if (v) out.push(["data-mark-note", v]);
        break;
      case "doodle": out.push(["data-doodle", v]); break;
      case "at": out.push(["data-doodle-at", v]); break;
      case "cap": out.push(["data-doodle-cap", v]); break;
      case "break": out.push(["data-page-break", ""]); break;
      case "keep": out.push(["data-keep-next", ""]); break;
      case "space": out.push(["data-space", v]); break;
      case "shrink": out.push(["data-shrink", v]); break;
      case "class": out.push(["class", v.split(/\s+/).map((c) => (c === "steps" ? "i-steps" : c)).join(" ")]); break;
      default: out.push([k, v]);
    }
  }
  return out;
}

// "{doodle=bolt at="560,40" .x}" or "shrink space=-1" → [[k, v], …], for
// container info strings and shortcode options, which markdown-it-attrs
// doesn't read.
export function parseAttrs(str = "") {
  const list = [];
  const body = str.trim().replace(/^\{|\}$/g, "");
  for (const m of body.matchAll(/([.#]?[\w-]+)(?:=("[^"]*"|'[^']*'|[^\s}]+))?/g)) {
    let [, k, v = ""] = m;
    v = v.replace(/^["']|["']$/g, "");
    if (k[0] === ".") list.push(["class", k.slice(1)]);
    else if (k[0] === "#") list.push(["id", k.slice(1)]);
    else list.push([k, v]);
  }
  const classes = list.filter(([k]) => k === "class").map(([, v]) => v);
  const rest = list.filter(([k]) => k !== "class");
  return classes.length ? [["class", classes.join(" ")], ...rest] : rest;
}

export const attrString = (list) =>
  list.map(([k, v]) => (v === "" && k.startsWith("data-") ? ` ${k}` : ` ${k}="${esc(v)}"`)).join("");

const take = (token, name) => {
  const i = token.attrIndex(name);
  if (i < 0) return undefined;
  const v = token.attrs[i][1];
  token.attrs.splice(i, 1);
  return v;
};

// ---- photos -----------------------------------------------------------------
// A paragraph that holds only images becomes one taped photo per image:
// ![alt](src "caption"){ratio=4/5 full=big.jpg .wide shrink}
function photoHTML(img, env) {
  const a = img.attrs ? shorthand(img.attrs) : [];
  const get = (k) => (a.find(([n]) => n === k) || [])[1];
  const src = get("src");
  const title = get("title");
  const ratio = get("ratio");
  const full = get("full");
  let width = get("width"), height = get("height");
  const alt = img.children ? img.children.map((c) => c.content).join("") : img.content;

  if (!(width && height)) {
    const local = !/^[a-z]+:|^\//i.test(src) && env?.page?.inputPath;
    if (local) {
      try {
        const size = imageSize(fs.readFileSync(path.resolve(path.dirname(env.page.inputPath), src)));
        width = size.width; height = size.height;
      } catch { /* missing image: let the browser size it */ }
    }
    if (!(width && height) && ratio) {
      const [w, h] = ratio.split("/").map(Number);
      width = 900; height = Math.round((900 * h) / w);
    }
  }

  const fig = [];
  const classes = ["photo", ...(get("class") || "").split(/\s+/).filter(Boolean)];
  fig.push(["class", classes.join(" ")]);
  // {size=60%} or {size=300}: the photo's width, of the text column or in px
  const sz = get("size");
  const style = [];
  if (ratio) style.push(`--ar: ${ratio.split("/").map((s) => s.trim()).join(" / ")}`);
  if (sz) style.push(`width: ${/^\d+(\.\d+)?$/.test(sz) ? sz + "px" : sz}`);
  if (style.length) fig.push(["style", style.join("; ")]);
  for (const [k, v] of a) if (k.startsWith("data-") || k === "id") fig.push([k, v]);

  const imgA = [["src", src]];
  if (full) imgA.push(["data-full", full]);
  if (width && height) imgA.push(["width", String(width)], ["height", String(height)]);
  imgA.push(["alt", alt]);

  return `<figure${attrString(fig)}><div class="print"><img${attrString(imgA)}></div>` +
    (title ? `<figcaption>${esc(title)}</figcaption>` : "") + `</figure>\n`;
}

export function createMarkdown() {
  const md = markdownIt({ html: true, typographer: false })
    .use(spans)
    .use(attrs)
    .use(footnote);

  for (const name of ["careful", "photos", "pull", "keep"]) {
    md.use(container, name, {
      render(tokens, idx) {
        const t = tokens[idx];
        if (t.nesting === -1) return name === "pull" ? "</blockquote>\n" : "</div>\n";
        // markdown-it-attrs has already moved a trailing {…} onto t.attrs
        const extra = [...shorthand(parseAttrs(t.info.trim().slice(name.length))), ...(t.attrs || [])];
        const cls = { careful: "i-careful", photos: "photos", pull: "i-pull", keep: "" }[name];
        const tag = name === "pull" ? "blockquote" : "div";
        const own = extra.filter(([k]) => k !== "class");
        const more = (extra.find(([k]) => k === "class") || [])[1];
        const classAttr = [cls, more].filter(Boolean).join(" ");
        return `<${tag}${classAttr ? ` class="${classAttr}"` : ""}${name === "keep" ? " data-keep" : ""}${attrString(own)}>\n`;
      },
    });
  }

  md.core.ruler.push("ff", (state) => {
    const tokens = state.tokens;
    const env = state.env;

    // 1. shorthand → data-attributes, everywhere
    for (const t of tokens) {
      if (t.attrs) t.attrs = shorthand(t.attrs);
      for (const c of t.children || []) if (c.attrs && c.type !== "image") c.attrs = shorthand(c.attrs);
    }

    // 2. image-only paragraphs → photos
    for (let i = 0; i < tokens.length - 2; i++) {
      const [open, inline, close] = [tokens[i], tokens[i + 1], tokens[i + 2]];
      if (open.type !== "paragraph_open" || inline.type !== "inline" || close.type !== "paragraph_close") continue;
      const kids = (inline.children || []).filter((c) => !(c.type === "softbreak" || (c.type === "text" && !c.content.trim())));
      if (!kids.length || !kids.every((c) => c.type === "image")) continue;
      const html = new state.Token("html_block", "", 0);
      html.content = kids.map((img) => photoHTML(img, env)).join("");
      html.block = true;
      tokens.splice(i, 3, html);
    }

    // 3. the lede: the first paragraph, if it comes before any heading
    for (const t of env?.noLede ? [] : tokens) {
      if (t.type === "heading_open") break;
      if (t.type === "paragraph_open" && t.level === 0) { t.attrJoin("class", "i-lede"); break; }
    }

    // 4. tables: class, caption, highlighted rows, part numbers
    let tr = null, inBody = false, parts = false, firstCell = false;
    for (let i = 0; i < tokens.length; i++) {
      const t = tokens[i];
      if (t.type === "table_open") {
        t.attrJoin("class", "i-table");
        t.meta = { ...(t.meta || {}), caption: take(t, "caption") };
        parts = take(t, "parts") !== undefined;
      } else if (t.type === "tbody_open") inBody = true;
      else if (t.type === "tbody_close") inBody = false;
      else if (t.type === "tr_open") { tr = t; firstCell = true; }
      else if ((t.type === "td_open" || t.type === "th_open") && tr) {
        if (parts && inBody && firstCell) tr.attrSet("data-part", tokens[i + 1].content.trim());
        firstCell = false;
        const cls = take(t, "class");
        if (cls) for (const c of cls.split(/\s+/)) tr.attrJoin("class", c);
        const part = take(t, "part");
        if (part !== undefined) tr.attrSet("data-part", part);
      }
    }

    // 5. containers: the "careful" label, the pull quote's citation
    for (let i = 0; i < tokens.length; i++) {
      const t = tokens[i];
      if (t.type === "container_careful_open") {
        const inline = tokens.slice(i).find((x) => x.type === "inline");
        if (inline) {
          const b = new state.Token("html_inline", "", 0);
          b.content = "<b>careful</b>";
          inline.children.unshift(b);
        }
      }
      if (t.type === "container_pull_open") {
        for (let j = i + 1; j < tokens.length && tokens[j].type !== "container_pull_close"; j++) {
          const x = tokens[j];
          if (x.type === "blockquote_open" || x.type === "blockquote_close") { x.hidden = true; continue; }
          if (x.type !== "inline") continue;
          // "quote\n— cite" in one paragraph: split it at the dash
          const k = x.children.findIndex((c, n) => c.type === "softbreak" && /^\s*—/.test(x.children[n + 1]?.content || ""));
          if (k > -1) {
            const rest = new state.Token("inline", "", 0);
            rest.children = x.children.slice(k + 1);
            rest.content = rest.children.map((c) => c.content).join("");
            x.children = x.children.slice(0, k);
            const o = new state.Token("paragraph_open", "cite", 1);
            const c = new state.Token("paragraph_close", "cite", -1);
            tokens.splice(j + 2, 0, o, rest, c);
            continue;
          }
          if (/^\s*—/.test(x.content) && tokens[j - 1].type === "paragraph_open") {
            tokens[j - 1].tag = "cite"; tokens[j + 1].tag = "cite";
          }
        }
      }
    }

    // 6. footnotes: no <p> inside the notes; code listings get numbers
    let inNote = false, listing = 0;
    for (const t of tokens) {
      if (t.type === "footnote_open") inNote = true;
      if (t.type === "footnote_close") inNote = false;
      if (inNote && (t.type === "paragraph_open" || t.type === "paragraph_close")) t.hidden = true;
      if (t.type === "fence") t.meta = { ...(t.meta || {}), listing: ++listing };
    }
  });

  // ---- renderers -------------------------------------------------------------
  const r = md.renderer.rules;

  r.table_open = (tokens, idx, opts, env, self) => {
    const cap = tokens[idx].meta?.caption;
    return self.renderToken(tokens, idx, opts) + (cap ? `<caption>${esc(cap)}</caption>\n` : "");
  };

  // code listings: "Listing N", file name, language, copy button
  //   ```python title="spindown.py"
  r.fence = (tokens, idx) => {
    const t = tokens[idx];
    const info = t.info.trim();
    const lang = info.split(/\s+/)[0] || "";
    const title = (info.match(/title=("([^"]*)"|'([^']*)'|(\S+))/) || [])
      .slice(2).find((x) => x !== undefined);
    const extra = shorthand(parseAttrs(info.replace(/^\S+/, "").replace(/title=("[^"]*"|'[^']*'|\S+)/, "")));
    return `<figure class="i-code"${attrString(extra)}><figcaption class="bar"><b>Listing ${t.meta.listing}</b>` +
      (title ? `<span>${esc(title)}</span>` : "<span></span>") +
      (lang ? `<span class="lang">${esc(lang)}</span>` : "") +
      `<button class="copy" type="button">copy</button></figcaption>` +
      `<pre><code>${highlight(t.content, lang)}</code></pre></figure>\n`;
  };

  // footnotes, in the mockup's markup. The layout lifts the notes section
  // into the end matter.
  const fnId = (tokens, idx) => String(tokens[idx].meta.id + 1);
  const sub = (tokens, idx) => (tokens[idx].meta.subId > 0 ? `:${tokens[idx].meta.subId}` : "");
  r.footnote_ref = (tokens, idx) => {
    const n = fnId(tokens, idx);
    return `<sup class="fn"><a href="#fn${n}" id="fnref${n}${sub(tokens, idx)}" aria-label="Note ${n}">${n}</a></sup>`;
  };
  r.footnote_block_open = () => `<section class="i-notes" aria-labelledby="fn-h">\n<h2 class="i-notes-h" id="fn-h">Footnotes</h2>\n<ol>\n`;
  r.footnote_block_close = () => `</ol>\n</section>\n`;
  r.footnote_open = (tokens, idx) => `<li id="fn${fnId(tokens, idx)}">`;
  r.footnote_close = () => `</li>\n`;
  r.footnote_anchor = (tokens, idx) =>
    ` <a class="back" href="#fnref${fnId(tokens, idx)}${sub(tokens, idx)}" aria-label="Back to the text">↩</a>`;

  return md;
}
