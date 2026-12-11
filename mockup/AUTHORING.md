# Writing entries for worth repairing

How a Markdown file becomes a page of sheets, what you can write in it, and the
controls for pushing and pulling content between sheets so each one sits well.

Status markers used below:
- **now**: already works in the mockup (`paper.js` reads the attribute today)
- **proposed**: not built yet; suggested design

---

## 1. How it fits together

```
content/entries/2026-10-30-bench-grinder/
  index.md          ← you write this
  before.jpg …      ← photos sit next to it
        │
        ▼  Eleventy (build time)
  Markdown → HTML, using the same classes and data-attributes as the mockup
  front matter → header fields, doc number, division, route, attachments
        │
        ▼  the browser (paper.js, at load)
  deals the HTML onto 850 × 1100 sheets, places marginalia, adds grime
```

- **Eleventy** turns each `index.md` into one HTML page with the sheet layout
  (`_includes/layouts/entry.njk`: header, document fields, graph paper, footer,
  divider tabs, controls slip). The index, the register, the division pages
  and the RSS feed are built from the same files.
- **paper.js** paginates in the browser. The sheet is a fixed size and scaled
  as a whole, so the page breaks come out the same on every screen. The only
  inputs are the content and the fonts.
- On phones (under 720px wide) there are no sheets: one long paper, notes
  under their paragraphs.

---

## 2. Folder layout and running the build

`site/README.md` has the setup, the commands, the settings and publishing.
In short: `npm install` once, then `npm start` in `site/` for a dev server
on http://localhost:8080 that rebuilds on save.

An entry is a folder: `site/content/entries/<slug>/index.md`, with its
photos, SVG plates and attachments beside it. The folder name is its address
(`standard-interfaces/` becomes /entries/standard-interfaces/); the date comes
from `date:` in the front matter. Name the folder after the topic and leave it
alone once the entry is published.

To work on an entry before it goes out, put `draft: true` in its front matter.
The dev server shows it with a DRAFT stamp; the published build leaves the whole
folder out (page, photos, lists, feed, document numbers). To publish it, delete
that line, set `date:` to the day it goes out, and push. Document numbers count
in date order, so a date earlier than an entry already published renumbers it.

If a published entry ever moves, add its old address to `site/_data/moved.json`
so links to it keep working.

The stylesheets and scripts live in `site/assets`. The mockup pages borrow
them (`mockup/serve.mjs` serves `/assets/` from there), so there is one
paper.js and one stylesheet.

---

## 3. Front matter

```yaml
---
title: "Bench grinder: bearings and a rewire"
date: 2026-10-30
division: rmd                 # rmd | amr | sfd | tnr | rcd
kind: service report          # service report | technical note | field report | essay | public bulletin | interactive demo
took: one long evening        # shown in the meta line
verdict: yes                  # yes | no | barely: was it worth repairing?
attachments:                  # files in the entry's folder
  - { file: grinder-wiring.pdf, what: "the new wiring, switch and strain relief" }
  - { file: spindown.py, what: "listing 1, as a file" }
# optional
title_size: 32                # px; long titles can come down
grime: 1.1                    # this page's grime multiplier (the anvil report is 1.1)
cols: 2                       # start in two columns (default is one)
inspection: true              # adds the stampable inspection record at the end
doc: RMD-SR-0007              # override the document number
---
```

The lede is the first paragraph, if it comes before the first heading.

The **verdict** is the site's signature. It's stamped on the last sheet
(WORTH REPAIRING, NOT WORTH REPAIRING, or BARELY WORTH IT) in a dotted box
beside previous / next, out in the margin's bottom corner, fills a Verdict box
in the header, puts a small "worth it" mark after the title on the index and
in the register, and opens the RSS item with it. Leave it out for anything
that isn't a repair (an essay, a demo) and none of that appears. A "no" is
stamped in black rather than the division colour.

Filled in automatically, so you never type them:
- the document number (`RMD-SR-0001`: division, kind code, count within the
  division by date). The two converted entries keep their mockup numbers with `doc:`.
