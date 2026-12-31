# Türkçe 6 · bölüm 5–24 — sahip 31.12.2026: "sen hepsini yap. sonrasında ben onay veririm"
# Satır: (konuşan, metin[, Q]). Q = soru; seçenekler OPT2'de, ilk seçenek doğru. Sitkomda LAUGH = gülme payı.
from senaryo import V
V.update({"T": ["Mete", "Iapetus"], "Z": ["Zeynep", "Kore"], "C": ["Can", "Umbriel"], "M": ["Kenan", "Achird"],
          "U": ["Hasan Amca", "Enceladus"], "Y": ["Yazar Melis Ergin", "Gacrux"], "X": ["Yazar Tolga Sarp", "Orus"], "S": ["Reklam sesi", "Sadaltager"]})
Q = 'Q'
EP2 = {}; OPT2 = {}; LAUGH = {}; DEC = {}

# ---------- 5 · Anahtar Kelime Avı 2 · Yıldızlar Yarışıyor · T.D.6.15 ----------
EP2['tur6-05'] = dict(code='T.D.6.15', no=5, title='Anahtar Kelime Avı 2', tarz='YARISMA', week='14 Eylül',
 places={'s1': 'studyo', 's2': 'studyo', 's3': 'studyo', 's4': 'studyo', 's5': 'studyo'}, scenes={
 's1': [('E', 'Yıldızlar Yarışıyor’a hoş geldiniz! Geçen yıl anahtar kelime avını hatırlıyor musunuz? Av yeniden başlıyor!'),
        ('E', 'Bugün 6-A’da Bulut ve Elif, 6-B’de Mert ve Defne yarışıyor. Elif önce kısa bir sunum yapacak.'),
        ('B', 'Ben zile basmaya hazırım. Parmaklarımı ısıttım bile!')],
 's2': [('L', 'Kelebekler yumurtadan tırtıl olarak çıkar. Tırtıl bol bol yaprak yer ve hızla büyür.'),
        ('B', 'Biiip! Kelebekler! Biiip! Yumurta! Biiip! Yaprak! Biiip! Hızla!'),
        ('E', 'Bulut, her kelimeye basarsan zil bozulacak. Birinci soru: Bu iki cümlenin anahtar kelimeleri hangileridir?', Q),
        ('D', 'Tırtıl, yaprak ve büyümek. Cümlelerin asıl bilgisi bunlar.')],
 's3': [('L', 'Tırtıl bir süre sonra kendini bir kozanın içine kapatır. Kozanın içinde yavaş yavaş değişir.'),
        ('R', 'Biz bu sefer acele etmeyeceğiz. Önce dinleyip sonra yazacağız.'),
        ('E', 'İkinci soru: Bu bölümde anahtar kelime olmayan sözcük hangisidir?', Q),
        ('B', 'Bir süre. Çıkarınca anlam bozulmuyor, demek ki anahtar kelime değil.')],
 's4': [('L', 'Sonunda kozadan renkli kanatlı bir kelebek çıkar. Bu değişime başkalaşım denir.'),
        ('E', 'Üçüncü soru: Elif’in sunumundaki anahtar kelimelere göre sunuma en uygun başlık hangisidir?', Q),
        ('B', 'Kelebeğin Başkalaşımı! Yumurta, tırtıl, koza, kelebek. Hepsi bir değişimi anlatıyor.'),
        ('R', 'Tamam, bu turu siz aldınız. Ama son soru bizim!')],
 's5': [('E', '6-A bir puan önde ama son soru iki puan değerinde! Anahtar kelimeleri bulmak dinleyiciye en çok ne kazandırır?', Q),
        ('D', 'Konuyu ve ana fikri kısa yoldan anlamayı sağlar.'),
        ('E', 'Doğru! Son soruyla 6-B kazandı! Tebrikler Mert ve Defne!'),
        ('R', 'Selam Şimşek ailesi, kupa nihayet bizde!'),
        ('B', 'Ben de zile en çok basan yarışmacı ödülünü istiyorum.')]})
OPT2['tur6-05'] = [['Tırtıl, yaprak, büyümek', 'Yumurtadan, olarak, bol bol', 'Çıkar, hızla, yer'],
                   ['Bir süre', 'Koza', 'Değişir'],
                   ['Kelebeğin Başkalaşımı', 'Kelebeklerin Renkleri', 'Yaprak Yiyen Hayvanlar'],
                   ['Konuyu ve ana fikri kısa yoldan anlamayı', 'Konuşmacının sesini taklit etmeyi', 'Her kelimeyi ezberlemeyi']]

# ---------- 6 · Deyim Kazası 2 · sitkom · T.D.6.19 ----------
EP2['tur6-06'] = dict(code='T.D.6.19', no=6, title='Deyim Kazası 2', tarz='SITKOM', week='14 Eylül',
 places={'s1': 'studyo_masa', 's2': 'sinif3d_eylul', 's3': 'koridor3d', 's4': 'studyo_masa', 's5': 'sinif3d_eylul'}, scenes={
 's1': [('E', 'Okul radyosunda yeni köşemiz başlıyor: Deyim Köşesi! Geçen yılki deyim kazasını unutmadık, değil mi?'),
        ('K', 'Ben bu köşenin muhabiriyim. Deyimleri okulun her köşesinde canlandıracağım!'),
        ('E', 'İlk deyimimiz göz atmak. Kaan, haydi göster bakalım.')],
 's2': [('K', 'Kayıttayız! Göz atmak... Atıyorum! Hop, gözümü sepete attım!'),
        ('A', 'Kaan, gözünü sepete atamazsın. Gözün yerinde duruyor zaten!'),
        ('L', 'Göz atmak, bir şeye kısaca bakmak demek. Mesela gazeteye göz atmak.'),
        ('K', 'Yani gözlerimi bir yere fırlatmıyorum, sadece hızlıca bakıyorum.')],
 's3': [('E', 'Göz atmak, kelimelerin gerçek anlamıyla değil, mecaz anlamıyla kullanılıyor. Deyimler böyledir.'),
        ('E', 'Dinleyicilerimize soralım: Göz atmak deyimi hangi anlamda kullanılır?', Q),
        ('A', 'Kısaca bakmak! Ben de sınavdan önce notlarıma göz attım.')],
 's4': [('E', 'İkinci deyimimiz el ele vermek. Kaan, bu kez dikkatli ol.'),
        ('K', 'El ele vermek... Ali, elini ver! Bak, el ele verdik, şimdi ne olacak?'),
        ('B', 'Hiçbir şey olmayacak. Sadece el ele tutuşmuş iki kişi koridorda duruyor.')],
 's5': [('O', 'El ele vermek, bir işi birlikte yapmak, yardımlaşmak demektir. Sınıfı birlikte toplarsak el ele vermiş oluruz.'),
        ('E', 'Son soru: Hangi cümlede el ele vermek deyimi doğru kullanılmıştır?', Q),
        ('K', 'Sınıf el ele verip okul bahçesini temizledi. İşte doğru kullanım!'),
        ('A', 'Ben de sınıfı toplamak için el ele vermeye hazırım. Ama önce bir göz atayım.'),
        ('K', 'Kayıt kapanıyor! Kuantum da süpürgeye göz attı, sonra kaçtı.')]})
OPT2['tur6-06'] = [['Bir şeye kısaca bakmak', 'Gözünü bir yere fırlatmak', 'Uzun süre uyumak'],
                   ['Sınıf el ele verip okul bahçesini temizledi.', 'Ali ile Kaan el ele verip koridorda durdu.', 'Bulut elini masaya verdi.']]
LAUGH['tur6-06'] = {('s2', 0): 't6-gul-a', ('s2', 1): 't6-gul-d', ('s4', 1): 't6-gul-a', ('s4', 2): 't6-kal-tez', ('s5', 3): 't6-gul-d', ('s5', 4): 't6-gul-a'}

