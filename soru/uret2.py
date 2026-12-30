# 6. sınıf matematik · 1. Tema (2) · MAT.6.1.5–6.1.8 · şablonla, yapay zekâsız
import json, hashlib, os, random, math, shutil
from cizim import *
from ek import ek
OUT = '/home/claude/soru/paket2'; shutil.rmtree(OUT, ignore_errors=True)
random.seed(62)
Q = {}
def add(code, stem, correct, wrong, solution, diff, draw, alt):
    Q.setdefault(code, []).append(dict(stem=stem, correct=str(correct), wrong=[str(w) for w in wrong], solution=solution, diff=diff, draw=draw, alt=alt))
tr = lambda x: (f'{x:.2f}'.rstrip('0').rstrip('.') if isinstance(x, float) else str(x)).replace('.', ',')

# ---------------- çizimler ----------------
def d_ekran(title, value, unit, sub=None, color=(15, 23, 42)):
    def f(p):
        im, d = canvas(title); box(d, 220, 150, 560, 220, fill=color, outline=INK)
        ctext(d, (500, 255), value, 96, (74, 222, 128), True); ctext(d, (500, 340), unit, 28, (148, 163, 184))
        if sub: ctext(d, (500, 450), sub, 26, MUTED)
        save(im, p)
    return f
def d_serit(n, k, title):
    def f(p):
        im, d = canvas(title); w = 800 / n
        for i in range(n): d.rectangle([100 + i * w, 220, 100 + (i + 1) * w, 320], fill=(96, 165, 250) if i < k else 'white', outline=INK, width=3)
        ctext(d, (500, 400), f'Şerit {n} eş parçaya bölünmüştür.', 26, MUTED); save(im, p)
    return f
