// Piksel manzara: şehir silueti katmanları, bulutlar, gezegenler, ikonlar.
import { makeCanvas, shadeC, mixC, posterize, parseColor } from './gfx.js';
import { drawPlanet } from '../planets.js';

function px(ctx, color, x, y, w = 1, h = 1) { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); }
function rnd(n, k) { const a = Math.sin((n + 1) * k) * 43758.5453; return a - Math.floor(a); }
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);

// ---- şehir ----
const cityCache = new Map();
// w: tuval genişliği, h: katman yüksekliği; lit 0..1 gece ışıkları; near: ön katman mı
export function cityLayer(seed, w, h, color, lit, near) {
  const litQ = Math.round(lit * 4) / 4;
  const key = `${seed}|${w}|${h}|${color}|${litQ}`;
  let c = cityCache.get(key);
  if (c) return c;
  if (cityCache.size > 30) cityCache.clear();
  const [cv, ctx] = makeCanvas(w, h);
  const light = shadeC(color, near ? 0.1 : 0.06), dark = shadeC(color, -0.1);
  const winDay = shadeC(color, near ? 0.2 : 0.12), winOff = shadeC(color, -0.06);
  let x = -3, i = 0;
  while (x < w) {
    const bw = (near ? 16 : 12) + Math.floor(rnd(i, seed * 3.1) * (near ? 14 : 12));
    const bh = Math.floor(h * (near ? 0.35 : 0.45) + rnd(i, seed * 7.7) * h * (near ? 0.5 : 0.55));
    const top = h - bh;
    px(ctx, color, x, top, bw, bh);
    px(ctx, light, x, top, 1, bh);
    px(ctx, dark, x + bw - 1, top, 1, bh);
    // çatı
    const roof = Math.floor(rnd(i, seed * 1.9) * 4);
    if (roof === 0) { px(ctx, color, x + 2, top - 3, bw - 4, 3); px(ctx, light, x + 2, top - 3, bw - 4, 1); }
    else if (roof === 1) { px(ctx, color, x + Math.floor(bw / 2), top - 7, 1, 7); px(ctx, '#ff4a4a', x + Math.floor(bw / 2), top - 8, 1, 1); }
    else if (roof === 2 && near) { px(ctx, '#7a5a3a', x + 3, top - 5, 5, 4); px(ctx, '#5c4128', x + 3, top - 1, 1, 1); px(ctx, '#5c4128', x + 7, top - 1, 1, 1); }
    px(ctx, light, x, top, bw, 1);
    // pencereler
    const gx = near ? 3 : 2, gy = near ? 4 : 3;
    for (let wy = top + 3; wy < h - 2; wy += gy) {
      for (let wx = x + 2; wx < x + bw - 2; wx += gx) {
        const r = rnd(i * 977 + wy * 31 + wx, 1.7);
        let col;
        if (litQ > 0.1 && r < 0.42 * litQ + 0.08) col = r < 0.12 ? '#fff1b8' : '#ffc95c';
        else col = litQ > 0.5 ? winOff : winDay;
        px(ctx, col, wx, wy, 1, near ? 2 : 1);
      }
    }
    x += bw + (near ? 1 : 0) + Math.floor(rnd(i, seed * 5.3) * 3);
    i++;
  }
  cityCache.set(key, cv);
  return cv;
}

// ---- bulutlar ----
const CLOUD_SHAPES = [
  [[8, 8, 6], [15, 6, 7], [22, 9, 5], [12, 11, 5]],
  [[7, 7, 5], [13, 5, 6], [19, 8, 5]],
  [[6, 7, 4], [11, 5, 5], [16, 7, 4]],
];
const cloudCache = new Map();
export function cloudSprite(n, tint) {
  const key = `${n}|${tint}`;
  let c = cloudCache.get(key);
  if (c) return c;
  const blobs = CLOUD_SHAPES[n % CLOUD_SHAPES.length];
  const w = 30, h = 16;
  const [cv, ctx] = makeCanvas(w, h);
  const [hi, mid, lo] = tint === 'evening' ? ['#ffd2c4', '#f29bb0', '#a36aa8'] : tint === 'afternoon' ? ['#fff6e0', '#ffe0b0', '#e8b98a'] : ['#ffffff', '#eef4ff', '#c9d9f2'];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let inside = false, depth = 0;
    for (const [bx, by, br] of blobs) {
      const d = ((x + 0.5 - bx) ** 2 + (y + 0.5 - by) ** 2) / (br * br);
      if (d <= 1) { inside = true; depth = Math.max(depth, by - y); }
    }
    if (!inside || y > 12) continue;
    px(ctx, y >= 11 ? lo : depth > 2 ? hi : mid, x, y);
  }
  cloudCache.set(key, cv);
  return cv;
}

