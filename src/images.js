// Oyunun resim dosyaları. Yüklenemeyen ya da henüz yüklenmemiş resim için null döner;
// çizim kodu o durumda kodla çizilen eski görünüme geri döner.
const SOURCES = {
  bgCity: 'assets/bg/noon.webp',
  umbrella1: 'assets/residents/umbrella1.webp',
  umbrella2: 'assets/residents/umbrella2.webp',
};

// Her sakin türü için elimizdeki çizimler (boşsa kodla çizilir)
export const RESIDENT_SPRITES = {
  umbrella: ['umbrella1', 'umbrella2'],
  parachute: [],
  astronaut: [],
};

const loaded = {};

export function loadImages() {
  if (typeof Image === 'undefined') return;
  for (const [key, src] of Object.entries(SOURCES)) {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => { loaded[key] = img; };
    img.src = src;
  }
}

export function img(key) {
  return loaded[key] || null;
}
