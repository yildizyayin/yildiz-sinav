# ANUNEX Uzay XR — geliştirme ve test kaydı

Bu geliştirme ChatGPT tarafından yürütülür. Mevcut kalp laboratuvarı değişmedi. Main ve production değişmedi.

## Çalıştırma
Repo kökünde npm run dev, ardından /kesif-lab/uzay-xr.html. Kamera testi için HTTPS staging gerekir. Öğrenci kataloğu için data/canli-kitap/lab-fb612-uzay-xr.json, mevcut scripts/live-books-sql.mjs ile REVIEW durumunda içe aktarılır. Veritabanına bu turda yazılmadı.

## V2
- Güneş ve sekiz gezegen, şematik iç katmanlar, Satürn halkası, el/dokunma/fare ile döndürme ve yakınlaşma.
- Yeterli yakınlaştırma ortam deneyine geçişi tetikler. Dünya dalga, Mars toz, Güneş plazma, gaz/buz devleri atmosfer akışı; görsel, nicel fizik modeli değildir. Kalıcı gerçek yeryüzü haritası, fotogerçekçi yüzey ve tam parçacık fiziği henüz yok.
- WebGL olmayan aygıtta döndürülebilir şematik 2D alternatif ve aynı ortam deneyi. Mobil düzenli arayüz.
- LabFrame ile sınırlı kamera izni ve aynı kaynaklı mesajlaşma; cevap anahtarları yalnızca sunucuda. Beş görev tamamlanmadan XR finish isteği 409 döndürür. Yeni kitap REVIEW durumunda, öğretmen atama ve öğrenme kanıtı mevcut altyapı üzerinden.
- Kamera görüntüsü kaydedilmez/gönderilmez, mikrofon istenmez, sayfa gizlendiğinde/çıkıldığında kaynak kapanır. El takibi modeli 0.10.14 sabit sürüm CDN üzerinden indirilir; üretimde lisanslı JS/WASM/model aynı origin'e alınmalı, CSP/izinler doğrulanmalı.
- Nibiru mevcut ses entegrasyonu ve gerçek saha/kamera testi yapılmadı.

## Tekrarlanabilir kontrol
node scripts/test-uzay-xr.cjs: Node VM, 2D fallback, su/toz/gaz/plazma, 9 gök cismi, zoom, otomatik ortam geçişi, reset, kamera kapatma, yabancı origin reddi, iframe görev akışı. Yerelde eşdeğer kontrol başarılı. Gerçek Chromium çalıştırılabilir dosyası eksik; gerçek WebGL, iOS/Android kamera ve tam repo CI/build henüz doğrulanmadı.

## Yayın kapıları
Önce HTTPS staging üzerinde iPhone/iPad Safari ve Android Chrome, kamera reddi/izin/kapatma, iki el, dokunmatik, düşük maliyetli cihaz ve görev->finish akışı. Bilimsel ve görsel kalite kontrolü, mevcut sesin eklenmesi, bağımlılıkların yerel barındırılması tamamlanmadan öğrenciye açılmamalı. Production ayrı onayla.
