// 16-bit piksel çizim. Oyun kurallarından habersiz: main.js'in verdiği görünümü (CSS pikselinde)
// küçük bir "sanat pikseli" tuvaline çizer. 1 sanat pikseli = v.P CSS pikseli.
import { makeCanvas, drawText, skyCanvas, line, mixC, shadeC, INK } from './pixel/gfx.js';
import { measure, wrapText } from './pixel/font.js';
import { blockSprite } from './pixel/blocks.js';
import { residentSprite } from './pixel/people.js';
import { cityLayer, cloudSprite, planetSprite, icon } from './pixel/scenery.js';

export const mixColor = mixC;
export const shade = shadeC;

let P = 2;
const q = x => Math.round(x / P);

// Sabit yıldız alanı (0..1 koordinatlarında)
const STARS = Array.from({ length: 110 }, (_, i) => {
  const s = Math.sin(i * 12.9898) * 43758.5453;
  const t = Math.sin(i * 78.233) * 12345.6789;
  return { x: s - Math.floor(s), y: t - Math.floor(t), big: i % 9 === 0, tw: i * 0.37 };
});

function px(ctx, color, x, y, w = 1, h = 1) { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); }

function drawSky(ctx, v) {
  const { Lw, Lh, sky } = v;
  ctx.drawImage(skyCanvas(sky.top, sky.bottom, Lw, Lh), 0, 0);

  if (sky.stars > 0) {
    for (const s of STARS) {
      const tw = Math.sin(v.time * 2 + s.tw);
      const x = Math.floor(s.x * Lw), y = Math.floor(s.y * Lh);
      ctx.globalAlpha = sky.stars * (tw > 0.3 ? 1 : 0.55);
      px(ctx, tw > 0.75 ? '#ffffff' : '#c9d3ff', x, y);
      if (s.big && tw > 0.2) {
        ctx.globalAlpha = sky.stars * 0.6;
        px(ctx, '#c9d3ff', x - 1, y); px(ctx, '#c9d3ff', x + 1, y); px(ctx, '#c9d3ff', x, y - 1); px(ctx, '#c9d3ff', x, y + 1);
      }
    }
    ctx.globalAlpha = 1;
  }

  if (sky.clouds > 0) {
    ctx.globalAlpha = Math.min(1, sky.clouds);
    for (let i = 0; i < 5; i++) {
      const spr = cloudSprite(i, v.cloudTint);
      const span = Lw + 40;
      const x = Math.round(((i * 0.29 + v.time * 0.01 * (1 + i * 0.25)) % 1) * span) - 30;
      const y0 = (0.1 + i * 0.12) * Lh + q(v.camY) * 0.05;
      const y = Math.round(((y0 % Lh) + Lh) % Lh) - 6;
      ctx.drawImage(spr, x, y);
    }
    ctx.globalAlpha = 1;
  }

  for (const s of v.shootingStars || []) {
    const sp = Math.hypot(s.vx, s.vy) || 1;
    const hx = q(s.x), hy = q(s.y), len = Math.max(4, q(s.len));
    for (let k = len; k >= 0; k--) {
      ctx.globalAlpha = Math.min(1, s.life * 1.2) * (1 - k / len);
      px(ctx, k < 3 ? '#ffffff' : '#9fc4ff', Math.round(hx - (s.vx / sp) * k), Math.round(hy - (s.vy / sp) * k));
    }
    ctx.globalAlpha = 1;
  }

  if (v.body) {
    const b = v.body;
    const spr = planetSprite(b.id, q(b.r));
    ctx.globalAlpha = b.alpha;
    const cx = q(b.x), cy = q(b.y);
    if (b.id === 'sun') {
      const r = spr.half;
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + v.time * 0.05;
        const l = r * (1.05 + 0.12 * Math.sin(v.time * 1.3 + i * 1.7));
        line(ctx, cx + Math.cos(a) * r * 0.8, cy + Math.sin(a) * r * 0.8, cx + Math.cos(a) * l, cy + Math.sin(a) * l, i % 2 ? '#ffb02e' : '#ffd23f');
      }
    }
    ctx.drawImage(spr.canvas, cx - spr.half, cy - spr.half);
    ctx.globalAlpha = 1;
  }
}

function drawCity(ctx, v) {
  const s = v.skyline;
  if (!s) return;
  const lit = s.near.lit;
  const litQ = Math.round(lit * 8) / 8;
  const layers = [
    [s.far, 3.1, 0.5, mixC('#a7c8ea', '#202858', litQ), false],
    [s.near, 7.7, 0.32, mixC('#6f93bf', '#141a3d', litQ), true],
  ];
  for (const [layer, seed, hf, color, near] of layers) {
    const h = Math.round(v.Lh * hf);
    const base = q(layer.baseY);
    if (base - h > v.Lh || base < -4) continue;
    ctx.drawImage(cityLayer(seed, v.Lw, h, color, lit, near), 0, base - h);
    px(ctx, color, 0, base, v.Lw, 6);
  }
}