def d_yuzluk(k, title):
    def f(p):
        im, d = canvas(title); s = 40; gx = (W - 10 * s) / 2; gy = 100
        for i in range(100):
            x = gx + (i % 10) * s; y = gy + (i // 10) * s
            d.rectangle([x, y, x + s, y + s], fill=(251, 146, 60) if i < k else 'white', outline=LINE)
        d.rectangle([gx, gy, gx + 10 * s, gy + 10 * s], outline=INK, width=3); save(im, p)
    return f
def d_butun(whole, tenths, title):
    def f(p):
        im, d = canvas(title); n = whole + 1; w = 170; gap = 30; x0 = (W - (n * w + (n - 1) * gap)) / 2
        for b in range(n):
            x = x0 + b * (w + gap)
            for i in range(10):
                filled = b < whole or i < tenths
                d.rectangle([x, 150 + i * 30, x + w, 150 + (i + 1) * 30], fill=(134, 239, 172) if filled else 'white', outline=INK, width=2)
        ctext(d, (500, 500), 'Her bütün 10 eş parçaya bölünmüştür.', 24, MUTED); save(im, p)
    return f
def d_dogru01(mark, title):
    def f(p):
        im, d = canvas(title); x0, x1, y = 100, 900, 300; d.line([x0, y, x1, y], fill=INK, width=4)
        for i in range(11):
            x = x0 + (x1 - x0) * i / 10; d.line([x, y - (20 if i in (0, 10) else 12), x, y + (20 if i in (0, 10) else 12)], fill=INK, width=3)
        ctext(d, (x0, y + 50), '0', 30, INK, True); ctext(d, (x1, y + 50), '1', 30, INK, True)
        x = x0 + (x1 - x0) * mark / 10; d.ellipse([x - 14, y - 14, x + 14, y + 14], fill=RED); ctext(d, (x, y - 50), 'A', 32, RED, True)
        save(im, p)
    return f
def d_tags(title, nums, color=BLUE, sub=None):
    def f(p):
        im, d = canvas(title); n = len(nums); ww = 210; gap = 18; x = (W - (n * ww + (n - 1) * gap)) / 2
        for i, s in enumerate(nums):
            xx = x + i * (ww + gap); d.polygon([(xx, 230), (xx + 30, 190), (xx + ww, 190), (xx + ww, 330), (xx + 30, 330)], fill='white', outline=color)
            d.ellipse([xx + 22, 252, xx + 38, 268], outline=color, width=3); ctext(d, (xx + ww / 2 + 20, 260), s, 34 if len(s) <= 5 else (28 if len(s) <= 7 else 22), INK, True)
        if sub: ctext(d, (W / 2, 440), sub, 26, MUTED)
        save(im, p)
    return f
def d_tablo(title, rows, head=('Bölme', 'Kesir')):
    def f(p):
        im, d = canvas(title); x0 = 250; cw = 250; rh = 64; y0 = 110
        for j, h in enumerate(head): box(d, x0 + j * cw, y0, cw, rh, fill=(219, 234, 254), outline=LINE, r=0); ctext(d, (x0 + j * cw + cw / 2, y0 + rh / 2), h, 26, INK, True)
        for i, r in enumerate(rows):
            for j, c in enumerate(r):
                q = c == '?'; box(d, x0 + j * cw, y0 + (i + 1) * rh, cw, rh, fill=(254, 243, 199) if q else 'white', outline=LINE, r=0); ctext(d, (x0 + j * cw + cw / 2, y0 + (i + 1.5) * rh), c, 28, INK, True)
        save(im, p)
    return f
def d_paylas(items, kind, people):
    def f(p):
        im, d = canvas(f'{items} {kind}, {people} kişi')
        for i in range(items):
            x = 120 + (i % 6) * 130; y = 120 + (i // 6) * 120
            if kind in ('pizza', 'pasta'):
                d.ellipse([x, y, x + 100, y + 100], fill=(253, 186, 116), outline=INK, width=3); d.ellipse([x + 12, y + 12, x + 88, y + 88], fill=(254, 215, 170))
            else:
                d.rectangle([x + 10, y, x + 90, y + 100], fill=(254, 240, 138), outline=INK, width=3)
        for j in range(people):
            x = 140 + j * (720 / max(people, 1)); y = 400
            d.ellipse([x, y, x + 50, y + 50], fill=(147, 197, 253), outline=INK, width=2); d.rounded_rectangle([x - 10, y + 52, x + 60, y + 120], 18, fill=(147, 197, 253), outline=INK, width=2)
        save(im, p)
    return f
def d_kartlar(title, items, w=170):
    def f(p):
        im, d = canvas(title); n = len(items); gap = 22; ww = min(w, int((W - 80 - gap * (n - 1)) / n)); x = (W - (n * ww + (n - 1) * gap)) / 2
        for i, s in enumerate(items):
            q = s == '?'; card(d, x + i * (ww + gap), 220, ww, 120, s, 40 if len(s) < 6 else 28, fill=(254, 243, 199) if q else 'white', outline=ORANGE if q else BLUE)
        save(im, p)
    return f
def d_pasta_dilim(num, den, title):
    def f(p):
        im, d = canvas(title); cx, cy, r = 500, 300, 170
        for i in range(den):
            a0, a1 = -90 + 360 * i / den, -90 + 360 * (i + 1) / den
            d.pieslice([cx - r, cy - r, cx + r, cy + r], a0, a1, fill=(253, 186, 116) if i < num else 'white', outline=INK, width=3)
        save(im, p)
    return f
def d_bar(title, total, part_label, frac_txt):
    def f(p):
        im, d = canvas(title); d.rounded_rectangle([120, 200, 880, 300], 12, fill=(219, 234, 254), outline=BLUE, width=3)
        ctext(d, (500, 250), str(total), 40, INK, True); ctext(d, (500, 360), part_label, 28, MUTED); ctext(d, (500, 420), frac_txt, 34, ORANGE, True)
        save(im, p)
    return f
def d_yol(parts, unit_labels, title, names=('Kamp', 'Çam', 'Define', 'D')):
    def f(p):
        im, d = canvas(title); pts = [120]; tot = sum(parts)
        for v in parts: pts.append(pts[-1] + 760 * v / tot)
        for i in range(len(parts)): d.line([pts[i], 300, pts[i + 1], 300], fill=[BLUE, ORANGE, GREEN][i % 3], width=10); ctext(d, ((pts[i] + pts[i + 1]) / 2, 260), unit_labels[i], 28, INK, True)
        for i, x in enumerate(pts): d.ellipse([x - 16, 284, x + 16, 316], fill='white', outline=INK, width=4); ctext(d, (x, 350), names[i], 24, MUTED)
        save(im, p)
    return f
def d_cetvel(length_mm, title):
    def f(p):
        im, d = canvas(title); x0 = 100; s = 7.5  # px per mm, 0..10 cm
        d.rectangle([x0 - 20, 300, x0 + 100 * s + 20, 390], fill=(254, 249, 195), outline=INK, width=2)
        for mm in range(0, 101):
            x = x0 + mm * s; h = 30 if mm % 10 == 0 else (20 if mm % 5 == 0 else 12); d.line([x, 300, x, 300 + h], fill=INK, width=2 if mm % 10 == 0 else 1)
            if mm % 10 == 0: ctext(d, (x, 352), str(mm // 10), 22, INK, True)
        ctext(d, (x0 + 100 * s + 5, 375), 'cm', 18, MUTED)
        d.rounded_rectangle([x0, 230, x0 + length_mm * s, 285], 10, fill=(96, 165, 250), outline=INK, width=2); d.polygon([(x0 + length_mm * s, 230), (x0 + length_mm * s + 30, 257), (x0 + length_mm * s, 285)], fill=(30, 64, 175))
        save(im, p)
    return f

# ---------------- MAT.6.1.5 ----------------
C = 'MAT.6.1.5'
for title, val, unit, dig, ans, wrong, ctx, df in [
    ('Ela’nın 100 m koşu süresi', '12,47', 'saniye', '4', '4/10 (0,4)', ['4/100 (0,04)', '4', '40'], 'Ela’nın 100 metre koşu süresi görseldeki gibi ölçülmüştür.', 2),
    ('Uzun atlama sonucu', '3,58', 'metre', '5', '5/10 (0,5)', ['5/100 (0,05)', '5', '50'], 'Kenan’ın uzun atlama sonucu görseldeki ekranda yazıyor.', 2),
    ('Pazardaki terazi', '8,26', 'kilogram', '6', '6/100 (0,06)', ['6/10 (0,6)', '6', '60'], 'Pazardaki terazinin ekranı görseldeki gibidir.', 3)]:
    pos = 'onda birler' if ans.startswith(f'{dig}/10 ') else 'yüzde birler'
    add(C, f'{ctx} Bu sayıdaki {dig} rakamının basamak değeri aşağıdakilerden hangisidir?', ans, wrong,
        f'{val} sayısında virgülden sonraki ilk basamak onda birler, ikinci basamak yüzde birler basamağıdır. {dig} rakamı {pos} basamağında olduğu için basamak değeri {ans.split(" ")[0]} yani {ans.split("(")[1][:-1]} olur.', df, d_ekran(title, val, unit), f'Ekranda {val} {unit} yazıyor')
add(C, 'Kaan, görseldeki şeridin boyalı kısmını ondalık gösterimle ifade etmek istiyor. Boyalı kısım aşağıdakilerden hangisidir?', '0,7', ['0,3', '7', '0,07'],
    'Şerit 10 eş parçaya bölünmüş ve 7 parçası boyanmıştır. Bu, 7/10’dur. 7/10 ondalık gösterimle 0,7 yazılır.', 2, d_serit(10, 7, 'Boyalı kısım?'), '10 eş parçalı şeridin 7 parçası boyalı')
add(C, 'Görseldeki yüzlük karenin boyalı kısmı ondalık gösterimle aşağıdakilerden hangisidir?', '0,35', ['3,5', '0,035', '0,65'],
    '100 eş kareden 35’i boyalıdır: 35/100. 35/100 ondalık gösterimle 0,35 yazılır. 0,65 boyanmamış kısımdır.', 2, d_yuzluk(35, 'Boyalı kısım?'), '100 eş kareden 35’i boyalı')
add(C, 'Görseldeki yüzlük karenin boyalı kısmı ondalık gösterimle aşağıdakilerden hangisidir?', '0,08', ['0,8', '8', '0,92'],
    '100 eş kareden 8’i boyalıdır: 8/100. Yüzde birler basamağında 8 olduğundan 0,08 yazılır. 0,8 ise 80/100’dür.', 3, d_yuzluk(8, 'Boyalı kısım?'), '100 eş kareden 8’i boyalı')
add(C, 'Ela, görseldeki modelle bir ondalık gösterimi kesir olarak yazmak istiyor. Modeldeki boyalı kısım hangi kesre eşittir?', '23/10', ['2/3', '23/100', '3/10'],
    'İki bütün 20/10’dur. Üçüncü bütünün 3 parçası boyalı: 3/10. Toplam 20/10 + 3/10 = 23/10 = 2,3.', 3, d_butun(2, 3, 'Boyalı kısım: 2,3'), 'İki bütün tamamen, üçüncü bütünün 3/10’u boyalı')
add(C, 'Kantinde bir simit görseldeki fiyata satılıyor. Bu fiyat aşağıdaki kesirlerden hangisiyle gösterilir?', '125/100', ['125/10', '1/25', '12/5'],
    '1,25 sayısında 1 tam ve 25/100 vardır. 1 tam 100/100’dür; 100/100 + 25/100 = 125/100.', 3, d_tags('Simit fiyatı', ['1,25 TL'], ORANGE), 'Fiyat etiketi: 1,25 TL')
add(C, 'Görseldeki etikette bir kalemin fiyatı yazıyor. Bu sayının basamak değerlerine göre çözümlenmiş hâli aşağıdakilerden hangisidir?', '4 + 5/10 + 2/100', ['4 + 5/100 + 2/10', '4 + 52/10', '45 + 2/10'],
    '4,52 sayısında 4 birler, 5 onda birler, 2 yüzde birler basamağındadır. Bu yüzden 4,52 = 4 + 5/10 + 2/100.', 3, d_tags('Kalem fiyatı', ['4,52 TL'], BLUE), 'Fiyat etiketi: 4,52 TL')
add(C, 'Bir bisiklet yolunun uzunluğu görseldeki tabelada yazıyor. Bu sayının basamak değerlerine göre çözümlenmiş hâli aşağıdakilerden hangisidir?', '7 + 3/100', ['7 + 3/10', '7 + 30/10', '73/100'],
    '7,03 sayısında onda birler basamağında 0, yüzde birler basamağında 3 vardır. Bu yüzden 7,03 = 7 + 0/10 + 3/100 = 7 + 3/100.', 4, d_ekran('Bisiklet yolu', '7,03', 'kilometre', color=(20, 83, 45)), 'Tabelada 7,03 km yazıyor')
add(C, 'Görselde dört koşucunun 60 metre koşu süreleri verilmiştir. En kısa sürede koşan öğrencinin süresi hangisidir?', '9,75', ['9,8', '9,9', '9,85'],
    'Birler basamakları eşit (9). Onda birler basamağına bakılır: 7 < 8 < 9. En küçük onda birler basamağı 9,75’tedir. 9,8 = 9,80 olduğu için 9,75’ten büyüktür.', 3, d_tags('Koşu süreleri (saniye)', ['9,8', '9,75', '9,9', '9,85'], GREEN), 'Dört koşu süresi')
add(C, 'Görselde dört öğrencinin uzun atlama sonuçları metre cinsinden verilmiştir. En uzağa atlayan öğrencinin sonucu hangisidir?', '1,5', ['1,05', '1,15', '1,45'],
    'Birler basamakları eşit (1). Onda birler basamağına bakılır: 1,5 = 1,50 olduğundan onda birler basamağı 5’tir ve en büyüktür.', 3, d_tags('Uzun atlama (metre)', ['1,05', '1,5', '1,15', '1,45'], PURPLE), 'Dört atlama sonucu')
add(C, 'Görseldeki sayı doğrusunda 0 ile 1 arası 10 eş parçaya bölünmüştür. A noktasının gösterdiği sayı aşağıdakilerden hangisidir?', '0,6', ['0,06', '6', '0,4'],
    '0 ile 1 arası 10 eş parçaya bölündüğü için her parça 1/10 = 0,1’dir. A noktası 0’dan 6 parça sonradır: 6/10 = 0,6.', 2, d_dogru01(6, 'Sayı doğrusu'), '0–1 arası 10 eş parçalı sayı doğrusu, A noktası 6. çizgide')

# ---------------- MAT.6.1.6 ----------------
C = 'MAT.6.1.6'
for n, kind, pp, ans, wrong, df, ctx in [
    (3, 'pizza', 4, '3/4', ['4/3', '1/4', '1/3'], 2, '3 pizza 4 arkadaş arasında eşit paylaştırılacak.'),
    (2, 'pasta', 5, '2/5', ['5/2', '1/5', '2/3'], 2, '2 pasta 5 kişiye eşit paylaştırılacak.'),
    (5, 'pizza', 8, '5/8', ['8/5', '1/8', '3/8'], 3, '5 pizza 8 kişiye eşit paylaştırılacak.')]:
    add(C, f'{ctx} Görseldeki duruma göre bir kişiye düşen pay aşağıdakilerden hangisidir?', f'{ans} {kind}', [f'{w} {kind}' for w in wrong],
        f'{n} bütün {pp} kişiye eşit paylaştırılırsa her birine {n} ÷ {pp} düşer. Bölme işlemi kesir olarak {n}/{pp} biçiminde yazılır.', df, d_paylas(n, kind, pp), f'{n} {kind} ve {pp} kişi')
add(C, '7 kalıp peynir 3 aileye eşit paylaştırılacak. Görseldeki duruma göre bir aileye kaç kalıp peynir düşer?', '2 tam 1/3', ['3 tam 1/7', '3/7', '1 tam 2/3'],
    '7 ÷ 3 = 7/3’tür. 7/3 içinde 2 tam (6/3) ve 1/3 vardır: 2 tam 1/3 kalıp.', 4, d_paylas(7, 'peynir', 3), '7 kalıp peynir ve 3 kişi')
add(C, 'Kaan, görseldeki tabloyu bir örüntüye göre dolduruyor. Soru işareti yerine hangisi gelmelidir?', '3/4', ['4/3', '3/12', '1/4'],
    'Tabloda bölünen sayı paya, bölen sayı paydaya yazılıyor: 1 ÷ 4 = 1/4, 2 ÷ 4 = 2/4. Aynı kurala göre 3 ÷ 4 = 3/4.', 2, d_tablo('Bölme ve kesir', [('1 ÷ 4', '1/4'), ('2 ÷ 4', '2/4'), ('3 ÷ 4', '?')]), 'Tablo: 1÷4=1/4, 2÷4=2/4, 3÷4=?')
add(C, 'Ela, görseldeki tabloyu bir örüntüye göre dolduruyor. Soru işareti yerine hangi bölme işlemi gelmelidir?', '4 ÷ 5', ['5 ÷ 4', '4 × 5', '5 − 4'],
    'Tabloda bir kesrin payı bölünen, paydası bölen olarak yazılıyor: 1/5 = 1 ÷ 5, 2/5 = 2 ÷ 5. Bu yüzden 4/5 = 4 ÷ 5.', 3, d_tablo('Kesir ve bölme', [('1/5', '1 ÷ 5'), ('2/5', '2 ÷ 5'), ('4/5', '?')], head=('Kesir', 'Bölme')), 'Tablo: 1/5=1÷5, 2/5=2÷5, 4/5=?')
add(C, 'Görseldeki pastanın boyalı kısmı bir paylaşımda bir kişiye düşen payı gösteriyor. Bu pay hangi bölme işleminin sonucudur?', '5 ÷ 6', ['6 ÷ 5', '1 ÷ 5', '5 × 6'],
    'Boyalı kısım 5/6’dır. Kesrin payı bölünen, paydası bölendir: 5/6 = 5 ÷ 6.', 3, d_pasta_dilim(5, 6, 'Bir kişinin payı'), '6 eş dilimin 5’i boyalı pasta')
add(C, 'Kaan, 9/4 kesrini bir bölme işlemi olarak düşünüyor. 9 ÷ 4 işleminin sonucu aşağıdakilerden hangisidir?', '2 tam 1/4', ['4 tam 1/9', '2 tam 1/9', '1 tam 4/9'],
    '9 ÷ 4 = 9/4. 9 içinde 2 tane 4 vardır (8), 1 artar: 9/4 = 2 tam 1/4.', 3, d_kartlar('9 ÷ 4 = ?', ['9', '÷', '4', '=', '?'], w=130), '9 ÷ 4 = ? kartları')
add(C, '10 metre kurdele 4 öğrenciye eşit paylaştırılıyor. Bir öğrenciye kaç metre kurdele düşer?', '2 tam 1/2 m', ['2 tam 1/4 m', '4/10 m', '6 m'],
    '10 ÷ 4 = 10/4. 10 içinde 2 tane 4 vardır (8), 2 artar: 2 tam 2/4 = 2 tam 1/2 metre.', 3, d_bar('Kurdele', '10 m', '4 öğrenciye eşit paylaştırılacak', '10 ÷ 4 = ?'), '10 m kurdele, 4 öğrenci')
add(C, 'Ela, paylaştırma örneklerinden bir genelleme yaptı. Aşağıdakilerden hangisi her zaman doğrudur?', 'a bütün b kişiye eşit paylaştırılırsa her birine a/b düşer.', ['a bütün b kişiye eşit paylaştırılırsa her birine b/a düşer.', 'Paylaştırmada pay her zaman 1’den büyüktür.', 'Paylaştırılan bütün sayısı paydaya yazılır.'],
    'Örnekler: 3 pizza 4 kişiye → 3/4, 2 pasta 5 kişiye → 2/5. Paylaştırılan miktar paya, kişi sayısı paydaya yazılır: a ÷ b = a/b. 3/4 gibi paylar 1’den küçük olabilir.', 4, d_tablo('Örnekler', [('3 pizza, 4 kişi', '3/4'), ('2 pasta, 5 kişi', '2/5'), ('1 ekmek, 3 kişi', '1/3')], head=('Paylaşım', 'Bir kişiye')), 'Paylaşım örnekleri tablosu')
add(C, 'Bir paylaşımda 3 kişinin her birine 2/3 pasta düştü. Kaç pasta paylaştırılmıştır?', '2', ['3', '6', '2/9'],
    'Her birine 2/3 düşüyorsa paylaşım 2 ÷ 3’tür. Bölünen sayı paylaştırılan pasta sayısıdır: 2 pasta. Kontrol: 3 × 2/3 = 6/3 = 2.', 4, d_pasta_dilim(2, 3, 'Bir kişinin payı: 2/3'), '3 eş dilimin 2’si boyalı pasta')
add(C, 'Bir paylaşımda 5 öğrencinin her birine 3/5 metre ip düştü. Toplam kaç metre ip paylaştırılmıştır?', '3', ['5', '15', '8'],
    'Her birine 3/5 düşüyorsa paylaşım 3 ÷ 5’tir; paylaştırılan ip 3 metredir. Kontrol: 5 × 3/5 = 15/5 = 3.', 4, d_serit(5, 3, 'Bir öğrencinin payı: 3/5 m'), '5 eş parçalı şeridin 3’ü boyalı')

add(C, '6 ekmek 4 kişiye eşit paylaştırılıyor. Bir kişiye kaç ekmek düşer?', '1 tam 1/2', ['4/6', '2 tam 1/4', '1 tam 1/4'],
    '6 ÷ 4 = 6/4. 6 içinde 1 tane 4 vardır, 2 artar: 1 tam 2/4 = 1 tam 1/2 ekmek.', 3, d_paylas(6, 'ekmek', 4), '6 ekmek ve 4 kişi')

# ---------------- MAT.6.1.7 ----------------
C = 'MAT.6.1.7'
for tot, pct, ans, wrong, ctx, df in [(200, 60, 120, [60, 140, 80], 'Okul derbisi için tribündeki 200 biletin %60’ı satıldı. Kaç bilet satılmıştır?', 2),
                                       (80, 25, 20, [25, 60, 40], 'Bir sınıftaki 80 kitabın %25’i macera kitabıdır. Sınıfta kaç macera kitabı vardır?', 2),
                                       (150, 40, 60, [40, 90, 110], 'Bahçe kulübü 150 fidenin %40’ını ilk gün dikti. İlk gün kaç fide dikilmiştir?', 3)]:
    add(C, ctx, ans, wrong, f'%{pct} = {pct}/100. {tot} × {pct}/100 = {ans}. Kolay yol: {ek(tot,'in')} %10’u {tot // 10}, %{pct} ise {pct // 10} × {tot // 10} = {ans}.' if pct % 10 == 0 else f'%25 = 1/4. {tot} ÷ 4 = {ans}.', df,
        d_bar('Yüzde hesabı', tot, f'%{ek(pct,"i")} kaçtır?', f'%{pct} = {pct}/100'), f'Toplam {tot}, %{pct}’i soruluyor')
add(C, 'Kantinde 40 liralık meyve suyuna %20 indirim yapıldı. Meyve suyunun yeni fiyatı kaç liradır?', 32, [20, 38, 8],
    '40’ın %20’si 40 × 20/100 = 8 liradır. Yeni fiyat 40 − 8 = 32 liradır. 8 lira indirim miktarıdır, yeni fiyat değildir.', 3, d_tags('Kantin', ['40 TL', '%20 indirim'], RED), '40 TL fiyat ve %20 indirim etiketi')
add(C, 'Bir kitapçıda 250 liralık bir kitap setine %10 indirim yapıldı. Setin indirimli fiyatı kaç liradır?', 225, [240, 25, 200],
    '250’nin %10’u 25 liradır. İndirimli fiyat 250 − 25 = 225 liradır.', 3, d_tags('Kitap seti', ['250 TL', '%10 indirim'], RED), '250 TL fiyat ve %10 indirim etiketi')
add(C, 'Okul kütüphanesindeki 120 kitabın 3/4’ü bu dönem okundu. Bu dönem kaç kitap okunmuştur?', 90, [30, 40, 160],
    '120’nin 1/4’ü 120 ÷ 4 = 30’dur. 3/4’ü ise 3 × 30 = 90 kitaptır. 30 okunmayan kitap sayısıdır.', 2, d_bar('Kütüphane', 120, 'kitabın 3/4’ü okundu', '3/4 = ?'), '120 kitap, 3/4’ü okundu')
add(C, 'İp atlama takımındaki 60 öğrencinin 2/5’i 6-A’dandır. Takımda 6-A’dan kaç öğrenci vardır?', 24, [12, 36, 30],
    '60’ın 1/5’i 12’dir. 2/5’i ise 2 × 12 = 24 öğrencidir.', 3, d_bar('İp atlama takımı', 60, 'öğrencinin 2/5’i 6-A’dan', '2/5 = ?'), '60 öğrenci, 2/5’i 6-A’dan')
add(C, 'Ela sabah 2,5 km, akşam 1,75 km yürüdü. Ela gün boyunca toplam kaç km yürümüştür?', '4,25', ['3,25', '4,75', '1,25'],
    'Ondalık gösterimler toplanırken virgüller alt alta gelir: 2,50 + 1,75 = 4,25 km.', 2, d_yol([2.5, 1.75], ['Sabah 2,5 km', 'Akşam 1,75 km'], 'Ela’nın yürüyüşü', names=('', '', '')), 'Sabah 2,5 km, akşam 1,75 km yol')
add(C, 'Kaan 5 lira ile kantinden 3,45 liralık bir ürün aldı. Kaan’ın para üstü kaç liradır?', '1,55', ['2,55', '1,45', '8,45'],
    '5,00 − 3,45 = 1,55 lira. Virgüller alt alta yazılarak çıkarma yapılır.', 3, d_tags('Kantin', ['5 TL', '3,45 TL'], GREEN), 'Ödenen 5 TL, ürün 3,45 TL')
add(C, 'Görseldeki kartlardan hangisi diğerlerine eşit değildir?', '0,4', ['%25', '1/4', '0,25'],
    '%25 = 25/100 = 1/4 = 0,25 olduğundan üçü birbirine eşittir. 0,4 = 40/100 = %40’tır, diğerlerine eşit değildir.', 3, d_kartlar('Hangisi farklı?', ['%25', '1/4', '0,25', '0,4']), 'Dört kart: %25, 1/4, 0,25, 0,4')
add(C, 'Bir anket sonucunda öğrencilerin 0,4’ü bilim merkezini seçti. Bu oran yüzde kaçtır?', '%40', ['%4', '%0,4', '%60'],
    '0,4 = 4/10 = 40/100 = %40.', 2, d_ekran('Anket sonucu', '0,4', 'bilim merkezini seçenler'), 'Ekranda 0,4 yazıyor')
add(C, 'Kenan 10 şutun 6’sını, Bulut 20 şutun 13’ünü kaleye isabet ettirdi. İsabet yüzdesi daha yüksek olan oyuncu ve isabet yüzdesi aşağıdakilerden hangisidir?', 'Bulut, %65', ['Kenan, %60', 'Bulut, %13', 'Kenan, %6'],
    'Kenan: 6/10 = 60/100 = %60. Bulut: 13/20 = 65/100 = %65. %65 > %60 olduğundan Bulut daha isabetlidir.', 4, d_tablo('Şut istatistiği', [('Kenan', '6 / 10'), ('Bulut', '13 / 20')], head=('Oyuncu', 'İsabet / Şut')), 'Kenan 10 şutta 6, Bulut 20 şutta 13 isabet')

# ---------------- MAT.6.1.8 ----------------
C = 'MAT.6.1.8'
add(C, 'Define haritasındaki ilk ipucuna göre kamp alanından çama kadar görseldeki mesafe yürünecek. Bu mesafe kaç metredir?', '1200 m', ['120 m', '12 m', '12 000 m'],
    '1 km = 1000 m’dir. 1,2 km = 1,2 × 1000 = 1200 m.', 2, d_yol([1.2], ['1,2 km'], 'Define haritası'), 'Kamp ile çam arası 1,2 km')
add(C, 'Okul ile spor salonu arası 3,5 km’dir. Bu mesafe kaç metredir?', '3500 m', ['350 m', '35 m', '3005 m'],
    '1 km = 1000 m olduğundan 3,5 km = 3,5 × 1000 = 3500 m.', 2, d_ekran('Yol tabelası', '3,5', 'kilometre', color=(20, 83, 45)), 'Tabelada 3,5 km yazıyor')
add(C, 'Zeynep çamdan kuzeye 350 cm ölçecek. Bu uzunluk kaç metredir?', '3,5 m', ['35 m', '0,35 m', '350 m'],
    '100 cm = 1 m’dir. 350 cm = 350 ÷ 100 = 3,5 m.', 2, d_bar('İkinci ipucu', '350 cm', 'Kaç metre?', '100 cm = 1 m'), '350 cm uzunluk')
add(C, 'Kaan’ın boyu 1,48 m’dir. Kaan’ın boyu kaç santimetredir?', '148 cm', ['14,8 cm', '1480 cm', '48 cm'],
    '1 m = 100 cm olduğundan 1,48 m = 1,48 × 100 = 148 cm.', 2, d_ekran('Boy ölçümü', '1,48', 'metre'), 'Boy ölçer ekranında 1,48 m')
add(C, 'Görseldeki cetvelle ölçülen kalemin uzunluğu kaç milimetredir?', '74 mm', ['7,4 mm', '740 mm', '70 mm'],
    'Kalem 0’dan başlayıp 7 cm’yi 4 küçük çizgi geçiyor: 7,4 cm. 1 cm = 10 mm olduğundan 7,4 cm = 74 mm.', 3, d_cetvel(74, 'Cetvelle ölçüm'), 'Cetvel üzerinde 7,4 cm uzunluğunda nesne')
add(C, 'Dere kenarında bulunan küçük bir anahtarın uzunluğunu ölçmek için en uygun birim hangisidir?', 'Santimetre', ['Kilometre', 'Metre', 'Milimetre'],
    'Anahtar avuç içine sığacak kadar küçüktür; uzunluğu birkaç santimetredir. Metre ve kilometre çok büyük birimlerdir; milimetre ise anahtar için gereğinden küçüktür.', 2,
    d_kartlar('Hangi birim?', ['km', 'm', 'cm', 'mm']), 'Dört birim kartı')
add(C, 'İki şehir arasındaki uzaklığı belirtmek için en uygun birim hangisidir?', 'Kilometre', ['Metre', 'Santimetre', 'Milimetre'],
    'Şehirler arası uzaklıklar binlerce metre tutar; bu yüzden kilometre en uygun birimdir.', 1, d_kartlar('Hangi birim?', ['km', 'm', 'cm', 'mm']), 'Dört birim kartı')
add(C, 'Bir kurşun kalemin ucunun kalınlığını belirtmek için en uygun birim hangisidir?', 'Milimetre', ['Santimetre', 'Metre', 'Kilometre'],
    'Kalem ucu 1 santimetreden çok daha incedir; milimetre bu kadar küçük uzunluklar için uygundur.', 2, d_kartlar('Hangi birim?', ['km', 'm', 'cm', 'mm']), 'Dört birim kartı')
add(C, 'Define avında önce 1200 m, sonra 800 m yürünmüştür. Toplam yol kaç kilometredir?', '2 km', ['20 km', '0,2 km', '2000 km'],
    '1200 m + 800 m = 2000 m. 1000 m = 1 km olduğundan 2000 m = 2 km.', 3, d_yol([1200, 800], ['1200 m', '800 m'], 'Define yolu'), 'İki parçalı yol: 1200 m ve 800 m')
add(C, 'Ela’nın 1,5 m ve 75 cm uzunluğunda iki ipi var. İplerin toplam uzunluğu kaç santimetredir?', '225 cm', ['76,5 cm', '90 cm', '150 cm'],
    'Önce birimler eşitlenir: 1,5 m = 150 cm. 150 cm + 75 cm = 225 cm.', 3, d_kartlar('İki ip', ['1,5 m', '+', '75 cm'], w=200), 'İp uzunlukları: 1,5 m ve 75 cm')
add(C, 'Görselde dört tahtanın uzunlukları farklı birimlerle verilmiştir. En uzun tahta hangisidir?', '1600 mm', ['1,5 m', '145 cm', '0,0014 km'],
    'Hepsini metreye çevirelim: 1,5 m; 145 cm = 1,45 m; 1600 mm = 1,6 m; 0,0014 km = 1,4 m. En uzun 1,6 m yani 1600 mm’dir.', 4, d_tags('Tahta uzunlukları', ['1,5 m', '145 cm', '1600 mm', '0,0014 km'], ORANGE), 'Dört tahta uzunluğu')
add(C, 'Bir koşu parkurunun bir turu 400 m’dir. Kenan 5 tur koşarsa kaç kilometre koşmuş olur?', '2 km', ['20 km', '0,2 km', '4 km'],
    '5 × 400 m = 2000 m. 1000 m = 1 km olduğundan 2000 m = 2 km.', 3, d_bar('Koşu parkuru', '1 tur = 400 m', 'Kenan 5 tur koşuyor', '5 tur = ? km'), 'Bir tur 400 m, 5 tur')

# ---------------- paketle ----------------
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
json.dump(summary, open('/home/claude/soru/ozet2.json', 'w'), ensure_ascii=False)
print({k: len(v) for k, v in Q.items()}, 'toplam', sum(len(v) for v in Q.values()), counts)
