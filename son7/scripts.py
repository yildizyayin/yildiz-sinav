# Son 7 bölümün seslendirme metinleri ve soru planı (sahip, 24.12.2026: "bu 7 videoyu planla ve hazırla hepsini birden yap")
import json
V = {"O": ["Leyla Öğretmen", "Vindemiatrix"], "T": ["Mete", "Iapetus"], "A": ["Ali", "Algieba"], "B": ["Bulut", "Fenrir"], "M": ["Kenan", "Achird"], "D": ["Defne", "Despina"],
     "L": ["Elif", "Sulafat"], "Y": ["Can", "Umbriel"], "Z": ["Zeynep", "Kore"], "N": ["Nibiru Hoca", "Charon"], "K": ["Kaan", "Puck"], "E": ["Ela", "Leda"], "X": ["Mert", "Sadachbia"], "R": ["Köşegen", "Alnilam"]}
Q = 'Q'  # marks a question line: a pause for the student follows it
EP = {
'mat541': ('Okul Bahçesi Çiti', {
 's1': [('O', 'Günaydın 5-A! Okul bahçesine bir sebze bahçesi yapıyoruz. Etrafına çit çekeceğiz.'),
        ('A', 'Depoda yirmi dört metre çit var. Ben hemen kocaman bir bahçe yaparım!'),
        ('O', 'Bahçe dikdörtgen olacak ve kenarları tam metre olacak. Çitin tamamını kullanacağız.'),
        ('Z', 'Yirmi dört metre, bahçenin çevre uzunluğu demek. Dört kenarın toplamı.')],
 's2': [('N', 'Dikdörtgende karşılıklı kenarlar eşittir. Bir uzun, bir kısa kenar çevrenin yarısını yapar.'),
        ('N', 'Çevre yirmi dört metre ise bir kısa ve bir uzun kenarın toplamı kaç metredir?', Q),
        ('D', 'On iki metre! Yirmi dördün yarısı.'),
        ('A', 'O zaman kısa kenarı dört metre yapalım. Uzun kenar kaç metre olur?', Q),
        ('L', 'On iki eksi dört, sekiz metre. Dört artı sekiz artı dört artı sekiz, yirmi dört!')],
 's3': [('Y', 'Başka hangi bahçeleri yapabiliriz? Tabloya yazalım: bir ve on bir, iki ve on, üç ve dokuz...'),
        ('T', 'Dört ve sekiz, beş ve yedi, altı ve altı. Altıya altı bir kare!'),
        ('N', 'Kare de bir dikdörtgendir. Kenarları doğal sayı olan kaç farklı bahçe bulduk?', Q),
        ('B', 'Altı tane! Bir ve on birden altı ve altıya kadar.')],
 's4': [('O', 'Son bir şart var: uzun kenar, kısa kenarın iki katı olsun. Çünkü domates sıraları uzun.'),
        ('O', 'Uzun kenar kısa kenarın iki katı ve çevre yirmi dört metre. Kısa kenar kaç metre olmalı?', Q),
        ('M', 'Dört metre! Uzun kenar sekiz. Dört, sekizin yarısı ve toplamları on iki.'),
        ('A', 'Kocaman bahçe hayalim bitti ama en doğru bahçeyi bulduk. Çit tam yetti!'),
        ('K', 'Gelecek bölümde: Mozaik Duvarı! ANUNEX Sınıfı devam ediyor!')]}),
'mat542': ('Mozaik Duvarı', {
 's1': [('O', 'Okulun girişindeki duvarı renkli kare fayanslarla süsleyeceğiz. Her fayans bir birim kare.'),
        ('D', 'Ben fayansları tek tek sayarım! Bir, iki, üç, dört...'),
        ('M', 'Defne, beş yüz tane olsa sabaha kadar sayarsın. Daha kısa bir yol olmalı.')],
 's2': [('N', 'Fayansları sıra sıra dizelim. Bir sırada altı fayans var ve dört sıra yaptık.'),
        ('N', 'Dört sırada altışar birim kare var. Bu dikdörtgen kaç birim kareden oluşur?', Q),
        ('Z', 'Yirmi dört! Dört kere altı, yirmi dört birim kare.'),
        ('N', 'İşte alan budur: dikdörtgenin içini dolduran birim karelerin sayısı. Satır sayısı çarpı sütun sayısı.')],
 's3': [('T', 'Benim panom beş sıra, her sırada yedi fayans. Alanı kaç birim kare?', Q),
        ('L', 'Beş kere yedi, otuz beş birim kare.'),
        ('Y', 'Benim panom üçe sekiz, Ali\'ninki dörde altı. Hangisi daha büyük?'),
        ('A', 'Üçe sekiz ile dörde altı dikdörtgeninin alanları için hangisi doğru?', Q),
        ('B', 'İkisi de yirmi dört birim kare! Şekilleri farklı ama alanları eşit.')],
 's4': [('O', 'Duvarın son parçası iki metreye üç metre. Her bir metrekareye bir büyük kare fayans gelecek.'),
        ('O', 'İki metreye üç metrelik duvara kaç tane bir metrekarelik fayans gerekir?', Q),
        ('D', 'Altı tane! Artık saymıyorum, çarpıyorum!'),
        ('K', 'Gelecek bölümde: Kitap Fuarı Standı! ANUNEX Sınıfı devam ediyor!')]}),
'mat543': ('Kitap Fuarı Standı', {
 's1': [('E', 'Okulun kitap fuarı başlıyor! 5-A\'nın standı otuz altı metrekare olacak.'),
        ('O', 'Standın etrafını şeritle çevireceğiz. Şerit pahalı, o yüzden en az şeridi kullanalım.'),
        ('A', 'Alan aynıysa şerit de aynıdır. Fark etmez!'),
        ('N', 'Emin misin Ali? Birim karelerle deneyelim.')],
 's2': [('Z', 'Bire otuz altı: upuzun bir koridor. Çevresi yetmiş dört metre!'),
        ('D', 'Şimdi ikiye on sekiz deneyelim. Bu dikdörtgenin çevresi kaç metre?', Q),
        ('M', 'İki artı on sekiz, yirmi. İki katı, kırk metre. Üçe on ikinin çevresi de otuz metre.'),
        ('L', 'Dörde dokuz: yirmi altı metre. Altıya altı: yirmi dört metre.'),
        ('N', 'Alanı otuz altı metrekare olan bu dikdörtgenlerden hangisinin çevresi en kısadır?', Q),
        ('A', 'Altıya altı, yani kare olan! Yanılmışım: alan aynı olsa da çevre değişebiliyor.')],
 's3': [('T', 'Şimdi tersini deneyelim. Elimizde yirmi metre şerit var.'),
        ('T', 'Çevresi yirmi metre olan dikdörtgenlerden kısa kenarı iki metre olanın alanı kaç metrekaredir?', Q),
        ('Y', 'Uzun kenar sekiz metre. İki kere sekiz, on altı metrekare.'),
        ('B', 'Beşe beş yaparsak alan yirmi beş metrekare olur. En büyüğü bu!'),
        ('N', 'Çevresi yirmi metre olan dikdörtgenlerden alanı en büyük olan hangisidir?', Q),
        ('M', 'Beşe beş olan kare. Çevre aynı olsa da alan değişebiliyor.')],
 's4': [('O', 'Standımız altıya altı oldu. Yirmi dört metre şerit yetti, kitaplar da sığdı.'),
        ('K', 'Gelecek bölümde: Yeni Antrenman Sahası! Şampiyonluk Yolu devam ediyor!')]}),
'mat544': ('Yeni Antrenman Sahası', {
 's1': [('K', 'Merhaba Kartal ailesi! Kaan TV bugün okulun yeni antrenman sahasında!'),
        ('E', 'Saha dikdörtgen: uzun kenarı kırk metre, kısa kenarı yirmi metre.'),
        ('X', 'Ne kadar küçük! Bizim sahamız daha büyük olacak.')],
 's2': [('H', 'Isınma: sahanın çevresinde koşacağız.'),
        ('N', 'Uzun kenar kırk, kısa kenar yirmi metre. Sahanın çevresi kaç metredir?', Q),
        ('B', 'Kırk artı yirmi artı kırk artı yirmi, yüz yirmi metre!'),
        ('M', 'Antrenör üç tur dedi. Üç tur koşunca kaç metre koşmuş oluruz?', Q),
        ('D', 'Üç kere yüz yirmi, üç yüz altmış metre.')],
 's3': [('E', 'Sahaya yeni çim serilecek. Önce sahanın alanını bulmamız gerekiyor.'),
        ('N', 'Kırk metreye yirmi metrelik sahanın alanı kaç metrekaredir?', Q),
        ('L', 'Kırk kere yirmi, sekiz yüz metrekare.'),
        ('E', 'Bir rulo çim dört metrekareyi kaplıyor.'),
        ('N', 'Sekiz yüz metrekarelik sahaya dört metrekarelik çim rulosundan kaç tane gerekir?', Q),
        ('Y', 'Sekiz yüz bölü dört, iki yüz rulo!')],
 's4': [('X', 'Tamam, tamam. Sahanız güzel olmuş. Ama rövanşta yine görüşeceğiz!'),
        ('B', 'Gel Mert, birlikte çim serelim. Sonra da bir maç yaparız.'),
        ('K', 'Gelecek bölümde: Mert\'in Vlogu! Şampiyonluk Yolu devam ediyor!')]}),
'mat552': ('Mert\'in Vlogu', {
 's1': [('X', 'Selam Şimşek ailesi! Mert\'in vlogu yayında! Bugün derbinin gerçek hikâyesini anlatacağım.'),
        ('X', 'Biz on beş şut attık, Kartallar on iki. Demek ki biz daha iyi oynadık!'),
        ('K', 'Mert yine veriyi kendine göre yorumluyor. Hadi birlikte inceleyelim.')],
 's2': [('N', 'Şut sayısı tek başına yeterli mi? İsabetli şutlara da bakalım: Şimşekler üç, Kartallar altı.'),
        ('N', 'Hangi yorum verilerin tamamına dayanıyor?', Q),
        ('Z', 'Şimşekler daha çok şut attı ama Kartallar daha çok isabetli şut attı. Tek veriyle karar verilmez.'),
        ('X', 'Peki ya anketim? Okulun en iyi takımı kim diye sordum. On kişiden dokuzu Şimşekler dedi!')],
 's3': [('D', 'Mert, anketi kimlere yaptın?'),
        ('X', 'Şey... Şimşekler tribünündeki arkadaşlarıma.'),
        ('N', 'Anket sadece Şimşekler taraftarlarına yapıldı. Bu sonuç bütün okulun görüşünü gösterir mi?', Q),
        ('L', 'Göstermez! Herkese sormak gerekir. Kartallar taraftarlarına da, kararsızlara da.')],
 's4': [('T', 'Sınıfta herkese sorduk: Kartallar on altı, Şimşekler dokuz, kararsız beş kişi.'),
        ('N', 'Kartallar ile Şimşekler arasında kaç oy fark var?', Q),
        ('Y', 'On altı eksi dokuz, yedi oy.'),
        ('N', 'Peki bu ankete kaç kişi katıldı?', Q),
        ('A', 'On altı artı dokuz artı beş, otuz kişi.'),
        ('X', 'Tamam, kabul. Verinin tamamına bakmak gerekiyormuş. Ama rövanşta göreceksiniz!'),
        ('K', 'Gelecek bölümde: Bilim Şenliği! ANUNEX Sınıfı devam ediyor!')]}),
'mat561': ('Bilim Şenliği', {
 's1': [('O', 'Okulun bilim şenliği başladı! 5-A bu yıl olasılık deneyleri hazırladı.'),
        ('Y', 'Ben her deneyin sonucunu önceden bilirim!'),
        ('N', 'Bazı sonuçları bilebiliriz, bazılarını bilemeyiz. Olasılık sıfır ile bir arasında bir sayıdır.')],
 's2': [('N', 'Sıfır imkânsız demek, bir kesin demek. Arada az olası, eşit olası ve çok olası olaylar var.'),
        ('Z', 'Bu kavanozda sadece kırmızı bilyeler var. Can, bakmadan bir mavi bilye çıkar bakalım!'),
        ('N', 'İçinde sadece kırmızı bilye olan kavanozdan mavi bilye çıkma olasılığı kaçtır?', Q),
        ('Y', 'Sıfır! Kavanozda hiç mavi yok. Bu imkânsız bir olay.')],
 's3': [('D', 'Şimdi aynı kavanozdan bakmadan bir bilye çıkaralım. Kırmızı mı çıkar?'),
        ('N', 'Aynı kavanozdan kırmızı bilye çıkma olasılığı kaçtır?', Q),
        ('L', 'Bir! Kavanozdaki her bilye kırmızı. Bu kesin bir olay.'),
        ('T', 'Madenî parayı havaya atıyorum. Yazı mı gelir, tura mı?'),
        ('N', 'Madenî parayla yazı gelme olasılığı olasılık doğrusunda nerededir?', Q),
        ('A', 'Tam ortada, yarıda. Yazı ve tura eşit olası.')],
 's4': [('O', 'Son soru deneyden değil, doğadan: yarın sabah güneşin doğması.'),
        ('N', 'Yarın sabah güneşin doğması nasıl bir olaydır?', Q),
        ('Y', 'Kesin! Olasılığı bir. Tahmin değil, matematik!'),
        ('K', 'Gelecek bölümde: Yıl Sonu Pikniği! ANUNEX Sınıfı devam ediyor!')]}),
'mat562': ('Yıl Sonu Pikniği', {
 's1': [('O', 'Okulun son haftası! 5-A bugün bahçede yıl sonu pikniği yapıyor.'),
        ('D', 'Sepette yedi elma suyu ve üç ayran var. Ben ayran istiyorum!'),
        ('M', 'Bakmadan bir kutu alırsan hangisinin gelmesi daha olası, biliyor musun Defne?')],
 's2': [('N', 'Sepette hangisinden daha çok varsa onun gelmesi daha olasıdır.'),
        ('N', 'Yedi elma suyu ve üç ayran olan sepetten bakmadan alınca hangisinin gelmesi daha olasıdır?', Q),
        ('Z', 'Elma suyu! Yedi, üçten fazla.'),
        ('N', 'O sepetten bakmadan ayran almak az olası mı, çok olası mı?', Q),
        ('D', 'Az olası. Ama imkânsız değil, çünkü sepette üç ayran var.')],
 's3': [('T', 'Hava durumu bugün bütün gün güneşli diyor. Gökyüzünde tek bir bulut bile yok.'),
        ('N', 'Bugün pikniğimizde yağmur yağması az olası mı, çok olası mı?', Q),
        ('L', 'Az olası! Hava güneşli ve gökyüzü açık.'),
        ('D', 'Sepete biraz daha ayran koysak? Ayranın gelmesi daha olası olur mu?')],
 's4': [('O', 'Sepette yedi elma suyu ve üç ayran var. Hangi değişiklik ayranın gelmesini elma suyundan daha olası yapar?', Q),
        ('A', 'Sepete beş ayran daha eklersek ayran sekiz olur. Sekiz, yediden fazla!'),
        ('D', 'Ve işte ayranım! İyi tatiller 5-A!'),
        ('O', 'İyi tatiller çocuklar! Eylülde yeniden birlikte keşfedeceğiz.')]}),
}
V['H'] = ['Antrenör', 'Orus']
plan = {}
for key, (title, scenes) in EP.items():
    spec = {"story": key, "voices": {}, "scenes": {}, "clips": {}}; cues = []
    for sid, lines in scenes.items():
        t = 12.8 if sid == 's1' else .5; segs = []
        for ln in lines:
            w, txt = ln[0], ln[1]; isq = len(ln) > 2
            spec['voices'][w] = {"name": V[w][0], "voice": V[w][1], "style": ""}
            d = max(2.2, len(txt) / 13.5); segs.append({"at": [round(t, 1), round(t + d, 1)], "lines": [[w, txt]]}); t += d
            if isq: cues.append([sid, round(t + .9, 1), txt]); t += 1.8
            t += .6
        spec['scenes'][sid] = segs
    suffix = 'c' if key in ('mat561', 'mat562') else 'b'
    if key == 'mat552': json.dump({**spec, 'scenes': {'s4': spec['scenes']['s4']}}, open('/home/claude/seri/son7/mat552c-voice.json', 'w'), ensure_ascii=False, indent=2)
    json.dump(spec, open(f'/home/claude/seri/son7/{key}{suffix}-voice.json', 'w'), ensure_ascii=False, indent=2)
    plan[key] = {"title": title, "cues": cues, "d": {sid: round(s[-1]['at'][1] + 1.0, 1) for sid, s in spec['scenes'].items()}, "segs": {sid: [s['at'] for s in v] for sid, v in spec['scenes'].items()}}
json.dump(plan, open('/home/claude/seri/son7/plan.json', 'w'), ensure_ascii=False, indent=1)
for k, p in plan.items(): print(k, p['title'], len(p['cues']), 'soru', p['d'])
