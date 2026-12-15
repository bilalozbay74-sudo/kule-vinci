import { img, RESIDENT_SPRITES } from './images.js';
// Uçan sakinlerin çizimi. (x, y): kişinin gövde merkezi (ekran), s: kişinin boyu.

const SHIRTS = ['#e63946', '#2a9d8f', '#f4a261', '#457b9d', '#9b5de5', '#06d6a0', '#ef476f', '#ffd166'];
const PANTS = ['#264653', '#3d405b', '#5c4033', '#1d3557'];
const SKINS = ['#f1c27d', '#e0ac69', '#c68642', '#8d5524', '#ffdbac'];
const HAIR = ['#2b1d0e', '#4a2c17', '#000000', '#b5651d', '#d9b380'];
const CANOPY = [['#e63946', '#ffffff'], ['#ffd166', '#ef476f'], ['#118ab2', '#ffffff'], ['#06d6a0', '#073b4c'], ['#9b5de5', '#f15bb5']];

function person(ctx, s, o, swingLegs) {
  const skin = SKINS[o % SKINS.length];
  // bacaklar
  ctx.strokeStyle = PANTS[o % PANTS.length];
  ctx.lineWidth = s * 0.11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-s * 0.06, s * 0.12);
  ctx.lineTo(-s * 0.08 - swingLegs, s * 0.42);
  ctx.moveTo(s * 0.06, s * 0.12);
  ctx.lineTo(s * 0.08 + swingLegs, s * 0.42);
  ctx.stroke();
  // ayakkabı
  ctx.fillStyle = '#222';
  ctx.beginPath();
  ctx.arc(-s * 0.08 - swingLegs, s * 0.44, s * 0.05, 0, Math.PI * 2);
  ctx.arc(s * 0.08 + swingLegs, s * 0.44, s * 0.05, 0, Math.PI * 2);
  ctx.fill();
  // gövde
  ctx.fillStyle = SHIRTS[o % SHIRTS.length];
  ctx.beginPath();
  ctx.moveTo(-s * 0.14, -s * 0.12);
  ctx.lineTo(s * 0.14, -s * 0.12);
  ctx.lineTo(s * 0.12, s * 0.16);
  ctx.lineTo(-s * 0.12, s * 0.16);
  ctx.closePath();
  ctx.fill();
  // baş
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(0, -s * 0.24, s * 0.11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = HAIR[o % HAIR.length];
  ctx.beginPath();
  ctx.arc(0, -s * 0.27, s * 0.11, Math.PI * 1.05, Math.PI * 1.95);
  ctx.fill();
  // göz
  ctx.fillStyle = '#222';
  ctx.beginPath();
  ctx.arc(s * 0.04, -s * 0.24, s * 0.015, 0, Math.PI * 2);
  ctx.fill();
  return skin;
}

function umbrella(ctx, s, o, time) {
  const skin = person(ctx, s, o, Math.sin(time * 6 + o) * s * 0.03);
  // kol yukarı, şemsiye sapı
  ctx.strokeStyle = skin;
  ctx.lineWidth = s * 0.07;
  ctx.beginPath();
  ctx.moveTo(s * 0.12, -s * 0.08);
  ctx.lineTo(s * 0.1, -s * 0.4);
  ctx.stroke();
  ctx.strokeStyle = '#3a2a1a';
  ctx.lineWidth = s * 0.035;
  ctx.beginPath();
  ctx.moveTo(s * 0.1, -s * 0.78);
  ctx.lineTo(s * 0.1, -s * 0.22);
  ctx.arc(s * 0.02, -s * 0.22, s * 0.08, 0, Math.PI * 0.95); // kıvrık kulp
  ctx.stroke();
  // kanopi: dilimli yarım daire
  const [c1, c2] = CANOPY[o % CANOPY.length];
  const cx = s * 0.1, cy = -s * 0.76, R = s * 0.48;
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 ? c2 : c1;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, R, Math.PI + (i * Math.PI) / 6, Math.PI + ((i + 1) * Math.PI) / 6);
    ctx.closePath();
    ctx.fill();
  }
  // alt dalgalı kenar
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.arc(cx - R + R / 6 + (i * R) / 3, cy, R / 6, 0, Math.PI);
    ctx.fill();
  }
  ctx.fillStyle = '#3a2a1a';
  ctx.beginPath();
  ctx.arc(cx, cy - R, s * 0.03, 0, Math.PI * 2);
  ctx.fill();
}

