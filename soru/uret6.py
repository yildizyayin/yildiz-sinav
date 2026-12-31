# 6. sınıf matematik · 5. Tema (İstatistiksel Araştırma Süreci) · MAT.6.5.1–6.5.2 · şablonla, yapay zekâsız
import json, hashlib, os, random, math, shutil
from fractions import Fraction as Fr
from cizim import *
Q = {}
def add(code, stem, correct, wrong, solution, diff, draw, alt):
    Q.setdefault(code, []).append(dict(stem=stem, correct=str(correct), wrong=[str(w) for w in wrong], solution=solution, diff=diff, draw=draw, alt=alt))
def fs(f): f = Fr(f); return str(f.numerator) if f.denominator == 1 else f'{f.numerator}/{f.denominator}'
PAL = [BLUE, GREEN, ORANGE, PURPLE, RED, (8, 145, 178)]
def d_metin(title, lines):
    def f(p):
        im, d = canvas(title); y = 120
        for s, col in lines: card(d, 80, y, 840, 80, s, 28 if len(s) < 44 else 23, 'white', col); y += 110
        save(im, p)
    return f
def d_sutun(title, labels, vals, ymin=0, step=None, ylab='Kişi sayısı', ticks=None, hide=None):
    def f(p):
        im, d = canvas(title); x0, x1, y0, y1 = 150, 940, 470, 110
        top = max(vals); st = step or max(1, round(top / 5)); tk = ticks or list(range(ymin, top + st + 1, st))
        lo, hi = tk[0], tk[-1]
        def Y(v):
            if ticks:  # eşit aralıklı çizilen ama değeri eşit artmayan eksen
                for i in range(len(tk) - 1):
                    if tk[i] <= v <= tk[i + 1]: return y0 - (i + (v - tk[i]) / (tk[i + 1] - tk[i])) * (y0 - y1) / (len(tk) - 1)
            return y0 - (v - lo) / (hi - lo) * (y0 - y1)
        for i, t in enumerate(tk):
            yy = Y(t) if not ticks else y0 - i * (y0 - y1) / (len(tk) - 1)
            d.line([x0, yy, x1, yy], fill=LINE, width=1); ctext(d, (x0 - 14, yy), str(t), 20, MUTED, False, 'rm')
        d.line([x0, y0, x0, y1 - 10], fill=INK, width=3); d.line([x0, y0, x1, y0], fill=INK, width=3)
        ctext(d, (x0 - 10, y1 - 34), ylab, 20, MUTED, True, 'lm')
        n = len(vals); bw = (x1 - x0) / n
        for i, (l, v) in enumerate(zip(labels, vals)):
            cx = x0 + bw * (i + .5); w = min(110, bw * .55)
            d.rectangle([cx - w / 2, Y(v), cx + w / 2, y0], fill=PAL[i % 6])
            if hide != i: ctext(d, (cx, Y(v) - 16), str(v), 22, INK, True)
            else: ctext(d, (cx, Y(v) - 16), '?', 22, RED, True)
            ctext(d, (cx, y0 + 26), l, 20 if len(l) < 12 else 17, INK, True)
        save(im, p)
    return f
