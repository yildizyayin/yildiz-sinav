import json
V = {"O": ["Leyla Öğretmen", "Vindemiatrix"], "T": ["Mete", "Iapetus"], "A": ["Ali", "Algieba"], "B": ["Bulut", "Fenrir"], "M": ["Kenan", "Achird"], "D": ["Defne", "Despina"],
     "L": ["Elif", "Sulafat"], "Y": ["Can", "Umbriel"], "Z": ["Zeynep", "Kore"], "N": ["Nibiru Hoca", "Charon"], "K": ["Kaan", "Puck"], "E": ["Ela", "Leda"], "X": ["Mert", "Sadachbia"]}
def spec(story, scenes):
    out = {"story": story, "voices": {}, "scenes": {}, "clips": {}}
    for sid, lines in scenes.items():
        t = 12.5 if sid == 's1' else .5; segs = []
        for w, txt in lines:
            out["voices"][w] = {"name": V[w][0], "voice": V[w][1], "style": ""}; d = max(2.2, len(txt) / 13.5); segs.append({"at": [round(t, 1), round(t + d, 1)], "lines": [[w, txt]]}); t += d + .6
        out["scenes"][sid] = segs
    return out
S = {}
S['mat531'] = spec('mat531', {  # Temel geometrik çizimler: araç ve teknoloji
 's1': [('O', 'Okul bahçesine yeni bir mini futbol sahası çiziyoruz. Bugün çizim ustası sizsiniz!'),
        ('B', 'Ben gözümle çizerim, hiç gerek yok cetvele!'),
        ('M', 'Bulut, senin çizgin yılan gibi kıvrıldı!'),
        ('D', 'İki köşeye birer nokta koyalım: A ve B. Sonra ipi gerip aralarını birleştirelim.'),
        ('L', 'A ile B arasındaki bu çizgiye ne diyoruz?')],
 's2': [('N', 'İki noktası arasında kalan düz çizgiye doğru parçası denir. Başı ve sonu bellidir.'),
        ('Y', 'Peki el fenerimin ışığı? Bir noktadan başlıyor ve hiç bitmeden gidiyor.'),
        ('N', 'Bir noktadan başlayıp bir yönde sonsuza giden çizgiye ışın denir. İki yönde de sonsuza giderse doğru olur.'),
        ('T', 'Kale çizgisi kenar çizgisine tam dik olmalı. Bunu hangi araçla çizeriz?')],
 's3': [('Z', 'Gönye ile! Gönyenin köşesi tam dik açıdır.'),
        ('A', 'Ben de tabletteki geometri uygulamasıyla sahanın planını çizdim. Bakın, çizgiler kusursuz!'),
        ('O', 'Cetvel, gönye, ip ya da teknoloji. Doğru aracı seçmek, işin yarısıdır.'),
        ('L', 'İki kenar çizgisi hiç kesişmeden yan yana gidiyor. Bu çizgiler nasıl çizgilerdir?')],
 's4': [('D', 'Paralel! Aralarındaki uzaklık her yerde aynı.'),
        ('B', 'Tamam, kabul ediyorum. Gözle çizmek olmuyormuş. Bir dahaki sefere önce ölçeceğim!'),
        ('X', 'Kartalların sahası çizgi çizgi olmuş! Ama bu sefer düz çizgi!'),
        ('K', 'Gelecek bölümde: Çizim Sergisi! ANUNEX Sınıfı devam ediyor!')]})
S['mat532'] = spec('mat532', {  # Temel geometrik çizimlere dayalı deneyimlerini yansıtabilme
 's1': [('O', 'Sınıfta çizim sergisi var! Herkes çizimini ve nasıl çizdiğini anlatacak.'),
        ('Z', 'Ben okulumuzun planını çizdim. Önce cetvelle binanın kenarlarını çizdim.'),
        ('A', 'Benimki daha hızlı oldu: hepsini serbest elle çizdim!'),
        ('Y', 'Ama Ali, senin planında sınıfın duvarları birbirine dik değil. Kapı kaymış!'),
        ('T', "Zeynep, köşeleri dik yapmak için hangi aracı kullandın?")],
 's2': [('Z', 'Gönyeyi cetvele dayadım ve köşeleri gönyeyle çizdim.'),
        ('D', 'Ben de paralel çizgiler için bir yöntem buldum: gönyeyi cetvel boyunca kaydırdım.'),
        ('N', 'Harika! Bir çizimi anlatırken hangi aracı, hangi sırayla kullandığınızı söylemek de matematiktir.'),
        ('L', 'Defne gönyeyi cetvel boyunca kaydırınca oluşan çizgiler birbirine göre nasıl olur?')],
 's3': [('M', 'Paralel olur! Hepsi aynı açıyla çizildiği için hiç kesişmez.'),
        ('B', 'Ben sahanın orta yuvarlağını çizemedim, hep yamuk oldu.'),
        ('O', 'Yuvarlak çizmek için pergel kullanırız. Ucu merkeze sabitlenir, kalem etrafında döner.'),
        ('A', 'Anladım. Hızlı çizmek değil, doğru araçla çizmek önemliymiş.'),
        ('Y', 'Peki Ali, planını düzeltmek için ilk önce ne yapmalısın?')],
 's4': [('A', 'Önce cetvelle duvarları çizeceğim, sonra köşeleri gönyeyle kontrol edeceğim!'),
        ('O', 'Çiziminizi anlatmak, başkasının da aynı çizimi yapabilmesini sağlar. Hepinizi kutlarım.'),
        ('K', 'Gelecek bölümde: Korner Açısı! Şampiyonluk Yolu devam ediyor!')]})
