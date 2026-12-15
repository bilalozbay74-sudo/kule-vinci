# Kule Vinci — 1. Bölüm Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Telefonda tarayıcıda oynanan, vinçle blok bırakılan, fizikli görünümlü kule dikme oyununun 1. bölümünü (225 blok, öğlenden Güneş'e) yapmak.

**Architecture:** Oyun kuralları DOM'suz saf JavaScript modüllerinde (`rules`, `stages`, `swing`, `tower`, `storage`) ve Node'un yerleşik test koşucusuyla test ediliyor. `render`, `audio` ve `main` bu modülleri Canvas üzerinde çalıştırıyor. Kule ancak kural motoru `collapse` dediğinde yıkılıyor; fizik yalnızca görüntü.

**Tech Stack:** HTML + Canvas 2D + ES modülleri (dış kütüphane yok), testler `node --test` (Node 25), PWA manifest.

**Spec:** `docs/superpowers/specs/2026-12-15-kule-vinci-design.md`

## Global Constraints

- Dış kütüphane yok; resim dosyası yok (görseller ve simge kodla/SVG ile).
- Arayüz dili Türkçe.
- Dikey ekran; masaüstünde ortada dar pencere.
- Her aşama 25 dokunuş; 9 aşama: Öğlen, İkindi, Akşam, Gece, Ay, Mars, Venüs, Merkür, Güneş; 225. bloktan sonra final.
- Tam hiza toleransı: |kayma| ≤ blok genişliğinin %6'sı.
- Üst üste 5 hizasız → uyarı; üst üste 7 hizasız → yıkılma.
- 3 ardışık tam hizada ×2, sonraki her tam hizada +1, en fazla ×5; her artışta hız ×1,05, hız tavanı 2,5.
- İp: her bırakışta ×1,02; aşama başında sıfırlanır; aşama başı ip = ilk uzunluk × (1 + 0,08 × aşama sırası).
- Puan: oturan blok 10 × çarpan; tam hiza ek +10 × çarpan; ıskalama 0.
- Blok düşerken dokunuş yok sayılır.

## Review Focus

