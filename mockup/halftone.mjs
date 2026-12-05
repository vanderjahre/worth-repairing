// Portrait for the About section (site/assets/profile-halftone.png), from IMG_6941~2.JPG.
// Prep, with ffmpeg (head and shoulders, arms cut by the bottom edge, 640x684):
//   BASE="crop=2950:3154:1631:158,scale=640:684:flags=lanczos,format=rgb24"
//   ffmpeg -i "IMG_6941~2.JPG" -vf "$BASE,format=gray,unsharp=9:9:1.0,gblur=sigma=2.5" -f rawvideo lum.gray
//   ffmpeg -i "IMG_6941~2.JPG" -vf "$BASE,colorchannelmixer=rr=2:rb=-2:gr=2:gb=-2:br=2:bb=-2,gblur=sigma=4,format=gray" -f rawvideo warm.gray
// Two inks, mirrored: CELL=8 WARM0=0.47 node halftone.mjs lum.gray 640 684 ../site/assets/profile-halftone.png warm.gray flip
// One ink, from 1.8G - 0.8R (skin reads darker than the beige wall there, where in plain grey they match):
//   ffmpeg -i "IMG_6941~2.JPG" -vf "$BASE,colorchannelmixer=rr=-0.8:rg=1.8:rb=0:gr=-0.8:gg=1.8:gb=0:br=-0.8:bg=1.8:bb=0,format=gray,unsharp=9:9:1.0,gblur=sigma=2.5" -f rawvideo skin.gray
//   MONO=1 LEVELS=5,165,1.35 node halftone.mjs skin.gray 640 800 ../site/assets/profile-halftone-1c.png
// Two-colour halftone (black key + one spot colour) of a greyscale raw image,
// written as a transparent PNG. The colour plate sits at its own screen angle
// and is printed slightly out of register, like a cheap two-colour job.
// usage: node halftone3.mjs lum.gray W H out.png [warm.gray] [flip]
// with warm.gray the colour plate prints where the photo is warm (skin), not just where it is dark
import fs from "node:fs";
import zlib from "node:zlib";

const args = process.argv.slice(2);
const FLIP = args.includes("flip");
const [src, Ws, Hs, out, warmSrc] = args.filter((a) => a !== "flip");
const W = +Ws, H = +Hs;
const sampler = (g) => (x, y) => {
  if (FLIP) x = W - 1 - x;
  x = Math.max(0, Math.min(W - 1.001, x)); y = Math.max(0, Math.min(H - 1.001, y));
  const x0 = x | 0, y0 = y | 0, fx = x - x0, fy = y - y0;
  const a = g[y0 * W + x0], b = g[y0 * W + x0 + 1], c = g[(y0 + 1) * W + x0], d = g[(y0 + 1) * W + x0 + 1];
  return ((a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy) / 255;
};
// levels: open the photo up so the wall drops out and the skin sits in the light mids
const applyLevels = (g, lo = 8, hi = 200, gamma = 0.95) => g.map((v) => Math.round(255 * Math.pow(Math.max(0, Math.min(1, (v - lo) / (hi - lo))), 1 / gamma)));
const LV = (process.env.LEVELS || "8,200,0.95").split(",").map(Number);
const lum = sampler(applyLevels(fs.readFileSync(src), ...LV));
const warm = warmSrc ? sampler(fs.readFileSync(warmSrc)) : null;

let seed = 20261203;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const noiseField = (LN) => {
  const lat = Array.from({ length: (LN + 1) * (LN + 1) }, rnd);
  return (x, y) => {
    const u = x / W * (LN - 1), v = y / H * (LN - 1), i = u | 0, j = v | 0, fu = u - i, fv = v - j;
    const s = (t) => t * t * (3 - 2 * t), L = (a, b, t) => a + (b - a) * s(t);
    const at = (a, b) => lat[b * (LN + 1) + a];
    return L(L(at(i, j), at(i + 1, j), fu), L(at(i, j + 1), at(i + 1, j + 1), fu), fv);
  };
};
const clamp01 = (t) => Math.max(0, Math.min(1, t));

// one plate: a dot screen at an angle, its tone curve, its offset on the sheet
function plate({ cell, angle, dark, dx = 0, dy = 0, gain = 1.08, from = lum }) {
  const ca = Math.cos(angle * Math.PI / 180), sa = Math.sin(angle * Math.PI / 180);
  const jitter = new Map();
  const jit = (i, j) => { const k = i * 7919 + j; if (!jitter.has(k)) jitter.set(k, 1 + (rnd() - 0.5) * 0.22); return jitter.get(k); };
  const cov = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const X = x - dx, Y = y - dy; // where this plate thinks it is
    const u = (X * ca + Y * sa) / cell, v = (-X * sa + Y * ca) / cell;
    const i0 = Math.floor(u), j0 = Math.floor(v);
    let c = 0;
    for (let di = 0; di <= 1; di++) for (let dj = 0; dj <= 1; dj++) {
      const i = i0 + di, j = j0 + dj, cu = i * cell, cv = j * cell;
      const cx = cu * ca - cv * sa, cy = cu * sa + cv * ca;
      const d = dark(from(cx, cy));
      if (d <= 0.004) continue;
      const r = cell * Math.sqrt(d / Math.PI) * gain * jit(i, j);
      c = Math.max(c, clamp01(r - Math.hypot(X - cx, Y - cy) + 0.5));
    }
    cov[y * W + x] = c;
  }
  return cov;
}