S['mat533'] = spec('mat533', {  # Açıları ölçmek için araç
 's1': [('E', 'Şampiyonluk Yolu\'nda bugün Kartallar korner antrenmanında!'),
        ('B', 'Kornerden topu kaleye kıvırmak için doğru açıyı bulmam lazım.'),
        ('M', 'Antrenörümüz açıları ölçmemizi istedi. İletkiyi getirdim!'),
        ('T', 'İletkinin merkezini açının köşesine, sıfır çizgisini de bir kenarın üstüne koyuyoruz.'),
        ('A', 'Bu açı yüz otuz derece! Okudum işte!'),
        ('L', 'Dur Ali! Açı dar görünüyor. İletkinin hangi sırasındaki sayıyı okumalıyız?')],
 's2': [('N', 'İletkide iki sıra sayı vardır. Sıfırdan başlayan sırayı okumalısınız.'),
        ('A', 'Haklısınız. Sıfırdan başlayan sırada elli derece yazıyor.'),
        ('Z', 'Doksan dereceden küçük açılara dar açı denir. Elli derece dar açıdır.'),
        ('M', 'Bulut\'un şut açısı da yüz yirmi derece çıktı. Bu açı ne tür bir açıdır?')],
 's3': [('Y', 'Doksandan büyük, yüz sekseninden küçük olduğu için geniş açı!'),
        ('N', 'Tam doksan derece dik açı, tam yüz seksen derece doğru açıdır.'),
        ('B', 'Şimdi kale direği ile yer arasındaki açıyı ölçelim. Bu açı kaç derece olmalı?')],
 's4': [('D', 'Doksan derece! Direk yere dik durur.'),
        ('B', 'Doğru açıyı ölçtüm, topu da tam köşeye kıvırdım! Gol!'),
        ('X', 'Kartallar iletkiyle mi antrenman yapıyor? Vay vay vay!'),
        ('M', 'Evet Mert. Ölçen kazanır!'),
        ('K', 'Gelecek bölümde: Kavşaktaki Açılar! ANUNEX Sınıfı devam ediyor!')]})
S['mat534'] = spec('mat534', {  # İki veya üç doğrunun oluşturduğu açılar
 's1': [('O', 'Bugün trafik haftası. Okulun önündeki kavşağa yaya geçidi çizeceğiz.'),
        ('T', 'Kavşakta iki yol kesişiyor. Kesişen iki doğru dört açı oluşturuyor.'),
        ('D', 'Bu açılardan biri altmış derece. Hemen karşısındaki açıya ters açı deniyor.'),
        ('A', 'Karşıdaki açı bence daha büyük, çünkü yol orada daha geniş görünüyor!'),
        ('L', 'Ölçüp görelim. Altmış derecelik açının ters açısı kaç derecedir?')],
 's2': [('N', 'Ters açılar birbirine eşittir. Altmış derecenin ters açısı da altmış derecedir.'),
        ('Y', 'Yan yana duran iki açı da bir doğru üzerinde, toplamları yüz seksen derece.'),
        ('Z', 'Yan yana duran bu açılara komşu bütünler açılar denir.'),
        ('M', 'Altmış derecelik açının yanındaki açı kaç derecedir?')],
 's3': [('B', 'Yüz seksenden altmışı çıkarırız: yüz yirmi derece!'),
        ('O', 'Şimdi üçüncü bir yol ekleyelim. Üç doğru bir noktada kesişince altı açı oluşur.'),
        ('D', 'Bir doğru üzerindeki üç açıdan ikisi elli ve yetmiş derece. Üçüncüsü kaç derece?')],
 's4': [('L', 'Elli artı yetmiş yüz yirmi. Yüz seksenden yüz yirmiyi çıkarırsak altmış derece!'),
        ('A', 'Gözüm beni yanıltmış. Açılar ölçülür, tahmin edilmez.'),
        ('O', 'Unutmayın, yaya geçidinden geçmeden önce sağa ve sola bakın.'),
        ('K', 'Gelecek bölümde: Çokgenler Evreni! Bu kez çok farklı bir dünyaya gidiyoruz!')]})
