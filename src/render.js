import { drawClassic } from './blockStyles.js';
import { drawPlanet } from './planets.js';
import { drawResident } from './residentsDraw.js';
import { img } from './images.js';

// Canvas çizimi. Oyun kurallarından habersiz: yalnızca main.js'in verdiği görünümü çizer.

const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function mixColor(a, b, t) {
  const A = hexToRgb(a), B = hexToRgb(b);
  const c = A.map((v, i) => Math.round(v + (B[i] - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

export function shade(hex, amt) {
  const [r, g, b] = hexToRgb(hex);
  const f = v => Math.max(0, Math.min(255, Math.round(v + amt * 255)));
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Sabit yıldız alanı (0..1 koordinatlarında)
const STARS = Array.from({ length: 90 }, (_, i) => {
  const s = Math.sin(i * 12.9898) * 43758.5453;
  const t = Math.sin(i * 78.233) * 12345.6789;
  return { x: s - Math.floor(s), y: t - Math.floor(t), r: 0.5 + ((i * 7) % 5) * 0.3, tw: i * 0.37 };
});

function drawSky(ctx, v) {
  const { W, H, sky } = v;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, sky.top);
  g.addColorStop(1, sky.bottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  if (sky.stars > 0) {
    for (const s of STARS) {
      const a = sky.stars * (0.55 + 0.45 * Math.sin(v.time * 2 + s.tw));
      ctx.fillStyle = `rgba(255,255,255,${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(s.x * W, s.y * H, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (sky.clouds > 0 && !(v.bg && img('bgCity'))) {
    ctx.fillStyle = `rgba(255,255,255,${(0.75 * sky.clouds).toFixed(3)})`;
    for (let i = 0; i < 4; i++) {
      const x = ((i * 0.31 + v.time * 0.012 * (1 + i * 0.3)) % 1.3 - 0.15) * W;
      const y = (0.14 + i * 0.13) * H + (v.camY * 0.05) % H;
      const yy = ((y % H) + H) % H;
      ctx.beginPath();
      ctx.ellipse(x, yy, W * 0.12, H * 0.022, 0, 0, Math.PI * 2);
      ctx.ellipse(x + W * 0.07, yy - H * 0.015, W * 0.08, H * 0.02, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (v.shootingStars) {
    for (const s of v.shootingStars) {
      const sp = Math.hypot(s.vx, s.vy) || 1;
      const tx = s.x - (s.vx / sp) * s.len, ty = s.y - (s.vy / sp) * s.len;
      const g = ctx.createLinearGradient(s.x, s.y, tx, ty);
      g.addColorStop(0, `rgba(255,255,255,${Math.min(1, s.life * 1.2).toFixed(3)})`);
      g.addColorStop(1, 'rgba(160,200,255,0)');
      ctx.strokeStyle = g;
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.fillStyle = `rgba(255,255,255,${Math.min(1, s.life * 1.5).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (v.body) drawPlanet(ctx, v.body.id, v.body.x, v.body.y, v.body.r, v.time, v.body.alpha);
}

function drawBlock(ctx, b) {
  const { sx, sy, w, h, color } = b;
  ctx.save();
  ctx.translate(sx, sy);
  if (b.rot) ctx.rotate(b.rot);
  const x = -w / 2, y = -h / 2;
  if (b.base) {
    // temel: düz beton
    roundRect(ctx, x, y, w, h, Math.min(6, h * 0.18));
    ctx.fillStyle = color;
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(x + 3, y + 3, w - 6, Math.min(h * 0.18, 8));
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    for (let k = 1; k < 4; k++) ctx.fillRect(x + (k * w) / 4 - 1, y + h * 0.3, 2, h * 0.6);
  } else {
    drawClassic(ctx, 0, 0, w, { color, night: b.night || 0, index: b.index || 0, occupants: b.occupants || null });
  }
  if (b.perfectFlash) {
    ctx.globalAlpha = b.perfectFlash;
    roundRect(ctx, x - 3, y - 3, w + 6, h + 6, 8);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.restore();
}

// Sabit gökdelen siluetleri (0..1 genişlik, yükseklik ekran yüksekliğine oranla)
function makeCity(seed, count, minH, maxH) {
  const out = [];
  let x = -0.05;
  for (let i = 0; i < count && x < 1.05; i++) {
    const a = Math.sin((i + 1) * seed * 12.9898) * 43758.5453;
    const rnd = a - Math.floor(a);
    const b = Math.sin((i + 1) * seed * 78.233) * 12345.678;
    const rnd2 = b - Math.floor(b);
    const w = 0.09 + rnd2 * 0.08;
    out.push({ x, w, h: minH + rnd * (maxH - minH), antenna: rnd2 > 0.7, seed: i * seed });
    x += w + 0.01 + rnd * 0.02;
  }
  return out;
}
const CITY_FAR = makeCity(3.1, 20, 0.22, 0.5);
const CITY_NEAR = makeCity(7.7, 20, 0.12, 0.34);

function drawCity(ctx, v, layer, city, windowScale) {
  if (!layer || layer.baseY < -10 || layer.baseY - v.H * 0.6 > v.H) return;
  const { W, H } = v;
  for (const b of city) {
    const x = b.x * W, w = b.w * W, h = b.h * H;
    const top = layer.baseY - h;
    if (top > H) continue;
    ctx.fillStyle = layer.color;
    ctx.fillRect(x, top, w, h + 4);
    if (b.antenna) ctx.fillRect(x + w / 2 - 1.5, top - h * 0.12, 3, h * 0.12);
    // pencereler
    const cw = 6 * windowScale, ch = 8 * windowScale, gx = 5 * windowScale, gy = 7 * windowScale;
    const cols = Math.max(1, Math.floor((w - gx) / (cw + gx)));
    const rows = Math.floor((h - gy) / (ch + gy));
    const ox = x + (w - cols * (cw + gx) + gx) / 2;
    for (let rI = 0; rI < rows; rI++) {
      const wy = top + gy + rI * (ch + gy);
      if (wy > H) break;
      for (let c = 0; c < cols; c++) {
        const k = Math.sin((b.seed + rI * 31 + c * 17) * 1.731) * 1000;
        const on = (k - Math.floor(k)) < 0.45;
        const a = on ? 0.15 + 0.75 * layer.lit : 0.12;
        ctx.fillStyle = on && layer.lit > 0.2 ? `rgba(255,214,120,${a.toFixed(3)})` : `rgba(255,255,255,${(0.18 * (1 - layer.lit) + 0.04).toFixed(3)})`;
        ctx.fillRect(ox + c * (cw + gx), wy, cw, ch);
      }
    }
  }
}

// Şehir arka plan resmi: zemine oturur, aşamaya göre renk katmanlarıyla ikindi/akşam/gece olur.
function drawBackdrop(ctx, v) {
  const im = img('bgCity');
  if (!im || !v.bg) return false;
  const { W, H } = v;
  const { bottom, grade } = v.bg;
  if (bottom < -10) return true; // tamamen aşağı indi (uzay)
  const scale = Math.max(W / im.width, Math.min(bottom, H) / im.height);
  const w = im.width * scale, h = im.height * scale;
  const x = (W - w) / 2, top = bottom - h;
  ctx.drawImage(im, x, top, w, h);

  ctx.save();
  ctx.beginPath();
  ctx.rect(x, top, w, h);
  ctx.clip();
  if (grade.mulA > 0) {
    const g = ctx.createLinearGradient(0, top, 0, bottom);
    g.addColorStop(0, grade.mulTop);
    g.addColorStop(0.55, grade.mulMid);
    g.addColorStop(1, grade.mulBottom);
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = grade.mulA;
    ctx.fillStyle = g;
    ctx.fillRect(x, top, w, h);
  }
  if (grade.glowA > 0) {
    // ufuk parıltısı
    const cy = top + h * 0.68;
    const rg = ctx.createRadialGradient(W * 0.5, cy, 0, W * 0.5, cy, w * 0.8);
    rg.addColorStop(0, grade.glow);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = grade.glowA;
    ctx.fillStyle = rg;
    ctx.fillRect(x, top, w, h);
  }
  ctx.restore();

  if (grade.lights > 0) {
    // gece: şehirde yanan pencereler
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const L of CITY_LIGHTS) {
      const a = grade.lights * L.a * (0.75 + 0.25 * Math.sin(v.time * 0.7 + L.ph));
      ctx.fillStyle = `rgba(255,200,110,${a.toFixed(3)})`;
      ctx.fillRect(x + L.x * w, top + L.y * h, Math.max(1.5, L.s * w), Math.max(1.5, L.s * w * 1.3));
    }
    ctx.restore();
  }
  if (grade.stars > 0) {
    for (const s of STARS) {
      const sy = top + s.y * h * 0.6;
      const a = grade.stars * (0.55 + 0.45 * Math.sin(v.time * 2 + s.tw));
      ctx.fillStyle = `rgba(255,255,255,${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(s.x * W, sy, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // üst kenarı gökyüzüne yumuşakça kaynaştır
  if (top > -2) {
    const fh = h * 0.12;
    const fg = ctx.createLinearGradient(0, top, 0, top + fh);
    fg.addColorStop(0, v.sky.top);
    fg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = fg;
    ctx.fillRect(0, top - 1, W, fh);
  }
  return true;
}

// Resimdeki binaların olduğu alt bölgede rastgele ama sabit pencere ışıkları (0..1 oranlarıyla)
const CITY_LIGHTS = Array.from({ length: 200 }, (_, i) => {
  const r = k => { const a = Math.sin((i + 1) * k) * 43758.5453; return a - Math.floor(a); };
  const y = 0.75 + r(12.9898) * 0.24;
  return { x: r(78.233), y, s: 0.004 + r(3.71) * 0.004, a: 0.35 + r(9.13) * 0.6, ph: r(5.3) * 6.28 };
});

function drawGround(ctx, v) {
  if (v.groundY > v.H + 10) return;
  const y = v.groundY;
  ctx.fillStyle = v.ground.top;
  ctx.fillRect(0, y, v.W, v.H - y + 2);
  ctx.fillStyle = v.ground.edge;
  ctx.fillRect(0, y, v.W, 6);
}

function drawCrane(ctx, v) {
  const { pivotX, pivotY, hang, ropeColor } = v.crane;
  // kiriş
  ctx.fillStyle = '#2b2f3a';
  ctx.fillRect(0, pivotY - 14, v.W, 10);
  ctx.strokeStyle = '#f2b134';
  ctx.lineWidth = 2;
  for (let x = -20; x < v.W + 20; x += 20) {
    ctx.beginPath();
    ctx.moveTo(x, pivotY - 14);
    ctx.lineTo(x + 10, pivotY - 4);
    ctx.lineTo(x + 20, pivotY - 14);
    ctx.stroke();
  }
  // araba
  ctx.fillStyle = '#f2b134';
  roundRect(ctx, pivotX - 16, pivotY - 8, 32, 12, 3);
  ctx.fill();
  if (hang) {
    ctx.strokeStyle = ropeColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pivotX, pivotY);
    ctx.lineTo(hang.sx, hang.sy - hang.h / 2 - 6);
    ctx.stroke();
    ctx.fillStyle = '#c9cdd6';
    ctx.beginPath();
    ctx.arc(hang.sx, hang.sy - hang.h / 2 - 6, 4, 0, Math.PI * 2);
    ctx.fill();
    drawBlock(ctx, hang);
  }
}

function text(ctx, s, x, y, size, color, align = 'center', weight = 700) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillText(s, x + 1.5, y + 2);
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}

function drawHud(ctx, v) {
  const h = v.hud;
  if (!h) return;
  const top = v.safeTop + 26;
  text(ctx, String(h.score), 16, top + 2, 30, '#ffffff', 'left', 800);
  text(ctx, `🏠 ${h.residents ?? 0}`, 16, top + 32, 17, '#ffffff', 'left', 700);
  if (h.multiplier > 1) text(ctx, `×${h.multiplier}`, 16, top + 60, 22, '#ffd23f', 'left', 800);
  text(ctx, h.stageName, v.W / 2, top, 18, '#ffffff');
  text(ctx, `${h.stageProgress}/25`, v.W / 2, top + 22, 14, 'rgba(255,255,255,0.85)', 'center', 600);
}

function drawMute(ctx, v) {
  if (!v.mute) return;
  const { x, y, r, muted } = v.mute;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(x - 9, y - 4);
  ctx.lineTo(x - 4, y - 4);
  ctx.lineTo(x + 2, y - 10);
  ctx.lineTo(x + 2, y + 10);
  ctx.lineTo(x - 4, y + 4);
  ctx.lineTo(x - 9, y + 4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  if (muted) {
    ctx.beginPath();
    ctx.moveTo(x + 5, y - 5); ctx.lineTo(x + 12, y + 5);
    ctx.moveTo(x + 12, y - 5); ctx.lineTo(x + 5, y + 5);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(x + 3, y, 6, -0.9, 0.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + 3, y, 11, -0.9, 0.9);
    ctx.stroke();
  }
}

function drawWarning(ctx, v) {
  if (!v.warning) return;
  const a = 0.35 + 0.25 * Math.sin(v.time * 10);
  const g = ctx.createRadialGradient(v.W / 2, v.H / 2, Math.min(v.W, v.H) * 0.35, v.W / 2, v.H / 2, Math.max(v.W, v.H) * 0.75);
  g.addColorStop(0, 'rgba(255,0,0,0)');
  g.addColorStop(1, `rgba(255,20,20,${a.toFixed(3)})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, v.W, v.H);
  if (Math.sin(v.time * 8) > -0.3) text(ctx, 'DİKKAT!', v.W / 2, v.H * 0.46 + v.safeTop, 34, '#ff4a4a', 'center', 900);
  text(ctx, `${v.warning.left} hata hakkın kaldı`, v.W / 2, v.H * 0.46 + v.safeTop + 32, 15, '#ffffff', 'center', 600);
}

function drawPopups(ctx, v) {
  for (const p of v.popups) {
    ctx.globalAlpha = Math.max(0, p.alpha);
    text(ctx, p.text, p.sx, p.sy, p.size, p.color, 'center', 900);
    ctx.globalAlpha = 1;
  }
}

function drawParticles(ctx, v) {
  for (const p of v.particles) {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
  }
  ctx.globalAlpha = 1;
}

function drawOverlay(ctx, v) {
  const o = v.overlay;
  if (!o) return;
  ctx.fillStyle = o.dim ?? 'rgba(5,8,20,0.55)';
  ctx.fillRect(0, 0, v.W, v.H);
  let y = v.H * 0.3;
  for (const line of o.lines) {
    if ('gap' in line) { y += line.gap; continue; }
    text(ctx, line.text, v.W / 2, y, line.size, line.color ?? '#ffffff', 'center', line.weight ?? 700);
    y += line.size * 1.5;
  }
  if (o.hint) {
    const a = 0.6 + 0.4 * Math.sin(v.time * 4);
    ctx.globalAlpha = a;
    text(ctx, o.hint, v.W / 2, v.H * 0.66, 20, '#ffffff', 'center', 700);
    ctx.globalAlpha = 1;
  }
}

function wrap(ctx, text, maxW) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const t = line ? line + ' ' + w : w;
    if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t;
  }
  if (line) lines.push(line);
  return lines;
}

function drawMenu(ctx, v) {
  const m = v.menu;
  if (!m) return;
  const { W, H } = v;
  ctx.fillStyle = 'rgba(5,8,20,0.62)';
  ctx.fillRect(0, 0, W, H);

  const titleSize = Math.max(28, Math.min(44, W * 0.1, H * 0.065));
  let y = v.safeTop + Math.max(28, H * 0.06) + titleSize / 2;
  text(ctx, m.title, W / 2, y, titleSize, '#ffd23f', 'center', 900);
  y += titleSize * 0.85;
  text(ctx, m.subtitle, W / 2, y, Math.max(13, titleSize * 0.38), '#ffffff', 'center', 600);
  y += titleSize * 0.7;

  // kurallar paneli
  const btn = m.button;
  const bottom = btn.y - (m.best ? 40 : 18);
  const px = Math.max(12, W * 0.05), pw = W - px * 2;
  const pad = 14, iconW = 30;
  const avail = bottom - y - pad * 2;
  let size = Math.max(12, Math.min(16, W * 0.04));
  let rows;
  for (;;) {
    ctx.font = `600 ${size}px ${FONT}`;
    rows = m.rules.map(rule => ({ icon: rule.icon, lines: wrap(ctx, rule.text, pw - pad * 2 - iconW) }));
    const total = rows.reduce((s, r2) => s + r2.lines.length * size * 1.3 + size * 0.55, 0);
    if (total <= avail || size <= 10) break;
    size -= 0.5;
  }
  const panelH = rows.reduce((s, r2) => s + r2.lines.length * size * 1.3 + size * 0.55, 0) + pad * 2;
  roundRect(ctx, px, y, pw, panelH, 16);
  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 1;
  ctx.stroke();
  let ry = y + pad;
  ctx.textBaseline = 'top';
  for (const row of rows) {
    ctx.font = `${size * 1.1}px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(row.icon, px + pad, ry);
    ctx.font = `600 ${size}px ${FONT}`;
    for (const line of row.lines) {
      ctx.fillText(line, px + pad + iconW, ry + size * 0.05);
      ry += size * 1.3;
    }
    ry += size * 0.55;
  }

  if (m.best) text(ctx, m.best, W / 2, btn.y - 20, 15, '#ffd23f', 'center', 700);

  // Başla düğmesi
  const pulse = 1 + 0.03 * Math.sin(v.time * 4);
  ctx.save();
  ctx.translate(btn.x + btn.w / 2, btn.y + btn.h / 2);
  ctx.scale(pulse, pulse);
  roundRect(ctx, -btn.w / 2, -btn.h / 2 + 4, btn.w, btn.h, btn.h / 2);
  ctx.fillStyle = '#b8761a';
  ctx.fill();
  roundRect(ctx, -btn.w / 2, -btn.h / 2, btn.w, btn.h, btn.h / 2);
  const g = ctx.createLinearGradient(0, -btn.h / 2, 0, btn.h / 2);
  g.addColorStop(0, '#ffe066');
  g.addColorStop(1, '#f2a91c');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.font = `900 24px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#5a3200';
  ctx.fillText(btn.label, 0, 1);
  ctx.restore();
}

export function drawFrame(ctx, v) {
  ctx.save();
  if (v.shake) ctx.translate((Math.random() - 0.5) * v.shake, (Math.random() - 0.5) * v.shake);
  drawSky(ctx, v);
  if (!drawBackdrop(ctx, v) && v.skyline) {
    drawCity(ctx, v, v.skyline.far, CITY_FAR, 0.7);
    drawCity(ctx, v, v.skyline.near, CITY_NEAR, 1);
  }
  drawGround(ctx, v);

  // kule: iniş noktası etrafında yalpalar
  ctx.save();
  ctx.translate(v.tower.pivotX, v.tower.pivotY);
  ctx.rotate(v.tower.angle);
  ctx.translate(-v.tower.pivotX, -v.tower.pivotY);
  for (const b of v.tower.blocks) drawBlock(ctx, b);
  ctx.restore();

  for (const b of v.loose) drawBlock(ctx, b);
  for (const p of v.residents || []) drawResident(ctx, p);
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
