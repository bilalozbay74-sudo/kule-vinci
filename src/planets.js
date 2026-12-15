// Gerçekçi görünümlü gezegenler: her biri bir kez ekran dışı tuvale dokusuyla çizilir,
// sonra ölçeklenerek kullanılır. Güneş'in taç ışınları her karede canlı çizilir.

const TEX = 512; // önbellek dokusu boyutu
const cache = new Map();

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeCanvas(n) {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(n, n);
  const c = document.createElement('canvas');
  c.width = c.height = n;
  return c;
}

// Yumuşak lekeler: bölge, bulut, toz fırtınası
function blotches(ctx, R, rand, count, color, minR, maxR, alpha) {
  for (let i = 0; i < count; i++) {
    const a = rand() * Math.PI * 2, d = Math.sqrt(rand()) * R;
    const x = R + Math.cos(a) * d, y = R + Math.sin(a) * d;
    const r = (minR + rand() * (maxR - minR)) * R;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color.replace('A', String(alpha * (0.5 + rand() * 0.5))));
    g.addColorStop(1, color.replace('A', '0'));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * (0.6 + rand() * 0.6), rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Krater: koyu çukur, ışık alan kenar, gölgeli iç
function craters(ctx, R, rand, count, minR, maxR, dark = 0.35) {
  for (let i = 0; i < count; i++) {
    const a = rand() * Math.PI * 2, d = Math.sqrt(rand()) * R * 0.95;
    const x = R + Math.cos(a) * d, y = R + Math.sin(a) * d;
    const r = (minR + Math.pow(rand(), 2.2) * (maxR - minR)) * R;
    // kenara yaklaştıkça basıklaşır (küre perspektifi)
    const edge = d / R, squash = Math.sqrt(Math.max(0.15, 1 - edge * edge));
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    ctx.scale(squash, 1);
    const g = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.1, 0, 0, r);
    g.addColorStop(0, `rgba(0,0,0,${dark * 0.9})`);
    g.addColorStop(0.75, `rgba(0,0,0,${dark * 0.5})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `rgba(255,255,255,${0.18 + rand() * 0.15})`;
    ctx.lineWidth = Math.max(1, r * 0.12);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.92, Math.PI * 0.15, Math.PI * 1.05);
    ctx.stroke();
    ctx.restore();
  }
}

// Işık-gölge: sol üstten aydınlanan küre
function sphereShade(ctx, R, rim = 'rgba(0,0,0,0)', nightAlpha = 0.85) {
  let g = ctx.createRadialGradient(R * 0.62, R * 0.58, R * 0.05, R, R, R * 1.02);
  g.addColorStop(0, 'rgba(255,255,255,0.18)');
  g.addColorStop(0.45, 'rgba(255,255,255,0)');
  g.addColorStop(0.78, `rgba(0,0,0,${nightAlpha * 0.45})`);
  g.addColorStop(1, `rgba(0,0,0,${nightAlpha})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, R * 2, R * 2);
  // terminatör: sağ alt gece tarafı
  g = ctx.createLinearGradient(R * 0.4, R * 0.4, R * 2, R * 2);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(0.5, 'rgba(0,0,0,0.12)');
  g.addColorStop(1, `rgba(0,0,10,${nightAlpha * 0.8})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, R * 2, R * 2);
  // atmosfer: yalnız aydınlık kenarda ince, yumuşak hilal
  if (rim !== 'rgba(0,0,0,0)') {
    g = ctx.createRadialGradient(R * 1.12, R * 1.12, R * 0.9, R, R, R * 1.02);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, rim);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, R * 2, R * 2);
  }
}

function base(ctx, R, inner, outer) {
  const g = ctx.createRadialGradient(R * 0.7, R * 0.7, R * 0.1, R, R, R);
  g.addColorStop(0, inner);
  g.addColorStop(1, outer);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, R * 2, R * 2);
}

const PAINTERS = {
  moon(ctx, R) {
    const rand = rng(11);
    base(ctx, R, '#e4e4e8', '#9d9da6');
    // denizler (maria)
    blotches(ctx, R, rand, 9, 'rgba(70,72,85,A)', 0.12, 0.32, 0.55);
    blotches(ctx, R, rand, 30, 'rgba(255,255,255,A)', 0.03, 0.08, 0.15);
    craters(ctx, R, rand, 70, 0.012, 0.11, 0.4);
    // parlak ışınlı krater
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(R * 0.7, R * 1.45);
      ctx.lineTo(R * 0.7 + Math.cos(a) * R * 0.45, R * 1.45 + Math.sin(a) * R * 0.45);
      ctx.stroke();
    }
    sphereShade(ctx, R, 'rgba(0,0,0,0)', 0.9);
  },
  mars(ctx, R) {
    const rand = rng(42);
    base(ctx, R, '#e0754a', '#8f2f14');
    blotches(ctx, R, rand, 14, 'rgba(90,30,15,A)', 0.1, 0.35, 0.55);   // koyu bölgeler
    blotches(ctx, R, rand, 20, 'rgba(240,160,110,A)', 0.05, 0.18, 0.35); // açık toz
    // Valles Marineris kanyonu
    ctx.strokeStyle = 'rgba(70,20,10,0.45)';
    ctx.lineWidth = R * 0.025;
    ctx.beginPath();
    ctx.moveTo(R * 0.5, R * 1.05);
    ctx.bezierCurveTo(R * 0.8, R * 0.95, R * 1.1, R * 1.12, R * 1.45, R * 1.0);
    ctx.stroke();
    craters(ctx, R, rand, 25, 0.01, 0.05, 0.3);
    // kutup buzulu
    const g = ctx.createRadialGradient(R * 0.95, R * 0.08, 0, R * 0.95, R * 0.12, R * 0.32);
    g.addColorStop(0, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.6, 'rgba(255,245,240,0.6)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(R * 0.95, R * 0.1, R * 0.4, R * 0.18, -0.1, 0, Math.PI * 2);
    ctx.fill();
    sphereShade(ctx, R, 'rgba(255,190,150,0.35)', 0.9);
  },
  venus(ctx, R) {
    const rand = rng(7);
    base(ctx, R, '#fbe7b0', '#c9a35a');
    // dönen bulut bantları
    for (let i = 0; i < 26; i++) {
      const y = rand() * R * 2, amp = R * (0.03 + rand() * 0.06), w = R * (0.04 + rand() * 0.08);
      ctx.strokeStyle = rand() < 0.5 ? `rgba(255,250,225,${0.25 + rand() * 0.3})` : `rgba(170,130,60,${0.15 + rand() * 0.2})`;
      ctx.lineWidth = w;
      ctx.beginPath();
      for (let x = -R * 0.2; x <= R * 2.2; x += R * 0.1) {
        const yy = y + Math.sin(x / R * 3 + i) * amp + (x - R) * 0.12;
        if (x === -R * 0.2) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
    blotches(ctx, R, rand, 12, 'rgba(255,255,240,A)', 0.1, 0.3, 0.3);
    sphereShade(ctx, R, 'rgba(255,250,225,0.45)', 0.85);
  },
  mercury(ctx, R) {
    const rand = rng(99);
    base(ctx, R, '#b5aca0', '#5f5952');
    blotches(ctx, R, rand, 12, 'rgba(60,55,50,A)', 0.08, 0.25, 0.4);
    blotches(ctx, R, rand, 18, 'rgba(220,210,195,A)', 0.03, 0.1, 0.2);
    craters(ctx, R, rand, 120, 0.01, 0.09, 0.45);
    sphereShade(ctx, R, 'rgba(0,0,0,0)', 0.92);
  },
  sun(ctx, R) {
    const rand = rng(5);
    let g = ctx.createRadialGradient(R, R, 0, R, R, R);
    g.addColorStop(0, '#fffbe0');
    g.addColorStop(0.45, '#ffe066');
    g.addColorStop(0.85, '#ff9a1f');
    g.addColorStop(1, '#ff6a00');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, R * 2, R * 2);
    // granülasyon
    for (let i = 0; i < 900; i++) {
      const a = rand() * Math.PI * 2, d = Math.sqrt(rand()) * R;
      ctx.fillStyle = rand() < 0.5 ? 'rgba(255,255,220,0.18)' : 'rgba(200,80,0,0.12)';
      ctx.beginPath();
      ctx.arc(R + Math.cos(a) * d, R + Math.sin(a) * d, R * (0.008 + rand() * 0.02), 0, Math.PI * 2);
      ctx.fill();
    }
    // güneş lekeleri
    for (let i = 0; i < 4; i++) {
      const x = R * (0.6 + rand() * 0.8), y = R * (0.7 + rand() * 0.6), r = R * (0.02 + rand() * 0.035);
      ctx.fillStyle = 'rgba(160,60,0,0.45)';
      ctx.beginPath(); ctx.arc(x, y, r * 1.8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(70,20,0,0.75)';
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    // kenar kararması
    g = ctx.createRadialGradient(R, R, R * 0.6, R, R, R);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(180,40,0,0.45)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, R * 2, R * 2);
  },
};

function texture(id) {
  if (cache.has(id)) return cache.get(id);
  const c = makeCanvas(TEX);
  const ctx = c.getContext('2d');
  const R = TEX / 2;
  ctx.save();
  ctx.beginPath();
  ctx.arc(R, R, R, 0, Math.PI * 2);
  ctx.clip();
  PAINTERS[id](ctx, R);
  ctx.restore();
  cache.set(id, c);
  return c;
}

const GLOW = {
  moon: null,
  mars: 'rgba(255,120,70,',
  venus: 'rgba(255,230,170,',
  mercury: null,
  sun: 'rgba(255,170,40,',
};

export function hasPlanet(id) {
  return id in PAINTERS;
}

export function drawPlanet(ctx, id, x, y, r, time = 0, alpha = 1) {
  if (!PAINTERS[id]) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  if (id === 'sun') {
    // taç (korona) ve dönen ışınlar
    let g = ctx.createRadialGradient(x, y, r * 0.8, x, y, r * 2.4);
    g.addColorStop(0, 'rgba(255,200,80,0.7)');
    g.addColorStop(0.4, 'rgba(255,120,20,0.25)');
    g.addColorStop(1, 'rgba(255,80,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r * 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(time * 0.05);
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const len = r * (1.35 + 0.25 * Math.sin(time * 1.3 + i * 1.7));
      const w = r * 0.09;
      g = ctx.createLinearGradient(0, 0, Math.cos(a) * len, Math.sin(a) * len);
      g.addColorStop(0.55, 'rgba(255,190,60,0.22)');
      g.addColorStop(1, 'rgba(255,120,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a - 0.08) * r * 0.9, Math.sin(a - 0.08) * r * 0.9);
      ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
      ctx.lineTo(Math.cos(a + 0.08) * r * 0.9, Math.sin(a + 0.08) * r * 0.9);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    // patlama halkası (protuberans)
    ctx.strokeStyle = `rgba(255,140,40,${0.45 + 0.2 * Math.sin(time * 2)})`;
    ctx.lineWidth = r * 0.04;
    ctx.beginPath();
    ctx.arc(x - r * 0.75, y - r * 0.78, r * 0.18, Math.PI * 0.2, Math.PI * 1.3);
    ctx.stroke();
  } else if (GLOW[id]) {
    const g = ctx.createRadialGradient(x, y, r * 0.95, x, y, r * 1.25);
    g.addColorStop(0, GLOW[id] + '0.35)');
    g.addColorStop(1, GLOW[id] + '0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r * 1.25, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.drawImage(texture(id), x - r, y - r, r * 2, r * 2);
  ctx.restore();
}