# ---------- 7 · Dinleme Karnem · Seçimin Hikâyeyi Değiştirir · T.D.6.25 ----------
EP2['tur6-07'] = dict(code='T.D.6.25', no=7, title='Dinleme Karnem', tarz='SECIM', week='14 Eylül',
 places={'s1': 'lab', 's2a': 'lab', 's2b': 'lab', 's2c': 'lab', 's3': 'lab', 's4a': 'lab', 's4b': 'lab', 's4c': 'lab', 's5': 'lab'}, scenes={
 's1': [('N', 'Laboratuvarıma hoş geldiniz! Bugün dinleme deneyi yapacağız. Geçen yıl nasıl dinlediğimizi konuşmuştuk, hatırlıyor musunuz?'),
        ('N', 'Kaan bir kayıt dinleyecek. Dinlerken ne yaptığını kendisi değerlendirecek. Buna öz değerlendirme diyoruz.'),
        ('K', 'Kulaklığım hazır. Ama telefonum durmadan titriyor, bildirimler geliyor.'),
        ('N', 'Dinlemeye başlamadan önce kendine hangi soruyu sorarsan dinlemeni daha iyi değerlendirirsin?', Q),
        ('K', 'Bu kaydı neden dinliyorum, amacım ne? Önce amacımı belirlemeliyim.')],
 's2a': [('K', 'Bildirimleri kapattım. Şimdi sadece kayıt var.'),
         ('N', 'Harika! Dikkatini dağıtan şeyi fark ettin ve önlem aldın. Deney ekranı yeşil yanıyor.')],
 's2b': [('K', 'Bildirimlere bakarken kaydın yarısı geçti. Şimdi hiçbir şey hatırlamıyorum.'),
         ('N', 'Ekran kırmızı yandı. Dikkatin dağıldığında bunu fark etmek ve önlem almak gerekir. Bildirimleri kapatalım.')],
 's2c': [('K', 'Sesi sonuna kadar açtım, bildirimleri bastırırım diye düşündüm. Ama kulaklarım çınladı.'),
         ('N', 'Sesi açmak dikkati toplamaz. Asıl sorun bildirimler. Onları kapatıp yeniden başlayalım.')],
 's3': [('H', 'Arılar çiçeklerden nektar toplar. Kovana dönünce bunu bal yapmak için kullanırlar.'),
        ('K', 'Bir saniye... Bir yeri kaçırdım galiba. Arılar kovana dönünce ne yapıyordu?'),
        ('N', 'Bir yeri kaçırdığını fark etmen çok iyi. Şimdi seçim zamanı.')],
 's4a': [('K', 'Kaydı biraz geri sardım ve kaçırdığım yeri yeniden dinledim. Nektarı bal yapmak için kullanıyorlarmış.'),
         ('N', 'Doğru strateji! Kaçırdığını fark ettin ve geri dönüp dinledin.')],
 's4b': [('K', 'Kaçırdığım yeri tahmin edip yazdım: Arılar kovanda uyuyor.'),
         ('N', 'Tahmin bazen yanıltır. Arılar kovanda bal yapıyor. Emin değilsen geri sarıp dinlemelisin.')],
 's4c': [('K', 'Kaçırdığım yeri boş verdim, devam ettim. Ama sonra soruların yarısını cevaplayamadım.'),
         ('N', 'Önemli bir yeri kaçırınca geri dönmek gerekir. Haydi, geri sarıp dinleyelim.')],
 's5': [('N', 'Deney bitti. Şimdi Kaan dinleme karnesini dolduracak.'),
        ('K', 'Amacımı belirledim, bildirimleri kapattım, kaçırdığım yeri geri sarıp dinledim. Ama başta dikkatim dağılmıştı.'),
        ('N', 'Kaan bir sonraki dinlemede hangi davranışını geliştirmelidir?', Q),
        ('K', 'Dinlemeye başlamadan bildirimleri kapatmayı. Böylece baştan dikkatim dağılmaz.'),
        ('N', 'Kendi dinlemeni değerlendirmek, daha iyi dinlemenin ilk adımıdır. Kuantum bile kulaklarını dikti!')]})
OPT2['tur6-07'] = [['Bu kaydı neden dinliyorum, amacım ne?', 'Kayıt kaç dakika sürecek?', 'Kaydı kim hazırladı?'],
                   ['Dinlemeye başlamadan bildirimleri kapatmayı', 'Sesi sonuna kadar açmayı', 'Kaydı hızlandırarak dinlemeyi']]
DEC['tur6-07'] = {
 's1': ('d1', 'N', 'Telefonun titriyor, bildirimler geliyor. Kaan dinlemeye başlamadan ne yapmalı?',
        [('Bildirimleri kapatıp öyle başlamak', 's2a', 'RIGHT'), ('Bildirimlere bakarken dinlemek', 's2b', 'MISCONCEPTION'), ('Sesi sonuna kadar açmak', 's2c', 'MISCONCEPTION')]),
 's3': ('d2', 'N', 'Kaan bir yeri kaçırdı. Ne yapmalı?',
        [('Kaydı geri sarıp o yeri yeniden dinlemek', 's4a', 'RIGHT'), ('Kaçırdığı yeri tahmin edip yazmak', 's4b', 'MISCONCEPTION'), ('Kaçırdığı yeri boş verip devam etmek', 's4c', 'MISCONCEPTION')])}

# ---------- 8 · Kapağa Bakıp Tahmin · Kaan Analiz · T.D.6.3 ----------
EP2['tur6-08'] = dict(code='T.D.6.3', no=8, title='Kapağa Bakıp Tahmin', tarz='ANALIZ', week='26 Ekim',
 places={'s1': 'kaan_oda3d_ekim', 's2': 'kaan_oda3d_ekim', 's3': 'kaan_oda3d_ekim', 's4': 'kaan_oda3d_ekim', 's5': 'kaan_oda3d_ekim'},
 docs={'s2': 'kapak_orman', 's3': 'kapak_orman', 's4': 'deniz_orman'}, scenes={
 's1': [('K', 'Kayıttayız! Cumhuriyet Bayramı haftasından herkese merhaba. Geçen yıl başlıktan tahmin oyununu oynamıştık, hatırlıyor musunuz?'),
        ('K', 'Bugün bir belgeseli izlemeden önce sadece başlığına ve kapağına bakıp içeriğini tahmin edeceğiz.'),
        ('E', 'Ben de tahminlerimi yazmak için defterimi getirdim.')],
 's2': [('K', 'Belgeselin adı: Denizin Altındaki Orman. Durun, deniz altında orman mı olur?'),
        ('E', 'Başlıkta hem deniz hem orman var. Belki denizin dibinde ağaç gibi uzayan bitkiler vardır.'),
        ('K', 'Sadece başlığa göre bu belgesel en çok neyi anlatıyor olabilir?', Q),
        ('E', 'Deniz altında yaşayan bitkileri. Başlık bize konunun ipucunu veriyor.')],
 's3': [('K', 'Şimdi kapağa yakından bakalım. Uzun, yeşil şeritler yukarı doğru uzanıyor, aralarında balıklar yüzüyor.'),
        ('E', 'Balıklar şeritlerin arasında saklanıyor gibi. Belki bu bitkiler balıklara ev oluyordur.'),
        ('K', 'Kapaktaki görsele göre hangi tahmin en uygundur?', Q),
        ('E', 'Uzun deniz bitkileri balıklara yuva oluyor. Görseldeki ayrıntılar bunu düşündürüyor.')],
 's4': [('H', 'Bazı deniz yosunları otuz metreye kadar uzar. Bu uzun yosunlar birlikte bir orman oluşturur ve yüzlerce canlıya yuva olur.'),
        ('K', 'Bir saniye, durduralım. Tahminlerimizi belgeselle karşılaştıralım.'),
        ('K', 'Belgeseli izledikten sonra tahminlerimiz için hangisi söylenebilir?', Q),
        ('E', 'Tahminimiz doğru çıktı. Ama bitkilerin yosun olduğunu ve otuz metre uzadığını belgeselden öğrendik.')],
 's5': [('K', 'Başlık ve kapak bize ipucu verdi. Tahmin yaptık, sonra izleyip kontrol ettik.'),
        ('E', 'Tahmin yapmak dikkatimizi açtı. Belgeseli daha meraklı izledik.'),
        ('K', 'Kuantum da kapağa bakıp tahmin yaptı: Bu belgeselde bol balık var. Kayıt kapanıyor!')]})
OPT2['tur6-08'] = [['Deniz altında yaşayan bitkileri', 'Ormanda yaşayan kuşları', 'Gemi yolculuklarını'],
                   ['Uzun deniz bitkileri balıklara yuva oluyor.', 'Balıklar ağaçlara tırmanıyor.', 'Belgesel bir çöl hakkında.'],
                   ['Tahmin doğru çıktı; yeni ayrıntılar da öğrenildi.', 'Tahminin hiçbir yanı doğru çıkmadı.', 'Tahmin yapmaya gerek yoktu.']]

# ---------- 9 · Afiş Bilmecesi · sitkom · T.D.6.6 ----------
EP2['tur6-09'] = dict(code='T.D.6.6', no=9, title='Afiş Bilmecesi', tarz='SITKOM', week='19 Ekim',
 places={'s1': 'koridor3d_ekim', 's2': 'koridor3d_ekim', 's3': 'koridor3d_ekim', 's4': 'sinif3d_ekim', 's5': 'koridor3d_ekim'}, afis=True, scenes={
 's1': [('E', 'Kulüp haftası başladı ama bir sorun var. Afişlerin yazıları basılmamış, sadece resimler var!'),
        ('A', 'Hiç sorun değil. Ben resimlere bakıp her şeyi anlarım. Geçen yıl tanıtım videosunu ben çözmüştüm.'),
        ('K', 'Kayıttayız! Ali afiş dedektifi oldu. Bakalım neler çıkacak.')],
 's2': [('A', 'Birinci afiş: Bir at ve kareli bir tahta. Bu kesin at binme kulübü!'),
        ('L', 'Ali, at kareli tahtanın üstünde duruyor. Yanında da kale ve şah var.'),
        ('A', 'Atlar kalede yaşıyor, demek ki bu bir tarih kulübü!')],
 's3': [('E', 'Görsellere dikkatle bakalım. Kareli tahta, at, kale ve şah birlikte neyi anlatıyor?'),
        ('E', 'Birinci afişteki görsellere göre bu afiş hangi kulübü duyuruyor?', Q),
        ('L', 'Satranç kulübünü. Bu taşlar satranç taşları.')],
 's4': [('A', 'Tamam, ikinci afiş benim. Bir fırça, renk paleti ve boş bir tuval var.'),
        ('B', 'Boyacı kulübü mü? Okulun duvarlarını mı boyayacağız?'),
        ('A', 'Yok yok, fırça var, demek ki diş fırçalama kulübü!')],
 's5': [('E', 'İkinci afişte fırça, renk paleti ve tuval birlikte duruyor. Bu üç görsel ne anlatıyor?', Q),
        ('L', 'Resim kulübünü. Paletteki renkler ve tuval bunu gösteriyor.'),
        ('E', 'Görseller de konuşur. Ayrıntılara birlikte bakınca afişin mesajını anlarız.'),
        ('A', 'O zaman ben resim kulübüne yazılıyorum. İlk resmim de bir at olacak.'),
        ('K', 'Kayıt kapanıyor! Kuantum satranç tahtasının üstünde uyuyor, şah mat!')]})