S['mat536'] = spec('mat536', {  # Çokgenlerin özellikleri
 's1': [('O', 'Çokgen dedektifleri göreve! Okulda gördüğünüz çokgenleri bulup özelliklerini yazacaksınız.'),
        ('Y', 'Okulun önündeki dur levhası bir çokgen! Sekiz kenarı var.'),
        ('T', 'Kenarları sayalım, köşeleri de sayalım. Sekiz kenar, sekiz köşe.'),
        ('A', 'Bence köşeler daha fazla. Köşeler sivri olduğu için daha çok görünüyor!'),
        ('L', 'Bir çokgende kenar sayısı ile köşe sayısı arasında nasıl bir ilişki var?')],
 's2': [('N', 'Her çokgende kenar sayısı, köşe sayısı ve iç açı sayısı birbirine eşittir.'),
        ('Z', 'Kantinin önündeki karo da altıgen. Bal peteği gibi! Altı kenar, altı köşe.'),
        ('D', 'Bu altıgenin bütün kenarları eşit, bütün açıları da eşit.'),
        ('N', 'Bütün kenarları ve bütün açıları eşit olan çokgene düzgün çokgen denir.'),
        ('M', 'Peki sınıfımızın kapısı düzgün bir çokgen midir?')],
 's3': [('B', 'Hayır! Kapı dikdörtgen. Açıları eşit ama kenarları eşit değil.'),
        ('O', 'Şimdi bir oyun: Ben kenar sayısını söyleyeceğim, siz köşe sayısını bulacaksınız. Beşgen?'),
        ('L', 'Beş köşe!'),
        ('T', 'Bir çokgenin on iki köşesi varsa kaç kenarı vardır?')],
 's4': [('A', 'On iki! Artık köşeleri kenarlardan fazla sanmıyorum.'),
        ('B', 'Kuantum! Mamasını altıgen kabın içinden yiyor. O da çokgen dedektifi oldu!'),
        ('K', 'Gelecek bölümde: Pergelle Üçgen! ANUNEX Sınıfı devam ediyor!')]})
S['mat537'] = spec('mat537', {  # Kesişen çember çifti ile üçgen
 's1': [('O', 'Okul logosu yarışması var! Logoyu pergel ve cetvelle çizeceğiz.'),
        ('D', 'Önce iki merkez nokta koyuyorum: A ve B. Aralarında altı santimetre var.'),
        ('L', 'A merkezli, altı santimetre yarıçaplı bir çember çiziyorum.'),
        ('Z', 'Ben de B merkezli, yine altı santimetre yarıçaplı bir çember çiziyorum.'),
        ('T', 'İki çember iki noktada kesişti! Birine C diyelim.')],
 's2': [('N', 'Şimdi A, B ve C noktalarını cetvelle birleştirin. Bir üçgen oluştu.'),
        ('A', 'AC ve BC kenarları da altı santimetre çıktı! Nasıl oldu bu?'),
        ('N', 'AC, A merkezli çemberin yarıçapıdır. BC de B merkezli çemberin yarıçapıdır.'),
        ('Y', 'AB de altı santimetre. Üç kenarı da eşit olan bu üçgene ne denir?')],
 's3': [('M', 'Eşkenar üçgen!'),
        ('B', 'Ben yarıçapları dört santimetre yaptım, AB yine altı. Bu sefer üçgenin hangi kenarları eşit oldu?')],
 's4': [('D', 'AC ile BC eşit! İkisi de dört santimetre. Bu bir ikizkenar üçgen.'),
        ('N', 'Yarıçaplar eşitse, kesişim noktasından merkezlere olan uzaklıklar da eşittir.'),
        ('A', 'Pergel sadece yuvarlak çizmiyormuş, eşit uzunlukları da buluyormuş!'),
        ('O', 'Logonuz hazır: bir eşkenar üçgen ve içinde bir yıldız. Tebrikler 5-A!'),
        ('K', 'Gelecek bölümde: Çevre ve Alan! ANUNEX Sınıfı devam ediyor!')]})
for k, v in S.items():
    json.dump(v, open(f'/home/claude/wt-ses/data/video-stories/{k}b-voice.json', 'w'), ensure_ascii=False, indent=2); print(k, sum(len(s) for s in v['scenes'].values()))
