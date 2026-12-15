// Piksel sakinler: şemsiyeli, paraşütlü, astronot. Hepsi sağa bakar; sola gidenler aynalanır.
import { makeCanvas, outlined, line, shadeC, INK } from './gfx.js';

const SKINS = ['#f6d3b3', '#e0ac84', '#b97a50', '#8a5534', '#f1c09a'];
const HAIR = ['#3b2418', '#1c1c22', '#a8642a', '#e3c06b', '#6e3b1e', '#c9c9d1'];
const SHIRTS = ['#e84a4a', '#3b82e8', '#f2c230', '#3fbf6a', '#9b5de5', '#ff8c42', '#f15bb5', '#20c4c4'];
const PANTS = ['#2e3a5c', '#4a3b2a', '#30343f', '#5c6b80', '#2d4a3a'];
const CANOPY = [['#e84a4a', '#ffffff'], ['#3b82e8', '#ffd23f'], ['#3fbf6a', '#ffffff'], ['#9b5de5', '#ffb3e6'], ['#ff8c42', '#fff1c1'], ['#20c4c4', '#ffffff']];
const SUIT_ACCENT = ['#ff8c42', '#3b82e8', '#e84a4a', '#3fbf6a'];
const VISOR = ['#3a6ad1', '#e0a83a'];

const pick = (arr, o, k) => arr[(o * k + (o >> 2)) % arr.length];
export function outfitColors(o) {
  return {
    skin: pick(SKINS, o, 3), hair: pick(HAIR, o, 5), shirt: pick(SHIRTS, o, 1),
    pants: pick(PANTS, o, 7), canopy: pick(CANOPY, o, 1), accent: pick(SUIT_ACCENT, o, 1), visor: pick(VISOR, o, 1),
  };
}

function px(ctx, color, x, y, w = 1, h = 1) { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); }

// Kişi: (ox, oy) başın sol üstü. pose: 'umbrella' (sağ kol yukarıda) | 'harness' (iki kol askılarda)
function person(ctx, ox, oy, c, frame, pose) {
  // saç ve baş
  px(ctx, c.hair, ox + 1, oy, 4, 1);
  px(ctx, c.skin, ox + 1, oy + 1, 4, 4);
  px(ctx, c.hair, ox, oy + 1, 3, 1);
  px(ctx, c.hair, ox, oy + 2, 1, 2);
  px(ctx, INK, ox + 3, oy + 2);                 // göz
  px(ctx, shadeC(c.skin, -0.12), ox + 1, oy + 4, 3, 1); // çene gölgesi
  // gövde
  px(ctx, c.shirt, ox + 1, oy + 5, 4, 5);
  px(ctx, shadeC(c.shirt, -0.16), ox + 1, oy + 5, 1, 5);
  px(ctx, shadeC(c.shirt, 0.15), ox + 4, oy + 5, 1, 3);
  if (pose === 'umbrella') {
    px(ctx, c.shirt, ox + 5, oy + 4, 1, 2);    // kaldırılmış kol
    px(ctx, c.skin, ox + 5, oy + 1, 1, 3);
    px(ctx, c.shirt, ox, oy + 6, 1, 2);        // denge kolu
    px(ctx, c.skin, ox - 1, oy + 7);
  } else {
    px(ctx, c.skin, ox, oy + 3, 1, 3);
    px(ctx, c.skin, ox + 5, oy + 3, 1, 3);
    px(ctx, '#3a3340', ox + 1, oy + 6, 4, 1);  // askı kayışı
  }
  // bacaklar (2 kare)
  const pant = c.pants, shoe = '#2a2230';
  if (frame === 0) {
    px(ctx, pant, ox + 1, oy + 10, 2, 3);
    px(ctx, shadeC(pant, 0.12), ox + 3, oy + 10, 2, 3);
    px(ctx, shoe, ox + 1, oy + 13, 2, 1);
    px(ctx, shoe, ox + 3, oy + 13, 3, 1);
  } else {
    px(ctx, pant, ox, oy + 10, 2, 3);
    px(ctx, shoe, ox - 1, oy + 13, 3, 1);
    px(ctx, shadeC(pant, 0.12), ox + 4, oy + 10, 2, 2);
    px(ctx, shoe, ox + 5, oy + 12, 3, 1);
  }
}

// Yarım daire kanopi, dilim dilim iki renk
function canopy(ctx, cx, top, rx, ry, [c1, c2], slices) {
  for (let y = 0; y < ry; y++) {
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const dx = (x + 0.5 - cx) / rx, dy = (ry - y - 0.5) / ry;
      if (dx * dx + dy * dy > 1) continue;
      const seg = Math.floor(((x + 0.5 - (cx - rx)) / (2 * rx)) * slices);
      let col = seg % 2 ? c2 : c1;
      if (y === 0 || dx * dx + dy * dy > 0.82 && y < ry / 2) col = shadeC(col, 0.12);
      if (y === ry - 1) col = shadeC(col, -0.18);
      px(ctx, col, x, top + y);
    }
  }
  // fistolu alt kenar
  for (let s = 0; s < slices; s++) {
    const x = Math.round(cx - rx + (s + 0.5) * (2 * rx / slices));
    px(ctx, shadeC(s % 2 ? c2 : c1, -0.18), x, top + ry);
  }
}