1. **Hızlı çift dokunuş** — ikinci dokunuş blok düşerken gelirse yok sayılmalı (Task 5'te `canDrop` testi).
2. **7. hata tam 25.'nci dokunuşa denk gelirse** — yıkılma kazanır, aşama geçişi olmaz (Task 2 testi).
3. **225. blok hizasızsa ama hata sayısı 7'ye ulaşmadıysa** — final yine gelir; 225. blok 7. hataysa yıkılma kazanır (Task 2 testleri).
4. **Gizli sekme / özel tarama** — `localStorage` hata fırlatırsa oyun çökmemeli, en iyi skor 0 dönmeli (Task 4 testi).
5. **Uygulamadan çıkıp dönünce** — oyun duraklamalı, dönünce `dt` patlaması olmamalı (Task 5'te `clampDt` testi).

---

### Task 1: İskelet, ayarlar ve aşamalar

**Files:**
- Create: `package.json` (`{"type":"module","scripts":{"test":"node --test tests/"}}`)
- Create: `src/config.js`, `src/stages.js`
- Test: `tests/stages.test.js`

**Interfaces:**
- Produces:
  - `CONFIG` (config.js): `{ BLOCKS_PER_STAGE: 25, PERFECT_TOLERANCE: 0.06, WARN_MISSES: 5, COLLAPSE_MISSES: 7, STREAK_FOR_MULT: 3, MAX_MULT: 5, SPEED_STEP: 1.05, SPEED_CAP: 2.5, ROPE_STEP: 1.02, ROPE_STAGE_STEP: 0.08, BASE_POINTS: 10, PERFECT_BONUS: 10 }`
  - `STAGES` (stages.js): 9 eleman, her biri `{ id, name, skyTop, skyBottom, blockColor, body }` — `id`: `noon, afternoon, evening, night, moon, mars, venus, mercury, sun`; `name`: `Öğlen, İkindi, Akşam, Gece, Ay, Mars, Venüs, Merkür, Güneş`; `body`: dünya aşamalarında `null`, uzayda `{ color, radius }`.
  - `TOTAL_BLOCKS = 225`
  - `ropeStartForStage(stageIndex: number, baseLength: number) => number`

- [ ] **Step 1:** `git init` ve `.gitignore` (`node_modules/`).
- [ ] **Step 2: Failing test** `tests/stages.test.js`:
  - `STAGES.length === 9`, `STAGES.map(s=>s.name)` deepEqual yukarıdaki liste.
  - `TOTAL_BLOCKS === 225`.
  - `ropeStartForStage(0, 100) === 100`, `ropeStartForStage(4, 100)` ≈ `132`, `ropeStartForStage(8, 100)` ≈ `164`.
- [ ] **Step 3:** `npm test` → FAIL (modül yok).
- [ ] **Step 4:** `src/config.js` ve `src/stages.js`'i yaz. Renkler: öğlen açık mavi, ikindi altın, akşam turuncu-mor, gece lacivert, uzay siyah; gezegen rengi Ay gri, Mars kızıl, Venüs sarımsı, Merkür kurşuni, Güneş turuncu-sarı.
- [ ] **Step 5:** `npm test` → PASS.
- [ ] **Step 6:** Commit `"iskelet, ayarlar ve aşamalar"`.

### Task 2: Kural motoru

**Files:**
- Create: `src/rules.js`
- Test: `tests/rules.test.js`

**Interfaces:**
- Consumes: `CONFIG`, `TOTAL_BLOCKS`, `STAGES`
- Produces:
  - `createGameState() => GameState` — `{ drops: 0, placed: 0, score: 0, streak: 0, multiplier: 1, speedFactor: 1, missStreak: 0, warning: false, collapsed: false, finished: false, stageIndex: 0, ropeFactor: 1 }`
  - `classifyDrop(offset: number, blockWidth: number) => 'perfect' | 'offset' | 'lost'` — `|offset| ≤ 0.06·w` perfect; `|offset| ≥ w` lost; arası offset.
  - `applyDrop(state: GameState, kind) => { state: GameState, events: string[] }` — saf, girdiyi değiştirmez. Olaylar: `'perfect' | 'offset' | 'lost' | 'multiplier' | 'warning' | 'collapse' | 'stage' | 'finish'`.

Kural sırası (testlerin belirlemediği tek yer):
1. `drops++`. `perfect`/`offset` → `placed++`.
2. perfect: `streak++`, `missStreak=0`, `warning=false`; `streak ≥ 3` ise `m = min(streak-1, 5)`; `m > multiplier` ise `multiplier=m`, `speedFactor=min(speedFactor·1.05, 2.5)`, olay `multiplier`. Puan `+(10+10)·multiplier`.
3. offset/lost: `streak=0`, `multiplier=1`, `missStreak++`; offset puanı `+10`. `missStreak ≥ 5` → `warning=true` (yalnız 5'e ilk ulaşınca olay `warning`). `missStreak ≥ 7` → `collapsed=true`, olay `collapse`, **burada dön**.
4. `ropeFactor ·= 1.02`.
5. `drops % 25 === 0`: `drops === 225` → `finished=true`, olay `finish`; değilse `stageIndex++`, `ropeFactor=1`, olay `stage`.

- [ ] **Step 1: Failing tests** `tests/rules.test.js`:
  - `classifyDrop(6, 100)==='perfect'`, `classifyDrop(-6, 100)==='perfect'`, `classifyDrop(7, 100)==='offset'`, `classifyDrop(100, 100)==='lost'`.
  - 3 perfect sonrası `multiplier===2`, `speedFactor≈1.05`, skor `20+20+40=80`; 6 perfect sonrası `multiplier===5`; 10 perfect sonrası `multiplier===5` ve `speedFactor ≤ 2.5`.
  - perfect×3 sonra offset → `multiplier===1`, `streak===0`, `speedFactor≈1.05` (hız sıfırlanmaz).
  - 4 offset → `warning===false`; 5. offset → `warning===true`, olaylarda `'warning'`; araya 1 perfect → `missStreak===0`, `warning===false`.
  - 7 ardışık offset → `collapsed===true`, olaylarda `'collapse'`.
  - `lost` → `placed` artmaz, skor değişmez, `missStreak` artar.
  - 25 perfect → `stageIndex===1`, `ropeFactor===1`, olaylarda `'stage'`; 24 drop sonrası `ropeFactor≈1.02**24`.
  - Review Focus #2: 18 perfect + 7 offset (25. drop 7. hata) → `collapsed===true`, `stageIndex===0`, `'stage'` yok.
  - Review Focus #3: 224 perfect + 1 offset → `finished===true`, `stageIndex===8`; 218 perfect + 7 offset → `collapsed===true`, `finished===false`.
  - Saflık: `applyDrop(s,'perfect')` sonrası `s.drops===0`.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** `src/rules.js`'i yukarıdaki sırayla yaz.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit `"kural motoru"`.

### Task 3: Vinç sallanması, düşüş ve kule eğimi

**Files:**
- Create: `src/swing.js`, `src/tower.js`
- Test: `tests/swing.test.js`, `tests/tower.test.js`

**Interfaces:**
- Produces:
  - `BASE_OMEGA = 1.6` (rad/s), `SWING_AMPLITUDE = 0.6` (rad)
  - `createCrane() => { phase: 0 }`
  - `stepCrane(crane, dt: number, speedFactor: number) => void` — `phase += BASE_OMEGA·speedFactor·dt`
  - `craneOffsetX(crane, ropeLength: number) => number` — `ropeLength·sin(SWING_AMPLITUDE·sin(phase))` (ip uzadıkça yatay salınım genişler; açısal hız ipten bağımsız)
  - `craneOffsetY(crane, ropeLength) => number` — `ropeLength·cos(...)`
  - `fallTime(height: number, gravity = 2400) => number` — `sqrt(2h/g)`; blok düz aşağı düşer
  - `towerLean(offsets: number[], blockWidth: number) => number` — radyan; `clamp(Σoffset / (blockWidth·max(1,n)) · 0.5, -0.25, 0.25)`
  - `wobble(t: number, missStreak: number) => number` — radyan; genlik `0.005 + 0.004·missStreak`, `missStreak ≥ 5` ise ×2,5; frekans 2 Hz

- [ ] **Step 1: Failing tests:**
  - `craneOffsetX({phase:0}, 200) === 0`; `phase = π/2` iken `≈ 200·sin(0.6)`; ip 2 katına çıkınca X 2 katı.
  - `stepCrane` ile `speedFactor=2` 1 sn'de `phase ≈ 3.2`.
  - `fallTime(1200) ≈ 1`.
  - `towerLean([], 100) === 0`; `towerLean([10,10], 100) ≈ 0.05`; `towerLean([1000], 100) === 0.25`.
  - `|wobble(t, 6)|` maksimum, `|wobble(t, 4)|` maksimumundan büyük (t=0..1 tarayarak).
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** İki modülü yaz.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit `"vinç sallanması ve kule eğimi"`.

### Task 4: Kayıt

**Files:**
- Create: `src/storage.js`
- Test: `tests/storage.test.js`

**Interfaces:**
- Produces:
  - `loadBest(storage) => { score: number, stageIndex: number }` — anahtar `kuleVinci.best`; yoksa/bozuksa/hata fırlatırsa `{score:0, stageIndex:0}`
  - `saveBest(storage, { score, stageIndex }) => { score, stageIndex }` — her alanın ayrı ayrı maksimumunu saklar ve döndürür; hata fırlatırsa sessizce geçer

- [ ] **Step 1: Failing tests** (sahte `Map` tabanlı storage ile):
  - Boş → `{0,0}`; `saveBest({score:50,stageIndex:2})` sonra `saveBest({score:30,stageIndex:4})` → `{50,4}`.
  - Bozuk JSON → `{0,0}`.
  - Review Focus #4: `getItem`/`setItem` hata fırlatan storage → `loadBest` `{0,0}`, `saveBest` hata fırlatmaz.
- [ ] **Step 2:** FAIL → **Step 3:** yaz → **Step 4:** PASS.
- [ ] **Step 5:** Commit `"en iyi skor kaydı"`.

### Task 5: Oyun döngüsü, çizim ve ekranlar

**Files:**
- Create: `index.html`, `style.css`, `src/main.js`, `src/render.js`, `src/loop.js`
- Test: `tests/loop.test.js`

**Interfaces:**
- Consumes: tüm önceki modüller
- Produces:
  - `loop.js`: `clampDt(dt: number) => number` (0..0.05 sn), `canDrop(phase: 'ready'|'falling'|'attaching'|'over') => boolean` (yalnız `'ready'` true)
  - `render.js`: `drawFrame(ctx, view)` — `view`: `{ width, height, cameraY, stage, nextStage, stageBlend, tower: [{x,y,w,h,color}], lean, wobble, crane: {pivotX, pivotY, blockX, blockY}, falling, hud: {score, multiplier, stageName, stageProgress}, warning, collapse }`
  - `main.js`: tek giriş noktası; Canvas'ı cihaz piksel oranına göre boyutlar; `pointerdown` ile bırakır.

- [ ] **Step 1: Failing test** `tests/loop.test.js`: `clampDt(5) === 0.05`, `clampDt(-1) === 0`; `canDrop('falling') === false` (Review Focus #1), `canDrop('ready') === true`.
- [ ] **Step 2:** FAIL → **Step 3:** `loop.js`'i yaz → **Step 4:** PASS.
- [ ] **Step 5:** `index.html` (viewport `width=device-width, user-scalable=no`, tam ekran canvas, `<script type="module" src="src/main.js">`), `style.css` (dikey, masaüstünde maks. 480px genişlik ortada, `touch-action: none`).
- [ ] **Step 6:** `render.js`: gökyüzü degrade (aşama geçişinde ilk 2 blokta `stageBlend` ile yumuşak), uzayda yıldızlar ve arkada büyüyen gezegen, vinç kolu + ip + asılı blok, kule (taban pivotlu `lean + wobble` dönüşüm), HUD (puan, `×n`, aşama adı, `k/25`), uyarı (kırmızı kenar + "DİKKAT!"), yıkılma (bloklar dönerek savrulur).
- [ ] **Step 7:** `main.js`: durum makinesi `menu → ready → falling → attaching → ready … → over | final`. Bırakınca blok X'i sabit kalır, `fallTime` ile iner; inince `offset = blockX - topX`, `classifyDrop`, `applyDrop`; olaylara göre kamera, uyarı, yıkılma, final. Ip uzunluğu `ropeStartForStage(stageIndex, base)·ropeFactor`, `base` ip en uzun hâlinde (`base·1.64·1.02^24`) ekran yüksekliğinin ~%50'sini geçmeyecek şekilde. Ekranlar: başlangıç "Dokun ve başla" + en iyi skor; oyun bitti (puan, ulaşılan aşama, en iyi, "Tekrar"); final ("Güneş'e ulaştın! 1. Bölüm Tamamlandı", puan, "Tekrar"). `visibilitychange` gizlenince duraklat (Review Focus #5); döngüde `clampDt`.
- [ ] **Step 8:** Tarayıcı önizlemesinde (mobil 375×812) elle doğrula: sallanma, bırakma, tam hiza çarpanı, 5'te uyarı, 7'de yıkılma, aşama geçişi, oyun bitti ve tekrar. `npm test` hâlâ PASS.
- [ ] **Step 9:** Commit `"oyun döngüsü, çizim ve ekranlar"`.

### Task 6: Ses, titreşim ve ana ekrana ekleme

**Files:**
- Create: `src/audio.js`, `manifest.webmanifest`, `icon.svg`
- Modify: `index.html`, `src/main.js`

**Interfaces:**
- Produces: `createAudio() => { play(name: 'drop'|'perfect'|'warning'|'collapse'|'stage'|'finish'), setMuted(b: boolean), muted: boolean }` — WebAudio osilatörleriyle; ilk dokunuşta `AudioContext` açılır; sessiz tercih `kuleVinci.muted` anahtarında saklanır.

- [ ] **Step 1:** `audio.js`'i yaz; `main.js`'te olaylara bağla; tam hizada `navigator.vibrate?.(30)`.
- [ ] **Step 2:** Sağ üstte ses aç/kapa düğmesi (dokunuşu bırakma sayılmaz).
- [ ] **Step 3:** `manifest.webmanifest` (`name: "Kule Vinci"`, `display: "standalone"`, `orientation: "portrait"`, `icon.svg`), `index.html`'e link ve `theme-color`.
- [ ] **Step 4:** Önizlemede doğrula: sesler çalıyor, sessiz düğmesi çalışıyor ve yenileyince hatırlanıyor, düğmeye dokunmak blok bırakmıyor.
- [ ] **Step 5:** Commit `"ses, titreşim ve PWA"`.

### Task 7: Uçtan uca kontrol

- [ ] **Step 1:** `npm test` → hepsi PASS.
- [ ] **Step 2:** Önizlemede geçici bir hata ayıklama kısayoluyla (`?stage=8` sorgu parametresi aşamayı ve drops'u ayarlar) Güneş aşamasına atla; finali gör; tüm 9 aşamanın gökyüzü ve gezegenini kontrol et.
- [ ] **Step 3:** Konsolda hata yok; mobil görünümde HUD ve vinç ekrana sığıyor.
- [ ] **Step 4:** Commit `"uçtan uca kontrol"`.
