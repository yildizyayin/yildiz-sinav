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