OPT2['tur6-09'] = [['Satranç kulübünü', 'At binme kulübünü', 'Tarih kulübünü'],
                   ['Resim kulübünü', 'Diş fırçalama kulübünü', 'Boya badana kulübünü']]
LAUGH['tur6-09'] = {('s2', 0): 't6-gul-d', ('s2', 2): 't6-kal-tez', ('s4', 1): 't6-gul-d', ('s4', 2): 't6-kal-tez', ('s5', 3): 't6-gul-a', ('s5', 4): 't6-gul-d'}

# ---------- 10 · Islak Ayakkabılar · sitkom · T.D.6.7 ----------
EP2['tur6-10'] = dict(code='T.D.6.7', no=10, title='Islak Ayakkabılar', tarz='SITKOM', week='19 Ekim',
 places={'s1': 'koridor3d_ekim', 's2': 'koridor3d_ekim', 's3': 'studyo_masa', 's4': 'sinif3d_ekim', 's5': 'sinif3d_ekim'}, scenes={
 's1': [('K', 'Kayıttayız! Sabah kaydı. Bakın, koridorda sıra sıra ıslak ayak izleri var.'),
        ('A', 'Ayak izleri mi? Okula ıslak bir canavar girdi! Hepimiz tehlikedeyiz!'),
        ('K', 'Sakin ol Ali. Kaydı okul radyosunda Ela ile birlikte dinleyelim.')],
 's2': [('B', 'Günaydın! Ayakkabılarım vıcık vıcık oldu. Şemsiyemi de unuttum.'),
        ('A', 'Bulut, canavar seni de mi kovaladı?'),
        ('B', 'Hangi canavar? Ben sadece su birikintisine bastım.')],
 's3': [('E', 'Kayıtta neler duyuyoruz? Dışarıdan pıtır pıtır bir ses, kapıda silkelenen şemsiyeler, ıslak ayakkabılar.'),
        ('E', 'Bu ipuçlarına göre bu sabah okulda ne olmuş olabilir?', Q),
        ('K', 'Yağmur yağmış! Pıtırtı yağmur sesi, şemsiyeler ve ıslak ayakkabılar bunu gösteriyor.')],
 's4': [('A', 'Peki ya Elif? Elif’in ayakkabıları kupkuru. O canavarı yenmiş olmalı!'),
        ('L', 'Ben çizmelerimi giydim, okulda da terliğe geçtim. Çizmelerim kapının yanında duruyor.'),
        ('K', 'Bir saniye, geri saralım. Kayıtta Elif’in elinde bir poşet var, içinde terlik görünüyor.')],
 's5': [('E', 'Kayıttaki ipuçlarına göre Elif’in ayakkabıları neden kuru?', Q),
        ('K', 'Yağmurda çizme giymiş, okulda da terliğe geçmiş. Poşetteki terlik bunu gösteriyor.'),
        ('E', 'Söylenmeyeni ipuçlarından çıkardık. Buna çıkarım yapmak diyoruz.'),
        ('A', 'Canavar yokmuş yani. Ama ben yine de yarın çizme giyeceğim. Canavara karşı.'),
        ('K', 'Kayıt kapanıyor! Kuantum’un patileri de ıslak, o da su birikintisine basmış.')]})
OPT2['tur6-10'] = [['Yağmur yağmış', 'Okulda yangın tatbikatı olmuş', 'Okulun bahçesi sulanmış'],
                   ['Yağmurda çizme giymiş, okulda terliğe geçmiş', 'Bugün okula hiç gelmemiş', 'Ayakkabılarını kurutma makinesinde kurutmuş']]
LAUGH['tur6-10'] = {('s1', 1): 't6-kal-tez', ('s2', 1): 't6-gul-d', ('s2', 2): 't6-gul-a', ('s4', 0): 't6-gul-d', ('s5', 3): 't6-gul-a', ('s5', 4): 't6-gul-d'}

# ---------- 11 · Gizemli Sesli Mesaj · Seçim · T.D.6.8 ----------
EP2['tur6-11'] = dict(code='T.D.6.8', no=11, title='Gizemli Sesli Mesaj', tarz='SECIM', week='19 Ekim',
 places={'s1': 'sinif3d_ekim', 's2a': 'sinif3d_ekim', 's2b': 'sinif3d_ekim', 's2c': 'sinif3d_ekim', 's3': 'koridor3d_ekim', 's4a': 'koridor3d_ekim', 's4b': 'koridor3d_ekim', 's4c': 'koridor3d_ekim', 's5': 'bahce3d_2'}, scenes={
 's1': [('E', 'Leyla Öğretmen sınıfa bir sesli mesaj bıraktı. Ama mesajda her şey açıkça söylenmiyor!'),
        ('O', 'Sevgili 6-A, cuma günü sınıfta olmayacağız. Rahat ayakkabılarınızı giyin, yanınıza defter ve kalem alın. Orada dokunabileceğiniz deney masaları var.'),
        ('K', 'Mesajda nereye gideceğimiz söylenmiyor. Ama ipuçları var.'),
        ('E', 'Mesajda cuma günü sınıfta olmayacağımız söyleniyor. Bundan ne çıkarabiliriz?', Q),
        ('L', 'Bir yere gideceğiz. Yani bir gezi var!')],
 's2a': [('L', 'Deney masaları, dokunabileceğimiz şeyler... Bilim merkezine gidiyoruz!'),
         ('E', 'Bütün ipuçlarını birleştirdin. Rahat ayakkabı çok yürüyeceğimizi, deney masaları da bilim merkezini gösteriyor.')],
 's2b': [('A', 'Rahat ayakkabı dedi, demek ki maraton koşacağız!'),
         ('E', 'Ali, sadece bir ipucuna baktın. Deney masalarını unuttun. Bütün ipuçlarını birlikte düşünelim.')],
 's2c': [('B', 'Defter ve kalem dedi, demek ki sınav var!'),
         ('E', 'Bulut, sınıfta olmayacağız dedi. Sınav olsa sınıfta olurduk. İpuçlarını birlikte düşünelim.')],
 's3': [('O', 'Bir ipucu daha. Öğle yemeğini yanınızda getirin, döndüğümüzde hava kararmış olabilir.'),
        ('K', 'Hava kararmış olabilir mi? Çok uzun sürecek galiba.'),
        ('E', 'Seçim zamanı. Bu ipucundan ne çıkarıyoruz?')],
 's4a': [('L', 'Gezi bütün gün sürecek ve okuldan uzak bir yere gidiyoruz. Yemek ve dönüş saati bunu gösteriyor.'),
         ('E', 'Çok güzel bir çıkarım! Söylenmeyeni söylenenlerden bulduk.')],
 's4b': [('A', 'Hava kararınca kamp yapacağız, çadır almalıyız!'),
         ('E', 'Döndüğümüzde dedi, yani geri döneceğiz. Kamp yok. Gezi uzun sürecek, o kadar.')],
 's4c': [('B', 'Öğle yemeği getirin dedi, demek ki okulun yemekhanesi kapanıyor!'),
         ('E', 'Yemekhaneden hiç söz etmedi. Yemeği gezide yiyeceğimiz için getiriyoruz.')],
 's5': [('O', 'Hepinize tebrikler! Cuma günü bütün gün sürecek bir bilim merkezi gezisine gidiyoruz.'),
        ('E', 'Leyla Öğretmen her şeyi açıkça söylemeseydi bile ipuçlarından anladık.'),
        ('E', 'Leyla Öğretmen’in ilk mesajında açıkça söylenmeyen hangisidir?', Q),
        ('K', 'Gezinin bilim merkezine olduğu. Bunu deney masaları ipucundan çıkardık.'),
        ('A', 'Ben yine de rahat ayakkabımı giyeceğim. Maraton olmasa bile.')]})
OPT2['tur6-11'] = [['Bir yere gezi yapılacak', 'Cuma günü sınav olacak', 'Okul tatil olacak'],
                   ['Gezinin bilim merkezine olduğu', 'Gezinin cuma günü olduğu', 'Defter ve kalem alınması']]
DEC['tur6-11'] = {
 's1': ('d1', 'E', 'Bütün ipuçlarına göre nereye gidiyoruz?',
        [('Deney masaları olan bir bilim merkezine', 's2a', 'RIGHT'), ('Maraton koşmaya', 's2b', 'MISCONCEPTION'), ('Sınava', 's2c', 'MISCONCEPTION')]),
 's3': ('d2', 'E', 'Öğle yemeği ve kararan hava ipucundan ne çıkarıyoruz?',
        [('Gezi bütün gün sürecek', 's4a', 'RIGHT'), ('Gezide kamp yapılacak', 's4b', 'MISCONCEPTION'), ('Okulun yemekhanesi kapanıyor', 's4c', 'MISCONCEPTION')])}

