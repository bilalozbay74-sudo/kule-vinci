import { CONFIG } from './config.js';
import { STAGES, TOTAL_BLOCKS, ropeStartForStage } from './stages.js';
import { createGameState, classifyDrop, applyDrop } from './rules.js';
import { createCrane, stepCrane, craneOffsetX, craneOffsetY } from './swing.js';
import { towerLean, wobble, warningShake } from './tower.js';
import { loadBest, recordBest } from './storage.js';
import { clampDt, canDrop, takeDue, insideRect } from './loop.js';
import { drawFrame, mixColor, shade } from './render.js';
import { createShootingSky, stepShootingSky } from './shootingStars.js';
import { residentKind, createFlight, stepFlights, flightPos } from './residents.js';
import { createAudio } from './audio.js';
import { loadImages } from './images.js';

loadImages();

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const storage = (() => { try { return window.localStorage; } catch { return null; } })();

const GRAVITY = 2400;
const ATTACH_TIME = 0.35;
const COLLAPSE_TIME = 1.8;
const STAGE_FADE = 1.5;

const audio = createAudio(storage);

let W = 0, H = 0, dpr = 1, safeTop = 0;

function resize() {
  const r = canvas.getBoundingClientRect();
  W = r.width;
  H = r.height;
  dpr = Math.min(window.devicePixelRatio || 1, 3);
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  safeTop = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sat')) || 0;
}
window.addEventListener('resize', resize);
resize();

// ---- oyun durumu ----
let g;            // oyun nesnesi
let phase = 'menu'; // menu | ready | falling | attaching | collapsing | over | final
let paused = false;
let best = loadBest(storage);
let time = 0;

function newGame(startStage = 0) {
  // kare bloklar
  const BW = Math.round(Math.max(48, Math.min(W * 0.26, H * 0.1, 110)));
  const BH = BW;
  g = {
    BW, BH,
    baseRope: (H * 0.45) / ((1 + CONFIG.ROPE_STAGE_STEP * 8) * CONFIG.ROPE_STEP ** 24),
    state: createGameState(),
    crane: createCrane(),
    blocks: [{ x: 0, color: '#7a7f8c', offset: 0, base: true }], // temel
    offsets: [],
    falling: null,
    loose: [],     // ıskalanan / yıkılan bloklar (ekran uzayında)
    popups: [],
    particles: [],
    camX: 0, camY: -H * 0.24,
    timer: 0,
    stageFadeFrom: 0, stageFade: 0,
    shake: 0,
    pendingBursts: [],
    debug: startStage > 0,
    shootSky: createShootingSky(),
    flights: [],
    residents: 0,
    outfit: 0,
    flash: new Map(),
  };
  if (startStage > 0) {
    // hata ayıklama: ?stage=N
    const s = g.state;
    s.drops = startStage * CONFIG.BLOCKS_PER_STAGE;
    s.placed = s.drops;
    s.stageIndex = startStage;
    for (let i = 0; i < s.placed; i++) g.blocks.push({ x: 0, color: blockColor(Math.floor(i / 25), i), offset: 0, occupants: [i * 3, i * 3 + 1] });
    g.residents = s.placed * 2;
    g.stageFadeFrom = startStage;
  }
  snapCamera();
  phase = 'ready';
}

function blockColor(stageIndex, i) {
  const c = STAGES[stageIndex].blockColor;
  return i % 2 ? shade(c, -0.06) : c;
}

const topY = () => g.state.placed * g.BH;
const topX = () => g.blocks[g.blocks.length - 1].x;
const ropeLength = () => ropeStartForStage(g.state.stageIndex, g.baseRope) * g.state.ropeFactor;
const toScreenX = wx => wx - g.camX + W / 2;
const toScreenY = wy => H - (wy - g.camY);
const toWorldY = sy => g.camY + H - sy;
const pivotY = () => safeTop + Math.max(70, H * 0.1);

function targetCam() {
  return { x: topX(), y: topY() - H * 0.24 };
}
function snapCamera() {
  const t = targetCam();
  g.camX = t.x;
  g.camY = t.y;
}

