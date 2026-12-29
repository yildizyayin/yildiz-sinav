# Uzay XR — pilot / Claude teslim notu

Başlangıç: public/kesif-lab/uzay-xr.html. Mevcut kalp laboratuvarı ve API değişmedi. Bu bağımsız pilot katalog/kazanım kaydı yapmaz.

## Çalıştırma
Repo kökünde mevcut geliştirme sunucusunu başlatıp /kesif-lab/uzay-xr.html açın. Mobil test için HTTPS staging gerekir. Kamera izni yalnızca El takibini aç düğmesinden sonra istenir. Kamera görüntüsü gönderilmez, mikrofon istenmez, sayfa gizlendiğinde kamera kapanır. Pilot MediaPipe 0.10.14 ve modelini dış CDN'den indirir; üretime geçmeden JS/WASM/model dosyalarını lisanslarıyla kendi origin'inde barındırın ve CSP/iframe kamera izinlerini gözden geçirin. Üretimde WebGL olmayan cihazda ortam simülasyonu çalışır; 3D yerine daha kapsamlı dokunmatik 2D küre alternatifi geliştirilmelidir.

## Kapsam
* 5 gök cismi; şematik prosedürel küreler ve iç katmanlar, Satürn halkaları.
* Kamera el takibi: tek kıstırma ile döndürme, çift kıstırma ile yakınlaştırma; ortamda parmak hareketiyle görsel etki.
* Dünya dalgaları, Mars tozu, Güneş plazma benzetimi, Jüpiter/Satürn atmosfer akışı.
* Dokunmatik ve fare modu, güç kontrolü, sıfırlama. Yörünge görünümü gerçek yörünge fiziği değildir, yalnızca uzaktan görünüm.
* Simülasyonlar nicel bilimsel model değildir, temsili görsel tepkiler. Satürn halkaları etkileşimli parçacık deneyine henüz sahip değil; Güneş patlaması simülasyonu henüz yok.

## Yayına geçmeden önce
1. iPhone Safari, iPad Safari ve düşük/orta Android Chrome ile gerçek iki el; ışık, uzaklık, yanlış kıstırma, performans, el kaybı, kamera reddi ve kapatma testleri.
2. CDN import/model erişimini staging'de doğrula; sonra yerel dosyalarla değiştir. Üç boyutlu kesit katmanlarını bilimsel olarak gözden geçir; doğru ölçekli veri dokuları ve lisans kayıtları ekle. Dünya küresi üzerindeki kıtalar şu an şematiktir. Görsel fiziği iyileştir, sahneye yakınlaşma geçişlerini ve görevleri ekle.
3. Nibiru'nun mevcut sesli rehberliğini ve kazanım içeriğini ekle; öğretmen onayı, ödev ve Öğrenme Evreni kanıt/XP işleyişini mevcut LiveBook altyapısı üzerinden bağla; sunucu bütün görevleri doğrulamadan tamamlandı saymasın.
4. Öğrenci kamera görüntüsü veya landmark verisi kaydedilmesin. Kamera kapalıyken eşdeğer eğitim yolu zorunlu.
5. Main'e birleştirme ve production deploy ayrı onayla.

## Bu tur kontrolü
JavaScript sözdizimi ve Node VM üzerinden WebGL yokken de su, toz, gaz, plazma durumları; zoom sınırı, reset ve kamera kapatma durumu kontrol edildi. Yerel Chromium çalıştırılabilir dosyası eksik olduğundan gerçek tarayıcı görüntü ve kamera testi yapılamadı. Tam repo testleri/build çalıştırılmadı.