# ---------- 12 · Önce ve Sonra · sitkom · T.D.6.9 ----------
EP2['tur6-12'] = dict(code='T.D.6.9', no=12, title='Önce ve Sonra', tarz='SITKOM', week='19 Ekim',
 places={'s1': 'studyo_masa', 's2': 'studyo_masa', 's3': 'studyo_masa', 's4': 'studyo_masa', 's5': 'bahce3d_2'}, scenes={
 's1': [('E', 'Okul radyosunda bugün çok özel bir konuğumuz var. Okulumuzda otuz yıl çalışan Hasan Amca!'),
        ('U', 'Merhaba çocuklar. Bu okulun her köşesini bilirim. Otuz yıl önce de buradaydım, şimdi de buradayım.'),
        ('A', 'Otuz yıl mı? O zaman siz dinozorları da gördünüz mü?')],
 's2': [('U', 'Dinozor görmedim ama sobalı sınıflar gördüm. Kışın sabah erkenden gelip sobaları yakardım.'),
        ('U', 'Şimdi sınıflar kaloriferle ısınıyor. Ama sınıflar yine sıcacık, öğrenciler yine neşeli.'),
        ('E', 'Hasan Amca’nın anlattıklarına göre okulun eski ve yeni hâlinde değişen nedir?', Q),
        ('K', 'Isınma şekli. Önce sobayla ısınıyormuş, şimdi kaloriferle.')],
 's3': [('U', 'Eskiden bahçede tek bir çınar ağacı vardı. Teneffüste herkes onun gölgesinde oynardı.'),
        ('B', 'O çınar hâlâ bahçede! Ben de teneffüste onun altında oturuyorum.'),
        ('A', 'Demek ki çınar ağacı da otuz yıldır teneffüse çıkıyor.')],
 's4': [('U', 'Eskiden zil elle çalınırdı, ben çalardım. Şimdi zil kendi kendine çalıyor ama sesi hâlâ aynı.'),
        ('E', 'Hasan Amca’ya göre okulun eski ve yeni hâlinde değişmeyen, benzer olan nedir?', Q),
        ('L', 'Bahçedeki çınar ağacı ve zilin sesi. İkisi de hâlâ aynı.'),
        ('E', 'Bir anlatımın içinde benzerlikleri ve farkları bulduk. Buna karşılaştırma diyoruz.')],
 's5': [('U', 'Çocuklar, okul değişir ama okulun neşesi hiç değişmez.'),
        ('A', 'Hasan Amca, zili bir kere de ben çalabilir miyim? Elle, eskisi gibi.'),
        ('U', 'Olur Ali, ama sadece teneffüs için. Ders zilini sana bırakırsam hiç ders olmaz.'),
        ('K', 'Kayıt kapanıyor! Kuantum çınarın altında uyuyor. O da eski bir öğrenci sanki.')]})
OPT2['tur6-12'] = [['Sınıfların ısınma şekli', 'Öğrencilerin neşesi', 'Bahçedeki çınar ağacı'],
                   ['Bahçedeki çınar ve zilin sesi', 'Sobalı sınıflar', 'Zilin elle çalınması']]
LAUGH['tur6-12'] = {('s1', 2): 't6-kal-tez', ('s3', 2): 't6-gul-a', ('s5', 1): 't6-gul-d', ('s5', 2): 't6-kal-tez', ('s5', 3): 't6-gul-a'}

# ---------- 13 · Ses Avcıları Ligi · Yarışma · T.D.6.11 ----------
EP2['tur6-13'] = dict(code='T.D.6.11', no=13, title='Ses Avcıları Ligi', tarz='YARISMA', week='19 Ekim',
 places={'s1': 'studyo', 's2': 'studyo', 's3': 'studyo', 's4': 'studyo', 's5': 'studyo'}, scenes={
 's1': [('E', 'Yıldızlar Yarışıyor’da bugün Ses Avcıları Ligi var! Geçen yılki ses avcılarını hatırlıyor musunuz?'),
        ('E', 'Kural şu: Duyduğunuz sesleri doğru gruba koyacaksınız. Doğa sesleri bir yana, insan yapımı sesler bir yana.'),
        ('R', 'Hızımızla meşhuruz. Ses biter bitmez cevap bizden!')],
 's2': [('E', 'İlk üç ses geliyor: kuş cıvıltısı, okul zili ve yağmur sesi.'),
        ('R', 'Hepsi doğa sesi! Kuş doğada, zil okulda ama okul da doğada!'),
        ('E', 'Mert, çok hızlıydın ama dikkatli değildin. Birinci soru: Bu seslerden hangisi insan yapımı bir sestir?', Q),
        ('L', 'Okul zili. Zili insanlar yaptı. Kuş ve yağmur doğanın sesleri.')],
 's3': [('E', 'Şimdi bilgi sınıflandıracağız. Nibiru Hoca’dan dört bilgi geliyor.'),
        ('N', 'Rüzgâr ağaçları hışırdatır. Dalgalar kıyıya vurur. Tren raylarda gıcırdar. Matkap duvarı deler.'),
        ('E', 'İkinci soru: Bu dört sesi hangi ölçüte göre iki gruba ayırabiliriz?', Q),
        ('A', 'Sesin kaynağına göre. Rüzgâr ve dalga doğadan, tren ve matkap insan yapımı.')],
 's4': [('D', 'Biz bu sefer acele etmeyeceğiz. Önce dinleyip sonra gruplayacağız.'),
        ('E', 'Üçüncü soru: Kedi miyavlaması, köpek havlaması ve korna sesi duydunuz. Hangisi bu grubun dışında kalır?', Q),
        ('R', 'Korna. Kedi ve köpek hayvan sesi, korna ise bir araç sesi.'),
        ('E', 'Doğru! 6-B puan aldı. Bakın, dikkatli olunca hız da işe yarıyor.')],
 's5': [('E', 'Son soru! Sesleri ya da bilgileri sınıflandırmak dinleyiciye ne kazandırır?', Q),
        ('L', 'Benzer olanları bir araya getirip daha düzenli anlamayı.'),
        ('E', 'Ses Avcıları Ligi’nin kazananı 6-A! Tebrikler Elif ve Ali!'),
        ('R', 'Seneye hem hızlı hem dikkatli geleceğiz.'),
        ('A', 'Ben de evdeki sesleri gruplayacağım. Kuantum’un horlaması hangi gruba girer acaba?')]})
OPT2['tur6-13'] = [['Okul zili', 'Kuş cıvıltısı', 'Yağmur sesi'],
                   ['Sesin kaynağına göre', 'Sesin kaç saniye sürdüğüne göre', 'Sesin hangi gün duyulduğuna göre'],
                   ['Korna sesi', 'Kedi miyavlaması', 'Köpek havlaması'],
                   ['Benzerleri bir araya getirip düzenli anlamayı', 'Seslerin hepsini ezberlemeyi', 'Daha hızlı konuşmayı']]

# ---------- 14 · İki Konuk · Kaan Analiz · T.D.6.10 ----------
EP2['tur6-14'] = dict(code='T.D.6.10', no=14, title='İki Konuk', tarz='ANALIZ', week='14 Aralık',
 places={'s1': 'kaan_oda3d_kis', 's2': 'kaan_oda3d_kis', 's3': 'kaan_oda3d_kis', 's4': 'kaan_oda3d_kis', 's5': 'kaan_oda3d_kis'}, scenes={
 's1': [('K', 'Kayıttayız! Bugün iki yazarın aynı konudaki söyleşisini yan yana analiz edeceğiz. Geçen yılki iki anlatımı hatırlıyor musunuz?'),
        ('K', 'Konu: Çocuklar neden kitap okumalı? Önce Melis Ergin’i, sonra Tolga Sarp’ı dinleyeceğiz.'),
        ('E', 'Ben de ortak ve farklı noktaları yazmak için bir tablo çizdim.')],
 's2': [('Y', 'Kitap okumak hayal gücümüzü geliştirir. Ben çocukken masal kitaplarıyla başka dünyalara giderdim.'),
        ('X', 'Kitap okumak hayal gücünü büyütür. Bir de kelime hazinemizi zenginleştirir, yeni kelimeler öğreniriz.'),
        ('K', 'Bir saniye, durduralım. İki yazarın ortak düşüncesi nedir?', Q),
        ('E', 'Kitap okumanın hayal gücünü geliştirdiği. İkisi de bunu söyledi.')],
 's3': [('Y', 'Ben her akşam yatmadan önce okumayı öneririm. Sessiz bir saat en iyisidir.'),
        ('X', 'Bence saat önemli değil. Otobüste, parkta, nerede vakit bulursanız okuyun.'),
        ('K', 'İki yazar okuma zamanı konusunda nasıl düşünüyor?', Q),
        ('E', 'Farklı düşünüyorlar. Melis Ergin akşamı öneriyor, Tolga Sarp her zaman okunabilir diyor.')],
 's4': [('X', 'Ayrıca kelime hazinesi gelişen çocuk kendini daha iyi ifade eder.'),
        ('K', 'Tolga Sarp bir şey daha ekledi. Bu düşünce Melis Ergin’in konuşmasında var mıydı?'),
        ('K', 'Hangi düşünceyi yalnızca Tolga Sarp dile getirmiştir?', Q),
        ('E', 'Kelime hazinesinin gelişmesi. Melis Ergin bundan hiç söz etmedi.')],
 's5': [('K', 'İki konuşmayı karşılaştırınca ortak ve farklı noktaları gördük.'),
        ('E', 'Tablomuz hazır: Ortak nokta hayal gücü. Farklı noktalar okuma zamanı ve kelime hazinesi.'),
        ('K', 'Kuantum da bir kitabın üstünde uyuyor. Okumuyor ama kitapları seviyor. Kayıt kapanıyor!')]})