def tally(d, x, y, k):
    for g in range(k // 5 + (1 if k % 5 else 0)):
        m = min(5, k - g * 5); gx = x + g * 62
        for j in range(min(m, 4)): d.line([gx + j * 11, y - 18, gx + j * 11, y + 18], fill=INK, width=3)
        if m == 5: d.line([gx - 6, y + 12, gx + 40, y - 12], fill=RED, width=3)
def d_tablo(title, head, rows, cetele=False, note=None):
    def f(p):
        im, d = canvas(title); nr = len(rows) + 1; rh = min(70, 380 // nr); y = 100 + (400 - nr * rh) / 2
        cw = [360, 480] if len(head) == 2 else [840 // len(head)] * len(head); x = 500 - sum(cw) / 2
        for r in range(nr):
            cells = head if r == 0 else rows[r - 1]; xx = x
            for c, w in enumerate(cw):
                d.rectangle([xx, y + r * rh, xx + w, y + (r + 1) * rh], fill=(219, 234, 254) if r == 0 else 'white', outline=LINE, width=2)
                v = cells[c]
                if cetele and r > 0 and c == 1 and isinstance(v, int): tally(d, xx + 30, y + r * rh + rh / 2, v)
                else: ctext(d, (xx + w / 2, y + r * rh + rh / 2), str(v), 24, INK, r == 0 or c == 0)
                xx += w
        if note: ctext(d, (500, 530), note, 22, MUTED)
        save(im, p)
    return f

OUT = '/home/claude/soru/paket6'; shutil.rmtree(OUT, ignore_errors=True); random.seed(66)
C = 'MAT.6.5.1'
VT = lambda: d_metin('Veri türleri', [('Kategorik veri: isim, renk, tür, yer…', BLUE), ('Sayısal veri: sayıyla ölçülen ya da sayılan', GREEN), ('Hangisi?', ORANGE)])
for corr, wr, df in [('En sevilen gezi yeri', ['Öğrencilerin boyu', 'Sınıftaki öğrenci sayısı', 'Okula uzaklık (km)'], 1),
                     ('Okula geliş şekli', ['Kardeş sayısı', 'Ayakkabı numarası', 'Haftalık kitap okuma süresi'], 2),
                     ('Göz rengi', ['Yaş', 'Kütle (kg)', 'Bir dakikadaki nabız sayısı'], 2)]:
    add(C, 'Aşağıdakilerden hangisi kategorik veridir?', corr, wr, f'“{corr}” sorusunun cevapları sayı değil, ad ya da türdür; bu yüzden kategorik veridir. Diğerleri sayıyla ölçülür veya sayılır.', df, VT(), 'Kategorik ve sayısal veri açıklaması')
for corr, wr, df in [('Kardeş sayısı', ['En sevilen meyve', 'Tuttuğu renk', 'Doğduğu şehir'], 2),
                     ('Bir günde okunan sayfa sayısı', ['En sevilen ders', 'Evcil hayvan türü', 'Saç rengi'], 2)]:
    add(C, 'Aşağıdakilerden hangisi sayısal veridir?', corr, wr, f'“{corr}” sayılarak elde edilir; sayısal veridir. Diğerlerinin cevapları ad ya da türdür.', df, VT(), 'Kategorik ve sayısal veri açıklaması')
for corr, wr, df in [('6-A öğrencileri en çok hangi meyveyi seviyor?', ['Kaan’ın en sevdiği meyve nedir?', 'Elma hangi mevsimde yetişir?', 'Bir elma kaç gramdır?'], 3),
                     ('Okulumuzdaki öğrenciler okula en çok hangi yolla geliyor?', ['Ela bugün okula nasıl geldi?', 'Okul servisi saat kaçta kalkar?', 'Otobüs durağı nerededir?'], 3),
                     ('Sınıfımızdaki öğrencilerin kardeş sayıları nasıl dağılıyor?', ['Bulut’un kaç kardeşi var?', 'Kardeş ne demektir?', 'En büyük kardeş kaç yaşındadır?'], 4)]:
    add(C, 'ANUNEX TV bir istatistiksel araştırma yapacak. Aşağıdakilerden hangisi istatistiksel araştırma sorusudur?', corr, wr,
        'İstatistiksel araştırma sorusu, cevabı kişiden kişiye değişen ve birçok veri toplanarak cevaplanan sorudur. Tek bir kişi ya da tek bir cevabı olan sorular istatistiksel değildir.', df,
        d_metin('Araştırma sorusu', [('Birçok kişiden veri toplanır', BLUE), ('Cevaplar değişkenlik gösterir', GREEN), ('Hangisi uygun?', ORANGE)]), 'İstatistiksel araştırma sorusunun özellikleri')
add(C, 'Okul önünden bir saatte geçen bisiklet sayısını belirlemek isteyen Mete için en uygun veri toplama yöntemi hangisidir?', 'Gözlem', ['Anket', 'Deney', 'Röportaj'],
    'Geçen bisikletler sayılarak, yani gözlem yapılarak veri toplanır.', 2, d_metin('Veri toplama', [('Anket: sorular sorulur', BLUE), ('Gözlem: izlenir, sayılır', GREEN), ('Deney: koşul değiştirilir, ölçülür', PURPLE)]), 'Veri toplama yöntemleri')
add(C, 'Leyla Öğretmen, öğrencilerin en sevdiği ders hakkında veri toplamak istiyor. En uygun yöntem hangisidir?', 'Anket', ['Gözlem', 'Deney', 'Ölçüm'],
    'Kişilerin tercihlerini öğrenmek için onlara soru sorulur; bu anket yöntemidir.', 1, d_metin('Veri toplama', [('Anket: sorular sorulur', BLUE), ('Gözlem: izlenir, sayılır', GREEN), ('Deney: koşul değiştirilir, ölçülür', PURPLE)]), 'Veri toplama yöntemleri')
# çetele / sıklık tablosu
T1 = [('Bilim merkezi', 14), ('Hayvanat bahçesi', 9), ('Müze', 5)]
T2 = [('Basketbol', 8), ('Voleybol', 11), ('Yüzme', 6), ('Satranç', 4)]
add(C, 'Gezi anketinin çetele tablosu görselde verilmiştir. Ankete kaç öğrenci katılmıştır?', 28, [23, 19, 14], 'Toplam = 14 + 9 + 5 = 28 öğrenci.', 2, d_tablo('Gezi anketi', ['Gezi yeri', 'Çetele'], T1, True), 'Çetele tablosu: bilim merkezi 14, hayvanat bahçesi 9, müze 5')
add(C, 'Gezi anketinin çetele tablosuna göre hayvanat bahçesini seçenler, müzeyi seçenlerden kaç kişi fazladır?', 4, [5, 9, 14], '9 − 5 = 4 kişi fazladır.', 2, d_tablo('Gezi anketi', ['Gezi yeri', 'Çetele'], T1, True), 'Çetele tablosu: bilim merkezi 14, hayvanat bahçesi 9, müze 5')
add(C, 'Kulüp tercihlerinin sıklık tablosu görselde verilmiştir. En çok tercih edilen kulüp hangisidir?', 'Voleybol', ['Basketbol', 'Yüzme', 'Satranç'], 'Sıklığı en büyük olan 11 ile voleyboldur.', 1, d_tablo('Kulüp tercihi', ['Kulüp', 'Sıklık'], T2), 'Sıklık tablosu: basketbol 8, voleybol 11, yüzme 6, satranç 4')
add(C, 'Kulüp tercihleri tablosuna göre basketbol ve yüzmeyi seçenlerin toplamı, voleybolu seçenlerden kaç fazladır?', 3, [14, 2, 5], 'Basketbol + yüzme = 8 + 6 = 14. 14 − 11 = 3 fazladır.', 3, d_tablo('Kulüp tercihi', ['Kulüp', 'Sıklık'], T2), 'Sıklık tablosu: basketbol 8, voleybol 11, yüzme 6, satranç 4')
add(C, 'Kulüp tercihleri tablosundaki veriler sütun grafiğine aktarılırsa en kısa sütun hangi kulübe ait olur?', 'Satranç', ['Yüzme', 'Basketbol', 'Voleybol'], 'Sütun boyu sıklıkla orantılıdır; en küçük sıklık 4 ile satranç.', 2, d_tablo('Kulüp tercihi', ['Kulüp', 'Sıklık'], T2), 'Sıklık tablosu: basketbol 8, voleybol 11, yüzme 6, satranç 4')
# sütun grafiği
G1 = (['Elma', 'Muz', 'Çilek', 'Portakal'], [12, 7, 15, 6])
G2 = (['Yürüyerek', 'Servis', 'Bisiklet', 'Otobüs'], [18, 10, 4, 8])
add(C, 'Sütun grafiğinde 6. sınıfların en sevdiği meyveler gösterilmiştir. Ankete kaç öğrenci katılmıştır?', 40, [35, 15, 34], '12 + 7 + 15 + 6 = 40 öğrenci.', 2, d_sutun('En sevilen meyve', *G1, step=3), 'Sütun grafiği: elma 12, muz 7, çilek 15, portakal 6')
add(C, 'Meyve grafiğine göre çileği seçenler, portakalı seçenlerden kaç kişi fazladır?', 9, [6, 15, 21], '15 − 6 = 9 kişi fazladır.', 2, d_sutun('En sevilen meyve', *G1, step=3), 'Sütun grafiği: elma 12, muz 7, çilek 15, portakal 6')
add(C, 'Meyve grafiğine göre elmayı seçenlerin sayısı, portakalı seçenlerin sayısının kaç katıdır?', 2, [3, 6, '1/2'], '12 ÷ 6 = 2 katıdır.', 3, d_sutun('En sevilen meyve', *G1, step=3), 'Sütun grafiği: elma 12, muz 7, çilek 15, portakal 6')
add(C, 'Grafikte okula geliş şekilleri gösterilmiştir. Okula yürüyerek gelenler, taşıtla (servis veya otobüs) gelenlerden kaç kişi fazladır?', 0, [8, 10, 4], 'Taşıtla gelen: 10 + 8 = 18. Yürüyen: 18. Fark 18 − 18 = 0; sayılar eşittir.', 4, d_sutun('Okula geliş şekli', *G2, step=3), 'Sütun grafiği: yürüyerek 18, servis 10, bisiklet 4, otobüs 8')
add(C, 'Okula geliş grafiğine göre hangisi doğrudur?', 'Bisikletle gelenler en azdır.', ['Servisle gelenler en çoktur.', 'Otobüsle gelenler servisle gelenlerden fazladır.', 'Toplam 36 öğrenci vardır.'], 'Bisiklet 4 ile en kısa sütundur. Toplam 40’tır; servis 10, otobüs 8’dir.', 3, d_sutun('Okula geliş şekli', *G2, step=3), 'Sütun grafiği: yürüyerek 18, servis 10, bisiklet 4, otobüs 8')
add(C, 'Sütun grafiğinde 4 kitap türünü seçen toplam 30 öğrenci vardır. Macera türünün sütunundaki değer silinmiştir. Macerayı seçen kaç öğrenci vardır?', 9, [7, 11, 30], 'Diğerleri 8 + 7 + 6 = 21. 30 − 21 = 9 öğrenci.', 4, d_sutun('Kitap türü', ['Bilim', 'Macera', 'Masal', 'Şiir'], [8, 9, 7, 6], step=2, hide=1), 'Sütun grafiği: bilim 8, macera soru işareti, masal 7, şiir 6')
add(C, 'Gezi anketinde bilim merkezi 14, hayvanat bahçesi 9, müze 5 oy aldı. Karar veriye göre verilecekse gezi nereye yapılmalıdır?', 'Bilim merkezi', ['Hayvanat bahçesi', 'Müze', 'Kura ile belirlenmeli'], 'En çok oyu alan yer bilim merkezidir; veriye dayalı karar budur.', 1, d_sutun('Gezi anketi', ['Bilim merk.', 'Hayvanat b.', 'Müze'], [14, 9, 5], step=2), 'Sütun grafiği: bilim merkezi 14, hayvanat bahçesi 9, müze 5')
add(C, 'Kantin, satışları artırmak için en çok sevilen meyveyi fazla almak istiyor. Meyve grafiğine göre hangi meyveyi en çok almalıdır?', 'Çilek', ['Elma', 'Muz', 'Portakal'], 'Grafikte en uzun sütun 15 ile çileğindir.', 1, d_sutun('En sevilen meyve', *G1, step=3), 'Sütun grafiği: elma 12, muz 7, çilek 15, portakal 6')
add(C, 'Bir istatistiksel araştırmanın aşamaları hangi sırayla yapılır?', 'Soru oluşturma → veri toplama → verileri düzenleme ve grafik → yorumlama', ['Veri toplama → soru oluşturma → yorumlama → grafik', 'Grafik → soru oluşturma → veri toplama → yorumlama', 'Yorumlama → veri toplama → grafik → soru oluşturma'],
    'Önce araştırma sorusu oluşturulur, sonra veri toplanır, tablo ve grafikle düzenlenir, en son yorumlanır.', 3, d_metin('Araştırma süreci', [('1. ? ', BLUE), ('2. ? ', GREEN), ('3. ?    4. ?', ORANGE)]), 'Araştırma sürecinin dört aşaması')
add(C, 'Leyla Öğretmen’in sınıfında anket cevapları tek tek kâğıtlara yazıldı. Bu verileri düzenleyip kolayca saymak için önce hangisi yapılmalıdır?', 'Çetele ve sıklık tablosu oluşturulmalı', ['Kâğıtlar atılmalı', 'Sadece ilk 3 cevaba bakılmalı', 'Cevaplar alfabetik sıraya göre okunmalı'],
    'Toplanan veriler çetele ve sıklık tablosuyla düzenlenir; sonra grafiğe aktarılır.', 2, d_tablo('Verileri düzenle', ['Cevap', 'Çetele'], [('Bilim', 7), ('Masal', 5), ('Şiir', 3)], True), 'Örnek çetele tablosu')
assert len(Q[C]) == 25, len(Q[C])

C = 'MAT.6.5.2'
M1 = (['Şimşekler', 'Kartallar'], [12, 11])
for stem, corr, wr, sol, df in [
    ('Mert’in gol grafiği görseldedir. Bu grafikteki yanıltıcı durum nedir?', 'Dikey eksen 0’dan başlamıyor.', ['Sütunların renkleri farklı.', 'Sütunlar yan yana çizilmiş.', 'Takım adları yazılmış.'], 'Eksen 10’dan başladığı için 12 ile 11 arasındaki küçük fark çok büyük görünüyor.', 3),
    ('Mert’in grafiğinde Şimşekler’in sütunu Kartallar’ınkinin yaklaşık iki katı görünüyor. Gerçekte Şimşekler kaç gol fazla atmıştır?', 1, [2, 11, 12], '12 − 11 = 1 gol fazla. Sütunlar eksen 10’dan başladığı için yanıltıcı.', 3),
    ('Mert’in grafiğine bakan biri “Şimşekler iki kat fazla gol attı” diyor. Bu yorum için hangisi doğrudur?', 'Yanlıştır; eksen 0’dan başlamadığı için fark büyük görünüyor.', ['Doğrudur; sütun iki kat uzun.', 'Doğrudur; renkler bunu gösteriyor.', 'Yanlıştır; Kartallar daha çok gol attı.'], '12, 11’in iki katı değildir. Eksen 10’dan başlayınca sütun uzunlukları değerlerle orantılı olmaz.', 4)]:
    add(C, stem, corr, wr, sol, df, d_sutun('Mert’in gol grafiği', *M1, ymin=10, step=1, ylab='Gol'), 'Sütun grafiği, dikey eksen 10’dan başlıyor: Şimşekler 12, Kartallar 11')
add(C, 'Satış grafiğinde dikey eksen 40’tan başlıyor. A kitabı 45, B kitabı 50 adet satılmış. Grafikte B’nin sütunu A’nınkinin iki katı uzun görünüyor. Gerçekte B, A’nın kaç katı satılmıştır?', 'Yaklaşık 1,1 katı (5 adet fazla)', ['2 katı', '5 katı', '10 katı'],
    '50 ÷ 45 ≈ 1,1. Fark sadece 5 adettir; eksen 40’tan başladığı için iki kat gibi görünür.', 5, d_sutun('Kitap satışı', ['A kitabı', 'B kitabı'], [45, 50], ymin=40, step=2, ylab='Adet'), 'Dikey eksen 40’tan başlayan sütun grafiği: A 45, B 50')
add(C, 'Görseldeki grafikte dikey eksendeki sayılar 0, 5, 10, 20, 40 şeklinde eşit aralıkla çizilmiştir. Bu grafik için hangisi doğrudur?', 'Eksendeki aralıklar eşit artmadığı için yanıltıcıdır.', ['Doğru çizilmiştir.', 'Sütun renkleri yanıltıcıdır.', 'Eksen 0’dan başladığı için yanıltıcıdır.'],
    'Çizgiler arası mesafe eşit ama değer farkları 5, 5, 10, 20. Böylece büyük değerler olduğundan küçük görünür.', 5, d_sutun('Kulüp üyeleri', ['Robotik', 'Resim', 'Müzik'], [10, 20, 40], ticks=[0, 5, 10, 20, 40], ylab='Üye'), 'Eşit aralıklı çizilmiş ama değerleri 0 5 10 20 40 olan eksen')
add(C, 'Doğru ve adil bir sütun grafiği çizmek için aşağıdakilerden hangisi yapılmalıdır?', 'Dikey eksen 0’dan başlamalı ve aralıklar eşit olmalı.', ['Sütunlar farklı genişlikte çizilmeli.', 'En büyük değer en başa yazılmalı.', 'Eksen en küçük değerden başlamalı.'],
    'Sütun boyları değerlerle orantılı olmalıdır; bunun için eksen 0’dan başlar ve eşit aralıklarla artar.', 2, d_metin('Adil grafik', [('Eksen nereden başlamalı?', BLUE), ('Aralıklar nasıl olmalı?', GREEN), ('Sütunlar nasıl olmalı?', ORANGE)]), 'Adil grafik kuralları soruları')
add(C, 'Bir grafikte sütunlardan biri diğerlerinden daha geniş çizilmiştir. Bu durum neden yanıltıcı olabilir?', 'Geniş sütun, değeri daha büyükmüş gibi gösterebilir.', ['Geniş sütunun değeri daha küçüktür.', 'Sütun genişliği değeri gösterir.', 'Yanıltıcı olmaz.'],
    'Sütun grafiğinde değeri sütunun yüksekliği gösterir. Farklı genişlik göz yanılmasına yol açar; bütün sütunlar eşit genişlikte olmalıdır.', 3, d_metin('Sütun genişliği', [('Değeri gösteren: sütunun yüksekliği', BLUE), ('Sütunlar eşit genişlikte olmalı', GREEN), ('Farklı genişlik → ?', ORANGE)]), 'Sütun genişliği ile ilgili bilgiler')
# örneklem
for stem, corr, wr, sol, df in [
    ('Kaan okuldaki öğrencilerin en sevdiği kitap türünü araştırıyor. Anketi yalnızca bilim kurgu kulübü üyelerine yapıyor. Bu araştırma için hangisi doğrudur?', 'Sonuç bütün okulu temsil etmez; farklı sınıflardan öğrencilere sorulmalıdır.', ['Sonuç bütün okul için doğrudur.', 'Daha az öğrenciye sorulmalıdır.', 'Sadece öğretmenlere sorulmalıdır.'], 'Yalnızca bir kulübe sormak sonucu o kulübün ilgisine doğru kaydırır. Örneklem bütün okulu yansıtmalıdır.', 4),
    ('Ela, okuldaki öğrencilerin okula nasıl geldiğini öğrenmek için yalnızca servis bekleyen öğrencilere soruyor. Bu araştırmanın sonucu için hangisi söylenebilir?', 'Servisle gelenler olduğundan fazla görünür.', ['Yürüyerek gelenler fazla görünür.', 'Sonuç kesinlikle doğrudur.', 'Bisikletle gelenler fazla görünür.'], 'Sadece servis bekleyenlere sorulursa servis cevabı çoğunlukta olur; sonuç yanlı olur.', 4),
    ('Bulut, bütün okulun en sevdiği spor dalını öğrenmek için sadece 3 arkadaşına soruyor. Bu araştırmanın en önemli eksiği nedir?', 'Veri sayısı çok az; okulu temsil etmez.', ['Soru yanlış sorulmuştur.', 'Arkadaşlarına sormamalıdır.', 'Grafik çizmemiştir.'], 'Üç kişinin cevabı yüzlerce öğrenciyi temsil edemez. Daha çok ve farklı öğrenciden veri toplanmalıdır.', 2),
    ('Okulun yeni spor salonu için en çok istenen spor araştırılacak. Aşağıdaki öğrenci gruplarından hangisine sormak en uygun olur?', 'Her sınıftan rastgele seçilen öğrencilere', ['Yalnızca basketbol takımına', 'Yalnızca 6-A öğrencilerine', 'Yalnızca öğretmenlere'], 'Her sınıftan rastgele seçilen öğrenciler okulun genelini daha iyi temsil eder.', 3),
    ('Defne, “Öğrenciler kantinde en çok meyve suyu alıyor” sonucuna sadece bir sabah yaptığı gözlemle ulaştı. Bu sonuç için hangisi doğrudur?', 'Daha uzun süre ve farklı zamanlarda gözlem yapılmalıdır.', ['Sonuç kesinlikle doğrudur.', 'Gözlem hiç yapılmamalıdır.', 'Sadece öğle arası yeterlidir.'], 'Tek bir sabah, bütün günleri ve saatleri temsil etmeyebilir. Farklı zamanlarda veri toplamak sonucu güvenilir kılar.', 3)]:
    add(C, stem, corr, wr, sol, df, d_metin('Kime sormalı?', [('Örneklem bütün grubu temsil etmeli', BLUE), ('Yeterince çok veri toplanmalı', GREEN), ('Tek bir gruba sormak → yanlı sonuç', ORANGE)]), 'Örneklem seçimi ilkeleri')
# farklı toplamlar
for stem, corr, wr, sol, df in [
    ('Şimşekler 5 maçta 12, Kartallar 4 maçta 11 gol attı. Mert “Şimşekler daha iyi takım” diyor. Bu yorum için hangisi doğrudur?', 'Maç sayıları farklı olduğu için yalnızca toplam gola bakmak yetmez.', ['Doğrudur; daha çok gol attılar.', 'Kartallar kesinlikle daha kötüdür.', 'Gol sayısı hiç önemli değildir.'], 'Maç sayıları farklı olunca toplamları karşılaştırmak adil değildir. Maç başına gol gibi karşılaştırmalar gerekir.', 4),
    ('6-A’da 30 öğrenciden 15’i, 6-B’de 20 öğrenciden 12’si kütüphaneye üye. Can “6-A’da kitap sevgisi daha fazla” diyor. Bu yorum için hangisi doğrudur?', 'Sınıf mevcutları farklı; 6-B’de üye olanların oranı daha yüksek.', ['Doğrudur; 15, 12’den büyüktür.', 'İki sınıf eşittir.', 'Hiçbir karşılaştırma yapılamaz.'], '6-A: 15/30 = 1/2. 6-B: 12/20 = 3/5. 3/5 > 1/2, yani 6-B’de üye oranı daha yüksek.', 5),
    ('Zeynep’in grafiğinde A kantininin satışı 1 hafta, B kantininin satışı 2 hafta için gösterilmiş. Bu grafikle ilgili hangisi doğrudur?', 'Süreler farklı olduğu için karşılaştırma yanıltıcıdır.', ['B kantini kesinlikle daha başarılıdır.', 'Süre farkı önemli değildir.', 'A kantini kesinlikle daha başarılıdır.'], 'Karşılaştırılan veriler aynı süre ve koşullarda toplanmalıdır.', 4),
    ('İki sınıfın kitap okuma sayıları karşılaştırılacak. Sınıf mevcutları farklı olduğuna göre hangisini karşılaştırmak daha adil olur?', 'Öğrenci başına okunan kitap sayısını', ['Toplam kitap sayısını', 'Sınıfların kat numarasını', 'Öğretmenlerin yaşlarını'], 'Mevcutlar farklıysa toplamlar yanıltıcıdır; öğrenci başına düşen değer daha adil bir karşılaştırmadır.', 4)]:
    add(C, stem, corr, wr, sol, df, d_metin('Adil karşılaştırma', [('Koşullar aynı mı?', BLUE), ('Kişi / maç / süre sayısı eşit mi?', GREEN), ('Değilse sadece toplama bakma', ORANGE)]), 'Adil karşılaştırma ilkeleri')
# grafik yorumları
G3 = (['Robotik', 'Resim', 'Müzik', 'Drama'], [9, 14, 11, 6])
add(C, 'Kulüp üyeleri grafiğine göre aşağıdaki yorumlardan hangisi doğrudur?', 'Resim kulübünün üye sayısı drama kulübününkinden 8 fazladır.', ['Müzik kulübü en çok üyeye sahiptir.', 'Robotik kulübünün üyesi en azdır.', 'Toplam 30 üye vardır.'], 'Resim 14, drama 6: fark 8. Toplam 40’tır; en çok resim, en az drama.', 3, d_sutun('Kulüp üyeleri', *G3, step=3, ylab='Üye'), 'Sütun grafiği: robotik 9, resim 14, müzik 11, drama 6')
add(C, 'Kulüp üyeleri grafiğine göre aşağıdakilerden hangisi kesinlikle söylenemez?', 'Resim kulübü üyeleri en başarılı öğrencilerdir.', ['Resim kulübünün üyesi en çoktur.', 'Drama kulübünün üyesi en azdır.', 'Müzik kulübünün üyesi robotikten fazladır.'], 'Grafik sadece üye sayılarını gösterir; başarı hakkında bilgi vermez.', 4, d_sutun('Kulüp üyeleri', *G3, step=3, ylab='Üye'), 'Sütun grafiği: robotik 9, resim 14, müzik 11, drama 6')
add(C, 'Elif’in grafiğinde 6-A’nın en sevdiği renkler gösteriliyor. Elif “Türkiye’deki bütün çocukların en sevdiği renk mavidir” diyor. Bu yorum için hangisi doğrudur?', 'Bir sınıfın verisiyle bütün çocuklar hakkında genelleme yapılamaz.', ['Doğrudur; grafik bunu gösteriyor.', 'Mavi zaten herkesin sevdiği renktir.', 'Grafiğin renkleri bunu kanıtlar.'], 'Veri sadece bir sınıftan toplanmıştır; daha büyük bir grup için sonuç çıkarmak doğru değildir.', 3, d_sutun('6-A en sevilen renk', ['Mavi', 'Yeşil', 'Kırmızı', 'Sarı'], [11, 8, 6, 3], step=2), 'Sütun grafiği: mavi 11, yeşil 8, kırmızı 6, sarı 3')
add(C, 'Nehir haber bülteninde “Okulumuzda öğrencilerin yarıdan fazlası kahvaltı yapmıyor” dedi. Bu iddianın güvenilir olup olmadığını anlamak için önce hangisi sorulmalıdır?', 'Kaç öğrenciye ve nasıl sorulduğu', ['Haberin hangi renk yazıyla verildiği', 'Spikerin kaç yaşında olduğu', 'Haberin hangi gün yayınlandığı'], 'Bir istatistiksel sonucu değerlendirmek için verinin kimden, ne kadar ve nasıl toplandığına bakılır.', 3, d_metin('Haberi değerlendir', [('Kime soruldu?', BLUE), ('Kaç kişiye soruldu?', GREEN), ('Nasıl soruldu?', ORANGE)]), 'Bir haberi değerlendirme soruları')
add(C, 'Bir ankette “En güzel ders olan matematiği sever misiniz?” sorusu soruluyor. Bu soru için hangisi doğrudur?', 'Yönlendirici bir sorudur; cevapları etkileyebilir.', ['Tarafsız ve uygun bir sorudur.', 'Sayısal veri toplar.', 'Gözlem sorusudur.'], 'Soru, matematiğin en güzel ders olduğunu baştan söylüyor ve katılımcıyı yönlendiriyor. Anket soruları tarafsız olmalıdır.', 4, d_metin('Anket sorusu', [('Tarafsız olmalı', BLUE), ('Cevabı yönlendirmemeli', GREEN), ('Açık ve anlaşılır olmalı', ORANGE)]), 'İyi anket sorusunun özellikleri')
add(C, 'Kitap türü grafiğinde bilim 8, macera 9, masal 7, şiir 6 kişi seçmiştir. Mete “Öğrencilerin yarısından fazlası macerayı seçti” diyor. Bu yorum için hangisi doğrudur?', 'Yanlıştır; 30 kişiden 9’u macerayı seçmiştir.', ['Doğrudur; macera en uzun sütundur.', 'Doğrudur; 9, 30’un yarısından fazladır.', 'Yanlıştır; macerayı kimse seçmemiştir.'], 'Toplam 30 kişi, yarısı 15’tir. Macera 9 kişi; en çok seçilen olsa da yarıdan azdır.', 4, d_sutun('Kitap türü', ['Bilim', 'Macera', 'Masal', 'Şiir'], [8, 9, 7, 6], step=2), 'Sütun grafiği: bilim 8, macera 9, masal 7, şiir 6')
add(C, 'Kaan, Mert’in gol grafiğini adil hâle getirmek istiyor. Ne yapmalıdır?', 'Dikey ekseni 0’dan başlatmalı', ['Sütunların rengini değiştirmeli', 'Kartallar’ın sütununu silmeli', 'Ekseni 11’den başlatmalı'],
    'Eksen 0’dan başlarsa 12 ve 11 değerlerinin sütunları neredeyse aynı boyda görünür ve gerçek fark doğru yansır.', 2, d_sutun('Mert’in gol grafiği', *M1, ymin=10, step=1, ylab='Gol'), 'Sütun grafiği, dikey eksen 10’dan başlıyor: Şimşekler 12, Kartallar 11')
add(C, 'Can’ın çizdiği sütun grafiğinde dikey eksende hiç sayı yok ve sütunların üzerinde değer yazmıyor. Bu grafiğin eksiği nedir?', 'Değerler okunamadığı için karşılaştırma yapılamaz.', ['Sütunlar çok renkli.', 'Başlık çok uzun.', 'Eksiği yoktur.'],
    'Ölçek ya da değer olmadan sütunların neyi gösterdiği bilinemez; grafikte eksen ölçeği bulunmalıdır.', 3, d_metin('Grafiğin parçaları', [('Başlık', BLUE), ('Eksen ölçeği ve adı', GREEN), ('Kategoriler', ORANGE)]), 'Bir grafikte bulunması gereken parçalar')
add(C, 'Mete’nin grafiğinin başlığı ve eksen adları yok; sadece sütunlar var. Bu grafiğe bakan biri için hangi sorun ortaya çıkar?', 'Grafiğin neyi gösterdiği anlaşılmaz.', ['Sütunlar daha uzun görünür.', 'Değerler değişir.', 'Hiçbir sorun olmaz.'],
    'Başlık ve eksen adları, verinin ne olduğunu ve neyle ölçüldüğünü anlatır. Bunlar olmadan grafik yorumlanamaz.', 2, d_metin('Grafiğin parçaları', [('Başlık', BLUE), ('Eksen ölçeği ve adı', GREEN), ('Kategoriler', ORANGE)]), 'Bir grafikte bulunması gereken parçalar')
assert len(Q[C]) == 25, len(Q[C])
# ---------- paketle ----------
letters = 'ABCD'; counts = {l: 0 for l in letters}; summary = []
for code, items in Q.items():
    short = code.replace('.', ''); base = f'{OUT}/Kazanimlar/{short}'; os.makedirs(f'{base}/Gorseller', exist_ok=True); sorular = []
    for i, q in enumerate(items, 1):
        qid = f'{short}-{i:02d}'; img = f'{base}/Gorseller/{qid}.jpg'; q['draw'](img); data = open(img, 'rb').read()
        opts = [q['correct']] + q['wrong']; assert len(set(o.lower() for o in opts)) == 4, (qid, opts)
        target = min(letters, key=lambda l: (counts[l], random.random())); rest = q['wrong'][:]; random.shuffle(rest)
        it = iter(rest); sec = {l: (q['correct'] if l == target else next(it)) for l in letters}; counts[target] += 1
        sorular.append({'id': qid, 'kazanim': code, 'kaynak_etiketi': f'ANUNEX · 6. Sınıf Matematik · {qid}', 'soru': q['stem'], 'secenekler': sec, 'dogru_cevap': target,
                        'yazili_cozum': q['solution'], 'ipucu': None, 'zorluk': q['diff'],
                        'gorsel': {'dosya': f'Kazanimlar/{short}/Gorseller/{qid}.jpg', 'bayt': len(data), 'sha256': hashlib.sha256(data).hexdigest()}, 'gorsel_aciklamasi': q['alt'], 'cozum_videosu': None})
        summary.append((qid, q['stem'], sec, target, q['solution'], q['diff']))
    json.dump({'kazanim': {'kod': code, 'sinif': 6, 'konu_anlatimi': None}, 'sorular': sorular}, open(f'{base}/Sorular.json', 'w'), ensure_ascii=False, indent=1)
json.dump(summary, open('/home/claude/soru/ozet6.json', 'w'), ensure_ascii=False)
print({k: len(v) for k, v in Q.items()}, 'toplam', sum(len(v) for v in Q.values()), counts)
