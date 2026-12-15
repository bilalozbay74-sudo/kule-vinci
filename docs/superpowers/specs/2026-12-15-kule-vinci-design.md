# Kule Vinci — 1. Bölüm Tasarım Belgesi

Tarih: 2026-12-15

## Amaç ve neden

Telefonda tek dokunuşla oynanan bir kule dikme oyunu. Bir vinç, ipin ucunda sallanan bloğu taşıyor; oyuncu dokunduğu anda vinç bloğu bırakıyor ve blok alttakinin üstüne iniyor. Hedef, bloğu alttakiyle aynı hizaya oturtmak. Kule yükseldikçe gün ilerliyor, sonra uzaya çıkılıyor ve gezegenler geçilerek Güneş'e ulaşılıyor. Güneş, 1. bölümün finali. 2. bölüm bu bölüm bittikten sonra ayrıca tasarlanacak.

Oyun önce kendimiz ve arkadaşlar için yapılıyor: linki açınca oynanacak, ana ekrana eklenebilecek.

## Hedefler

- Tek parmakla oynanan, akıcı bir mobil deneyim (dikey ekran)
- Net bir hedef: 225 blokta Güneş'e ulaşıp 1. bölümü bitirmek
- Kurallar oyuncuya adil gelmeli: kule ancak kurallar söylediğinde yıkılmalı
- Her aşamada farklı bir gökyüzü ve atmosfer olmalı (gün → uzay → gezegenler)

## Kapsam dışı (şimdilik)

- 2. bölüm (1. bölüm bittikten sonra tasarlanacak)
- Mağaza uygulaması (Play Store / App Store)
- Çevrimiçi skor tablosu, hesap, reklam, satın alma
- Gezegene göre değişen yer çekimi

## Başarısızlık sayılacak durumlar

- Kulenin kurallar dışında, "fizik öyle dedi" diye kendiliğinden devrilmesi
- İpin ya da hızın ileri aşamalarda kontrol edilemez hale gelip oyunu bitirilemez yapması
- Telefonda takılma, dokunuşun gecikmesi

## Yaklaşımlar

1. **Web oyunu, sallanma ve yalpalamayı kendimiz hesaplıyoruz — SEÇİLDİ.** Kurallar (5'te uyarı, 7'de yıkılma) tamamen bizim kontrolümüzde; görüntü fizikli ve inandırıcı. Hızlı yapılır, tarayıcıda açılır.
2. Web oyunu + hazır fizik motoru. Devrilmeler çok doğal olur ama motor, 7 hata kuralıyla çatışır (kule erken düşebilir). Kuralı korumak için fiziği frenlemek gerekir; karmaşık. Elendi.
3. Unity/Godot ile mobil uygulama. Mağazaya hazır ama çok daha yavaş geliştirme ve kurulum yükü. Şimdilik elendi; oyun tutarsa sonra düşünülebilir.

## Oyuncunun belirlediği kurallar

### Vinç ve bırakma
- Bloklar **kare** şeklinde (oyuncu isteği, yapım sırasında eklendi).
- Arka planda **gökdelenler** var: öğlen ve ikindi açık siluet, akşam ve gece ışıkları yanan şehir; Ay'a geçerken aşağıda kalır (oyuncu isteği, yapım sırasında eklendi).
- Ekranın üstünde bir vinç var; ipin ucunda bir blok sarkaç gibi sağa sola sallanıyor.
- Ekranın herhangi bir yerine dokununca vinç bloğu bırakıyor; blok düşüp kulenin en üstüne iniyor.
- Blok tam oturmasa da kesilmiyor (fizikli kule): olduğu kaymayla kalıyor ve kule yamuklaşıp yalpalıyor.

### Hiza ve yıkılma
- Blok alttakiyle aynı hizada oturursa "tam hiza" sayılır.
- Üst üste **5** hizasız bırakışta kule tehlikeli biçimde sallanır ve ekranda uyarı çıkar.
- Üst üste **7** hizasız bırakışta kule yıkılır ve oyun biter.
- Blok kuleye hiç değmeden boşa düşerse ve bu **üst üste 2. kez** olursa kule yıkılır. Arada kuleye oturan bir blok (tam ya da kaymalı) bu seriyi sıfırlar. İlk boşa düşüşte ekranda uyarı çıkar. (Oyuncu isteği, yapım sırasında eklendi.)

### Çarpan ve hız
- Üst üste **3** tam hizadan sonra çarpan devreye girer ve puanlar çarpanla artar.
- Çarpan her devreye girdiğinde vincin sallanma hızı **%5** artar.