function parachute(ctx, s, o, time) {
  const skin = person(ctx, s, o, Math.sin(time * 4 + o) * s * 0.02);
  // kollar iplere
  ctx.strokeStyle = skin;
  ctx.lineWidth = s * 0.06;
  ctx.beginPath();
  ctx.moveTo(-s * 0.12, -s * 0.08);
  ctx.lineTo(-s * 0.2, -s * 0.34);
  ctx.moveTo(s * 0.12, -s * 0.08);
  ctx.lineTo(s * 0.2, -s * 0.34);
  ctx.stroke();
  // kanopi
  const [c1, c2] = CANOPY[(o + 2) % CANOPY.length];
  const cy = -s * 1.15, R = s * 0.72;
  // ipler
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = Math.max(1, s * 0.012);
  ctx.beginPath();
  for (const k of [-1, -0.5, 0.5, 1]) {
    ctx.moveTo(R * k, cy + s * 0.02);
    ctx.lineTo(s * 0.2 * Math.sign(k), -s * 0.34);
  }
  ctx.stroke();
  for (let i = 0; i < 7; i++) {
    ctx.fillStyle = i % 2 ? c2 : c1;
    ctx.beginPath();
    ctx.moveTo(0, cy + R * 0.15);
    ctx.arc(0, cy + R * 0.15, R, Math.PI + (i * Math.PI) / 7, Math.PI + ((i + 1) * Math.PI) / 7);
    ctx.closePath();
    ctx.fill();
  }
  // kanopi alt kenarı
  ctx.fillStyle = c1;
  ctx.beginPath();
  ctx.ellipse(0, cy + R * 0.15, R, R * 0.12, 0, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.ellipse(-R * 0.35, cy - R * 0.45, R * 0.25, R * 0.12, -0.5, 0, Math.PI * 2);
  ctx.fill();
}

function astronaut(ctx, s, o, time) {
  // jet alevi
  const flick = 0.8 + 0.3 * Math.sin(time * 40 + o);
  const g = ctx.createLinearGradient(0, s * 0.15, 0, s * (0.15 + 0.5 * flick));
  g.addColorStop(0, 'rgba(255,240,180,0.95)');
  g.addColorStop(0.4, 'rgba(255,140,30,0.8)');
  g.addColorStop(1, 'rgba(255,60,0,0)');
  ctx.fillStyle = g;
  for (const dx of [-0.16, 0.16]) {
    ctx.beginPath();
    ctx.moveTo(s * (dx - 0.05), s * 0.12);
    ctx.lineTo(s * (dx + 0.05), s * 0.12);
    ctx.lineTo(s * dx, s * (0.15 + 0.5 * flick));
    ctx.closePath();
    ctx.fill();
  }
  // sırt çantası
  ctx.fillStyle = '#9aa3b2';
  ctx.fillRect(-s * 0.24, -s * 0.16, s * 0.48, s * 0.3);
  // bacaklar
  ctx.strokeStyle = '#eef1f6';
  ctx.lineWidth = s * 0.14;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-s * 0.07, s * 0.12);
  ctx.lineTo(-s * 0.1, s * 0.4);
  ctx.moveTo(s * 0.07, s * 0.12);
  ctx.lineTo(s * 0.1, s * 0.4);
  ctx.stroke();
  // gövde
  ctx.fillStyle = '#f5f7fb';
  ctx.beginPath();
  ctx.ellipse(0, 0, s * 0.17, s * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = SHIRTS[o % SHIRTS.length];
  ctx.fillRect(-s * 0.06, -s * 0.06, s * 0.12, s * 0.08); // göğüs paneli
  // kollar
  ctx.strokeStyle = '#eef1f6';
  ctx.lineWidth = s * 0.1;
  ctx.beginPath();
  ctx.moveTo(-s * 0.15, -s * 0.08);
  ctx.lineTo(-s * 0.3, s * 0.02);
  ctx.moveTo(s * 0.15, -s * 0.08);
  ctx.lineTo(s * 0.3, -s * 0.16);
  ctx.stroke();
  // kask
  ctx.fillStyle = '#f5f7fb';
  ctx.beginPath();
  ctx.arc(0, -s * 0.3, s * 0.17, 0, Math.PI * 2);
  ctx.fill();
  const vg = ctx.createLinearGradient(-s * 0.1, -s * 0.38, s * 0.1, -s * 0.22);
  vg.addColorStop(0, '#5fd3ff');
  vg.addColorStop(1, '#1a4a8a');
  ctx.fillStyle = vg;
  ctx.beginPath();
  ctx.ellipse(s * 0.03, -s * 0.3, s * 0.12, s * 0.09, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.beginPath();
  ctx.ellipse(-s * 0.02, -s * 0.34, s * 0.04, s * 0.02, -0.4, 0, Math.PI * 2);
  ctx.fill();
}

const DRAW = { umbrella, parachute, astronaut };

export function drawResident(ctx, r) {
  const { x, y, size, kind, outfit, tilt = 0, side = 1, time = 0, alpha = 1 } = r;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(side, 1); // soldan gelen sağa, sağdan gelen sola bakar
  const keys = RESIDENT_SPRITES[kind] || [];
  const sprite = keys.length ? img(keys[outfit % keys.length]) : null;
  if (sprite) {
    // çizim sağa bakıyor; gövdesi (~%45, ~%60) noktası uçuş konumuna gelir
    const h = size * 2.6, w = h * sprite.width / sprite.height;
    ctx.translate(0, Math.sin(time * 3 + outfit) * size * 0.04);
    ctx.drawImage(sprite, -w * 0.45, -h * 0.6, w, h);
    ctx.restore();
    return;
  }
  DRAW[kind](ctx, kind === 'astronaut' ? size * 1.3 : size, outfit, time);
  ctx.restore();
}

// Pencerede oturan sakinin silueti (pencere içinde, kırpılmış alanda çizilir)
export function drawWindowResident(ctx, wx, wy, ww, wh, outfit) {
  const s = wh * 0.9;
  ctx.save();
  ctx.beginPath();
  ctx.rect(wx, wy, ww, wh);
  ctx.clip();
  ctx.fillStyle = SHIRTS[outfit % SHIRTS.length];
  ctx.beginPath();
  ctx.ellipse(wx + ww / 2, wy + wh * 1.02, ww * 0.42, wh * 0.32, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = SKINS[outfit % SKINS.length];
  ctx.beginPath();
  ctx.arc(wx + ww / 2, wy + wh * 0.55, s * 0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = HAIR[outfit % HAIR.length];
  ctx.beginPath();
  ctx.arc(wx + ww / 2, wy + wh * 0.5, s * 0.18, Math.PI * 1.05, Math.PI * 1.95);
  ctx.fill();
  ctx.restore();
}