function drawGround(ctx, v) {
  const y = q(v.groundY);
  if (y > v.Lh + 2) return;
  const W = v.Lw;
  px(ctx, '#6b4a2e', 0, y + 6, W, v.Lh - y);
  px(ctx, '#4a7a34', 0, y + 3, W, 3);
  px(ctx, '#5fb14a', 0, y + 1, W, 2);
  px(ctx, '#8fe06a', 0, y, W, 1);
  for (let x = 0; x < W; x += 3) {
    const k = (x * 7) % 11;
    if (k < 4) px(ctx, '#3f6a2c', x, y + 3 + (k % 2), 1, 1);
    if (k === 5) px(ctx, '#8fe06a', x, y - 1);
    px(ctx, k < 5 ? '#5a3c24' : '#7d5838', x + (k % 3), y + 8 + (k % 5) * 3, 2, 1);
  }
}

function drawBlock(ctx, b) {
  const spr = blockSprite(b);
  const w = spr.width, h = spr.height;
  ctx.save();
  ctx.translate(q(b.sx), q(b.sy));
  if (b.rot) ctx.rotate(b.rot);
  ctx.drawImage(spr, -Math.floor(w / 2), -Math.floor(h / 2));
  if (b.perfectFlash) {
    ctx.globalAlpha = Math.min(1, b.perfectFlash);
    ctx.fillStyle = '#ffffff';
    const x = -Math.floor(w / 2) - 2, y = -Math.floor(h / 2) - 2;
    ctx.fillRect(x, y, w + 4, 1); ctx.fillRect(x, y + h + 3, w + 4, 1);
    ctx.fillRect(x, y, 1, h + 4); ctx.fillRect(x + w + 3, y, 1, h + 4);
  }
  ctx.restore();
}

function drawResident(ctx, r) {
  const frame = Math.floor(r.time * 4 + r.outfit) % 2;
  const s = residentSprite(r.kind, r.outfit, frame);
  const x = q(r.x), y = q(r.y) + (Math.sin(r.time * 3 + r.outfit) > 0 ? 0 : 1);
  ctx.save();
  ctx.globalAlpha = r.alpha ?? 1;
  ctx.translate(x, y);
  if (r.side < 0) ctx.scale(-1, 1);
  ctx.drawImage(s.canvas, -s.ax, -s.ay);
  ctx.restore();
}

function drawCrane(ctx, v) {
  const { pivotX, pivotY, hang, ropeColor } = v.crane;
  const W = v.Lw, cx = q(pivotX), py = q(pivotY);
  // kafes kiriş
  px(ctx, INK, 0, py - 10, W, 1);
  px(ctx, '#f2b134', 0, py - 9, W, 2);
  px(ctx, '#b8761a', 0, py - 7, W, 1);
  px(ctx, '#f2b134', 0, py - 2, W, 1);
  px(ctx, '#b8761a', 0, py - 1, W, 1);
  px(ctx, INK, 0, py, W, 1);
  for (let x = -6; x < W + 6; x += 8) {
    line(ctx, x, py - 7, x + 4, py - 3, '#f2b134');
    line(ctx, x + 4, py - 3, x + 8, py - 7, '#d99a22');
  }
  // araba
  px(ctx, INK, cx - 8, py - 2, 16, 7);
  px(ctx, '#f2b134', cx - 7, py - 1, 14, 5);
  px(ctx, '#ffd86b', cx - 7, py - 1, 14, 1);
  px(ctx, '#b8761a', cx - 7, py + 3, 14, 1);
  px(ctx, '#3a3f4d', cx - 6, py - 3, 3, 2); px(ctx, '#3a3f4d', cx + 3, py - 3, 3, 2);
  if (hang) {
    const hx = q(hang.sx), hy = q(hang.sy) - 20 - 4;
    line(ctx, cx, py + 5, hx, hy, ropeColor);
    px(ctx, INK, hx - 2, hy - 1, 5, 4);
    px(ctx, '#c9cdd6', hx - 1, hy, 3, 2);
    drawBlock(ctx, hang);
  }
}

function sizeToScale(size, str, maxW) {
  let s = size >= 36 ? 3 : size >= 26 ? 2 : 1;
  while (s > 1 && measure(str, s) > maxW) s--;
  return s;
}

