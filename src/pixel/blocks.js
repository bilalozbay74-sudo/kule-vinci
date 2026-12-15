// Piksel apartman katı (40×40) ve temel (60×40). Önbellekli küçük kanvaslar döner.
import { makeCanvas, shadeC } from './gfx.js';
import { drawWindowPerson } from './people.js';

export const BLOCK = 40;

function px(ctx, color, x, y, w = 1, h = 1) { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); }

// Aynı katın her zaman aynı görünmesi için küçük sabit rastgelelik
function hash(n, k) { const a = Math.sin((n + 1) * k) * 43758.5453; return a - Math.floor(a); }

function windowAt(ctx, x, y, { night, lit, occupant, idx, side }) {
  const W = 10, H = 13;
  px(ctx, '#e9e2d4', x - 1, y - 1, W + 2, 1);           // lento
  px(ctx, '#f4efe6', x, y, W, H);                       // çerçeve
  const gx = x + 1, gy = y + 1, gw = W - 2, gh = H - 2;
  if (lit) {
    px(ctx, '#ffd36b', gx, gy, gw, gh);
    px(ctx, '#f0a830', gx, gy + gh - 3, gw, 3);
    px(ctx, '#fff1b8', gx, gy, gw, 2);
  } else if (night) {
    px(ctx, '#2b3552', gx, gy, gw, gh);
    px(ctx, '#3a4770', gx, gy, gw, 2);
  } else {
    px(ctx, '#7ec8f0', gx, gy, gw, gh);
    px(ctx, '#a8dcf7', gx, gy, gw, 3);
    px(ctx, '#5aa6d6', gx, gy + gh - 2, gw, 2);
    px(ctx, '#ffffff', gx + 1, gy + 4); px(ctx, '#ffffff', gx + 2, gy + 3); // parıltı
  }
  if (occupant !== undefined && occupant !== null) {
    drawWindowPerson(ctx, gx, gy, gw, gh, occupant);
  } else {
    const r = hash(idx * 2 + side, 3.7);
    if (r < 0.45) {                                     // perde
      const cur = ['#e86a6a', '#7fb3e8', '#f2d06b', '#9fd49a'][Math.floor(r * 9) % 4];
      px(ctx, cur, gx, gy, 2, gh);
      px(ctx, cur, gx + gw - 2, gy, 2, gh);
    }
    px(ctx, '#f4efe6', gx + 3, gy, 1, gh);              // kayıt
    px(ctx, '#f4efe6', gx, gy + 5, gw, 1);
  }
  px(ctx, '#d9d2c3', x - 1, y + H, W + 2, 1);          // denizlik
  px(ctx, 'rgba(0,0,0,0.25)', x - 1, y + H + 1, W + 2, 1);
}