function hangingBlock() {
  const L = ropeLength();
  const sx = W / 2 + craneOffsetX(g.crane, L);
  const sy = pivotY() + craneOffsetY(g.crane, L) + g.BH / 2 + 6;
  return { sx, sy };
}

// ---- giriş ----
function onPointer(e) {
  e.preventDefault();
  audio.unlock();
  const r = canvas.getBoundingClientRect();
  const px = e.clientX - r.left, py = e.clientY - r.top;
  const m = muteButton();
  if (Math.hypot(px - m.x, py - m.y) <= m.r + 8) {
    audio.setMuted(!audio.muted);
    return;
  }
  if (paused) { paused = false; return; }
  if (phase === 'menu') {
    if (insideRect(startButton(), px, py)) { audio.play('stage'); newGame(debugStage()); }
    return;
  }
  if ((phase === 'over' || phase === 'final') && g.timer > 0.8) { newGame(); return; }
  if (g && canDrop(phase)) release();
}
canvas.addEventListener('pointerdown', onPointer);

const RULES = [
  { icon: '👆', text: 'Ekrana dokun, vinç bloğu bıraksın.' },
  { icon: '🎯', text: 'Bloğu alttakiyle aynı hizaya oturt.' },
  { icon: '✨', text: 'Üst üste 3 tam hizada çarpan başlar (×5\'e kadar), ama vinç de hızlanır.' },
  { icon: '⚠️', text: 'Üst üste 5 hizasız bırakışta uyarı gelir, 7\'de kule yıkılır.' },
  { icon: '💥', text: 'Blok üst üste 2 kez boşa düşerse kule yıkılır.' },
  { icon: '🕒', text: 'Her 25 blokta gün ilerler: öğlen, ikindi, akşam, gece.' },
  { icon: '🚀', text: 'Sonra uzaya çık: Ay, Mars, Venüs, Merkür…' },
  { icon: '☀️', text: 'Güneş\'e ulaş, 1. bölümü bitir!' },
];

function startButton() {
  const w = Math.min(W * 0.62, 260), h = 56;
  return { x: W / 2 - w / 2, y: H - h - Math.max(22, H * 0.05), w, h };
}

function muteButton() {
  return { x: W - 30, y: safeTop + 30, r: 18, muted: audio.muted };
}

function debugStage() {
  const n = parseInt(new URLSearchParams(location.search).get('stage') ?? '', 10);
  return Number.isInteger(n) && n > 0 && n < STAGES.length ? n : 0;
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden && g && ['ready', 'falling', 'attaching'].includes(phase)) paused = true;
});

// ---- oyun akışı ----
function release() {
  const h = hangingBlock();
  g.falling = {
    x: g.camX + (h.sx - W / 2),
    y: toWorldY(h.sy + g.BH / 2), // bloğun alt kenarı (dünya)
    vy: 0,
    color: blockColor(g.state.stageIndex, g.state.placed),
  };
  phase = 'falling';
  audio.play('drop');
}

function land() {
  const f = g.falling;
  const offset = f.x - topX();
  const kind = classifyDrop(offset, g.BW);
  const { state, events } = applyDrop(g.state, kind);
  g.state = state;
  g.falling = null;

  if (kind === 'lost') {
    g.loose.push({
      sx: toScreenX(f.x), sy: toScreenY(f.y + g.BH / 2), w: g.BW, h: g.BH, color: f.color, index: g.state.drops, night: nightFor(g.state.stageIndex),
      vx: Math.sign(offset || 1) * 120, vy: 0, rot: 0, vr: Math.sign(offset || 1) * 3,
    });
  } else {
    g.blocks.push({ x: f.x, color: f.color, offset, occupants: [] });
    sendResidents(g.blocks.length - 1, f.x);
    g.offsets.push(kind === 'perfect' ? 0 : offset);
    if (g.offsets.length > 10) g.offsets.shift();
  }

  const sx = toScreenX(f.x), sy = toScreenY(topY());
  if (kind === 'perfect') {
    g.flash.set(g.blocks.length - 1, 1);
    burst(sx, sy, '#ffffff', 14);
    popup(g.state.multiplier > 1 ? `MÜKEMMEL ×${g.state.multiplier}` : 'MÜKEMMEL', sx, sy - 30, '#ffffff', 22);
    navigator.vibrate?.(30);
    audio.play('perfect');
  }
  if (kind === 'lost' && g.state.lostStreak === 1 && !g.state.collapsed) {
    popup('Boşa gitti!', W / 2, H * 0.42, '#ff6a5c', 30);
    popup('Bir daha olursa kule yıkılır', W / 2, H * 0.42 + 34, '#ffffff', 16);
    audio.play('warning');
  }
  if (events.includes('multiplier')) audio.play('multiplier');
  if (events.includes('warning')) { audio.play('warning'); navigator.vibrate?.([60, 60, 60]); }

  if (events.includes('collapse')) {
    startCollapse();
    return;
  }
  if (events.includes('finish')) {
    finish();
    return;
  }
  if (events.includes('stage')) {
    g.stageFadeFrom = g.state.stageIndex - 1;
    g.stageFade = STAGE_FADE;
    popup(STAGES[g.state.stageIndex].name, W / 2, H * 0.38, '#ffd23f', 40);
    audio.play('stage');
  }
  phase = 'attaching';
  g.timer = 0;
}

