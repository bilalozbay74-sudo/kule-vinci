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

  if (sky.clouds > 0) {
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

  if (v.body) {
    const { color, r, x, y, alpha, glow } = v.body;
    ctx.save();
    ctx.globalAlpha = alpha;
    if (glow) {
      const gg = ctx.createRadialGradient(x, y, r * 0.6, x, y, r * 1.8);
      gg.addColorStop(0, 'rgba(255,200,60,0.55)');
      gg.addColorStop(1, 'rgba(255,120,0,0)');
      ctx.fillStyle = gg;
      ctx.beginPath();
      ctx.arc(x, y, r * 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    const pg = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
    pg.addColorStop(0, shade(color, 0.18));
    pg.addColorStop(1, shade(color, -0.25));
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawBlock(ctx, b) {
  const { sx, sy, w, h, color } = b;
  ctx.save();
  ctx.translate(sx, sy);
  if (b.rot) ctx.rotate(b.rot);
  const x = -w / 2, y = -h / 2;
  roundRect(ctx, x, y, w, h, Math.min(6, h * 0.18));
  ctx.fillStyle = color;
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(x + 3, y + 3, w - 6, Math.min(h * 0.18, 8));
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(x + 3, y + h - Math.min(h * 0.16, 8) - 3, w - 6, Math.min(h * 0.16, 8));
  // pencereler: kare blokta 3x3 ızgara, yassı blokta tek sıra
  ctx.fillStyle = 'rgba(255,245,200,0.55)';
  const square = h > w * 0.6;
  const n = square ? 3 : 4, rowsN = square ? 3 : 1;
  const ww = w * (square ? 0.16 : 0.1), gap = (w - n * ww) / (n + 1);
  const wh = square ? h * 0.15 : h * 0.34, vg = square ? (h * 0.78 - rowsN * wh) / (rowsN + 1) : h * 0.34;
  for (let r2 = 0; r2 < rowsN; r2++)
    for (let i = 0; i < n; i++) ctx.fillRect(x + gap + i * (ww + gap), y + h * 0.1 + vg + r2 * (wh + vg) - (square ? 0 : h * 0.1), ww, wh);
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
  if (h.multiplier > 1) text(ctx, `×${h.multiplier}`, 18, top + 34, 22, '#ffd23f', 'left', 800);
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

export function drawFrame(ctx, v) {
  ctx.save();
  if (v.shake) ctx.translate((Math.random() - 0.5) * v.shake, (Math.random() - 0.5) * v.shake);
  drawSky(ctx, v);
  if (v.skyline) {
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
  drawCrane(ctx, v);
  drawParticles(ctx, v);
  drawPopups(ctx, v);
  ctx.restore();

  drawWarning(ctx, v);
  drawHud(ctx, v);
  drawMute(ctx, v);
  drawOverlay(ctx, v);
}
