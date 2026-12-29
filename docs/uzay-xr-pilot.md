# ANUNEX Uzay XR v3

- Güneş ve 8 gezegen: Solar System Scope CC BY 4.0 yüzey haritaları, şematik kesitler, gerçekçi renk/atmosfer. Kaynak kredisi UI ve textures/ATTRIBUTION.md içinde.
- Yörünge ve boyut karşılaştırması: görsel yörüngeler temsili; çap oranları yaklaşık, ölçekli uzaklıklar yok.
- Dünya dalgaları, Mars toz, gaz/plazma akışları, Satürn halka parçacıkları. Hepsi görsel eğitim modelleri; fiziksel nicel simülasyon değildir.
- İki el ile kıstırma ve zoom, otomatik ortam geçişi, el kaybı kontrolü, dokunmatik/fare ve WebGL yoksa 2D alternatif.
- Nibiru kayıtları doğru/yanlış geri bildiriminde; Rehberi dinle düğmesi mevcut STANDARD TTS API'sini yalnız açık istekle kullanır (mevcut kota/erişim geçerli, ses üretilmezse metin kalır). Kamera görüntüsü, parmak verisi ve mikrofon sunucuya gönderilmez.
- npm run prepare:uzay-xr: resmi MediaPipe paketini ve modeli SHA-256 ile kontrol eder, same-origin vendor/hand-tracking klasörüne kopyalar. predev/prebuild bu scripti --optional çağırır, ağ sorunu ana uygulamayı bloklamaz; kamera eksikse dokunmatik mod devam eder. CI/yayın öncesi zorunlu hazırlama komutu başarılı olmalıdır. Dosya hashleri 29 Aralık 2026 yerel indirmesiyle doğrulandı.
- Katalog FB.6.1.2, REVIEW; mevcut LiveBook sunucu değerlendirmesi, XR için tamamlanmamış görevlerde 409. Henüz DB içe aktarımı/yayın yok.
- node scripts/test-uzay-xr.cjs yerelde geçti. Gerçek tarayıcı ve mobil kamera kabulü ayrıca raporlanmalıdır. Staging dağıtımı Cloudflare bağlantı yetkilendirmesi gerektiriyor; ana sisteme dokunulmadı.
