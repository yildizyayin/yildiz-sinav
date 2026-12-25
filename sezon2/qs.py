# Her bölüm için 2 soru: (prompt, [A,B,C,D], doğru harf, açıklama) + özet
QS = {
'tur-sitkom7': ("Leyla Öğretmen 5-A'ya bir müze rehberinin kaydını dinletiyor. Ali hafızasına güveniyor, Elif ve Mete not alıyor. Kim daha çok hatırlayacak?", [
 ("Elif'in kayıttaki bilgiyi hatırlamasını sağlayan ne oldu?", ["Süper hafızası", "Anahtar kelimeleri not alması", "Kaydı ezberlemesi", "Ali'ye sorması"], 'B', "Elif dinlerken önemli kelimeleri yazdı; notuna bakarak bilgiyi hatırladı."),
 ("Hangisi dinlerken not almanın doğru yolu DEĞİLDİR?", ["Anahtar kelimeleri yazmak", "Zihin haritası çizmek", "Her kelimeyi eksiksiz yazmak", "Anlamadığını sonra sormak"], 'C', "Uzun bir konuşmada her kelime yazılmaz; önemli kelimeler not alınır.")]),
'tur-sitkom8': ("Okul radyosunda yeni bir radyo tiyatrosu başlıyor: Kuantum ve Kayıp Anahtar. 5-A dinlemeden önce başlıktan ve müzikten tahmin yürütüyor.", [
 ("Dinlemeden önce tahmin yaparken hangisinden yararlanamayız?", ["Başlık", "Açılış müziği", "Hikâyenin sonu", "Görseller"], 'C', "Hikâyenin sonunu dinlemeden bilemeyiz; başlık, görsel, müzik ve ilk cümleler tahmin için ipucudur."),
 ("Hangi öğrencinin tahmini yanlış çıktı?", ["Defne'nin", "Can'ın", "Ali'nin", "Hiçbirinin"], 'C', "Kuantum anahtarı yutmadı, iz sürerek arıyor; Ali'nin tahmini tutmadı.")]),
'tur-sitkom9': ("Ali'nin dedesi sınıfa eski bir sandıkla geliyor ve köyünü anlatıyor. Can 'imece' kelimesini ilk kez duyuyor; sınıf anlamını tahmin edip kontrol ediyor.", [
 ("'İmece' kelimesinin anlamını nasıl tahmin ettik?", ["Sözlüğe bakarak", "Cümlenin gelişinden, bağlamdan", "Kelimeyi ezberleyerek", "Resme bakarak"], 'B', "Bütün köyün toplanıp birinin tarlasını biçtiği anlatılıyordu; anlamı bu bağlamdan çıkardık."),
 ("Bilmediğimiz bir kelimenin anlamını tahmin ettikten sonra ne yapmalıyız?", ["Hemen unutmalıyız", "Sözlükten ya da bilen birinden kontrol etmeliyiz", "Tahminimizin kesin doğru olduğunu kabul etmeliyiz", "Kelimeyi atlamalıyız"], 'B', "Tahminimizi sözlükle ya da bilen biriyle kontrol ederiz; sınıf da dedeye sordu.")]),
'tur-sitkom10': ("Kaan okul haberlerini sunuyor: beşinci sınıflar müzeye gidecek. 5-A haberi dinlerken 5N 1K sorularının cevaplarını arıyor.", [
 ("Haberde 'Ne zaman?' sorusunun cevabı nedir?", ["Pazartesi sabahı", "Cuma günü sabah dokuzda", "Cuma öğleden sonra", "Hafta sonu"], 'B', "Haberde gezinin önümüzdeki cuma günü yapılacağı ve sabah dokuzda toplanılacağı söylendi."),
 ("Hangisi bu haberde açıkça söylenmeyen bir bilgidir?", ["Gezinin otobüsle yapılacağı", "Öğle yemeğinde ne yeneceği", "Gezinin cuma günü olacağı", "Öğrencilerin bahçede toplanacağı"], 'B', "Yemek hakkında haberde hiçbir bilgi yok; söylenmeyen bilgiyi uyduramayız.")]),
'tur-sitkom11': ("Okul takımının maçını Bulut sahadan, Defne tribünden anlatıyor. 5-A iki anlatımı karşılaştırıyor.", [
 ("Bulut ile Defne'nin anlatımları arasındaki fark nedir?", ["Maçın skoru", "Maçı nereden yaşayıp anlattıkları", "Hangi takımın kazandığı", "Maçın günü"], 'B', "Bulut sahadan golü, Defne tribünden yağmuru ve seyirciyi anlatıyor; skor ikisinde de aynı."),
 ("Kenan maçı anlatsaydı anlatım neden farklı olurdu?", ["Skor değişirdi", "Kendi gördüğünü ve yaptığını öne çıkarırdı", "Maç başka gün oynanırdı", "Yağmur yağmazdı"], 'B', "Anlatan kişinin yeri ve rolü anlatımı değiştirir; Kenan pasını öne çıkarırdı.")]),
'tur-sitkom12': ("5-A teneffüste okulun seslerini kaydediyor. Sonra sesleri dinleyip doğa, insan ve araç gereç sesleri olarak gruplara ayırıyor.", [
 ("Yağmur sesi hangi gruba girer?", ["Doğa sesleri", "İnsan sesleri", "Araç gereç sesleri", "Hiçbiri"], 'A', "Yağmur, rüzgâr ve kuş cıvıltısı gibi doğadan gelen bir sestir."),
 ("Hangi ses araç gereç sesleri grubuna girmez?", ["Okul zili", "Kuş cıvıltısı", "Fotokopi makinesi", "Düdük"], 'B', "Kuş cıvıltısı doğa sesidir; diğerleri araç gereçlerden çıkar.")]),
'tur-sitkom13': ("5-A ceviz fidanı diken bir dedenin hikâyesini dinliyor. Öğrenciler dedenin sözünü yorumluyor ve düşüncelerini gerekçelendiriyor.", [
 ("Dede bu sözüyle ne anlatmak istiyor?", ["Ağaç dikmek çok zordur", "Bizden sonra gelecekler için de çalışmalıyız", "Ceviz en güzel meyvedir", "Gençler soru sormamalıdır"], 'B', "Dede, dedesinin ağaçlarından yararlandığını, şimdi de torunları için diktiğini söylüyor."),
 ("Defne yorumunu neye dayandırdı?", ["Kendi tahminine", "Hikâyedeki dedenin sözüne", "Ali'nin şakasına", "Ağacın boyuna"], 'B', "Defne, dedenin 'dedemin ağaçlarının meyvesini yedim' sözünü gerekçe gösterdi.")]),
}
QS.update({
'tur-sitkom14': ("Kaan okul radyosunda arıların nasıl haberleştiğini anlatıyor. 5-A dinlerken sıralama ve neden sonuç sözcüklerini yakalıyor.", [
 ("Kâşif arı kovana döndükten sonra ne yapar?", ["Çiçekli bir tarla bulur", "Dans etmeye başlar", "Bal yapmaya başlar", "Uyumaya gider"], 'B', "Kaan 'Sonra kovana döner ve dans etmeye başlar.' dedi; 'sonra' sözcüğü sırayı gösterir."),
 ("Hangisi neden sonuç ilişkisi kuran bir sözcüktür?", ["önce", "sonra", "çünkü", "en sonunda"], 'C', "'Çünkü' bir sonucun nedenini anlatır; diğerleri sıralama sözcükleridir.")]),
'tur-sitkom15': ("Okul radyosunda bir duyuru yapılıyor. Ali tekrar edilen kelimeyi anahtar kelime sanıyor; sınıf asıl anahtar kelimeleri buluyor.", [
 ("Duyurunun anahtar kelimeleri hangileridir?", ["dikkat ve bu", "koro, konser, cuma, spor salonu", "var ve gelebilirsiniz", "ücretsiz ve aile"], 'B', "Duyurunun konusu cuma günü spor salonundaki koro konseridir; anahtar kelimeler bunlardır."),
 ("Ali anahtar kelimeyi bulurken neden yanıldı?", ["Duyuruyu hiç dinlemedi", "Tekrar edilen kelimeyi anahtar kelime sandı", "Kelimeyi yanlış yazdı", "Konseri sevmedi"], 'B', "Tekrar edilen her kelime anahtar kelime değildir; anahtar kelime konuyu taşır.")]),
'tur-sitkom16': ("Zeynep kütüphanede defterini unuttuğu günü anlatıyor. 5-A olayın giriş, gelişme ve sonuç bölümlerini buluyor.", [
 ("Zeynep'in anlatımında en heyecanlı yer hangisidir?", ["Kütüphaneye gitmesi", "Defterini unuttuğunu fark etmesi", "Görevliye teşekkür etmesi", "Kitap okumaya başlaması"], 'B', "Olay, Zeynep defterini unuttuğunu fark edince büyür; burası gelişme bölümüdür."),
 ("Zeynep'in defterini geri alması anlatımın hangi bölümündedir?", ["Giriş", "Gelişme", "Sonuç", "Başlık"], 'C', "Sorun sonuç bölümünde çözülür: Zeynep defterini geri alır ve teşekkür eder.")]),
'tur-sitkom17': ("Kaan bilim köşesinde Ay'ı anlatıyor. 5-A tanımlama, karşılaştırma, sayısal veri ve örneklemeyi ayırt ediyor.", [
 ("'Ay, Dünya'nın çevresinde dolanan doğal uydudur.' cümlesinde hangi yol kullanılmıştır?", ["Tanımlama", "Örnekleme", "Sayısal veri", "Tanık gösterme"], 'A', "Cümle Ay'ın ne olduğunu açıklıyor; bu tanımlamadır."),
 ("'Örneğin Dünya'da yarım metre zıplayan biri Ay'da yaklaşık üç metre zıplayabilir.' cümlesinde öne çıkan yol hangisidir?", ["Tanımlama", "Örnekleme", "Tanık gösterme", "Soru sorma"], 'B', "'Örneğin' ile somut bir örnek veriliyor; bu örneklemedir.")]),
'tur-sitkom18': ("5-A kitap takas günü için hazırladığı tanıtım videosunu izliyor ve videodaki müzik, çizim, yazı ve grafiği inceliyor.", [
 ("Tanıtım videosunda neşeli bir müzik kullanılmasının amacı ne olabilir?", ["Tarihi söylemek", "İzleyicinin ilgisini çekmek", "Videoyu uzatmak", "Kitap sayısını göstermek"], 'B', "Müzik bilgi vermekten çok duygu ve ilgi uyandırmak için kullanılır."),
 ("Geçen yıl kaç kitap takas edildiğini gösteren öge hangisidir?", ["Müzik", "Grafik", "Ses efekti", "Uçan kitap çizimi"], 'B', "Sayısal bilgiyi sütunlu grafik gösteriyordu.")]),
'tur-sitkom19': ("5-A bir konuşmayı dinledikten sonra kendi dinleme sürecini değerlendiriyor: dikkatini ne dağıttı, not aldı mı, soru sordu mu?", [
 ("Ali'nin dikkati dağıldı. Ali bir dahaki sefere ne yapabilir?", ["Kuantum'u izlemeye devam edebilir", "Dikkatini dağıtan şeylerden uzak oturabilir", "Not almayı bırakabilir", "Daha hızlı konuşabilir"], 'B', "Dikkat dağıtan şeylerden uzak durmak dinlemeyi iyileştirir."),
 ("Dinlerken bazı yerleri kaçırdığımızda ne yapabiliriz?", ["Hiçbir şey yapmayız", "Konuşmacıdan o yeri tekrar etmesini rica ederiz", "Dinlemeyi bırakırız", "Arkadaşımızla konuşuruz"], 'B', "Kaçırdığımız yeri nazikçe tekrar ettirmek dinleme sürecini düzeltir.")]),
})