- "previous / next in this division", in the end matter
- the attachment sizes and file types (give `size: "210 KB"` for a file
  that isn't there yet)
- the sheet count and page numbers

---

## 4. The body: Markdown and what it turns into

The building blocks are standard Markdown plus three common markdown-it plugins:
- `attrs`: `{…}` after an element
- `bracketed-spans`: `[words]{…}`
- `container`: `::: name`

Each line below maps onto an existing mockup component.

| You write | You get |
|---|---|
| `## What showed up` | section heading (never left alone at the foot of a sheet) |
| plain paragraphs | body text |
| `1.` list, then `{.steps}` on the next line | the numbered steps list |
| `![alt text](before.jpg "as it came")` alone in a paragraph | taped photo; the title becomes the caption. Local photos get their size read at build time |
| `…{ratio=4/5}` after the image | photo shape |
| `…{.wide}` after the image | full-width photo |
| `…{full=big.jpg}` after the image | the copy that opens when you click the photo |
| `…{width=900 height=600}` after the image | size for a photo that isn't local (the placeholders), so pagination is right before it loads |
| `::: photos`, two images on their own lines, `:::` | a pair of photos side by side |
| `{% youtube "aqz-KE-bpKQ", "start-up, before and after" %}` | the video print (nothing loads until play) |
| `{% figure "anvil-parts.svg", "fig. 1 · caption" %}` | an SVG plate from the entry's folder, inlined so its parts hover |
| a fenced code block opened with ```` ```python title="spindown.py" ```` | "Listing N" box with copy button; N counts up. Highlights Python, JS, C/Arduino and shell |
| GFM table, a blank line, then `{caption="rebound, before and after"}` | ruled table with a caption |
| `{caption="the parts" parts}` | the first column is the part number, linked to an SVG plate's `data-part` regions |
| `{.hl}` at the end of a table cell | highlights that row |
| `::: pull`, the quote, a blank line, `— who said it`, `:::` | pull quote |
| `::: careful` … `:::` | the boxed "careful" warning; `::: careful {doodle=bolt at="560,40"}` adds a doodle |
| `::: keep` … `:::` | see section 5 |
| `text[^1]`, then `[^1]: the note` anywhere | footnote, collected into the end matter |

The shortcodes take a third argument with the same shorthand, for fit controls:
`{% youtube "id", "caption", "shrink space=-1" %}`.

### Marginalia

Write marginalia in the text. They show when "show my scribbles" is on, which is the default.

| You write | You get |
|---|---|
| `[a drift]{note="$14 at the hardware store"}`, or `` `6203-2RS`{note="…"} `` on code | ballpoint note in the margin, level with that line. The words get a pen underline and a leader runs to the line's end. **now** |
| `[76%]{circle="!!"}` | red-pencil circle, with an optional red note **now** |
| `[phrase]{underline="ha"}` | red-pencil underline, with an optional red note **now** |
| `{doodle=gear at="300,-30" cap="next?"}` at the end of a paragraph | pencil doodle near that paragraph. Doodles: star, spiral, cube, gear, bolt, anvil. **now** |

How marginalia fit into the sheets:
- **When they're placed:** after the sheets are settled. Pushing, pulling,
  shrinking or keeping blocks together never has to account for them. Each
  note follows its words to whatever sheet and line they land on, and the
  margin is rebuilt.
- **Page breaks:** notes never change them. They live in their own margin
  column, so they can't push text onto another sheet.
- **Crowding:** notes stack down the margin if two would collide, and move up
  if they would run off the sheet. `?fit` outlines any note the stack pushed
  more than 40px from its line. Then you move a note to other words, or space
  the text out a little.
- **The margin column:** any document with a note gets it. One without a note
  uses the full width.
- **Red pencil and doodles:** circles and underlines sit on their words.
  Doodles sit near their block and move out of the way of text.

### A whole entry

````markdown
---
title: "Bench grinder: bearings and a rewire"
date: 2026-10-30
division: rmd
kind: service report
took: one long evening
---

A 6-inch bench grinder [from a garage sale]{note="free, if you count the bearings as free"}
that screamed on start-up and buzzed when it ran. New bearings, a new cord and
switch, and it's quiet enough to hear the wheel again.

![The grinder on the bench as it arrived](before.jpg "as it came. $10 and a lot of grease")

## What showed up

It came out of a garage sale box of tools that had clearly lived in a damp shed…
the shaft had about a hair of end play.[^1]

::: photos
![The old bearing next to the new one](bearing.jpg "old one, crunchy"){ratio=4/5}
![The cracked cord](cord.jpg "the tape, both layers of it"){ratio=4/5}
:::

## What I did

1. Pulled the wheels and guards, then split the housing.
2. Pressed the new `6203-2RS`{note="6203-2RS, both sides"} bearings on with a socket.
3. …
{.steps}

::: pull
If it screams, it's the bearings. If it buzzes, it's everything else.

— my grandfather, about most machines
:::

{% youtube "aqz-KE-bpKQ", "start-up, before and after (listen for it)" %}

```python title="spindown.py"
# time how long the wheel keeps humming after the switch goes off
…
```

## Next

Next job is a proper stand… {doodle=gear at="300,-30"}

[^1]: End play is how far the shaft slides along its own length.
````

The two converted entries are the full examples:
`site/content/entries/2026-10-30-bench-grinder/index.md` and
`site/content/entries/2026-12-03-london-anvil/index.md`.

---

## 5. Fitting content to sheets: push and pull

### How the paginator decides (now)

A block counts as fitting when its bottom edge is inside the sheet. The gap after
it doesn't count, so a block that fits with room to spare isn't pushed for the
space below it.


It deals blocks onto a sheet one at a time: paragraphs, headings, photos, lists, tables.
- When a block doesn't fit, the whole block moves to the next sheet.
- A heading left last on a sheet goes with it.
- An early break that leaves 168px or more empty gets "section left intentionally blank".
- The end matter (footnotes, previous/next) sits at the foot of the last sheet.

The decisions depend only on the content, so a fix you make holds on every screen.

### Controls

| Write | Effect | |
|---|---|---|
| `{break}` on a block | start a new sheet here | **now** (`data-page-break`) |
| `{keep}` on a block | keep it on the same sheet as the next block (headings do this already) | **now** (`data-keep-next`) |
| `::: keep` … `:::` | keep a group together on one sheet, e.g. a figure and the paragraph explaining it | **now** (`<div data-keep>`) |
| `{space=+1}` / `{space=-1}` | push a block down, or pull it up, by one grid square (24px); half squares allowed; works inside a kept group too | **now** (`data-space`) |
| `{shrink}` on a photo, figure or video | if it would jump to the next sheet, let it scale down (to 70%) to stay | **now** (`data-shrink`) |
| `{shrink=85%}` | the same, with your own limit | **now** |
| `{split}` on a list or table | allow it to break between items or rows, with "(continued)" on the next sheet | proposed |
| `{nosplit}` | keep it whole, even if the document allows splitting | proposed |
| paragraphs split across sheets | a long paragraph can break between lines, never leaving one line alone at the top or bottom of a sheet | proposed |
| `fit: tight` in front matter | slightly tighter line spacing and gaps for the whole document | proposed |
| automatic "save the last sheet" | if the last sheet would hold only a few lines, retry one step tighter and keep the result if it saves the sheet | proposed |

### Seeing what the fit is doing

- **`?fit` on any page** (**now**): an overlay on each sheet showing:
  - the empty space left at its foot
  - which block got pushed to the next sheet, and by how many pixels it missed
  - one-line suggestions, such as "shrink photo to 88% and it stays on sheet 2" or "the heading on sheet 4 is alone"

  Shrunk blocks get a green outline, notes pushed more than 40px off their line a
  red one. You change the Markdown and reload.
- **Build preflight** (proposed): after Eleventy builds, a headless browser opens every page at the standard sheet size and prints a short report per document. It flags:
  - sheets less than a quarter full
  - a heading alone at the foot of a sheet
  - a note pushed more than 40px from its line
  - a block taller than a whole sheet
  - a sheet count that changed since the last build (so an edit that reflowed an old entry gets noticed)

---

## 6. The build

What `lib/markdown.js` does after markdown-it has parsed an entry:
1. Shorthand → data-attributes, on every element (the tables in section 4).
2. A paragraph holding only images → one `figure.photo` per image.
3. The first paragraph before any heading → `.i-lede`.
4. Tables → `.i-table`, caption, row highlights, part numbers.
5. `::: careful` gets its label; `::: pull` turns the dash line into `<cite>`.
6. Footnotes → the mockup's `sup.fn` and `section.i-notes`; fenced code →
   numbered listings.

The layout lifts the footnotes out of the body into the end matter, after the
attachments and the inspection record, followed by previous / next.

Checked against the mockup at the same window size: both entries break onto
the same sheets (grinder 8, anvil 4), every block sits at the same height,
and the code listing is byte-for-byte the hand-written one. Notes sit a few
pixels apart only because their jitter is seeded from the document number,
which lost its mockup "-indie" suffix.

The other pages, all paginated by paper.js the same way:
- `/`: the index. The latest 8, divisions, about (`_includes/about.md`).
- `/entries/`, `/entries/2/` …: the register, 15 per sheet.
- `/divisions/<code>/`, `/divisions/<code>/2/` …: a division page, 8 per sheet.
- `/write-in/`: the mail-in form.
- `/feed.xml`: Atom feed of the real entries, full text.

Until there are enough real entries, `"placeholders": true` in `site.json`
mixes the mockup's dummy rows into the lists, unlinked. Turn it off before
publishing.

Checked against the mockup at the same window size: index, register, division
pages and write-in land on the same sheets with every block at the same height.

Still to do: photos through `@11ty/eleventy-img` (sized copies, `full=`
made for you).

---

## 7. Suggested order of work

1. ~~Eleventy skeleton: the sheet layout, front matter fields, the attribute shorthand, and the grinder and anvil entries converted~~: done.
2. ~~The index, register, division pages and RSS from the collection~~: done.
3. ~~The `?fit` overlay~~ and ~~`{shrink}`, `::: keep`, `{space=…}`~~: done.
4. Splitting lists, tables and paragraphs across sheets. This is the largest piece.
5. Build preflight.
