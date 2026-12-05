# worth repairing: the site

The Eleventy build for worthrepairing.com. Markdown entries in, a folder of
plain HTML out (`_site/`), which any static host can serve. How to write an
entry is in [`../mockup/AUTHORING.md`](../mockup/AUTHORING.md); this file is
about running and publishing the build.

## 1. Once, on a new machine

1. Install **Node.js 20 or newer** (the LTS from nodejs.org). Check it with:
   ```
   node --version
   ```
2. Get the `function-follows` folder. Everything the build needs is in
   `site/` (stylesheets and scripts are in `site/assets`); `mockup/` is the
   old design sketches and the writing guide.
3. Install the build's packages, from inside `site/`:
   ```
   npm install
   ```
   That reads `package.json` and fills `node_modules/`, which is never
   committed. On a build server, use `npm ci` instead: it installs exactly what
   `package-lock.json` lists.

## 2. Every day

| Command (in `site/`) | What it does |
|---|---|
| `npm start` | builds, serves http://localhost:8080, and rebuilds and reloads the page on every save |
| `npm run build` | builds once into `_site/`. That folder is the whole website |

In the Claude app, the browser pane's launch list has it as **site**.

If a page looks stale or a deleted page is still served, stop the server,
delete `_site/`, and start it again. Eleventy adds files to `_site/` and
never removes old ones.

## 3. Adding an entry

1. Make a folder: `content/entries/2027-01-15-new-vice-jaws/`.
   The folder name is the address: `/entries/2027-01-15-new-vice-jaws/`.
2. Put `index.md` in it, starting with front matter:
   ```yaml
   ---
   title: "New vice jaws"
   date: 2027-01-15
   division: rmd
   kind: service report
   took: an afternoon
   verdict: yes          # yes, no or barely; leave out if it isn't a repair
   ---
   ```
3. Put photos, SVG plates and attachments in the same folder and refer to
   them by file name.
4. Save. The index, the register, the division page and the feed all pick it
   up. Its document number is counted for you (`RMD-SR-0002`, and so on).

A demo is an entry too: an `index.html` instead of `index.md`, with
`layout: false` in its front matter so it's served exactly as written. See
`content/entries/2026-11-26-spark-field/`.

An interactive figure inside a written entry: put the script in the entry's
folder and write the HTML straight into the Markdown.
```html
<figure class="i-fig"><canvas id="spin-down"></canvas>
<figcaption>fig. 2 · spin-down, drag to scrub</figcaption></figure>
<script src="spin-down.js" defer></script>
```
Scripts (`.js`, `.mjs`), data (`.json`, `.csv`), styles and media in an
entry's folder are published next to it. paper.js moves the figure onto its
sheet after the script has run (it moves it, it doesn't copy it, so the
script's references stay good), and fires `resize` whenever it lays the
sheets out again: size the canvas from its box on `resize`, not once at load.
Give ids a prefix unique to the entry, since every entry shares the page with
the site's own scripts.

## 4. Settings you'll want to change

All in `_data/`:

- `site.json`:
  - `url`: the real address. The RSS feed uses it for absolute links.
  - `placeholders`: `true` mixes the mockup's dummy register rows
    (`placeholders.json`, unlinked) into the index, register and division
    pages so they look full. Set it to `false` once there are enough real
    entries.
  - `perRegister`, `perDivision`, `latest`: rows per sheet. They are set to
    what fits on one sheet; `perRegister` must also be changed in
    `content/register.njk`'s `size:` (front matter can't read data).
  - `links`: where the nav points.
- `divisions.json`: the five divisions, their mandates, status, and the
  handwritten note and doodle on their page.
- `_includes/about.md`: the About text on the index.

## 5. Putting it online (GitHub Pages)

The site is published by GitHub Actions: every push to `main` builds
`site/` and publishes `site/_site` to GitHub Pages. The workflow is
`.github/workflows/deploy.yml` in the repository root (the folder holding
`mockup/` and `site/`). Nothing else is needed on GitHub's side except the
Pages settings below.

Links on the site start with `/` (`/assets/site.css`, `/entries/`), so it
has to be served from the root of a domain: worthrepairing.com, not
`<you>.github.io/<repository>/`. Until the domain is pointed at it, the
`github.io` address will look unstyled. That's expected.

**Once:**
1. Make the root folder a git repository and push it to a new GitHub
   repository (public; Pages on a private repository needs a paid plan).
   `.gitignore` keeps `node_modules/`, `_site/`, the raw portrait photos
   and `inspiration/` out.
2. In the repository on GitHub: **Settings → Pages → Build and deployment →
   Source: GitHub Actions**.
3. Same page, **Custom domain**: `worthrepairing.com`, then Save. (With
   Actions publishing, no `CNAME` file is needed.)
4. At your domain registrar, add DNS records for `worthrepairing.com`:
   four `A` records to `185.199.108.153`, `185.199.109.153`,
   `185.199.110.153`, `185.199.111.153`, and a `CNAME` record for `www`
   pointing to `<your-github-username>.github.io`.
5. When GitHub's DNS check passes (minutes to a day), tick **Enforce HTTPS**.

**Every time after:** commit and push. The **Actions** tab shows the build;
the site updates a minute or so after it goes green. A red run means the build
failed and the live site is unchanged; click it to see the error.

The three original sample entries (bench grinder, spark field, anvil) were
moved out of the site to `../sample-entries/`, which git ignores. Open them
as worked examples of every Markdown feature; copy one into
`content/entries/` to see it rendered.

## 6. What's where

```
site/
  content/                    becomes the website
    index.njk                 /            the front page
    register.njk              /entries/    the register, 15 per sheet
    division.njk              /divisions/<code>/  one per division, 8 per sheet
    404.njk                   /404.html    "not on file", for any missing address
    feed.njk                  /feed.xml    Atom feed of real entries
    entries/<date>-<slug>/    one folder per entry
  _includes/
    layouts/base.njk          the paper every page is printed on
    layouts/entry.njk         an entry: header box, end matter, previous/next
    partials/register-row.njk one register row
    about.md                  the About text
  _data/                      site.json, divisions.json, placeholders.json
  assets/                     stylesheets, paper.js and the other scripts, logo
  lib/markdown.js             what the Markdown turns into
  lib/highlight.js            code listing colours
  eleventy.config.js          collections, filters, shortcodes, copied files
```

The pages are paginated in the browser by `paper.js`, exactly as in the
mockup. `?fit` on any page shows how the content landed on the sheets.