function startCollapse() {
  phase = 'collapsing';
  g.timer = 0;
  g.shake = 14;
  audio.play('collapse');
  navigator.vibrate?.(300);
  const view = towerView();
  for (const b of view.blocks) {
    if (b.sy < -60 || b.sy > H + 60) continue;
    const dir = Math.sign(view.angle || (Math.random() - 0.5));
    g.loose.push({
      ...b,
      vx: dir * (60 + Math.random() * 220),
      vy: -Math.random() * 200,
      rot: view.angle,
      vr: dir * (1 + Math.random() * 4),
    });
  }
  for (const fl of g.flights) fl.fleeing = true;
  g.blocks = [];
  g.collapsed = true;
  best = recordBest(storage, { score: g.state.score, stageIndex: g.state.stageIndex, residents: g.residents }, g.debug);
}

function finish() {
  phase = 'final';
  g.timer = 0;
  audio.play('finish');
  best = recordBest(storage, { score: g.state.score, stageIndex: STAGES.length, residents: g.residents }, g.debug);
  g.pendingBursts = Array.from({ length: 6 }, (_, i) => ({ at: i * 0.35, i }));
}

function popup(text, sx, sy, color, size) {
  g.popups.push({ text, sx, sy, color, size, alpha: 1.4 });
}

function burst(x, y, color, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, s = 80 + Math.random() * 260;
    g.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 80, life: 1, color });
  }
}

// ---- güncelleme ----
function update(dt) {
  time += dt;
  if (!g || paused) return;
  g.timer += dt;

  if (['ready', 'falling', 'attaching'].includes(phase)) stepCrane(g.crane, dt, g.state.speedFactor);

  if (phase === 'falling') {
    const f = g.falling;
    f.vy -= GRAVITY * dt;
    f.y += f.vy * dt;
    if (f.y <= topY()) {
      f.y = topY();
      land();
    }
  } else if (phase === 'attaching' && g.timer >= ATTACH_TIME) {
    phase = 'ready';
  }

  // kamera
  if (!g.collapsed) {
    const t = targetCam();
    const k = 1 - Math.exp(-dt * 6);
    g.camX += (t.x - g.camX) * k;
    g.camY += (t.y - g.camY) * k;
  }

  if (g.stageFade > 0) g.stageFade = Math.max(0, g.stageFade - dt);
  stepResidents(dt);
  stepShootingSky(g.shootSky, dt, g.state.stageIndex >= 4 && phase !== 'final', Math.random, W, H);
  if (g.shake > 0) g.shake = Math.max(0, g.shake - dt * 20);
  if (g.state.warning && !g.collapsed) g.shake = Math.max(g.shake, warningShake(true));
  if (g.pendingBursts.length) {
    const { due, rest } = takeDue(g.pendingBursts, g.timer);
    g.pendingBursts = rest;
    for (const b of due) burst(W * (0.2 + Math.random() * 0.6), H * (0.2 + Math.random() * 0.3), ['#ffd23f', '#ff7a00', '#ffffff'][b.i % 3], 40);
  }
  for (const [i, v] of g.flash) { const n = v - dt * 2.5; if (n <= 0) g.flash.delete(i); else g.flash.set(i, n); }

  for (const b of g.loose) {
    b.vy += GRAVITY * 0.6 * dt;
    b.sx += b.vx * dt;
    b.sy += b.vy * dt;
    b.rot += b.vr * dt;
  }
  g.loose = g.loose.filter(b => b.sy < H + 200);
  for (const p of g.particles) {
    p.vy += 600 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt * 1.2;
  }
  g.particles = g.particles.filter(p => p.life > 0);
  for (const p of g.popups) { p.sy -= 40 * dt; p.alpha -= dt * 1.1; }
  g.popups = g.popups.filter(p => p.alpha > 0);

  if (phase === 'collapsing' && g.timer >= COLLAPSE_TIME) {
    phase = 'over';
    g.timer = 0;
  }
}

