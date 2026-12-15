import { drawWindowResident } from './residentsDraw.js';

// Apartman katı çizimleri. Her blok bir kat: (cx, cy) merkez, s kenar uzunluğu.
// opts: { color, night (0..1), index (kat numarası, çeşitlilik için) }

export function parseColor(c) {
  if (c.startsWith('#')) {
    const n = parseInt(c.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const m = c.match(/\d+(\.\d+)?/g);
  return m ? m.slice(0, 3).map(Number) : [128, 128, 128];
}
function shade(hex, amt) {
  const [r, g, b] = parseColor(hex);
  const f = v => Math.max(0, Math.min(255, Math.round(v + amt * 255)));
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}
function rand(i, k = 1) {
  const a = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return a - Math.floor(a);
}
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Cam: gündüz gökyüzü yansıması, gece sıcak ışık (bazıları kapalı)
function glass(ctx, x, y, w, h, night, lit, sky = ['#bfe3ff', '#5c8fc4']) {
  let g;
  if (night > 0.5 && lit) {
    g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, '#ffe9a8');
    g.addColorStop(1, '#ffb84d');
  } else if (night > 0.5) {
    g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, '#1c2440');
    g.addColorStop(1, '#0d1226');
  } else {
    g = ctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, sky[0]);
    g.addColorStop(1, sky[1]);
  }
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  if (!(night > 0.5 && lit)) {
    // çapraz parlama
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.moveTo(x + w * 0.15, y + h);
    ctx.lineTo(x + w * 0.45, y + h);
    ctx.lineTo(x + w * 0.95, y);
    ctx.lineTo(x + w * 0.65, y);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

// ---- A) Klasik apartman: tuğla doku, pencere pervazı, balkon, saçak ----
export function drawClassic(ctx, cx, cy, s, { color, night = 0, index = 0, occupants = null }) {
  const x = cx - s / 2, y = cy - s / 2;
  // duvar
  const wall = ctx.createLinearGradient(x, y, x + s, y);
  wall.addColorStop(0, shade(color, 0.06));
  wall.addColorStop(1, shade(color, -0.08));
  ctx.fillStyle = wall;
  ctx.fillRect(x, y, s, s);
  // tuğla çizgileri
  ctx.strokeStyle = 'rgba(0,0,0,0.08)';
  ctx.lineWidth = 1;
  const row = s / 12;
  for (let r = 1; r < 12; r++) {
    ctx.beginPath();
    ctx.moveTo(x, y + r * row);
    ctx.lineTo(x + s, y + r * row);
    ctx.stroke();
    for (let c = (r % 2) * 0.5; c < 6; c++) {
      ctx.beginPath();
      ctx.moveTo(x + (c * s) / 6, y + (r - 1) * row);
      ctx.lineTo(x + (c * s) / 6, y + r * row);
      ctx.stroke();
    }
  }
  // köşe taşları
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  for (let r = 0; r < 6; r++) {
    const w = r % 2 ? s * 0.06 : s * 0.09;
    ctx.fillRect(x, y + r * row * 2 + 1, w, row * 2 - 2);
    ctx.fillRect(x + s - w, y + r * row * 2 + 1, w, row * 2 - 2);
  }
  // kat ayırıcı saçak
  ctx.fillStyle = shade(color, -0.22);
  ctx.fillRect(x - s * 0.03, y, s * 1.06, s * 0.07);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(x - s * 0.03, y, s * 1.06, s * 0.02);

  // iki pencere
  const ww = s * 0.26, wh = s * 0.36, wy = y + s * 0.2;
  const balcony = index % 3 !== 1;
  for (let i = 0; i < 2; i++) {
    const wx = x + s * (i === 0 ? 0.17 : 0.57);
    const who = occupants ? occupants[i] : undefined;
    const lit = who !== undefined || rand(index, i + 3) < 0.7;
    // pervaz
    ctx.fillStyle = '#f4efe6';
    ctx.fillRect(wx - s * 0.025, wy - s * 0.025, ww + s * 0.05, wh + s * 0.05);
    glass(ctx, wx, wy, ww, wh, night, lit);
    if (who !== undefined) drawWindowResident(ctx, wx, wy, ww, wh, who);
    // perde (gece yanan pencerelerde gölge)
    if (night > 0.5 && lit && rand(index, i + 9) < 0.5) {
      ctx.fillStyle = 'rgba(180,90,40,0.35)';
      ctx.fillRect(wx, wy, ww * 0.3, wh);
    }
    // kayıt
    ctx.fillStyle = '#f4efe6';
    ctx.fillRect(wx + ww / 2 - 1, wy, 2, wh);
    ctx.fillRect(wx, wy + wh * 0.4, ww, 2);
    // denizlik
    ctx.fillStyle = shade(color, -0.25);
    ctx.fillRect(wx - s * 0.04, wy + wh + s * 0.025, ww + s * 0.08, s * 0.035);
  }
  // balkon
  if (balcony) {
    const by = y + s * 0.66, bh = s * 0.22;
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(x + s * 0.08, by + bh, s * 0.84, s * 0.05);
    ctx.fillStyle = shade(color, -0.3);
    ctx.fillRect(x + s * 0.08, by + bh - s * 0.04, s * 0.84, s * 0.05);
    ctx.strokeStyle = '#3a3f4a';
    ctx.lineWidth = Math.max(1.5, s * 0.018);
    ctx.beginPath();
    ctx.moveTo(x + s * 0.08, by);
    ctx.lineTo(x + s * 0.92, by);
    for (let k = 0; k <= 10; k++) {
      const bx = x + s * 0.08 + (k * s * 0.84) / 10;
      ctx.moveTo(bx, by);
      ctx.lineTo(bx, by + bh - s * 0.04);
    }
    ctx.stroke();
    // saksı
    if (rand(index, 5) < 0.6) {
      const px = x + s * (0.15 + rand(index, 6) * 0.6);
      ctx.fillStyle = '#b8562f';
      ctx.fillRect(px, by - s * 0.06, s * 0.08, s * 0.06);
      ctx.fillStyle = '#3f9a4a';
      ctx.beginPath();
      ctx.arc(px + s * 0.04, by - s * 0.08, s * 0.05, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // klima
    ctx.fillStyle = '#e6e8ec';
    rr(ctx, x + s * 0.62, y + s * 0.72, s * 0.2, s * 0.13, 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 1;
    for (let k = 1; k < 4; k++) {
      ctx.beginPath();
      ctx.moveTo(x + s * 0.64, y + s * 0.72 + (k * s * 0.13) / 4);
      ctx.lineTo(x + s * 0.8, y + s * 0.72 + (k * s * 0.13) / 4);
      ctx.stroke();
    }
  }
}

// ---- B) Modern cam kule: metal çerçeve, cam giydirme cephe ----
export function drawModern(ctx, cx, cy, s, { color, night = 0, index = 0 }) {
  const x = cx - s / 2, y = cy - s / 2;
  ctx.fillStyle = shade(color, -0.35);
  ctx.fillRect(x, y, s, s);
  const cols = 3, rows = 2, pad = s * 0.06, gap = s * 0.035;
  const pw = (s - pad * 2 - gap * (cols - 1)) / cols;
  const ph = (s - pad * 2 - gap * (rows - 1) - s * 0.08) / rows;
  const sky = [shade(color, 0.35), shade(color, -0.05)];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const px = x + pad + c * (pw + gap), py = y + pad + s * 0.08 + r * (ph + gap);
      glass(ctx, px, py, pw, ph, night, rand(index * 7 + r, c) < 0.65, sky);
    }
  }
  // kat döşemesi
  ctx.fillStyle = shade(color, 0.25);
  ctx.fillRect(x, y, s, s * 0.08);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(x, y + s * 0.08, s, 2);
  // dikey metal çubuklar
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(x, y, s * 0.025, s);
  ctx.fillRect(x + s - s * 0.025, y, s * 0.025, s);
}

// ---- C) Şirin renkli ev: pastel duvar, kemerli pencere, kepenk, çiçeklik ----
const PASTELS = ['#f7a8b8', '#8fd3c8', '#f9d56e', '#b9a6f0', '#9cc9f5', '#f7b787'];
const SHUTTERS = ['#3a7d6b', '#c2465a', '#3b5ba5', '#8a5a2b'];

export function drawCute(ctx, cx, cy, s, { color, night = 0, index = 0 }) {
  const x = cx - s / 2, y = cy - s / 2;
  const wallC = index % 2 ? PASTELS[index % PASTELS.length] : color;
  ctx.fillStyle = wallC;
  rr(ctx, x, y, s, s, s * 0.04);
  ctx.fill();
  // sıva lekeleri
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  for (let k = 0; k < 4; k++) {
    ctx.beginPath();
    ctx.arc(x + s * rand(index, k + 20), y + s * rand(index, k + 30), s * 0.05, 0, Math.PI * 2);
    ctx.fill();
  }
  // tente (her 3 katta bir)
  const awning = index % 3 === 0;
  const shutter = SHUTTERS[index % SHUTTERS.length];
  const ww = s * 0.22, wh = s * 0.34, wy = y + s * 0.24;
  for (let i = 0; i < 2; i++) {
    const wx = x + s * (i === 0 ? 0.2 : 0.58);
    const lit = rand(index, i + 3) < 0.7;
    // kemerli pencere
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(wx, wy + wh);
    ctx.lineTo(wx, wy + ww / 2);
    ctx.arc(wx + ww / 2, wy + ww / 2, ww / 2, Math.PI, 0);
    ctx.lineTo(wx + ww, wy + wh);
    ctx.closePath();
    ctx.fillStyle = '#ffffff';
    ctx.lineWidth = s * 0.03;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    ctx.clip();
    glass(ctx, wx, wy, ww, wh, night, lit);
    ctx.restore();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(wx + ww / 2 - 1, wy + ww * 0.2, 2, wh - ww * 0.2);
    // kepenkler
    ctx.fillStyle = shutter;
    ctx.fillRect(wx - s * 0.08, wy + s * 0.04, s * 0.065, wh - s * 0.04);
    ctx.fillRect(wx + ww + s * 0.015, wy + s * 0.04, s * 0.065, wh - s * 0.04);
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    for (let k = 1; k < 5; k++) {
      ctx.fillRect(wx - s * 0.08, wy + s * 0.04 + (k * (wh - s * 0.04)) / 5, s * 0.065, 1);
      ctx.fillRect(wx + ww + s * 0.015, wy + s * 0.04 + (k * (wh - s * 0.04)) / 5, s * 0.065, 1);
    }
    // çiçeklik
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(wx - s * 0.03, wy + wh + s * 0.01, ww + s * 0.06, s * 0.06);
    const flowers = ['#ff4d6d', '#ffd23f', '#ffffff', '#ff8fab'];
    for (let k = 0; k < 4; k++) {
      ctx.fillStyle = '#3f9a4a';
      ctx.beginPath();
      ctx.arc(wx + (k + 0.5) * (ww / 4), wy + wh + s * 0.005, s * 0.03, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = flowers[(k + index) % 4];
      ctx.beginPath();
      ctx.arc(wx + (k + 0.5) * (ww / 4), wy + wh - s * 0.005, s * 0.018, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (awning) {
    const ay = y + s * 0.08, ah = s * 0.1, stripes = 8;
    for (let k = 0; k < stripes; k++) {
      ctx.fillStyle = k % 2 ? '#ffffff' : '#e63946';
      ctx.beginPath();
      const sx = x + s * 0.06 + (k * s * 0.88) / stripes;
      ctx.moveTo(sx, ay);
      ctx.lineTo(sx + (s * 0.88) / stripes, ay);
      ctx.lineTo(sx + (s * 0.88) / stripes, ay + ah);
      ctx.arc(sx + (s * 0.44) / stripes, ay + ah, (s * 0.44) / stripes, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
    }
  }
  // kat çizgisi
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.fillRect(x, y + s - s * 0.04, s, s * 0.04);
}

export const BLOCK_STYLES = { classic: drawClassic, modern: drawModern, cute: drawCute };