function drawHud(ctx, v) {
  const h = v.hud;
  if (!h) return;
  const top = q(v.safeTop) + 4;
  drawText(ctx, String(h.score), 4, top, { scale: 2 });
  ctx.drawImage(icon('house'), 3, top + 18);
  drawText(ctx, String(h.residents ?? 0), 14, top + 19, { color: '#bfefff' });
  if (h.multiplier > 1) drawText(ctx, `×${h.multiplier}`, 8 + measure(String(h.score), 2), top, { scale: 2, color: '#ffd23f' });
  drawText(ctx, h.stageName, Math.floor(v.Lw / 2), top, { align: 'center' });
  drawText(ctx, `${h.stageProgress}/25`, Math.floor(v.Lw / 2), top + 10, { align: 'center', color: '#c9d3e6' });
}

function drawMute(ctx, v) {
  if (!v.mute) return;
  const x = q(v.mute.x) - 7, y = q(v.mute.y) - 7;
  px(ctx, INK, x, y, 15, 15);
  px(ctx, 'rgba(60,70,120,0.85)', x + 1, y + 1, 13, 13);
  px(ctx, 'rgba(255,255,255,0.25)', x + 1, y + 1, 13, 1);
  // hoparlör
  px(ctx, '#ffffff', x + 3, y + 6, 2, 3);
  px(ctx, '#ffffff', x + 5, y + 5, 1, 5);
  px(ctx, '#ffffff', x + 6, y + 4, 1, 7);
  if (v.mute.muted) {
    for (let k = 0; k < 4; k++) { px(ctx, '#ff5a5a', x + 8 + k, y + 5 + k); px(ctx, '#ff5a5a', x + 11 - k, y + 5 + k); }
  } else {
    px(ctx, '#ffffff', x + 8, y + 6, 1, 3);
    px(ctx, '#ffffff', x + 10, y + 4, 1, 7);
  }
}

function drawWarning(ctx, v) {
  if (!v.warning) return;
  const on = Math.sin(v.time * 10) > 0;
  const W = v.Lw, H = v.Lh;
  ctx.globalAlpha = on ? 0.55 : 0.35;
  ctx.fillStyle = '#ff2a2a';
  for (const t of [0, 3]) {
    ctx.globalAlpha *= t ? 0.5 : 1;
    ctx.fillRect(t, t, W - t * 2, 3); ctx.fillRect(t, H - 3 - t, W - t * 2, 3);
    ctx.fillRect(t, t, 3, H - t * 2); ctx.fillRect(W - 3 - t, t, 3, H - t * 2);
  }
  ctx.globalAlpha = 1;
  const y = q(v.H * 0.46 + v.safeTop);
  if (Math.sin(v.time * 8) > -0.3) drawText(ctx, 'DİKKAT!', Math.floor(W / 2), y, { scale: 2, color: '#ff4a4a', align: 'center' });
  drawText(ctx, `${v.warning.left} hata hakkın kaldı`, Math.floor(W / 2), y + 18, { align: 'center' });
}

function drawPopups(ctx, v) {
  for (const p of v.popups) {
    const s = sizeToScale(p.size, p.text, v.Lw - 4);
    drawText(ctx, p.text, q(p.sx), q(p.sy) - Math.floor(7 * s / 2), { scale: s, color: p.color, align: 'center', alpha: Math.max(0, p.alpha) });
  }
}

function drawParticles(ctx, v) {
  for (const p of v.particles) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.5));
    const s = p.life > 0.5 ? 2 : 1;
    px(ctx, p.color, q(p.x), q(p.y), s, s);
  }
  ctx.globalAlpha = 1;
}

function drawOverlay(ctx, v) {
  const o = v.overlay;
  if (!o) return;
  ctx.fillStyle = o.dim ?? 'rgba(8,10,28,0.62)';
  ctx.fillRect(0, 0, v.Lw, v.Lh);
  let y = q(v.H * 0.28);
  const cx = Math.floor(v.Lw / 2);
  for (const l of o.lines) {
    if ('gap' in l) { y += Math.round(l.gap / P) + 2; continue; }
    const s = sizeToScale(l.size, l.text, v.Lw - 6);
    drawText(ctx, l.text, cx, y, { scale: s, color: l.color ?? '#ffffff', align: 'center' });
    y += 7 * s + 6;
  }
  if (o.hint && Math.sin(v.time * 4) > -0.4) drawText(ctx, o.hint, cx, q(v.H * 0.68), { align: 'center' });
}