function apartment(ctx, color, night, idx, occ) {
  const S = BLOCK;
  const dark = shadeC(color, -0.42), shadow = shadeC(color, -0.16), mortar = shadeC(color, -0.07), light = shadeC(color, 0.12);
  px(ctx, color, 0, 0, S, S);
  // tuğla derzleri
  for (let y = 6; y < S - 1; y += 4) {
    px(ctx, mortar, 1, y, S - 2, 1);
    const off = (y / 4) % 2 ? 4 : 0;
    for (let x = 2 + off; x < S - 2; x += 8) px(ctx, mortar, x, y + 1, 1, 3);
  }
  // korniş
  px(ctx, light, 0, 0, S, 1);
  px(ctx, shadeC(color, 0.06), 0, 1, S, 2);
  px(ctx, shadow, 0, 3, S, 1);
  // kenarlar
  px(ctx, light, 1, 0, 1, S);
  px(ctx, shadow, S - 3, 0, 2, S);
  px(ctx, dark, 0, 0, 1, S);
  px(ctx, dark, S - 1, 0, 1, S);
  px(ctx, dark, 0, S - 1, S, 1);

  const v = idx % 3;
  const lit0 = night && (occ[0] != null || hash(idx, 1.3) < 0.55);
  const lit1 = night && (occ[1] != null || hash(idx, 2.9) < 0.55);
  windowAt(ctx, 7, 9, { night, lit: lit0, occupant: occ[0], idx, side: 0 });
  windowAt(ctx, 23, 9, { night, lit: lit1, occupant: occ[1], idx, side: 1 });

  if (v === 0) {
    // balkon: korkuluk + saksı
    px(ctx, shadeC(color, -0.3), 3, 33, 34, 2);
    px(ctx, '#3a3340', 4, 26, 32, 1);
    for (let x = 5; x < 36; x += 3) px(ctx, '#3a3340', x, 27, 1, 6);
    px(ctx, '#c0603a', 8, 30, 4, 3);
    px(ctx, '#3fa34d', 8, 27, 4, 3);
    px(ctx, '#5fd06b', 9, 27, 2, 1);
    px(ctx, '#e84a8a', 10, 28);
  } else if (v === 1) {
    // klima
    px(ctx, '#cfd3d8', 26, 27, 8, 6);
    px(ctx, '#8a9099', 26, 32, 8, 1);
    for (let y = 28; y < 32; y += 2) px(ctx, '#8a9099', 27, y, 6, 1);
    px(ctx, '#6a707a', 33, 27, 1, 6);
  } else {
    // çiçeklik
    for (const x of [6, 22]) {
      px(ctx, '#7a4a2a', x, 25, 12, 3);
      px(ctx, '#5c3720', x, 27, 12, 1);
      for (let k = 0; k < 5; k++) px(ctx, ['#ff5a7a', '#ffd23f', '#ff8ad8'][k % 3], x + 1 + k * 2, 24);
      px(ctx, '#3fa34d', x + 1, 25, 10, 1);
    }
  }
  if (night) {
    // geceleyin cephe biraz kararır
    ctx.fillStyle = 'rgba(20,24,60,0.18)';
    ctx.fillRect(0, 0, S, S);
  }
}

function basement(ctx) {
  const W = 60, H = 40;
  px(ctx, '#8d8f99', 0, 0, W, H);
  px(ctx, '#a9abb5', 0, 0, W, 2);
  px(ctx, '#6f717c', 0, 2, W, 1);
  for (let y = 10; y < H; y += 10) px(ctx, '#7c7e89', 1, y, W - 2, 1);
  for (let x = 12; x < W; x += 12) px(ctx, '#7c7e89', x, 3, 1, H - 4);
  // giriş kapısı
  px(ctx, '#5a3a22', 24, 18, 12, 21);
  px(ctx, '#7a4f2e', 25, 19, 10, 20);
  px(ctx, '#9fd3f0', 26, 21, 8, 5);
  px(ctx, '#ffd23f', 33, 30);
  px(ctx, '#f2b134', 21, 15, 18, 2);  // tente
  px(ctx, '#e84a4a', 21, 14, 18, 1);
  px(ctx, '#4a4c56', 0, 0, 1, H); px(ctx, '#4a4c56', W - 1, 0, 1, H);
  px(ctx, '#4a4c56', 0, H - 1, W, 1);
}

const cache = new Map();
export function blockSprite({ color, night = 0, index = 0, occupants = null, base = false }) {
  const occ = occupants || [];
  const key = base ? 'base' : `${color}|${night ? 1 : 0}|${index % 12}|${occ[0] ?? '-'}|${occ[1] ?? '-'}`;
  let c = cache.get(key);
  if (c) return c;
  if (cache.size > 800) cache.clear();
  if (base) {
    const [cv, ctx] = makeCanvas(60, 40);
    basement(ctx);
    c = cv;
  } else {
    const [cv, ctx] = makeCanvas(BLOCK, BLOCK);
    apartment(ctx, color, !!night, index % 12, occ);
    c = cv;
  }
  cache.set(key, c);
  return c;
}