### İp
- Vincin ipi her bırakışta **%2** uzar (tam otursa da oturmasa da).
- İp her yeni aşamada kısalır; ama her aşamanın başlangıç ipi bir öncekinden biraz daha uzundur.

### Aşamalar (her biri 25 dokunuş)
Kule yıkılmadan her 25 dokunuşta bir sonraki aşamaya geçilir:

| # | Aşama | Bloklar |
|---|-------|---------|
| 1 | Öğlen | 1–25 |
| 2 | İkindi | 26–50 |
| 3 | Akşam | 51–75 |
| 4 | Gece | 76–100 |
| 5 | Ay | 101–125 |
| 6 | Mars | 126–150 |
| 7 | Venüs | 151–175 |
| 8 | Merkür | 176–200 |
| 9 | Güneş | 201–225 |

225. bloktan sonra Güneş'e ulaşılır: final ekranı, "1. Bölüm Tamamlandı".

## Benim kararlarım (oyuncu değiştirebilir)

- **Platform:** Telefon tarayıcısında çalışan tek sayfalık web oyunu (HTML + Canvas + JavaScript), dış kütüphane yok. Ana ekrana eklenebilir (PWA: manifest + simge). Dikey ekran için tasarlanır, masaüstünde de ortada dar bir pencere olarak çalışır.
- **Tam hiza toleransı:** Kayma, blok genişliğinin %6'sı veya daha azsa tam hiza sayılır.
- **Tamamen ıskalama:** Blok kulenin üstüne hiç değmezse (kayma blok genişliğinden fazlaysa) aşağı düşüp kaybolur. Bu bir dokunuş ve bir hizasız bırakış sayılır; kule yükselmez.
- **Dokunuş kilidi:** Blok düşerken ve yeni blok vince takılana kadar dokunuşlar yok sayılır; tek dokunuş = tek blok.
- **Hata sayacı:** "Üst üste" demek: bir tam hiza sayacı sıfırlar ve kule sakinleşir.
- **Çarpan basamakları:** 3. ardışık tam hizada ×2 olur; sonraki her ardışık tam hizada bir artar (×3, ×4, ×5), en fazla **×5**. Çarpanın her artışı "devreye girme" sayılır ve hızı %5 artırır. Bir hizasız bırakış seriyi ve çarpanı sıfırlar (hız sıfırlanmaz).
- **Hız tavanı:** Sallanma hızı başlangıcın en fazla **2,5 katı** olur.
- **Puan:** Kuleye oturan her blok 10 puan × çarpan; tam hiza ek olarak +10 × çarpan. Iskalanan blok 0.
- **İp ayrıntısı:** Aşama başı ip uzunluğu = ilk uzunluk × (1 + 0,08 × aşama sırası). Aşama içinde her bırakışta mevcut ip ×1,02. Ekrana sığması için ip en uzun hâlinde ekran yüksekliğinin yaklaşık yarısını geçmeyecek şekilde ilk uzunluk ayarlanır.
- **Yalpalama görüntüsü:** Kulenin eğimi, bloklardaki kaymaların toplamından hesaplanır; kule tabanından yaylanıyormuş gibi hafifçe salınır. 5. hatadan sonra salınım belirgin büyür, ekran hafif sarsılır, kırmızı uyarı çıkar. 7. hatada bloklar tek tek savrulup düşer (yıkılma animasyonu).
- **Kamera:** Kule yükseldikçe görüntü yukarı kayar; vinç hep ekranın üstündedir.
- **Görsel aşamalar:** Gökyüzü rengi aşamalar arasında yumuşak geçişle değişir. Uzay aşamalarında yıldızlar ve arkada büyüyen gezegen; bloklar o gezegenin tonuna bürünür. Görseller kodla çizilir (resim dosyası yok).
- **Ses ve titreşim:** Basit, kodla üretilen sesler (bırakma, tam hiza, uyarı, yıkılma, aşama geçişi). Tam hizada kısa titreşim (destekleyen telefonlarda). Ses aç/kapa düğmesi.
- **Ekranlar:** Başlangıçta kuralları listeleyen ekran ve altında "BAŞLA" düğmesi; oyun yalnız düğmeye basınca başlar (oyuncu isteği), oyun içi gösterge (puan, çarpan, aşama adı ve aşamadaki ilerleme), oyun bitti (puan, ulaşılan aşama, en iyi skor, "Tekrar"), final ekranı.
- **Kayıt:** En iyi skor ve ulaşılan en yüksek aşama telefonda saklanır.
- **Duraklatma:** Uygulamadan çıkılınca oyun otomatik duraklar.
- **Dil:** Türkçe.