OPT2['tur6-14'] = [['Kitap okumak hayal gücünü geliştirir.', 'Sadece akşam okunmalıdır.', 'Masal kitapları sıkıcıdır.'],
                   ['Farklı düşünüyorlar.', 'Aynı düşünüyorlar.', 'İkisi de okuma zamanından hiç söz etmedi.'],
                   ['Kelime hazinesi gelişir.', 'Hayal gücü gelişir.', 'Masallar başka dünyalara götürür.']]

# ---------- 15 · Kaan Örnek Veriyor · Kaan Analiz · T.D.6.17 ----------
EP2['tur6-15'] = dict(code='T.D.6.17', no=15, title='Kaan Örnek Veriyor', tarz='ANALIZ', week='14 Aralık',
 places={'s1': 'kaan_oda3d_kis', 's2': 'kaan_oda3d_kis', 's3': 'kaan_oda3d_kis', 's4': 'kaan_oda3d_kis', 's5': 'kaan_oda3d_kis'},
 docs={'s2': 'ay_yuzey', 's3': 'ay_yuzey', 's4': 'ay_dunya'}, scenes={
 's1': [('K', 'Kayıttayız! Bugün bir uzay belgeselini inceleyeceğiz. Geçen yılki Ay’da zıplamak videosunu hatırlıyor musunuz?'),
        ('K', 'Belgeselde anlatıcı düşüncelerini nasıl açıklıyor? Tanımlama mı, örnek mi, karşılaştırma mı, sayı mı? Birlikte işaretleyeceğiz.'),
        ('B', 'Ben de uzay kaskımı getirdim. Kartondan ama olsun.')],
 's2': [('H', 'Uydu, bir gezegenin çevresinde dolanan gök cismidir. Ay, Dünya’nın tek doğal uydusudur.'),
        ('K', 'Bir saniye, durduralım. Anlatıcı burada uydunun ne olduğunu söyledi.'),
        ('K', 'Anlatıcı “Uydu, bir gezegenin çevresinde dolanan gök cismidir.” derken hangi yolu kullanmıştır?', Q),
        ('E', 'Tanımlama. Bir kavramın ne olduğunu açıklıyor.')],
 's3': [('H', 'Ay’da hava yoktur. Bu yüzden ses yayılmaz. Örneğin Ay’da yanınızdaki arkadaşınız bağırsa bile sesini duyamazsınız.'),
        ('B', 'Ay’da bağırmak bedava ama kimse duymuyor. Teneffüs için harika bir yer!'),
        ('K', 'Anlatıcı “Örneğin yanınızdaki arkadaşınız bağırsa bile…” derken hangi yolu kullanmıştır?', Q),
        ('E', 'Örnekleme. Düşünceyi somut bir örnekle açıklıyor.')],
 's4': [('H', 'Ay, Dünya’dan yaklaşık dört kat küçüktür. Dünya’ya uzaklığı yaklaşık üç yüz seksen dört bin kilometredir.'),
        ('K', 'Burada hem karşılaştırma hem sayı var. Dünya ile Ay karşılaştırılıyor, bir de uzaklık sayıyla veriliyor.'),
        ('K', 'Anlatıcı uzaklığı “üç yüz seksen dört bin kilometre” diye verirken hangi yolu kullanmıştır?', Q),
        ('E', 'Sayısal veri. Bilgiyi sayılarla destekliyor, böylece daha inandırıcı oluyor.')],
 's5': [('K', 'Bir belgesel düşüncelerini tanımlama, örnekleme, karşılaştırma ve sayısal veriyle geliştirir.'),
        ('B', 'Ben de bir örnek vereyim: Kuantum, Ay’dan dört kat daha tembel bir kedidir. Bu bir karşılaştırma!'),
        ('K', 'Sayısal veri de ekleyelim: Kuantum günde on altı saat uyuyor. Kayıt kapanıyor!')]})
OPT2['tur6-15'] = [['Tanımlama', 'Örnekleme', 'Sayısal veri'],
                   ['Örnekleme', 'Tanımlama', 'Karşılaştırma'],
                   ['Sayısal veri', 'Tanımlama', 'Örnekleme']]

# ---------- 16 · Neden Az İzlendi? · sitkom · T.D.6.20 ----------
EP2['tur6-16'] = dict(code='T.D.6.20', no=16, title='Neden Az İzlendi?', tarz='SITKOM', week='14 Aralık',
 places={'s1': 'kaan_oda3d_kis', 's2': 'kaan_oda3d_kis', 's3': 'sinif3d_kis', 's4': 'sinif3d_kis', 's5': 'kaan_oda3d_kis'}, scenes={
 's1': [('K', 'Kayıttayız! Yeni videom sadece on iki kez izlendi. On ikisini de ben izledim. Neden kimse izlemiyor?'),
        ('A', 'Hadi birlikte izleyelim. Belki ben on üçüncü olurum.'),
        ('K', 'Geçen yılki tanıtım videosu dersini hatırlıyorum. Ama bu video bambaşka bir sorun.')],
 's2': [('A', 'Kaan, müzik çok yüksek. Ne dediğini hiç duyamıyorum!'),
        ('K', 'Müzik güzel ama, değil mi? Konuşmam biraz arkada kalıyor sadece.'),
        ('A', 'Bir de kış kampını anlatıyorsun ama ekranda yaz tatili fotoğrafları var. Ben denize mi gidiyorum?')],
 's3': [('E', 'Bir videoda konuşma, müzik, görüntü ve yazı birlikte çalışmalı. Kaan’ın videosunda müzik konuşmayı bastırıyor.'),
        ('E', 'Kaan’ın videosundaki en büyük sorun hangisidir?', Q),
        ('L', 'Müzik konuşmayı bastırıyor. Bir de görüntüler anlatılan konuyla ilgili değil.')],
 's4': [('R', 'Selam Şimşek ailesi! Benim vlogumda müzik konuşurken kısılıyor, altyazı da var.'),
        ('K', 'Mert, itiraf ediyorum, senin vlogun benimkinden iyi. Ama sadece bu konuda.'),
        ('R', 'Altyazı sayesinde sesi kapalı izleyenler de anlıyor. Görüntüler de anlattığım şeyi gösteriyor.')],
 's5': [('E', 'Kaan videosunu düzeltmek için ne yapmalıdır?', Q),
        ('K', 'Müziği kısacağım, altyazı ekleyeceğim, konuyla ilgili görüntüler koyacağım.'),
        ('K', 'Yeni video yayında! Bakın, izlenme sayısı artıyor: on üç, on dört, yirmi!'),
        ('A', 'On üçüncü izleyici benim. Söz vermiştim.'),
        ('K', 'Kayıt kapanıyor! Kuantum altyazılı videoyu çok sevdi, ekrana pati attı.')]})
OPT2['tur6-16'] = [['Müzik konuşmayı bastırıyor', 'Video çok kısa', 'Kaan çok hızlı konuşuyor'],
                   ['Müziği kısıp altyazı ve konuyla ilgili görüntü eklemek', 'Müziği daha da açmak', 'Videoyu sessiz yayınlamak']]
LAUGH['tur6-16'] = {('s1', 0): 't6-kal-tez', ('s1', 1): 't6-gul-d', ('s2', 2): 't6-gul-a', ('s4', 1): 't6-gul-d', ('s5', 3): 't6-gul-a', ('s5', 4): 't6-gul-d'}

