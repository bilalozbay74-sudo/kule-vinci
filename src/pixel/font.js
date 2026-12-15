// 5×7 piksel yazı tipi (Türkçe harfler dahil). Metinler BÜYÜK HARFLE çizilir.
// glyph(ch) → { w, pixels: [[x, y], ...] }  (y: 0..6 gövde; -2..-1 üst aksan; 7..8 alt çengel)

const B = {
  A: ['.XXX.', 'X...X', 'X...X', 'XXXXX', 'X...X', 'X...X', 'X...X'],
  B: ['XXXX.', 'X...X', 'X...X', 'XXXX.', 'X...X', 'X...X', 'XXXX.'],
  C: ['.XXX.', 'X...X', 'X....', 'X....', 'X....', 'X...X', '.XXX.'],
  D: ['XXXX.', 'X...X', 'X...X', 'X...X', 'X...X', 'X...X', 'XXXX.'],
  E: ['XXXXX', 'X....', 'X....', 'XXXX.', 'X....', 'X....', 'XXXXX'],
  F: ['XXXXX', 'X....', 'X....', 'XXXX.', 'X....', 'X....', 'X....'],
  G: ['.XXX.', 'X...X', 'X....', 'X.XXX', 'X...X', 'X...X', '.XXXX'],
  H: ['X...X', 'X...X', 'X...X', 'XXXXX', 'X...X', 'X...X', 'X...X'],
  I: ['XXX', '.X.', '.X.', '.X.', '.X.', '.X.', 'XXX'],
  J: ['..XXX', '...X.', '...X.', '...X.', '...X.', 'X..X.', '.XX..'],
  K: ['X...X', 'X..X.', 'X.X..', 'XX...', 'X.X..', 'X..X.', 'X...X'],
  L: ['X....', 'X....', 'X....', 'X....', 'X....', 'X....', 'XXXXX'],
  M: ['X...X', 'XX.XX', 'X.X.X', 'X.X.X', 'X...X', 'X...X', 'X...X'],
  N: ['X...X', 'X...X', 'XX..X', 'X.X.X', 'X..XX', 'X...X', 'X...X'],
  O: ['.XXX.', 'X...X', 'X...X', 'X...X', 'X...X', 'X...X', '.XXX.'],
  P: ['XXXX.', 'X...X', 'X...X', 'XXXX.', 'X....', 'X....', 'X....'],
  Q: ['.XXX.', 'X...X', 'X...X', 'X...X', 'X.X.X', 'X..X.', '.XX.X'],
  R: ['XXXX.', 'X...X', 'X...X', 'XXXX.', 'X.X..', 'X..X.', 'X...X'],
  S: ['.XXXX', 'X....', 'X....', '.XXX.', '....X', '....X', 'XXXX.'],
  T: ['XXXXX', '..X..', '..X..', '..X..', '..X..', '..X..', '..X..'],
  U: ['X...X', 'X...X', 'X...X', 'X...X', 'X...X', 'X...X', '.XXX.'],
  V: ['X...X', 'X...X', 'X...X', 'X...X', 'X...X', '.X.X.', '..X..'],
  W: ['X...X', 'X...X', 'X...X', 'X.X.X', 'X.X.X', 'X.X.X', '.X.X.'],
  X: ['X...X', 'X...X', '.X.X.', '..X..', '.X.X.', 'X...X', 'X...X'],
  Y: ['X...X', 'X...X', '.X.X.', '..X..', '..X..', '..X..', '..X..'],
  Z: ['XXXXX', '....X', '...X.', '..X..', '.X...', 'X....', 'XXXXX'],
  0: ['.XXX.', 'X...X', 'X..XX', 'X.X.X', 'XX..X', 'X...X', '.XXX.'],
  1: ['..X..', '.XX..', '..X..', '..X..', '..X..', '..X..', '.XXX.'],
  2: ['.XXX.', 'X...X', '....X', '...X.', '..X..', '.X...', 'XXXXX'],
  3: ['XXXX.', '....X', '....X', '.XXX.', '....X', '....X', 'XXXX.'],
  4: ['...X.', '..XX.', '.X.X.', 'X..X.', 'XXXXX', '...X.', '...X.'],
  5: ['XXXXX', 'X....', 'XXXX.', '....X', '....X', 'X...X', '.XXX.'],
  6: ['..XX.', '.X...', 'X....', 'XXXX.', 'X...X', 'X...X', '.XXX.'],
  7: ['XXXXX', '....X', '...X.', '..X..', '.X...', '.X...', '.X...'],
  8: ['.XXX.', 'X...X', 'X...X', '.XXX.', 'X...X', 'X...X', '.XXX.'],
  9: ['.XXX.', 'X...X', 'X...X', '.XXXX', '....X', '...X.', '.XX..'],
  '.': ['.', '.', '.', '.', '.', '.', 'X'],
  ',': ['.', '.', '.', '.', '.', '.', 'X', 'X'],
  '!': ['X', 'X', 'X', 'X', 'X', '.', 'X'],
  '?': ['.XXX.', 'X...X', '....X', '...X.', '..X..', '.....', '..X..'],
  ':': ['.', '.', 'X', '.', '.', 'X', '.'],
  "'": ['X', 'X', '.', '.', '.', '.', '.'],
  '-': ['....', '....', '....', 'XXXX', '....', '....', '....'],
  '+': ['.....', '..X..', '..X..', 'XXXXX', '..X..', '..X..', '.....'],
  '×': ['.....', 'X...X', '.X.X.', '..X..', '.X.X.', 'X...X', '.....'],
  '/': ['....X', '....X', '...X.', '..X..', '.X...', 'X....', 'X....'],
  '%': ['XX..X', 'XX..X', '...X.', '..X..', '.X...', 'X..XX', 'X..XX'],
  '(': ['.X', 'X.', 'X.', 'X.', 'X.', 'X.', '.X'],
  ')': ['X.', '.X', '.X', '.X', '.X', '.X', 'X.'],
  '·': ['.', '.', '.', 'X', '.', '.', '.'],
  '…': ['.....', '.....', '.....', '.....', '.....', '.....', 'X.X.X'],
  '🏠': ['...X...', '..XXX..', '.XXXXX.', 'XXXXXXX', '.XX.XX.', '.XX.XX.', '.XXXXX.'],
  '☀': ['X..X..X', '.X.X.X.', '..XXX..', 'XXXXXXX', '..XXX..', '.X.X.X.', 'X..X..X'],
};