// ---- görünüm ----
function skyFor(i) {
  const s = STAGES[i];
  return {
    top: s.skyTop, bottom: s.skyBottom,
    stars: i >= 3 ? 1 : 0,
    clouds: i <= 2 ? 1 : 0,
  };
}

function currentSky(stageIndex) {
  const to = skyFor(stageIndex);
  if (!g || g.stageFade <= 0 || g.stageFadeFrom === stageIndex) return to;
  const from = skyFor(g.stageFadeFrom);
  const t = 1 - g.stageFade / STAGE_FADE;
  return {
    top: mixColor(from.top, to.top, t),
    bottom: mixColor(from.bottom, to.bottom, t),
    stars: from.stars + (to.stars - from.stars) * t,
    clouds: from.clouds + (to.clouds - from.clouds) * t,
  };
}

function bodyFor(stageIndex) {
  const s = STAGES[stageIndex];
  if (!s.body) return null;
  const inStage = g ? (g.state.drops - stageIndex * CONFIG.BLOCKS_PER_STAGE) / CONFIG.BLOCKS_PER_STAGE : 0;
  const prog = Math.max(0, Math.min(1, inStage));
  const r = s.body.radius * W * (0.55 + 0.45 * prog);
  const alpha = g && g.stageFade > 0 && g.stageFadeFrom !== stageIndex ? 1 - g.stageFade / STAGE_FADE : 1;
  return { id: s.id, r, x: W * 0.72, y: H * 0.3, alpha };
}

function skylineFor(stageIndex) {
  // Yeryüzü aşamalarında gökdelenler ekranın dibinde kalır; Gece'nin sonundan Ay'a geçerken aşağı iner.
  const groundScreen = g ? toScreenY(-g.BH) : H * 0.82;
  const base = Math.min(groundScreen, H + 2);
  const drops = g ? g.state.drops : 0;
  const sink = Math.max(0, Math.min(1, (drops - 92) / 14)) * H;
  const night = Math.min(1, Math.max(0, stageIndex - 1.5) / 1.5); // akşam yarı, gece tam
  return {
    far: { baseY: base + sink * 0.8, color: mixColor('#8fb3d9', '#1a2147', night), lit: night },
    near: { baseY: base + sink, color: mixColor('#5d7fa8', '#0e1330', night), lit: night },
  };
}

// Şehir resminin aşamaya göre renk ayarı: çarpma katmanı, ufuk parıltısı, pencere ışıkları, yıldızlar
const GRADES = [
  { mulTop: '#ffffff', mulMid: '#ffffff', mulBottom: '#ffffff', mulA: 0, glow: '#ffffff', glowA: 0, lights: 0, stars: 0 },
  { mulTop: '#ffe2b8', mulMid: '#ffd49a', mulBottom: '#f2c487', mulA: 0.85, glow: '#ffb347', glowA: 0.3, lights: 0, stars: 0 },
  { mulTop: '#6d5aa8', mulMid: '#ff9a72', mulBottom: '#7a4f86', mulA: 1, glow: '#ff7a3d', glowA: 0.55, lights: 0.35, stars: 0 },
  { mulTop: '#0d1233', mulMid: '#1f2752', mulBottom: '#1a1f45', mulA: 1, glow: '#ffae5c', glowA: 0.12, lights: 1, stars: 1 },
];
function gradeFor(i) { return GRADES[Math.min(i, GRADES.length - 1)]; }