# ---------- 17 · Yarım Kalan Hikâye · Seçim · T.D.6.12 ----------
EP2['tur6-17'] = dict(code='T.D.6.12', no=17, title='Yarım Kalan Hikâye', tarz='SECIM', week='8 Şubat',
 places={'s1': 'studyo_masa', 's2a': 'studyo_masa', 's2b': 'studyo_masa', 's2c': 'studyo_masa', 's3': 'studyo_masa', 's4a': 'studyo_masa', 's4b': 'studyo_masa', 's4c': 'studyo_masa', 's5': 'studyo_masa'}, scenes={
 's1': [('E', 'Okul radyosunda radyo tiyatrosu saati! Bugünkü hikâye: Ağaç Diken Çocuk. Geçen yılki ağaç diken dedeyi hatırlıyor musunuz?'),
        ('H', 'Deniz adında bir çocuk her sabah okula giderken boş arsanın önünden geçerdi. Bir gün arsaya bir fidan dikti ve her gün suladı.'),
        ('H', 'Arkadaşları ona güldü. Bu arsa hep boş kalacak, dediler. Deniz cevap vermedi, sadece sulamaya devam etti.'),
        ('E', 'Deniz’in arkadaşları gülünce cevap vermeyip sulamaya devam etmesi onun hakkında neyi gösterir?', Q),
        ('K', 'Kararlı ve sabırlı olduğunu. Başkaları ne derse desin vazgeçmiyor.')],
 's2a': [('K', 'Bence Deniz sulamaya devam eder. Çünkü kararlı bir çocuk.'),
         ('E', 'Davranışlarından yola çıkarak güzel bir yorum yaptın. Hikâyenin bu kısmı sana göre böyle sürüyor.')],
 's2b': [('A', 'Bence Deniz kızar ve fidanı söker.'),
         ('E', 'Ali, Deniz hiç kızmadı, cevap bile vermedi. Davranışları onun sabırlı olduğunu gösteriyor. Yorumumuzu buna göre yapalım.')],
 's2c': [('B', 'Bence Deniz arkadaşlarıyla tartışır, kim haklı diye.'),
         ('E', 'Bulut, Deniz sessizce sulamaya devam etti. Tartışan biri gibi davranmıyor. Yorumumuzu davranışlarına dayandıralım.')],
 's3': [('H', 'Aylar geçti. Fidan büyüdü ve ilk çiçeklerini açtı. Bir sabah Deniz arsada iki fidan daha gördü.'),
        ('E', 'Tam da en heyecanlı yerinde elektrik kesildi! Hikâyenin sonunu biz yorumlayacağız.'),
        ('K', 'İki fidan daha... Onları kim dikti acaba?')],
 's4a': [('K', 'Ona gülen arkadaşları dikti! Deniz’in sabrını görünce onlar da ağaç dikmeye karar verdi.'),
         ('H', 'Arsada bir küçük koru oluştu. Deniz ve arkadaşları her sabah birlikte suladılar.')],
 's4b': [('A', 'Fidanlar kendi kendine çıktı, sihirli arsa!'),
         ('E', 'Hikâyede sihirden hiç söz edilmedi. Karakterlerin davranışlarından yola çıkalım. Kim değişmiş olabilir?')],
 's4c': [('B', 'Deniz geceleri gizlice gelip kendi dikti, unuttu!'),
         ('E', 'Deniz sabah iki fidanı görüp şaşırıyor. Kendi dikseydi şaşırmazdı. İpuçlarına bakalım.')],
 's5': [('E', 'Elektrik geldi! Gerçek sonu dinleyelim: İki fidanı, bir zamanlar ona gülen arkadaşları dikmişti.'),
        ('E', 'Arkadaşlarının sonunda fidan dikmesi bu hikâyenin hangi mesajını destekler?', Q),
        ('K', 'Sabırlı ve kararlı davranışlar başkalarına da örnek olur.'),
        ('A', 'Ben de okulun bahçesine bir fidan dikeceğim. Bana gülerseniz cevap vermeyeceğim, söyleyeyim.')]})
OPT2['tur6-17'] = [['Kararlı ve sabırlı olduğunu', 'Arkadaşlarına küstüğünü', 'Ağaçlardan hoşlanmadığını'],
                   ['Sabırlı davranışlar başkalarına örnek olur.', 'Arsalar hep boş kalmalıdır.', 'Arkadaşlara gülmek doğrudur.']]
DEC['tur6-17'] = {
 's1': ('d1', 'E', 'Deniz’in davranışlarına göre hikâye nasıl devam eder?',
        [('Deniz sabırla sulamaya devam eder', 's2a', 'RIGHT'), ('Deniz kızar ve fidanı söker', 's2b', 'MISCONCEPTION'), ('Deniz arkadaşlarıyla tartışır', 's2c', 'MISCONCEPTION')]),
 's3': ('d2', 'E', 'Arsadaki iki yeni fidanı kim dikmiş olabilir?',
        [('Deniz’e gülen arkadaşları', 's4a', 'RIGHT'), ('Fidanlar kendi kendine çıktı', 's4b', 'MISCONCEPTION'), ('Deniz gece dikip unuttu', 's4c', 'MISCONCEPTION')])}

# ---------- 18 · Su Kesintisi Haberi · sitkom · T.D.6.14 ----------
EP2['tur6-18'] = dict(code='T.D.6.14', no=18, title='Su Kesintisi Haberi', tarz='SITKOM', week='8 Şubat',
 places={'s1': 'studyo_masa', 's2': 'sinif3d_kis', 's3': 'studyo_masa', 's4': 'sinif3d_kis', 's5': 'sinif3d_kis'}, scenes={
 's1': [('E', 'Okul radyosundan haber bülteni! Yarın okulumuzda sabah dokuzdan öğlene kadar su kesintisi olacak.'),
        ('E', 'Kesintinin nedeni, okulun eski su borularının yenileriyle değiştirilmesi. Bu yüzden lavabolardan su akmayacak.'),
        ('A', 'Ne? Su kesilecek mi? Kim yaptı bunu? Lavabolar mı kesti suyu?')],
 's2': [('A', 'Arkadaşlar, büyük haber! Lavabolar bozulduğu için borular değişiyor!'),
        ('L', 'Ali, tam tersi. Borular değiştirileceği için lavabolardan su akmayacak.'),
        ('A', 'Lavabo, boru, su... Hepsi aynı aileden zaten. Hangisi önce geldi, fark eder mi?')],
 's3': [('E', 'Haberi yeniden dinleyelim. Bir olayın neden olduğunu ve sonucunu ayırmak çok önemli.'),
        ('E', 'Haberde su kesintisinin nedeni nedir?', Q),
        ('K', 'Eski su borularının yenileriyle değiştirilmesi. Neden bu.')],
 's4': [('E', 'Bir de sonuçlara bakalım. Lavabolardan su akmayacak. Bir de kantin o saatlerde çay yapamayacak.'),
        ('B', 'Kantin çay yapamazsa ben de yapamam. Benim gücüm çaydan gelir.'),
        ('A', 'Bulut, sen çay içmiyorsun ki. Sen sadece kantinin önünde duruyorsun.')],
 's5': [('E', 'Haberde su kesintisinin sonucu olarak hangisi söylenmiştir?', Q),
        ('L', 'Lavabolardan su akmayacak ve kantin çay yapamayacak.'),
        ('E', 'Neden, olaya yol açandır. Sonuç, olayın ardından gelendir. Haberleri böyle dinleyince yanlış aktarmayız.'),
        ('A', 'Anladım. Ben de yarın suyumu evden getireceğim. Neden: su kesintisi. Sonuç: çantam ağırlaşacak.'),
        ('K', 'Kayıt kapanıyor! Kuantum su kabını şimdiden doldurdu. O da haberi dinlemiş.')]})
OPT2['tur6-18'] = [['Eski su borularının yenileriyle değiştirilmesi', 'Lavaboların bozulması', 'Kantinin çay yapamaması'],
                   ['Lavabolardan su akmaması ve kantinin çay yapamaması', 'Eski boruların değiştirilmesi', 'Okulun tatil olması']]
LAUGH['tur6-18'] = {('s1', 2): 't6-kal-tez', ('s2', 2): 't6-gul-a', ('s4', 1): 't6-gul-d', ('s4', 2): 't6-kal-tez', ('s5', 3): 't6-gul-a', ('s5', 4): 't6-gul-d'}

# ---------- 19 · Radyo Tiyatrosu · sitkom · T.D.6.13 ----------
EP2['tur6-19'] = dict(code='T.D.6.13', no=19, title='Radyo Tiyatrosu', tarz='SITKOM', week='29 Mart',
 places={'s1': 'studyo_masa', 's2': 'studyo_masa', 's3': 'studyo_masa', 's4': 'studyo_masa', 's5': 'studyo_masa'},
 sfx0={'s2': [[1.0, 'sy-miyav', .6], [3.0, 'sy-kapi', .6]], 's4': [[1.0, 'page', .6]]}, scenes={
 's1': [('E', 'Bugün radyo tiyatrosu kaydediyoruz! Geçen yılki kütüphanede kayıp kitap hikâyesini hatırlıyor musunuz?'),
        ('K', 'Ben ses efektlerinden sorumluyum. Kapı, zil, kâğıt hışırtısı... Hepsi bende.'),
        ('A', 'Ben de oyuncuyum. Kahraman rolünü istiyorum, kötü adam olursam ağlarım.')],
 's2': [('E', 'Sahne bir. Sabah. Okul zili çalıyor. Kapı açılıyor ve Zeynep sınıfa giriyor.'),
        ('Z', 'Günaydın! Kimse yok mu? Herkes nereye gitti?'),
        ('A', 'Kaan, zil yerine yanlışlıkla kedi sesine bastın! Sabah sabah sınıfta kedi mi var?')],
 's3': [('E', 'Efektleri ve sözleri dinleyelim. Zil, kapı, Zeynep’in sesi... Hikâyenin unsurlarını buluyoruz.'),
        ('E', 'Bu sahnede hikâyenin yeri ve zamanı nedir?', Q),
        ('K', 'Yer okul, sınıf. Zaman sabah. Zil sesi ve günaydın sözü bunu gösteriyor.')],
 's4': [('Z', 'Masamda bir not var. Kütüphaneye gel, sürprizini bul, yazıyor.'),
        ('A', 'Ben şimdi giriyorum! Sürpriz benim! Doğum günün kutlu olsun Zeynep!'),
        ('Z', 'Ali, benim doğum günüm ağustosta. Ama yine de teşekkürler.')],
 's5': [('E', 'Bu radyo tiyatrosunda yaşanan olay nedir?', Q),
        ('L', 'Zeynep masasında bir not buluyor ve sürprizi bulmak için kütüphaneye çağrılıyor.'),
        ('E', 'Kişi, yer, zaman ve olay. Radyo tiyatrosunda bunları sözlerden ve efektlerden çıkardık.'),
        ('A', 'Bir dahaki sefere kötü adam olabilirim. Yeter ki doğum günlerini karıştırmayayım.'),
        ('K', 'Kayıt kapanıyor! Gerçek kedi sesi bu sefer Kuantum’dan geldi, efekt değil.')]})
