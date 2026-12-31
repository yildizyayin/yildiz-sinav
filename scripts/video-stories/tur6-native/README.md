# ANUNEX TV · Türkçe 6 · 01 — Yanlış Yayın
**Durum: TASLAK — mevcut Gemini TTS sesleri ve nihai sesli render bekleniyor.** Canlıya yüklenmez.
- T.D.6.1 — Dinlemede/izlemede materyal seçimini yönetebilme.
- 186 saniye ana bölüm ve her biri 18 saniye iki yanlış cevap dalı (ses öncesi sahne süresi).
- Kaan, Ela, Ali, Kuantum; kısa maç yayınında Bulut ve Kenan. Eski ANUNEX Canvas 2D motorundan gerçek karakter fonksiyonları, yüz yapısı, göz kırpma, öğrenci rigleri, pozlar ve maskot kullanılır. Ela'nın hırkası sarıdır, Ali'de toka yoktur. Yeni stüdyo, sahne/kamera kurgusu, seçim ekranları ve reaksiyonlar eklendi.
- Öğrenci cevap verene kadar video durur. Doğru cevap ana öyküyü sürdürür; yanlış cevap ilgili açıklama dalını oynatır ve aynı soruya döner. Video süreleri Gemini seslerinin uzunluğuna göre değişir.

## Claude için kalan iş
1. Bu dizinin story.json ve episode.js dosyalarını koru. Önce scripts/video-stories dizinine geç.
2. node tur6-native/prepare.cjs — yanına eski tur-sitkom1-render.html motoruyla uyumlu tur6-01-generated-render.html dosyasını ve tur6-native/voice.json, voice-lines.tsv dosyalarını hazırlar.
3. **Mevcut ANUNEX Gemini TTS sistemini** kullan. Kaan=K, Ela=E, Ali=A. 33 repliği TSV'deki dosya adlarıyla (ör. main-0-0.wav) ayrı ayrı, 24kHz mono PCM WAV olarak voice-wavs/tur6-01 dizinine üret. Mevcut ses kimlikleri, ton, prompt ve ses karakteri değiştirilmez. Anahtarlar repoya yazılmaz.
4. python3 tur6-native/make-foley.py — benzersiz t6- isimli özgün düğme, geçiş, parazit, kapı, sentetik kedi ve tepki seslerini hazırlar. Var olan dosyalarla çakışmaz. İstersen mevcut ANUNEX’in özgün sitkom fon müziğini bed/tur6-01.wav olarak kullan. Sesi ayrı ayrı dinle; çıtırtıların olmadığına emin ol.
5. node build-voiced.cjs tur6-native/voice.json voice-wavs/tur6-01 out/tur6-01 tur6-01-generated-render.html — mevcut 1280×720, 24 fps sesli render sistemi; WAV sürelerine göre görsel zamanlamayı, soru zamanlarını ve altyazıyı retime eder.
6. node tur6-native/finalize.cjs out/tur6-01 — video/soru zamanlarının tamamını kontrol eder ve etkileşimli oynatıcıyı çıkışa ekler. Yerel HTTP sunucusunda test et (file:// ile JSON fetch çalışmaz).
7. Ana hikâye, iki yanlış cevap dalı, doğru cevap devamı ve ses/mimik/efektleri kontrol et. Mevcut öğrenci platformuna entegrasyon için ürünün canlı video hikâyesi şemasına inceleyerek map et. **Sahip görsel ve ses onayı vermeden main'e merge/deploy yapma.**

## Teknik notlar
- İki soru orijinal görsel süreleri 50s ve 115s; nihai oynatıcı gerçek zamanları timing.json içinden alır.
- Bu paket bir üretim taslağıdır; sesi olmayan görsel önizleme yayınlanabilir son bölüm değildir. Mevcut render motorunun fontları ve ses arşivi Claude ortamında gereklidir.