const cache = new Map();
// Her tür için: { canvas, ax, ay } — (ax, ay) uçuş noktasına gelecek gövde merkezi
export function residentSprite(kind, outfit, frame) {
  const key = `${kind}|${outfit % 240}|${frame}`;
  let s = cache.get(key);
  if (s) return s;
  const c = outfitColors(outfit);
  if (kind === 'umbrella') {
    const [cv, ctx] = makeCanvas(18, 26);
    canopy(ctx, 9, 1, 8.5, 6, c.canopy, 6);
    px(ctx, c.canopy[0], 9, 0);                   // uç
    px(ctx, '#5a3a22', 9, 7, 1, 5);               // sap
    person(ctx, 4, 11, c, frame, 'umbrella');
    s = { canvas: outlined(cv), ax: 7, ay: 18 };
  } else if (kind === 'parachute') {
    const [cv, ctx] = makeCanvas(26, 32);
    canopy(ctx, 13, 0, 12.5, 7, c.canopy, 7);
    person(ctx, 10, 16, c, frame, 'harness');
    const out = outlined(cv);
    const octx = out.getContext('2d');
    for (const [x0, x1] of [[2, 11], [8, 11], [19, 16], [25, 16]]) line(octx, x0, 9, x1, 20, 'rgba(235,235,245,0.9)');
    s = { canvas: out, ax: 13, ay: 24 };
  } else {
    const [cv, ctx] = makeCanvas(16, 20);
    const W = '#f1f3f7', Wd = '#c3c8d4';
    px(ctx, '#9aa1ad', 0, 8, 3, 7);               // sırt roketi
    px(ctx, '#6c7380', 0, 8, 1, 7);
    px(ctx, W, 3, 9, 7, 7);                       // gövde
    px(ctx, Wd, 3, 9, 1, 7);
    px(ctx, c.accent, 5, 10, 2, 2);               // göğüs paneli
    px(ctx, c.accent, 3, 14, 7, 1);               // kemer
    px(ctx, W, 10, 10, 3, 2);                     // uzatılmış kol
    px(ctx, c.accent, 13, 10, 1, 2);              // eldiven
    if (frame === 0) { px(ctx, W, 4, 16, 2, 2); px(ctx, W, 7, 16, 2, 2); px(ctx, '#7d8593', 4, 18, 2, 1); px(ctx, '#7d8593', 7, 18, 3, 1); }
    else { px(ctx, W, 3, 16, 2, 2); px(ctx, W, 8, 16, 2, 1); px(ctx, '#7d8593', 2, 18, 3, 1); px(ctx, '#7d8593', 9, 17, 2, 1); }
    for (let y = 0; y < 9; y++) for (let x = 2; x < 11; x++) {  // kask
      const dx = x + 0.5 - 6.5, dy = y + 0.5 - 4.5;
      if (dx * dx + dy * dy <= 20.5) px(ctx, dx < -2 || dy > 2.5 ? Wd : W, x, y);
    }
    px(ctx, c.visor, 6, 3, 4, 3);                 // vizör
    px(ctx, '#bfe3ff', 8, 3);
    const out = outlined(cv);
    const octx = out.getContext('2d');
    const flame = frame === 0 ? [['#ffd23f', 2], ['#ff7a00', 1]] : [['#ffffff', 1], ['#ffd23f', 2], ['#ff7a00', 2]];
    let y = 16;
    for (const [col, n] of flame) { px(octx, col, 1, y, 3, n); y += n; }
    px(octx, '#ff7a00', 2, y, 1, 1);
    s = { canvas: out, ax: 7, ay: 12 };
  }
  if (cache.size > 600) cache.clear();
  cache.set(key, s);
  return s;
}

// Pencere içinde oturan sakin (baş + omuz), pencerenin cam alanına çizilir
export function drawWindowPerson(ctx, gx, gy, gw, gh, outfit) {
  const c = outfitColors(outfit);
  const cx = gx + Math.floor(gw / 2);
  px(ctx, c.shirt, cx - 3, gy + gh - 3, 6, 3);
  px(ctx, shadeC(c.shirt, -0.16), cx - 3, gy + gh - 3, 1, 3);
  px(ctx, c.skin, cx - 2, gy + gh - 7, 4, 4);
  px(ctx, c.hair, cx - 2, gy + gh - 8, 4, 2);
  px(ctx, c.hair, cx - 2, gy + gh - 6, 1, 1);
}