function bgFor(stageIndex) {
  const sl = skylineFor(stageIndex);
  const to = gradeFor(stageIndex);
  let grade = to;
  if (g && g.stageFade > 0 && g.stageFadeFrom !== stageIndex) {
    const from = gradeFor(g.stageFadeFrom), t = 1 - g.stageFade / STAGE_FADE;
    grade = {};
    for (const k in to) grade[k] = typeof to[k] === 'number' ? from[k] + (to[k] - from[k]) * t : mixColor(from[k], to[k], t);
  }
  return { bottom: sl.near.baseY, grade };
}

function nightFor(stageIndex) {
  return stageIndex >= 2 ? 1 : 0;
}

// ---- uçan sakinler ----
function sendResidents(blockIndex, blockX) {
  const floor = g.state.placed;
  const kind = residentKind(floor);
  const bottom = (blockIndex - 1) * g.BH;
  for (const [i, side] of [[0, -1], [1, 1]]) {
    const to = { x: blockX + side * 0.2 * g.BW, y: bottom + 0.62 * g.BH };
    const rise = kind === 'astronaut' ? H * 0.12 : H * 0.42;
    const from = { x: to.x + side * W * 0.8, y: to.y + rise };
    const fl = createFlight({ kind, from, to, delay: i * 0.25, outfit: g.outfit++, side: -side });
    fl.blockIndex = blockIndex;
    fl.window = i;
    g.flights.push(fl);
  }
}

function stepResidents(dt) {
  if (!g.flights.length) return;
  const { flights, arrived } = stepFlights(g.flights, dt);
  g.flights = flights;
  for (const fl of arrived) {
    const b = g.blocks[fl.blockIndex];
    if (!b || g.collapsed) continue;
    b.occupants[fl.window] = fl.outfit;
    g.residents++;
    popup('+1', toScreenX(fl.to.x), toScreenY(fl.to.y) - 20, '#9be7ff', 18);
  }
}

function residentsView() {
  return g.flights.map(fl => {
    const p = flightPos(fl);
    return {
      x: toScreenX(p.x), y: toScreenY(p.y),
      size: g.BW * 0.42, kind: fl.kind, outfit: fl.outfit,
      tilt: p.tilt, side: fl.side, time, alpha: Math.min(1, fl.t * 4 + 1),
    };
  });
}

function towerView() {
  const blocks = [];
  for (let i = 0; i < g.blocks.length; i++) {
    const b = g.blocks[i];
    const sy = toScreenY((i - 1) * g.BH + g.BH / 2); // temel: i=0 → -BH..0
    if (sy < -g.BH || sy > H + g.BH) continue;
    blocks.push({
      sx: toScreenX(b.x), sy,
      w: b.base ? g.BW * 1.5 : g.BW, h: g.BH,
      color: b.color,
      base: !!b.base,
      index: i,
      night: nightFor(g.state.stageIndex),
      perfectFlash: g.flash.get(i) || 0,
      occupants: b.occupants || null,
    });
  }
  const lean = towerLean(g.offsets, g.BW) * 0.35;
  const angle = lean + wobble(time, g.state.missStreak);
  return { blocks, pivotX: toScreenX(topX()), pivotY: toScreenY(topY()), angle };
}