OPT2['tur6-19'] = [['Okulda, sabah', 'Kütüphanede, akşam', 'Evde, gece'],
                   ['Zeynep bir not bulup kütüphaneye çağrılıyor.', 'Zeynep doğum gününü kutluyor.', 'Okulda yangın tatbikatı yapılıyor.']]
LAUGH['tur6-19'] = {('s1', 2): 't6-gul-a', ('s2', 2): 't6-kal-tez', ('s4', 1): 't6-gul-d', ('s4', 2): 't6-kal-tez', ('s5', 3): 't6-gul-a', ('s5', 4): 't6-gul-d'}

# ---------- 20 · Karışan Kurgu · Kaan Analiz · T.D.6.16 ----------
EP2['tur6-20'] = dict(code='T.D.6.16', no=20, title='Karışan Kurgu', tarz='ANALIZ', week='29 Mart',
 places={'s1': 'kaan_oda3d_bahar', 's2': 'kaan_oda3d_bahar', 's3': 'kaan_oda3d_bahar', 's4': 'kaan_oda3d_bahar', 's5': 'kaan_oda3d_bahar'}, scenes={
 's1': [('K', 'Kayıttayız! Felaket! Bahar şenliği vlogumun parçaları karıştı. Geçen yılki kayıp defter gibi, her şey birbirine girdi.'),
        ('K', 'Elimde üç parça var. Birlikte dinleyip doğru sıraya koyacağız.'),
        ('E', 'Ben de parçalara bir, iki, üç diye etiket hazırladım.')],
 's2': [('K', 'Birinci parça: Şenlik bitti, herkes yorgun ama mutlu. Gelecek yıl yine buradayız!'),
        ('K', 'İkinci parça: Merhaba arkadaşlar! Bugün okulumuzun bahar şenliğindeyiz. Sizi de gezdireceğim.'),
        ('K', 'Hangi parça vlogun giriş bölümüdür?', Q),
        ('E', 'İkinci parça. Merhaba diyor, nerede olduğunu ve ne yapacağını anlatıyor.')],
 's3': [('K', 'Üçüncü parça: Önce resim standına gittik, sonra halat çekme yarışını izledik. Ali halatı bıraktı, herkes yere düştü!'),
        ('A', 'Halatı bırakmadım, halat beni bıraktı. Kayıtlara öyle geçsin.'),
        ('K', 'Üçüncü parça vlogun hangi bölümüdür?', Q),
        ('E', 'Gelişme bölümü. Olaylar sırayla anlatılıyor, şenlikte neler yaşandığını öğreniyoruz.')],
 's4': [('K', 'Şimdi birinci parçaya bakalım: Şenlik bitti, herkes yorgun ama mutlu.'),
        ('K', 'Parçaların doğru sırası hangisidir?', Q),
        ('E', 'Önce giriş, sonra gelişme, en son sonuç. İkinci, üçüncü, birinci parça.')],
 's5': [('K', 'Vlogu yeniden kurguladım. Giriş merak uyandırıyor, gelişme olayları anlatıyor, sonuç toparlıyor.'),
        ('E', 'Bir metnin bölümlerini tanırsak karışık parçaları bile sıraya koyabiliriz.'),
        ('K', 'Kuantum da vlogun sonunda göründü. Halatın üstünde uyuyordu. Kayıt kapanıyor!')]})
OPT2['tur6-20'] = [['İkinci parça', 'Birinci parça', 'Üçüncü parça'],
                   ['Gelişme', 'Giriş', 'Sonuç'],
                   ['İkinci, üçüncü, birinci', 'Birinci, ikinci, üçüncü', 'Üçüncü, birinci, ikinci']]

# ---------- 21 · Rüzgâr Fısıldadı · sitkom · T.D.6.18 ----------
EP2['tur6-21'] = dict(code='T.D.6.18', no=21, title='Rüzgâr Fısıldadı', tarz='SITKOM', week='29 Mart',
 places={'s1': 'sinif3d_bahar', 's2': 'sinif3d_bahar', 's3': 'bahce3d_0', 's4': 'bahce3d_0', 's5': 'sinif3d_bahar'}, scenes={
 's1': [('O', 'Bugün şiir dinletisi yapıyoruz. Geçen yılki gösteriyi hatırlıyor musunuz? Bu yıl şiirleri biz okuyacağız.'),
        ('L', 'Benim şiirim bahar üzerine. Rüzgâr fısıldadı kulağıma, bahar geldi dedi.'),
        ('B', 'Rüzgâr fısıldadı mı? Rüzgârın ağzı mı var? Ben hiç rüzgârla konuşmadım.')],
 's2': [('B', 'Dün akşam pencereyi açtım, rüzgâra merhaba dedim. Hiç cevap vermedi.'),
        ('A', 'Belki rüzgâr seni tanımıyor Bulut. Önce kendini tanıtmalısın.'),
        ('L', 'Bulut, rüzgâr gerçekten konuşmuyor. Şiirde rüzgâra insan gibi davranıyoruz.')],
 's3': [('O', 'İnsana ait özellikleri, yani konuşmayı, gülmeyi, fısıldamayı başka varlıklara vermeye kişileştirme denir.'),
        ('O', '“Rüzgâr fısıldadı kulağıma” dizesinde hangi söz sanatı vardır?', Q),
        ('L', 'Kişileştirme. Fısıldamak insana ait bir özellik, şiirde rüzgâra verilmiş.')],
 's4': [('Z', 'Benim şiirim de bahçe üzerine. Papatyalar kar gibi beyaz açtı.'),
        ('B', 'Papatyalar kar mı oldu? Bahar geldi dediler, kış geri mi geldi?'),
        ('Z', 'Papatyalar kar olmadı Bulut. Beyazlıklarını kara benzettim.')],
 's5': [('O', '“Papatyalar kar gibi beyaz açtı” dizesinde hangi söz sanatı vardır?', Q),
        ('K', 'Benzetme. Papatyaların beyazlığı “gibi” sözüyle kara benzetilmiş.'),
        ('O', 'Kişileştirme ve benzetme şiire renk katar. Dinlerken bunları fark etmek şiiri daha iyi anlamamızı sağlar.'),
        ('B', 'Ben de bir şiir yazdım: Kuantum fısıldadı kulağıma, mama kabı boş dedi.'),
        ('K', 'Bu da kişileştirme! Kayıt kapanıyor, Kuantum gerçekten aç.')]})
OPT2['tur6-21'] = [['Kişileştirme', 'Benzetme', 'Abartma'],
                   ['Benzetme', 'Kişileştirme', 'Konuşturma']]
LAUGH['tur6-21'] = {('s1', 2): 't6-gul-a', ('s2', 0): 't6-gul-d', ('s2', 1): 't6-kal-tez', ('s4', 1): 't6-gul-a', ('s5', 3): 't6-gul-d', ('s5', 4): 't6-gul-a'}

# ---------- 22 · Fuar Jürisi · Yarışma · T.D.6.22 ----------
EP2['tur6-22'] = dict(code='T.D.6.22', no=22, title='Fuar Jürisi', tarz='YARISMA', week='3 Mayıs',
 places={'s1': 'fuar', 's2': 'fuar', 's3': 'fuar', 's4': 'fuar', 's5': 'fuar'}, scenes={
 's1': [('E', 'Yıldızlar Yarışıyor bu kez teknoloji fuarında! Geçen yıl nasıl dinlediğimizi konuşmuştuk. Bu yıl jüriyiz!'),
        ('E', 'Üç sunum dinleyeceğiz. Ölçütlerimiz: anlaşılırlık, süreye uyma ve kanıt kullanma.'),
        ('R', 'Jürilik bana çok yakışır. Ben her şeye on veririm, çok cömerdim.')],
 's2': [('T', 'Benim projem güneşle çalışan lamba. Gündüz güneşten enerji depolar, gece ışık verir. Denemede altı saat yandı.'),
        ('E', 'Mete iki dakikalık sürede bitirdi, açık anlattı ve deneme sonucunu söyledi.'),
        ('E', 'Birinci soru: Mete’nin sunumu “kanıt kullanma” ölçütünü karşılıyor mu?', Q),
        ('L', 'Evet. Lambanın denemede altı saat yandığını söyleyerek düşüncesini destekledi.')],
 's3': [('C', 'Benim projem akıllı saksı. Çok güzel, çok harika, herkes bayılacak, inanılmaz bir şey...'),
        ('E', 'Can, süren doldu. Ama saksının ne yaptığını hâlâ söylemedin.'),
        ('E', 'İkinci soru: Can’ın sunumu hangi ölçütü karşılamıyor?', Q),
        ('D', 'Anlaşılırlık ve süreye uyma. Projesinin ne işe yaradığını anlatmadan süreyi bitirdi.')],
 's4': [('Z', 'Benim projem yağmur suyu toplayan çatı. Çatıdan inen su bir depoda birikir ve bahçeyi sular.'),
        ('R', 'Güzel ama kanıt yok gibi. Kaç litre su toplandığını söylemedi.'),
        ('E', 'Üçüncü soru: Zeynep sunumunu güçlendirmek için ne eklemelidir?', Q),
        ('Z', 'Bir haftada kaç litre su toplandığını ölçüp söylemeliyim. Haklısın Mert.')],
 's5': [('E', 'Son soru! Bir sunumu değerlendirirken jüri neye dayanmalıdır?', Q),
        ('D', 'Önceden belirlenmiş ölçütlere. Sunumu kim yaptığına göre değil.'),
        ('E', 'Ve jürilik yarışmasının kazananı ölçütlere en iyi bağlı kalan 6-B! Tebrikler Mert ve Defne!'),
        ('R', 'Gördünüz mü? Herkese on vermedim, ölçütlere baktım.'),
        ('C', 'Gelecek yıl saksımın ne yaptığını en başta söyleyeceğim. Söz!')]})
