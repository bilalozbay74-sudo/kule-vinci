// Piksel çizim yardımcıları. Her şey "sanat pikseli" biriminde, tam sayı koordinatlarla çizilir.
import { glyph, upper, measure, SPACE_W } from './font.js';

export const INK = '#16131f'; // kontur rengi

export function makeCanvas(w, h) {
  const c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h });
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

export function parseColor(c) {
  if (c[0] === '#') {
    const n = parseInt(c.slice(1, 7), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const m = c.match(/-?\d+(\.\d+)?/g) || [0, 0, 0];
  return [+m[0], +m[1], +m[2]];
}
export const rgb = ([r, g, b]) => `rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})`;
export function shadeC(c, amt) {
  const f = v => Math.max(0, Math.min(255, Math.round(v + amt * 255)));
  return rgb(parseColor(c).map(f));
}
export function mixC(a, b, t) {
  const A = parseColor(a), B = parseColor(b);
  return rgb(A.map((v, i) => v + (B[i] - v) * t));
}

// 1 piksellik dış kontur ekler (kanvas 2 piksel büyür)
export function outlined(src, color = INK) {
  const w = src.width, h = src.height;
  const sctx = src.getContext('2d');
  const s = sctx.getImageData(0, 0, w, h).data;
  const [c, ctx] = makeCanvas(w + 2, h + 2);
  const out = ctx.createImageData(w + 2, h + 2);
  const [r, g, b] = parseColor(color);
  const op = (x, y) => x >= 0 && y >= 0 && x < w && y < h && s[(y * w + x) * 4 + 3] > 100;
  for (let y = -1; y <= h; y++) {
    for (let x = -1; x <= w; x++) {
      const o = ((y + 1) * (w + 2) + (x + 1)) * 4;
      if (op(x, y)) {
        const i = (y * w + x) * 4;
        out.data[o] = s[i]; out.data[o + 1] = s[i + 1]; out.data[o + 2] = s[i + 2]; out.data[o + 3] = 255;
      } else if (op(x - 1, y) || op(x + 1, y) || op(x, y - 1) || op(x, y + 1)) {
        out.data[o] = r; out.data[o + 1] = g; out.data[o + 2] = b; out.data[o + 3] = 255;
      }
    }
  }
  ctx.putImageData(out, 0, 0);
  return c;
}

// Bresenham çizgisi
export function line(ctx, x0, y0, x1, y1, color) {
  x0 |= 0; y0 |= 0; x1 |= 0; y1 |= 0;
  ctx.fillStyle = color;
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  for (let n = 0; n < 2000; n++) {
    ctx.fillRect(x0, y0, 1, 1);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
}

// ---- metin ----
const textCache = new Map();
function textCanvas(str, scale, color, outline) {
  const key = `${str}|${scale}|${color}|${outline}`;
  let c = textCache.get(key);
  if (c) return c;
  if (textCache.size > 400) textCache.clear();
  const s = upper(str);
  const w = Math.max(1, measure(s)), top = 2, h = 7 + top + 2;
  const [raw, ctx] = makeCanvas(w, h);
  ctx.fillStyle = color;
  let x = 0;
  for (const ch of s) {
    if (ch === ' ') { x += SPACE_W + 1; continue; }
    const g = glyph(ch) || glyph('?');
    for (const [px, py] of g.pixels) ctx.fillRect(x + px, top + py, 1, 1);
    x += g.w + 1;
  }
  let base = outline ? outlined(raw, outline) : raw;
  if (outline) {
    // alta 1 piksel gölge
    const [sh, sctx] = makeCanvas(base.width, base.height + 1);
    sctx.globalAlpha = 0.45;
    sctx.drawImage(base, 0, 1);
    sctx.globalAlpha = 1;
    sctx.drawImage(base, 0, 0);
    base = sh;
  }
  if (scale !== 1) {
    const [big, bctx] = makeCanvas(base.width * scale, base.height * scale);
    bctx.drawImage(base, 0, 0, base.width * scale, base.height * scale);
    base = big;
  }
  c = { canvas: base, ox: (outline ? 1 : 0) * scale, oy: (top + (outline ? 1 : 0)) * scale };
  textCache.set(key, c);
  return c;
}

// (x, y): hizalamaya göre sol/orta/sağ, y gövdenin üst kenarı
export function drawText(ctx, str, x, y, { scale = 1, color = '#ffffff', outline = INK, align = 'left', alpha = 1 } = {}) {
  if (alpha <= 0) return;
  const t = textCanvas(str, scale, color, outline);
  const w = measure(str, scale);
  let lx = x;
  if (align === 'center') lx = x - Math.floor(w / 2);
  else if (align === 'right') lx = x - w;
  const prev = ctx.globalAlpha;
  ctx.globalAlpha = prev * Math.min(1, alpha);
  ctx.drawImage(t.canvas, Math.round(lx - t.ox), Math.round(y - t.oy));
  ctx.globalAlpha = prev;
}

// ---- titreşimli (dither) gökyüzü ----
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
const skyCache = new Map();
export function skyCanvas(top, bottom, w, h, bands = 10) {
  const key = `${top}|${bottom}|${w}|${h}`;
  let c = skyCache.get(key);
  if (c) return c;
  if (skyCache.size > 40) skyCache.clear();
  const A = parseColor(top), B = parseColor(bottom);
  const cols = Array.from({ length: bands + 1 }, (_, i) => A.map((v, k) => Math.round(v + (B[k] - v) * (i / bands))));
  const [cv, ctx] = makeCanvas(w, h);
  const img = ctx.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    const f = (y / Math.max(1, h - 1)) * bands;
    const i = Math.min(bands - 1, Math.floor(f)), t = f - i;
    for (let x = 0; x < w; x++) {
      const col = t > BAYER[(y & 3) * 4 + (x & 3)] ? cols[i + 1] : cols[i];
      const o = (y * w + x) * 4;
      img.data[o] = col[0]; img.data[o + 1] = col[1]; img.data[o + 2] = col[2]; img.data[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  skyCache.set(key, cv);
  return cv;
}

// Bir resmi sınırlı renge indirip kenarlarını sertleştirir (gezegenler için)
export function posterize(src, levels = 6) {
  const w = src.width, h = src.height;
  const [c, ctx] = makeCanvas(w, h);
  ctx.drawImage(src, 0, 0);
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data, step = 255 / (levels - 1);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4;
      const th = BAYER[(y & 3) * 4 + (x & 3)];
      for (let k = 0; k < 3; k++) {
        const v = d[o + k] / step, lo = Math.floor(v);
        d[o + k] = Math.min(255, Math.round((v - lo > th ? lo + 1 : lo) * step));
      }
      d[o + 3] = d[o + 3] > 110 ? 255 : 0;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}