function panel(ctx, x, y, w, h) {
  px(ctx, INK, x + 1, y, w - 2, h);
  px(ctx, INK, x, y + 1, w, h - 2);
  px(ctx, '#8d9ae8', x + 1, y + 1, w - 2, h - 2);
  px(ctx, 'rgba(22,24,58,0.94)', x + 2, y + 2, w - 4, h - 4);
  px(ctx, 'rgba(255,255,255,0.08)', x + 2, y + 2, w - 4, 1);
}

const RULE_ICON = ['tap', 'target', 'spark', 'warn', 'boom', 'clock', 'rocket', 'sun'];

function drawMenu(ctx, v) {
  const m = v.menu;
  if (!m) return;
  const W = v.Lw, H = v.Lh, cx = Math.floor(W / 2);
  ctx.fillStyle = 'rgba(8,10,28,0.55)';
  ctx.fillRect(0, 0, W, H);

  let y = q(v.mute ? v.mute.y + v.mute.r : v.safeTop) + 6;
  const ts = measure(m.title, 3) <= W - 8 ? 3 : 2;
  drawText(ctx, m.title, cx, y, { scale: ts, color: '#ffd23f', align: 'center' });
  y += 7 * ts + 8;
  drawText(ctx, m.subtitle, cx, y, { align: 'center' });
  y += 14;

  const btn = { x: q(m.button.x), y: q(m.button.y), w: q(m.button.w), h: q(m.button.h) };
  const bottom = btn.y - (m.best ? 16 : 6);
  const pxl = 5, pw = W - pxl * 2, pad = 5, iconW = 12;
  const textW = pw - pad * 2 - iconW;
  const rows = m.rules.map((r, i) => ({ icon: RULE_ICON[i] || 'spark', lines: wrapText(r.text, textW) }));
  let lh = 10, gap = 4;
  const total = () => rows.reduce((s, r) => s + r.lines.length * lh + gap, 0) - gap + pad * 2;
  if (y + total() > bottom) { lh = 9; gap = 2; }
  const ph = Math.min(total(), bottom - y);
  panel(ctx, pxl, y, pw, ph);
  let ry = y + pad + 1;
  for (const r of rows) {
    ctx.drawImage(icon(r.icon), pxl + pad, ry - 1);
    for (const l of r.lines) {
      drawText(ctx, l, pxl + pad + iconW, ry, { outline: null, color: '#eef1ff' });
      ry += lh;
    }
    ry += gap;
  }

  if (m.best) drawText(ctx, m.best, cx, btn.y - 12, { color: '#ffd23f', align: 'center' });

  // BAŞLA düğmesi (zıplar)
  const by = btn.y + (Math.sin(v.time * 5) > 0 ? 0 : 1);
  px(ctx, INK, btn.x + 1, by, btn.w - 2, btn.h + 2);
  px(ctx, INK, btn.x, by + 1, btn.w, btn.h);
  px(ctx, '#b8761a', btn.x + 1, by + 1, btn.w - 2, btn.h);
  px(ctx, '#ffd23f', btn.x + 1, by + 1, btn.w - 2, btn.h - 3);
  px(ctx, '#fff1a0', btn.x + 2, by + 2, btn.w - 4, 1);
  px(ctx, '#f2a91c', btn.x + 1, by + btn.h - 4, btn.w - 2, 1);
  drawText(ctx, m.button.label, cx, by + Math.floor((btn.h - 3) / 2) - 6, { scale: 2, color: '#5a3200', outline: null, align: 'center' });
}

export function drawFrame(ctx, v) {
  P = v.P;
  ctx.imageSmoothingEnabled = false;
  ctx.save();
  if (v.shake) ctx.translate(Math.round((Math.random() - 0.5) * v.shake / P), Math.round((Math.random() - 0.5) * v.shake / P));
  drawSky(ctx, v);
  drawCity(ctx, v);
  drawGround(ctx, v);

  // kule: iniş noktası etrafında yalpalar
  ctx.save();
  const pxv = q(v.tower.pivotX), pyv = q(v.tower.pivotY);
  ctx.translate(pxv, pyv);
  ctx.rotate(v.tower.angle);
  ctx.translate(-pxv, -pyv);
  for (const b of v.tower.blocks) drawBlock(ctx, b);
  ctx.restore();

  for (const b of v.loose) drawBlock(ctx, b);
  for (const r of v.residents || []) drawResident(ctx, r);
  drawCrane(ctx, v);
  drawParticles(ctx, v);
  drawPopups(ctx, v);
  ctx.restore();

  drawWarning(ctx, v);
  drawHud(ctx, v);
  drawMute(ctx, v);
  drawOverlay(ctx, v);
  drawMenu(ctx, v);
}

export { makeCanvas };
