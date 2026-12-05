// Tiny static server for the mockup: node mockup/serve.mjs  →  http://localhost:4173
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL(".", import.meta.url));
const assets = fileURLToPath(new URL("../site/assets/", import.meta.url));
const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".woff2": "font/woff2" };

createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (path.endsWith("/")) path += "index.html";
  // the stylesheets and scripts now live with the site: site/assets
  const base = path.startsWith("/assets/") ? assets : root;
  if (base === assets) path = path.slice("/assets".length);
  const file = normalize(join(base, path));
  if (!file.startsWith(base)) { res.writeHead(403).end(); return; }
  try {
    const data = await readFile(file);
    res.writeHead(200, { "content-type": types[extname(file)] || "application/octet-stream", "cache-control": "no-store" }).end(data);
  } catch {
    res.writeHead(404).end("not found");
  }
}).listen(+process.env.PORT || 4173, function () { console.log(`mockup on http://localhost:${this.address().port}`); });