## Geliştiriciye kalanlar

- Kod düzeni, dosya yapısı, renk paletinin ayrıntısı
- Sallanma ve düşüşün ince ayarı (başlangıç hızı, düşüş süresi) — oynanış testine göre
- Ses tonları ve animasyon süreleri

## Ek: Uçan sakinler (2026-12-15, oyuncu isteği, onaylandı: seçenek B)

**Amaç:** Apartmanlar boş kalmasın; her yeni kata sakinler havadan uçarak gelsin, kule canlansın.

**Kurallar (oyuncunun belirlediği):**
- Kuleye oturan her kata sakinler havadan uçarak gelir.
- 1–50. kat: şemsiyeyle; 51–100. kat: paraşütle; 101. kattan sonra (uzay): astronot kıyafeti ve sırt roketiyle.
- Ekranda sakin sayacı ("🏠 Sakin: N"); oyun sonunda "Kulende N kişi yaşıyor!"; en iyi sakin sayısı da saklanır. Puana etkisi yok.

**Benim kararlarım:**
- Her kata 2 sakin gelir, her pencereye bir kişi; sol pencereye soldan, sağ pencereye sağdan gelir. Uçuş ~1,8 sn, ikincisi 0,25 sn gecikmeli.
- Sakin pencereye varınca sayılır (+1 yazısı); pencerede siluet görünür, gece o pencere kesin yanar.
- Boşa düşen bloğa sakin gelmez. Kule yıkılırsa yoldaki sakinler geri döner ve sayılmaz.
- Kat numarası = kuleye oturan blok sırası (`placed`).
- Sakinler kodla çizilir; kıyafet renkleri her sakinde farklıdır.

**Yaklaşımlar:** A) sadece görsel, B) görsel + sayaç — SEÇİLDİ, C) puan/denge mekaniği — oyunun dengesini değiştirdiği için elendi.

## Ek: 16-bit piksel sanatı (2026-12-15)

Kullanıcı yapay zekâ görsellerini fazla yapay buldu ve bütün oyunun piksel sanatı tarzında olmasını istedi. Seçilen yol C (elle tasarlanmış gerçek piksel sanatı), tarz da 16-bit (SNES benzeri).

**Yaklaşımlar:**
- A) Sadece düşük çözünürlük filtresi: hızlı, ama sahte pikselli görünür.
- B) Yapay zekâ piksel sanatı: düzensiz pikseller verir ve günlük sınır var.
- C) Kodla piksel piksel çizim. ✅ Seçilen bu.

**Kararlar:**
- Oyun kuralları, fizik ve dokunma alanları CSS pikselinde aynen kalır. Sadece çizim değişir.
- Ekran küçük bir "piksel tuvaline" çizilir ve keskin kenarlarla büyütülür.
  - Bir blok her zaman 40×40 piksel olur. Ölçek P = blok genişliği / 40, telefonda yaklaşık 185×400 piksellik bir ekran verir.
  - Bütün konumlar piksele yuvarlanır, yumuşatma kapalıdır.
- Sınırlı palet ve 16-bit dokunuşları: 1 piksellik koyu kontur, düz renk ışık/gölge, gökyüzünde 4×4 Bayer titreşimli (dither) renk geçişi.
- Çizilecekler:
  - Apartman blokları: tuğla dokusu, korniş, pencereler, balkon/klima/saksı çeşitleri, pencerede sakin silueti, gece yanan ışık.
  - Vinç ve zemin.
  - Sakinler: şemsiye, paraşüt, astronot. Kıyafet renkleri palet değişimiyle çeşitlenir. Bacak ve alev için 2 karelik animasyon var. Döndürme yok, yukarı-aşağı sallanma var.
  - Şehir silueti, bulutlar, yıldızlar, kayan yıldızlar.
  - Gezegenler: mevcut dokular düşük çözünürlüğe indirilip renk sayısı azaltılır.
- Yazılar 5×7 piksel yazı tipiyle BÜYÜK HARF çizilir (Türkçe harfler dahil). Emoji yerine küçük piksel ikonlar kullanılır.
- Arayüz piksel tarzında olur: HUD, menü paneli, BAŞLA düğmesi (yukarı-aşağı zıplar), ses düğmesi, uyarı çerçevesi.
- Yapay zekâ görselleri ve `images.js` kaldırılır.