// key (black): shadows and the darker mids only, so the colour carries the face
const keyDark = (l) => { const t = clamp01((0.62 - l) / (0.62 - 0.06)); return t < 0.03 ? 0 : 0.9 * Math.pow(t, 1.05); };
// colour: everything but the palest wall, fairly flat, a warm wash
const colDark = (l) => { const t = clamp01((0.79 - l) / (0.79 - 0.2)); return t < 0.04 ? 0 : 0.66 * Math.pow(t, 0.6); };

// one ink: the key has to carry the skin tones too, so it reaches up into the light mids
const MONO = !!process.env.MONO;
const CELL = +(process.env.CELL || 9); // screen pitch in px
const monoDark = (l) => { const t = clamp01((0.86 - l) / (0.86 - 0.06)); return t < 0.03 ? 0 : 0.88 * Math.pow(t, 0.8); };
const key = plate({ cell: CELL, angle: 45, dark: MONO ? monoDark : keyDark });
// warmth: the beige wall sits near WARM0, skin well above it
const WARM0 = +(process.env.WARM0 || 0.44), WARM1 = +(process.env.WARM1 || 0.69);
const warmDark = (w) => { const t = clamp01((w - WARM0) / (WARM1 - WARM0)); return t < 0.05 ? 0 : 0.6 * Math.pow(t, 0.8); };
const col = MONO ? new Float32Array(W * H) : plate({ cell: CELL, angle: 15, dark: warm ? warmDark : colDark, from: warm || lum, dx: 4, dy: -3, gain: 1.04 });

const KEY = [27, 26, 30], COL = [232, 87, 30]; // --ink, --accent (house orange)
const nKey = noiseField(24), nCol = noiseField(17);
const px = Buffer.alloc(W * H * 4);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const n = y * W + x;
  // tired press: each plate thins in its own patches; the key's roller ran short across one band
  let ik = (0.72 + 0.28 * nKey(x, y)) * (1 - 0.2 * Math.exp(-Math.pow((y - H * 0.71) / (H * 0.03), 2)));
  let ic = 0.66 + 0.34 * nCol(x, y);
  if (rnd() < 0.035) ik *= 0.35;
  if (rnd() < 0.03) ic *= 0.4;
  const ak = clamp01(key[n] * ik), ac = clamp01(col[n] * ic * 0.92);
  // inks are transparent: on paper they multiply. Here: colour down, key over it, mixed where they overlap
  const a = ac + ak - ac * ak;
  if (a <= 0) continue;
  const o = n * 4;
  for (let k = 0; k < 3; k++) {
    const over = KEY[k] * COL[k] / 255; // key printed on top of colour
    const v = (COL[k] * ac * (1 - ak) + KEY[k] * ak * (1 - ac) + over * ak * ac) / a;
    px[o + k] = Math.round(v);
  }
  px[o + 3] = Math.round(255 * a);
}
// stray specks, mostly black, a few orange
for (let s = 0; s < 190; s++) {
  const x = (rnd() * W) | 0, y = (rnd() * H) | 0, r = 0.6 + rnd() * 1.3, C = rnd() < 0.3 ? COL : KEY;
  for (let yy = Math.floor(y - r); yy <= y + r; yy++) for (let xx = Math.floor(x - r); xx <= x + r; xx++) {
    if (xx < 0 || yy < 0 || xx >= W || yy >= H || Math.hypot(xx - x, yy - y) > r) continue;
    const o = (yy * W + xx) * 4;
    if (px[o + 3] > 150) continue;
    px[o] = C[0]; px[o + 1] = C[1]; px[o + 2] = C[2]; px[o + 3] = 150;
  }
}

const crcT = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (buf) => { let c = 0xffffffff; for (const b of buf) c = crcT[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const c = Buffer.alloc(4); c.writeUInt32BE(crc(td));
  return Buffer.concat([len, td, c]);
};
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 6;
const raw = Buffer.alloc(H * (W * 4 + 1));
for (let y = 0; y < H; y++) px.copy(raw, y * (W * 4 + 1) + 1, y * W * 4, (y + 1) * W * 4);
fs.writeFileSync(out, Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0)),
]));
console.log("wrote", out, fs.statSync(out).size, "bytes");