// ---- gezegenler ----
const HALO = { sun: ['#ffd23f', '#ff9a1f', '#ff6a00'], venus: ['#fff0c0', '#e8cf8a', '#b89a50'] };
const planetCache = new Map();
export function planetSprite(id, r) {
  r = Math.max(4, Math.round(r / 2) * 2);
  const key = `${id}|${r}`;
  let c = planetCache.get(key);
  if (c) return c;
  if (planetCache.size > 24) planetCache.clear();
  const halo = HALO[id];
  const pad = halo ? Math.round(r * (id === 'sun' ? 0.55 : 0.25)) + 2 : 2;
  const size = (r + pad) * 2;
  const [raw, rctx] = makeCanvas(size, size);
  drawPlanet(rctx, id, size / 2, size / 2, r, 0, 1);
  const body = posterize(raw, id === 'sun' ? 5 : 6);
  const [cv, ctx] = makeCanvas(size, size);
  if (halo) {
    // titreşimli (dither) hale halkaları
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const d = Math.hypot(x + 0.5 - size / 2, y + 0.5 - size / 2) - r;
      if (d < 0 || d > pad) continue;
      const t = d / pad, th = BAYER[(y & 3) * 4 + (x & 3)];
      if (1 - t < th * 1.15) continue;
      px(ctx, halo[t < 0.33 ? 0 : t < 0.66 ? 1 : 2], x, y);
    }
  }
  ctx.drawImage(body, 0, 0);
  c = { canvas: cv, half: size / 2 };
  planetCache.set(key, c);
  return c;
}

// ---- ikonlar (7×7) ----
const ICONS = {
  tap: ['..W....', '..WW...', '..WWWW.', 'W.WWWWW', 'WWWWWWW', '.WWWWW.', '..WWW..'],
  target: ['..RRR..', '.RWWWR.', 'RWRRRWR', 'RWRWRWR', 'RWRRRWR', '.RWWWR.', '..RRR..'],
  spark: ['...Y...', '...Y...', '..YWY..', 'YYWWWYY', '..YWY..', '...Y...', '...Y...'],
  warn: ['...Y...', '..YKY..', '..YKY..', '.YYKYY.', '.YYYYY.', 'YYYKYYY', 'YYYYYYY'],
  boom: ['O..Y..O', '.OYYYO.', '.YRWRY.', 'YYWWWYY', '.YRWRY.', '.OYYYO.', 'O..Y..O'],
  clock: ['..WWW..', '.WWKWW.', 'WWWKWWW', 'WWWKKKW', 'WWWWWWW', '.WWWWW.', '..WWW..'],
  rocket: ['...W...', '..WWW..', '..WBW..', '..WWW..', '.RWWWR.', '.R.O.R.', '...Y...'],
  sun: ['Y..Y..Y', '.Y.Y.Y.', '..OOO..', 'YYOYOYY', '..OOO..', '.Y.Y.Y.', 'Y..Y..Y'],
  house: ['...R...', '..RRR..', '.RRRRR.', 'RRRRRRR', '.WWYWW.', '.WWYWW.', '.WWWWW.'],
};
const ICON_COLORS = { W: '#ffffff', R: '#ff5a5a', Y: '#ffd23f', K: '#16131f', O: '#ff8c1a', B: '#5ab4ff' };
const iconCache = new Map();
export function icon(name) {
  let c = iconCache.get(name);
  if (c) return c;
  const rows = ICONS[name];
  const [cv, ctx] = makeCanvas(9, 9);
  // koyu kontur için önce gölge
  rows.forEach((r, y) => { for (let x = 0; x < 7; x++) if (r[x] !== '.') for (const [dx, dy] of [[0, 1], [1, 0], [2, 1], [1, 2]]) px(ctx, '#16131f', x + dx, y + dy); });
  rows.forEach((r, y) => { for (let x = 0; x < 7; x++) if (r[x] !== '.') px(ctx, ICON_COLORS[r[x]], x + 1, y + 1); });
  iconCache.set(name, cv);
  return cv;
}

export { mixC, parseColor };
