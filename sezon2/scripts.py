# 5-A'da Bir Gün — 2. sezon, 1. paket (T.D.5.2, 3, 4, 5, 8, 9, 10). Sitkomlar 2 soruda kalır (sahip kararı).
import json
V = {"O": ["Leyla Öğretmen", "Vindemiatrix"], "T": ["Mete", "Iapetus"], "A": ["Ali", "Algieba"], "B": ["Bulut", "Fenrir"], "M": ["Kenan", "Achird"], "D": ["Defne", "Despina"],
     "L": ["Elif", "Sulafat"], "Y": ["Can", "Umbriel"], "Z": ["Zeynep", "Kore"], "K": ["Kaan", "Puck"], "G": ["Rehber", "Schedar"], "R": ["Dede", "Rasalgethi"]}
Q = 'Q'
EP = {
'tur-sitkom7': ('T.D.5.2', 'Not Tutma Yarışı', {
 's1': [('O', 'Bugün müze rehberinin kaydını dinleyeceğiz. Sonra kim en çok bilgiyi hatırlayacak, göreceğiz.'),
        ('A', 'Hiç not tutmama gerek yok. Benim hafızam süper bilgisayar gibi!'),
        ('L', 'Ben yine de defterimi açıyorum. Sadece önemli kelimeleri yazacağım.')],
 's2': [('G', 'Kapadokya peri bacaları milyonlarca yıl önce yanardağ külünden oluştu. Rüzgâr ve yağmur onları aşındırarak bugünkü şeklini verdi.'),
        ('T', 'Ben dinlerken küçük bir zihin haritası çiziyorum. Ortada peri bacaları, kollarda kül, rüzgâr, yağmur.'),
        ('O', 'Kayıt bitti. Peri bacaları neyden oluşmuş, Ali?'),
        ('A', 'Şey... Bacadan mı? Bilgisayarım donmuş galiba.'),
        ('L', 'Notuma bakıyorum: yanardağ külü, rüzgâr ve yağmurla aşınma.', Q)],
 's3': [('O', 'Uzun bir konuşmayı dinlerken her kelimeyi yazmayız. Anahtar kelimeleri not alırız, zihin haritası çizeriz, anlamadığımızı sonra sorarız.', Q),
        ('A', 'Tamam, bir dahaki sefere ben de not tutacağım. Ama defterime bilgisayar resmi çizerek!'),
        ('O', 'Anlaştık Ali. Görüşmek üzere çocuklar!')]}),
'tur-sitkom8': ('T.D.5.3', 'Başlıktan Tahmin', {
 's1': [('K', 'Okul radyosunda bugün yeni bir radyo tiyatrosu var. Adı: Kuantum ve Kayıp Anahtar.'),
        ('O', 'Dinlemeden önce bir tahmin oyunu oynayalım. Başlığa ve açılış müziğine bakarak hikâyenin ne anlatacağını tahmin edin.')],
 's2': [('D', 'Kuantum bizim kedimiz. Bence kayıp bir anahtarı arayacak.'),
        ('Y', 'Müzik çok gizemli. Bence bir dedektif hikâyesi olacak!'),
        ('A', 'Bence Kuantum anahtarı yutmuştur. Miyav!'),
        ('O', 'Tahminlerinizi tahtaya yazdım. Başlık, görseller, ilk cümleler ve müzik tahmin için ipucudur.', Q),
        ('K', 'Radyo tiyatrosu başlıyor. Kuantum, okulun kilitli kütüphane kapısının anahtarını bulmak için iz sürüyor.')],
 's3': [('O', 'Şimdi tahminlerimizi kontrol edelim. Hangi tahminler doğru çıktı?'),
        ('D', 'Benimki doğru: Kuantum kayıp anahtarı arıyor.'),
        ('Y', 'Benimki de: iz sürüyor, yani dedektif gibi!', Q),
        ('A', 'Benimki yanlış çıktı ama bence hâlâ en eğlencelisi.'),
        ('O', 'Tahmin etmek dinlemeye hazırlanmamızı sağlar. Görüşmek üzere çocuklar!')]}),
'tur-sitkom9': ('T.D.5.4', 'Dedemin Sandığı', {
 's1': [('A', 'Bugün dedem sınıfa geldi. Elinde eski bir tahta sandık var.'),
        ('R', 'Çocuklar, bu sandıkta köyümün hikâyesi var. Dinleyin bakalım.')],
 's2': [('R', 'Yazın hepimiz yaylaya çıkardık. Biri hastalanınca bütün köy toplanır, onun tarlasını imece ile biçerdik.'),
        ('R', 'Ben de omzuma heybemi atardım. İçinde ekmek, peynir ve su olurdu.'),
        ('Y', 'İmece ne demek? Hiç duymadım.'),
        ('O', 'Bilmediğimiz kelimenin anlamını cümlenin gelişinden tahmin edebiliriz. Bütün köy toplanıp birinin tarlasını biçiyor.'),
        ('L', 'O zaman imece, köylülerin bir işi hep birlikte, yardımlaşarak yapması!', Q)],
 's3': [('M', 'Heybe de omuza atılan, içine yiyecek konan bir çanta olmalı.'),
        ('R', 'Aferin! Heybe iki gözlü bir çantadır. İşte, sandıkta duruyor.', Q),
        ('O', 'Önce tahmin ettik, sonra sözlükle ve dedeyle kontrol ettik. Teşekkürler dede, görüşmek üzere çocuklar!')]}),
'tur-sitkom10': ('T.D.5.5', 'Okul Haberleri', {
 's1': [('K', 'Merhaba, ANUNEX Okul Haberleri\'ne hoş geldiniz! Ben Kaan.'),
        ('O', 'Haberi dinlerken beş N bir K sorularının cevaplarını arayın: ne, nerede, ne zaman, nasıl, neden, kim.')],
 's2': [('K', 'Beşinci sınıflar, önümüzdeki cuma günü bilim müzesine gidiyor. Gezi otobüsle yapılacak.'),
        ('K', 'Gezinin amacı, derste öğrendiğimiz deneyleri müzede yakından görmek. Öğrenciler sabah dokuzda okul bahçesinde toplanacak.'),
        ('Z', 'Kim? Beşinci sınıflar. Ne? Müze gezisi. Nereye? Bilim müzesine.', Q),
        ('D', 'Ne zaman? Cuma günü, sabah dokuzda. Nasıl? Otobüsle. Neden? Deneyleri yakından görmek için.')],
 's3': [('O', 'Harika! Haberin yüzey anlamını, yani açıkça söylenen bilgileri bulduk.', Q),
        ('A', 'Peki öğlen yemeği ne? Haberde o yok!'),
        ('O', 'Çünkü haberde söylenmeyen bilgiyi uyduramayız Ali. Görüşmek üzere çocuklar!')]}),
'tur-sitkom11': ('T.D.5.8', 'Aynı Maç, İki Anlatım', {
 's1': [('O', 'Dün okul takımının maçı vardı. Bulut ve Defne maçı ikişer cümleyle anlatacak, biz de karşılaştıracağız.')],
 's2': [('B', 'Maç çok heyecanlıydı! Son dakikada Kenan\'ın pasıyla golü attım ve iki birle kazandık.'),
        ('D', 'Ben tribündeydim. Yağmur yağıyordu ama herkes takımı alkışladı. Maç iki birle bitti.'),
        ('O', 'İki anlatımda ortak olan bilgi ne?'),
        ('L', 'İkisi de maçın iki birle bittiğini söylüyor.', Q),
        ('O', 'Peki farklı olan ne?'),
        ('Y', 'Bulut sahadan, golü anlatıyor. Defne tribünden, yağmuru ve seyircileri anlatıyor.')],
 's3': [('O', 'Karşılaştırırken önce benzer, sonra farklı yönlere bakarız. Anlatan kişinin nerede olduğu da anlatımı değiştirir.', Q),
        ('M', 'Ben de pas veren olarak anlatsam, benim pasım yıldız olurdu!'),
        ('O', 'Mutlaka Kenan. Görüşmek üzere çocuklar!')]}),
'tur-sitkom12': ('T.D.5.9', 'Ses Avcıları', {
 's1': [('O', 'Bugün ses avcısıyız! Teneffüste okulun seslerini kaydettik. Şimdi dinleyip gruplara ayıracağız.')],
 's2': [('T', 'Birinci ses: kuş cıvıltısı. İkinci ses: okul zili. Üçüncü ses: arkadaşlarımızın gülüşmesi.'),
        ('Z', 'Dördüncü ses: rüzgâr. Beşinci ses: fotokopi makinesi. Altıncı ses: öğretmenin düdüğü.'),
        ('O', 'Bu sesleri üç gruba ayıralım: doğa sesleri, insan sesleri ve araç gereç sesleri.'),
        ('D', 'Kuş cıvıltısı ve rüzgâr doğa sesi. Arkadaşlarımızın gülüşmesi de insan sesi.'),
        ('A', 'Araç gereç sesleri: okul zili, fotokopi makinesi ve düdük!', Q)],
 's3': [('O', 'Dinlediklerimizi ortak özelliklerine göre sınıflandırdık.', Q),
        ('A', 'Peki öğretmenim, benim midemin guruldaması hangi grup?'),
        ('O', 'İnsan sesi Ali, hem de teneffüs zili gibi. Görüşmek üzere çocuklar!')]}),
'tur-sitkom13': ('T.D.5.10', 'Ağaç Diken Dede', {
 's1': [('O', 'Bugün kısa bir hikâye dinleyip yorumlayacağız. Herkes kendi düşüncesini gerekçesiyle söyleyecek.')],
 's2': [('Z', 'Yaşlı bir adam bahçesine ceviz fidanı dikiyormuş. Bir genç sormuş: Dede, bu ağaç meyve verdiğinde sen olmayacaksın, neden dikiyorsun?'),
        ('R', 'Evlat, ben dedemin diktiği ağaçların meyvesini yedim. Şimdi ben de torunlarım için dikiyorum.'),
        ('O', 'Sizce dede bu sözüyle ne anlatmak istiyor?'),
        ('M', 'Bence sadece kendimiz için değil, bizden sonra gelecekler için de çalışmalıyız diyor.', Q),
        ('D', 'Ben de katılıyorum. Çünkü dede, dedesinin ağaçlarından yararlandığını söylüyor.')],
 's3': [('O', 'Yorum yaparken düşüncemizi hikâyedeki ipuçlarına dayandırırız.', Q),
        ('A', 'Ben de okul bahçesine bir fidan dikmek istiyorum. Ceviz olsun, ben bekleyemem ama Kuantum bekler!'),
        ('O', 'Çok güzel bir fikir Ali. Görüşmek üzere çocuklar!')]}),
}
plan = {}
for key, (code, title, scenes) in EP.items():
    spec = {"story": key, "voices": {}, "scenes": {}, "clips": {}}; cues = []
    for sid, lines in scenes.items():
        t = 10.5 if sid == 's1' else .5; segs = []
        for ln in lines:
            w, txt = ln[0], ln[1]; spec['voices'][w] = {"name": V[w][0], "voice": V[w][1], "style": ""}
            d = max(2.2, len(txt) / 13.5); segs.append({"at": [round(t, 1), round(t + d, 1)], "lines": [[w, txt]]}); t += d
            if len(ln) > 2: cues.append([sid, round(t + .9, 1)]); t += 1.8
            t += .6
        spec['scenes'][sid] = segs
    json.dump(spec, open(f'/home/claude/wt-ses/data/video-stories/{key}-voice.json', 'w'), ensure_ascii=False, indent=1)
    plan[key] = {"code": code, "title": title, "cues": cues, "d": {sid: round(v[-1]['at'][1] + 1.2, 1) for sid, v in spec['scenes'].items()}, "segs": {sid: [s['at'] for s in v] for sid, v in spec['scenes'].items()}}
json.dump(plan, open('/home/claude/seri/sezon2/plan.json', 'w'), ensure_ascii=False, indent=1)
for k, p in plan.items(): print(k, p['code'], p['title'], len(p['cues']), p['d'])