// aksanlı harfler: [temel, { satır: desen }]
const ACCENTED = {
  'Ç': ['C', { 7: '..X..', 8: '.X...' }],
  'Ş': ['S', { 7: '..X..', 8: '.X...' }],
  'Ö': ['O', { '-1': '.X.X.' }],
  'Ü': ['U', { '-1': '.X.X.' }],
  'Ğ': ['G', { '-2': 'X...X', '-1': '.XXX.' }],
  'İ': ['I', { '-1': '.X.' }],
};

function parse(rows, start = 0) {
  const px = [];
  rows.forEach((r, i) => { for (let x = 0; x < r.length; x++) if (r[x] === 'X') px.push([x, i + start]); });
  return px;
}

const cache = new Map();
export function glyph(ch) {
  if (cache.has(ch)) return cache.get(ch);
  let g = null;
  if (B[ch]) {
    g = { w: B[ch][0].length, pixels: parse(B[ch]) };
  } else if (ACCENTED[ch]) {
    const [base, extra] = ACCENTED[ch];
    const pixels = parse(B[base]);
    for (const [row, pat] of Object.entries(extra)) pixels.push(...parse([pat], Number(row)));
    g = { w: B[base][0].length, pixels };
  }
  cache.set(ch, g);
  return g;
}

export const SPACE_W = 3;
export const LINE_H = 12; // satır yüksekliği (aksan ve çengel payı dahil)

export function upper(s) {
  return String(s).replace(/️/g, '').toLocaleUpperCase('tr-TR');
}

export function measure(s, scale = 1) {
  const chars = [...upper(s)];
  let w = 0;
  chars.forEach((ch, i) => {
    w += ch === ' ' ? SPACE_W : (glyph(ch)?.w ?? 5);
    if (i < chars.length - 1) w += 1;
  });
  return w * scale;
}

export function wrapText(s, maxW, scale = 1) {
  const words = upper(s).split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const t = line ? line + ' ' + w : w;
    if (measure(t, scale) > maxW && line) { lines.push(line); line = w; } else line = t;
  }
  if (line) lines.push(line);
  return lines;
}
