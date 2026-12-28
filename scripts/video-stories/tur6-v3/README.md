# ANUNEX TV · 6. Sınıf Türkçe · Yanlış Yayın — V3
Modern karakter ana çizimi, okul radyosu, fiziksel konsol/düğme planı, tepki planları, yakın ve genel çekimler, kedi hareketi, 2D anahtar poz/yüz/beden hareketleri, iki kısa seyirci gülüşü ve isteğe bağlı öğrenci beğeni paneli. Bu 2D anahtar poz animasyonudur; kare kare stüdyo animasyonu veya gerçek sesle doğrulanmış dudak senkronu değildir.

## Üretim (Claude)
1. Mevcut son sesli bölümün 33 temiz WAV dosyasının voice-wavs/tur6-01/ klasöründe olduğunu doğrula. Yeniden TTS üretme; mevcut karakter seslerini ve dosyaları koru. Bütün replikler ve soru işaretleri değişmeden kaldı.
2. scripts/video-stories dizininde: node tur6-v3/prepare.cjs. Modern dekor/karakter dosyaları render sayfasına gömülür. Yeni gülüş WAV dosyaları sfx dizinine kopyalanır.
3. Eski efektler mevcut değilse python3 tur6-v3/make-foley.py. Mevcut efektleri ve konuşma miksini denetle. Gülüşlerin üç komedi vuruşunda (29.05, 98.25, 171.15 görsel saniyeleri) konuşmayı bastırmadığını dinle; gerekirse gerçek retime haritasına göre kaydır veya kısalt. Son miks tepe seviyesini kontrol et.
4. node build-voiced.cjs tur6-v3/voice.json voice-wavs/tur6-01 out/tur6-01-v3 tur6-01-generated-render.html
5. node tur6-v3/finalize.cjs out/tur6-01-v3. node tur6-v3/test-player.cjs.
6. İki yanlış dal, iki doğru cevap yolu, tekrar seçimi, altyazı, konuşma/gülüş ses seviyesi, karakter görünümü ve mobil görünüm test edilmeden canlıya alma. Main'e merge/deploy etme.

## Sezon geri bildirimi
Ana hikâyenin yaklaşık 101. görsel saniyesinde, sınavı durdurmayan küçük bir panel görülür. Öğrenci Beğendim / İdare eder / Beğenmedim / Şimdi değil seçeneklerini kullanabilir, cevap zorunlu değildir. Soru açılırsa panel gizlenir. Seçim öğrenci notunu etkilemez ve bölüm başına bir kez yazılır. Yerel önizleme localStorage ile çalışır; yalnızca bölüm kimliği, sezon, revizyon ve seçim tutulur.
ANUNEX prod oynatıcısında anunex:episode-feedback olayını mevcut güvenli, yetkili analiz servisine bağla. Sunucuda episodeId, season, revision, rating ve toplu sayıları kaydet; mevcut kimlik doğrulama katmanında tekrar oyları engelle, kişisel veri veya öğrenci adı gibi bilgiler analitik rapora eklenmesin. D1 tarafında sezon/bölüm bazında like/neutral/dislike sayıları ve beğeni oranı raporlanabilir. Backend bağlantısı bu taslakta yapılmadı; gerçek sezon ölçümü henüz başlamadı.
