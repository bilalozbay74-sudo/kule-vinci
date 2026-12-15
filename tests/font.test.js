import test from 'node:test';
import assert from 'node:assert/strict';
import { glyph, measure, wrapText, upper } from '../src/pixel/font.js';

// Oyunda ekrana yazılan bütün metinler (main.js'teki kurallar, açılır yazılar, bitiş ekranları)
const STRINGS = [
  'Ekrana dokun, vinç bloğu bıraksın.',
  'Bloğu alttakiyle aynı hizaya oturt.',
  'Üst üste 3 tam hizada çarpan başlar (×5\'e kadar), ama vinç de hızlanır.',
  'Üst üste 5 hizasız bırakışta uyarı gelir, 7\'de kule yıkılır.',
  'Blok üst üste 2 kez boşa düşerse kule yıkılır.',
  'Her 25 blokta gün ilerler: öğlen, ikindi, akşam, gece.',
  'Sonra uzaya çık: Ay, Mars, Venüs, Merkür…',
  'Güneş\'e ulaş, 1. bölümü bitir!',
  'KULE VİNCİ', 'Kuleyi Güneş\'e kadar dik!', 'BAŞLA', 'MÜKEMMEL ×5', 'Boşa gitti!',
  'Bir daha olursa kule yıkılır', 'DİKKAT!', '3 hata hakkın kaldı', 'Kule Yıkıldı!',
  'Puan: 1234', 'Ulaşılan: İkindi', '🏠 Kulende 42 kişi yaşıyor!', 'En iyi: 99 · Güneş ☀️',
  'Güneş\'e ulaştın! ☀️', '1. Bölüm Tamamlandı', 'Tekrar için dokun', 'Duraklatıldı',
  'Devam için dokun', '+1', '0/25', 'Öğlen Akşam Gece Ay Mars Venüs Merkür', '%()-/',
];

test('oyundaki her karakterin piksel karşılığı var', () => {
  for (const s of STRINGS) {
    for (const ch of upper(s)) {
      if (ch === ' ') continue;
      assert.ok(glyph(ch), `eksik karakter: "${ch}" (${s})`);
    }
  }
});

test('Türkçe büyük harf: i → İ, ı → I, emoji seçicisi atılır', () => {
  assert.equal(upper('kişi ılık'), 'KİŞİ ILIK');
  assert.equal(upper('☀️'), '☀');
});

test('genişlik: harfler arası 1 piksel boşluk, ölçekle büyür', () => {
  assert.equal(measure('AB'), 5 + 1 + 5);
  assert.equal(measure('AB', 2), 22);
  assert.equal(measure(''), 0);
  assert.equal(measure('.'), 1);
});

test('aksanlı harfler gövdenin üstüne/altına taşar', () => {
  const o = glyph('Ö');
  assert.ok(o.pixels.some(([, y]) => y < 0));
  const c = glyph('Ç');
  assert.ok(c.pixels.some(([, y]) => y > 6));
});

test('satır kaydırma genişliği aşmaz', () => {
  const lines = wrapText('Üst üste 5 hizasız bırakışta uyarı gelir', 60);
  assert.ok(lines.length > 1);
  for (const l of lines) assert.ok(measure(l) <= 60, l);
  assert.equal(lines.join(' '), upper('Üst üste 5 hizasız bırakışta uyarı gelir'));
});