OPT2['tur6-22'] = [['Evet, deneme sonucunu söyledi.', 'Hayır, hiç bilgi vermedi.', 'Hayır, süreyi aştı.'],
                   ['Anlaşılırlık ve süreye uyma', 'Kanıt kullanma', 'Hiçbiri, sunum çok iyiydi'],
                   ['Ölçüm sonucu, yani kaç litre su toplandığı', 'Daha süslü kelimeler', 'Daha yüksek bir ses tonu'],
                   ['Önceden belirlenmiş ölçütlere', 'Sunumu yapanın arkadaşı olup olmadığına', 'Sunumun ne kadar uzun sürdüğüne']]

# ---------- 23 · Mucize Kalem Reklamı · sitkom · T.D.6.23 ----------
EP2['tur6-23'] = dict(code='T.D.6.23', no=23, title='Mucize Kalem Reklamı', tarz='SITKOM', week='3 Mayıs',
 places={'s1': 'sinif3d_yaz', 's2': 'sinif3d_yaz', 's3': 'studyo_masa', 's4': 'sinif3d_yaz', 's5': 'sinif3d_yaz'}, scenes={
 's1': [('S', 'Süper Kalem! Bu kalemle yazan herkes sınavlardan yüz alır! Hem de hiç çalışmadan! Hemen kantinden alın!'),
        ('A', 'Hiç çalışmadan yüz mü? Bu kalem benim hayatımı değiştirecek!'),
        ('K', 'Ali, bir saniye. Geçen yılki kantin reklamını hatırlıyor musun?')],
 's2': [('A', 'Aldım! Süper Kalem elimde. Şimdi matematik sınavına hazırım, hiç çalışmadım.'),
        ('B', 'Ali, kalemin üstünde yazmayı unutma diye bir not var.'),
        ('A', 'Ne demek yazmayı unutma? Kalem kendisi yazmayacak mı?')],
 's3': [('E', 'Reklamı birlikte dinleyelim. Bu kalemle yazan herkes yüz alır, hem de hiç çalışmadan, diyor.'),
        ('E', 'Bu reklamdaki iddia için hangisi söylenebilir?', Q),
        ('K', 'Kanıtsız ve abartılı bir iddia. Bir kalemin sınav notunu belirlemesi mümkün değil.')],
 's4': [('A', 'Sınav bitti. Kalem çok güzel yazdı ama cevapları ben bilmediğim için kâğıt boş kaldı.'),
        ('L', 'Ali, reklam sadece satmak için abartıyor. Bir reklamı dinlerken kanıt var mı diye sormalıyız.'),
        ('A', 'Kalemin suçu yok. Ben kaleme fazla güvendim.')],
 's5': [('E', 'Bir reklamı eleştirerek dinlerken kendimize hangi soruyu sormalıyız?', Q),
        ('L', 'Bu iddianın kanıtı var mı? Gerçekten mümkün mü?'),
        ('E', 'Eleştirel dinlemek, her duyduğumuza hemen inanmamak demek. Önce düşün, sonra karar ver.'),
        ('A', 'Bundan sonra kalemle değil, çalışarak yüz alacağım. Ama kalemi atmıyorum, güzel yazıyor.'),
        ('K', 'Kayıt kapanıyor! Kuantum da Süper Mama reklamına inanmadı. Akıllı kedi.')]})
OPT2['tur6-23'] = [['Kanıtsız ve abartılı bir iddiadır.', 'Bilimsel olarak kanıtlanmıştır.', 'Bütün öğrenciler için doğrudur.'],
                   ['Bu iddianın kanıtı var mı?', 'Reklamın müziği güzel mi?', 'Ürünün rengi ne?']]
LAUGH['tur6-23'] = {('s1', 1): 't6-gul-a', ('s2', 2): 't6-kal-tez', ('s4', 0): 't6-kal-tez', ('s4', 2): 't6-gul-d', ('s5', 3): 't6-gul-a', ('s5', 4): 't6-gul-d'}

# ---------- 24 · Gürültülü Kütüphane · Seçim · T.D.6.24 ----------
EP2['tur6-24'] = dict(code='T.D.6.24', no=24, title='Gürültülü Kütüphane', tarz='SECIM', week='3 Mayıs',
 places={'s1': 'studyo_masa', 's2a': 'kutuphane3d_yaz', 's2b': 'kutuphane3d_yaz', 's2c': 'kutuphane3d_yaz', 's3': 'kutuphane3d_yaz', 's4a': 'kutuphane3d_yaz', 's4b': 'kutuphane3d_yaz', 's4c': 'kutuphane3d_yaz', 's5': 'studyo_masa'}, scenes={
 's1': [('E', 'Okul radyosuna bir şikâyet mesajı geldi. Dinleyelim.'),
        ('C', 'Merhaba, ben Can. Teneffüste kütüphanede ders çalışmak istiyorum ama çok gürültü var. Koridordan gelen sesler içeri doluyor, bazı arkadaşlar da yüksek sesle konuşuyor.'),
        ('E', 'Can’ın mesajında dile getirilen asıl sorun nedir?', Q),
        ('K', 'Kütüphanede ders çalışılamayacak kadar gürültü olması.'),
        ('E', 'Sorunun iki nedeni var: koridordan gelen sesler ve yüksek sesle konuşanlar. Önce birinciye çözüm bulalım.')],
 's2a': [('K', 'Kütüphanenin kapısını kapalı tutalım ve kapıya “Lütfen kapıyı kapatın” yazısı asalım.'),
         ('E', 'Güzel çözüm! Sorunun nedenine yönelik ve uygulanabilir. Koridor sesi artık içeri girmiyor.')],
 's2b': [('A', 'Kütüphaneyi tamamen kapatalım, kimse girmesin. Gürültü de olmaz!'),
         ('E', 'Ali, gürültü biter ama Can da çalışamaz. Çözüm, sorunu çözerken yeni bir sorun yaratmamalı.')],
 's2c': [('B', 'Koridordakilere bağırıp sussunlar diyelim, hem de çok yüksek sesle!'),
         ('E', 'Bulut, bağırmak daha çok gürültü yapar, üstelik kimseye saygılı değil. Başka bir yol düşünelim.')],
 's3': [('E', 'Kapı kapalı, koridor sesi kesildi. Ama içeride hâlâ yüksek sesle konuşanlar var.'),
        ('C', 'Arkadaşlarım konuşmak istiyor, ben de çalışmak istiyorum. İkimiz de haklıyız aslında.'),
        ('E', 'İkinci soruna çözüm seçme zamanı.')],
 's4a': [('L', 'Kütüphanenin bir köşesini sessiz çalışma alanı yapalım. Konuşmak isteyenler diğer köşede fısıldaşsın.'),
         ('E', 'Harika! Herkesin ihtiyacını gözeten bir çözüm. Can rahatça çalışıyor, arkadaşları da sohbet edebiliyor.')],
 's4b': [('A', 'Konuşanları kütüphaneden atalım!'),
         ('E', 'Ali, onlar da kütüphaneyi kullanmak istiyor. Herkesin ihtiyacını gözeten bir çözüm bulalım.')],
 's4c': [('B', 'Can kulaklarını tıkasın, sorun çözülsün.'),
         ('E', 'Sorunun yükünü sadece Can’a bırakmak adil değil. Hepimizin katıldığı bir çözüm arayalım.')],
 's5': [('C', 'Teşekkürler 6-A! Artık kütüphanede rahatça çalışabiliyorum.'),
        ('E', 'Bir sorunu dinledik, nedenlerini bulduk ve uygulanabilir çözümler seçtik.'),
        ('E', 'İyi bir çözüm önerisinde hangisi bulunmalıdır?', Q),
        ('K', 'Sorunun nedenine yönelik, uygulanabilir ve herkese saygılı olmalı.'),
        ('A', 'Ben de sessiz köşenin bekçisi olacağım. Ama bekçi olarak sessizce bekleyeceğim, söz.')]})
OPT2['tur6-24'] = [['Kütüphanede çalışılamayacak kadar gürültü olması', 'Kütüphanede kitap olmaması', 'Teneffüsün kısa olması'],
                   ['Nedene yönelik, uygulanabilir ve herkese saygılı olmak', 'En hızlı ve en sert olmak', 'Sadece bir kişinin işine yaramak']]
DEC['tur6-24'] = {
 's1': ('d1', 'E', 'Koridordan gelen gürültü için hangi çözüm en uygun?',
        [('Kapıyı kapalı tutup bir uyarı yazısı asmak', 's2a', 'RIGHT'), ('Kütüphaneyi tamamen kapatmak', 's2b', 'MISCONCEPTION'), ('Koridordakilere bağırıp susturmak', 's2c', 'MISCONCEPTION')]),
 's3': ('d2', 'E', 'İçerideki yüksek sesle konuşma için hangi çözüm en uygun?',
        [('Sessiz çalışma köşesi ve fısıltı köşesi ayırmak', 's4a', 'RIGHT'), ('Konuşanları kütüphaneden çıkarmak', 's4b', 'MISCONCEPTION'), ('Can’ın kulaklarını tıkaması', 's4c', 'MISCONCEPTION')])}