function view() {
  const stageIndex = g ? g.state.stageIndex : 0;
  const s = STAGES[stageIndex];
  const v = {
    W, H, time, safeTop,
    camY: g ? g.camY : 0,
    sky: currentSky(stageIndex),
    body: g ? bodyFor(stageIndex) : null,
    shootingStars: g ? g.shootSky.list : null,
    residents: g ? residentsView() : [],
    ground: { top: '#3f7f3a', edge: '#5fa451' },
    groundY: g ? toScreenY(-g.BH) : H * 0.82,
    skyline: skylineFor(stageIndex),
    bg: bgFor(stageIndex),
    tower: { blocks: [], pivotX: 0, pivotY: 0, angle: 0 },
    loose: g ? g.loose : [],
    crane: { pivotX: W / 2, pivotY: pivotY(), hang: null, ropeColor: stageIndex >= 3 ? '#cfd6e6' : '#30343f' },
    particles: g ? g.particles : [],
    popups: g ? g.popups : [],
    hud: null,
    warning: null,
    overlay: null,
    shake: g ? g.shake : 0,
    mute: muteButton(),
  };

  if (g) {
    if (!g.collapsed) v.tower = towerView();
    if (phase === 'ready') {
      const h = hangingBlock();
      v.crane.hang = { ...h, w: g.BW, h: g.BH, color: blockColor(stageIndex, g.state.placed), index: g.state.placed + 1, night: nightFor(stageIndex) };
    }
    if (g.falling) {
      v.loose = [...g.loose, { sx: toScreenX(g.falling.x), sy: toScreenY(g.falling.y + g.BH / 2), w: g.BW, h: g.BH, color: g.falling.color, index: g.state.placed + 1, night: nightFor(stageIndex) }];
    }
    const inStage = g.state.drops - stageIndex * CONFIG.BLOCKS_PER_STAGE;
    v.hud = {
      score: g.state.score,
      multiplier: g.state.multiplier,
      stageName: s.name,
      stageProgress: Math.min(CONFIG.BLOCKS_PER_STAGE, inStage),
      residents: g.residents,
    };
    if (g.state.warning && !g.collapsed) v.warning = { left: CONFIG.COLLAPSE_MISSES - g.state.missStreak };
  }

  if (phase === 'menu') {
    v.hud = null;
    v.menu = {
      title: 'KULE VİNCİ',
      subtitle: 'Kuleyi Güneş\'e kadar dik!',
      rules: RULES,
      best: best.score > 0 ? `En iyi: ${best.score} · ${stageLabel(best.stageIndex)} · 🏠 ${best.residents}` : null,
      button: { ...startButton(), label: 'BAŞLA' },
    };
  } else if (phase === 'over') {
    v.overlay = {
      lines: [
        { text: 'Kule Yıkıldı!', size: 38, weight: 900, color: '#ff6a5c' },
        { gap: 10 },
        { text: `Puan: ${g.state.score}`, size: 26 },
        { text: `Ulaşılan: ${STAGES[g.state.stageIndex].name}`, size: 18, weight: 600 },
        { text: `🏠 Kulende ${g.residents} kişi yaşıyor!`, size: 17, weight: 700, color: '#9be7ff' },
        { gap: 10 },
        { text: `En iyi: ${best.score} · ${stageLabel(best.stageIndex)}`, size: 16, color: '#ffd23f' },
      ],
      hint: g.timer > 0.8 ? 'Tekrar için dokun' : null,
    };
  } else if (phase === 'final') {
    v.overlay = {
      dim: 'rgba(40,10,0,0.45)',
      lines: [
        { text: 'Güneş\'e ulaştın! ☀️', size: 32, weight: 900, color: '#ffd23f' },
        { text: '1. Bölüm Tamamlandı', size: 22 },
        { text: `🏠 Kulende ${g.residents} kişi yaşıyor!`, size: 17, weight: 700, color: '#ffffff' },
        { gap: 14 },
        { text: `Puan: ${g.state.score}`, size: 26 },
        { text: `En iyi: ${best.score}`, size: 16, color: '#ffd23f' },
      ],
      hint: g.timer > 0.8 ? 'Tekrar için dokun' : null,
    };
  } else if (paused) {
    v.overlay = { lines: [{ text: 'Duraklatıldı', size: 34, weight: 900 }], hint: 'Devam için dokun' };
  }
  return v;
}

function stageLabel(i) {
  return i >= STAGES.length ? 'Güneş ☀️' : STAGES[i].name;
}

// ---- döngü ----
let last = performance.now();
function frame(now) {
  const dt = clampDt((now - last) / 1000);
  last = now;
  update(dt);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawFrame(ctx, view());
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Test/hata ayıklama için
window.__kule = { get state() { return g?.state; }, get phase() { return phase; }, get game() { return g; }, TOTAL_BLOCKS };
