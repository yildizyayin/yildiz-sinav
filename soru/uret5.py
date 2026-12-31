# 6. sınıf matematik · 4. Tema (Geometrik Nicelikler) · MAT.6.4.1–6.4.6 · şablonla, yapay zekâsız
import json, hashlib, os, random, math, shutil
from cizim import *
OUT = '/home/claude/soru/paket5'; shutil.rmtree(OUT, ignore_errors=True)
random.seed(65); Q = {}
def add(code, stem, correct, wrong, solution, diff, draw, alt):
    Q.setdefault(code, []).append(dict(stem=stem, correct=str(correct), wrong=[str(w) for w in wrong], solution=solution, diff=diff, draw=draw, alt=alt))
rad = math.radians
def n(x):
    if abs(x - round(x)) < 1e-9:
        s = str(int(round(x)))
        if len(s) > 4: s = f'{int(round(x)):,}'.replace(',', ' ')
        return s
    return (f'{x:.2f}'.rstrip('0').rstrip('.')).replace('.', ',')
def dash(d, a, b, col=MUTED, w=3, L=12):
    (x1, y1), (x2, y2) = a, b; D = math.hypot(x2 - x1, y2 - y1); k = int(D // L)
    for i in range(0, k, 2):
        t0, t1 = i / k, min(1, (i + 1) / k); d.line([x1 + (x2 - x1) * t0, y1 + (y2 - y1) * t0, x1 + (x2 - x1) * t1, y1 + (y2 - y1) * t1], fill=col, width=w)
def rmark(d, x, y, s=16, sx=1):
    d.line([x + s * sx, y, x + s * sx, y - s, x, y - s], fill=INK, width=2)
# ---------- çizimler ----------
def d_metin(title, lines):
    def f(p):
        im, d = canvas(title); y = 120
        for s, col in lines: card(d, 80, y, 840, 80, s, 30, 'white', col); y += 110
        save(im, p)
    return f
def d_izgara(title, cols, rows, side_txt=None, top_txt=None, note=None, fill=(219, 234, 254)):
    def f(p):
        im, d = canvas(title); c = min(560 // cols, 360 // rows); x0 = 500 - cols * c / 2; y0 = 110 + (380 - rows * c) / 2
        d.rectangle([x0, y0, x0 + cols * c, y0 + rows * c], fill=fill)
        for i in range(cols + 1): d.line([x0 + i * c, y0, x0 + i * c, y0 + rows * c], fill=BLUE if i in (0, cols) else LINE, width=4 if i in (0, cols) else 2)
        for j in range(rows + 1): d.line([x0, y0 + j * c, x0 + cols * c, y0 + j * c], fill=BLUE if j in (0, rows) else LINE, width=4 if j in (0, rows) else 2)
        if top_txt: ctext(d, (500, y0 - 22), top_txt, 26, GREEN, True)
        if side_txt: ctext(d, (x0 - 16, y0 + rows * c / 2), side_txt, 26, GREEN, True, 'rm')
        if note: ctext(d, (500, 530), note, 22, MUTED)
        save(im, p)
    return f
def d_para(title, base, h, kind='par', blab=None, hlab=None, extra=None, diag=False):
    """kind: par (paralelkenar), tri (dar üçgen), obt (geniş açılı üçgen, yükseklik dışarıda)"""
    def f(p):
        im, d = canvas(title); y = 440; top = 170
        if kind == 'par':
            P = [(220, y), (680, y), (800, top), (340, top)]; foot = (340, y)
        elif kind == 'tri':
            P = [(240, y), (760, y), (440, top)]; foot = (440, y)
        else:
            P = [(330, y), (620, y), (200, top)]; foot = (200, y); dash(d, (200, y), (330, y), MUTED)
        d.polygon(P, fill=(239, 246, 255)); d.line(P + [P[0]], fill=BLUE, width=5)
        if diag: d.line([P[0], P[2]], fill=ORANGE, width=5)
        else: dash(d, (foot[0], top), foot, ORANGE, 4); rmark(d, foot[0], y, 16, 1)
        bx = (P[0][0] + P[1][0]) / 2
        if blab: ctext(d, (bx, y + 30), blab, 28, GREEN, True)
        if hlab: ctext(d, (foot[0] + 12, (top + y) / 2), hlab, 28, ORANGE, True, 'lm')
        if extra: ctext(d, extra[0], extra[1], 26, MUTED, True)
        save(im, p)
    return f
def d_bilesik(title, kind, labs):
    def f(p):
        im, d = canvas(title); s = 48
        def L(x, y): return (500 + x * s, 470 - y * s)
        if kind == 'L':
            a, b, c, e = labs['dim']  # toplam genişlik a, yükseklik b, üst kol genişliği c, alt kol yüksekliği e
            pts = [L(-a / 2, 0), L(a / 2, 0), L(a / 2, e), L(-a / 2 + c, e), L(-a / 2 + c, b), L(-a / 2, b)]
        elif kind == 'ev':
            a, b, h = labs['dim']; pts = [L(-a / 2, 0), L(a / 2, 0), L(a / 2, b), L(0, b + h), L(-a / 2, b)]
            dash(d, L(-a / 2, b), L(a / 2, b), MUTED); dash(d, L(0, b), L(0, b + h), ORANGE)
        elif kind == 'yol':
            a, b, w = labs['dim']; pts = [L(-a / 2, 0), L(a / 2, 0), L(a / 2, b), L(-a / 2, b)]
        d.polygon(pts, fill=(220, 252, 231)); d.line(pts + [pts[0]], fill=GREEN, width=5)
        if kind == 'yol':
            q = [L(-w / 2 - 1.2, 0), L(w / 2 - 1.2, 0), L(w / 2 + 1.2, b), L(-w / 2 + 1.2, b)]
            d.polygon(q, fill=(254, 243, 199)); d.line(q + [q[0]], fill=ORANGE, width=4)
        for (xy, t, col) in labs['t']: ctext(d, L(*xy), t, 26, col, True)
        save(im, p)
    return f
def d_cember(title, lab, kind='cap', r=170, note=None):
    def f(p):
        im, d = canvas(title); cx, cy = 500, 315
        d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=BLUE, width=6); d.ellipse([cx - 6, cy - 6, cx + 6, cy + 6], fill=INK)
        ctext(d, (cx - 4, cy + 24), 'O', 24, INK, True)
        if kind == 'cap': d.line([cx - r, cy, cx + r, cy], fill=ORANGE, width=5); ctext(d, (cx + r / 2, cy - 24), lab, 28, ORANGE, True)
        elif kind == 'yaricap': d.line([cx, cy, cx + r * .8, cy - r * .6], fill=ORANGE, width=5); ctext(d, (cx + r * .45, cy - r * .3 - 26), lab, 28, ORANGE, True)
        if note: ctext(d, (500, 530), note, 22, MUTED)
        save(im, p)
    return f
def d_merkez(title, ang, alab=None, arclab=None, start=-90, dots=0, note=None, r=180):
    def f(p):
        im, d = canvas(title); cx, cy = 500, 320
        d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=LINE, width=4)
        a0, a1 = start, start + ang
        d.arc([cx - r, cy - r, cx + r, cy + r], a0, a1, fill=ORANGE, width=9)
        for a in (a0, a1): d.line([cx, cy, cx + r * math.cos(rad(a)), cy + r * math.sin(rad(a))], fill=BLUE, width=5)
        if ang < 360: d.arc([cx - 46, cy - 46, cx + 46, cy + 46], a0, a1, fill=PURPLE, width=4)
        d.ellipse([cx - 6, cy - 6, cx + 6, cy + 6], fill=INK); ctext(d, (cx - 22, cy + 22), 'O', 24, INK, True)
        m = rad((a0 + a1) / 2)
        if alab: ctext(d, (cx + 82 * math.cos(m), cy + 82 * math.sin(m)), alab, 26, PURPLE, True)
        if arclab: ctext(d, (cx + (r + 40) * math.cos(m), cy + (r + 34) * math.sin(m)), arclab, 26, ORANGE, True)
        for i in range(dots):
            a = rad(-90 + i * 360 / dots); d.ellipse([cx + r * math.cos(a) - 12, cy + r * math.sin(a) - 12, cx + r * math.cos(a) + 12, cy + r * math.sin(a) + 12], fill=GREEN)
        if note: ctext(d, (500, 535), note, 22, MUTED)
        save(im, p)
    return f

# ---------- MAT.6.4.1 (9) alan ölçme birimleri ----------
C = 'MAT.6.4.1'
add(C, 'Görseldeki piknik örtüsü, bir kenarı 1 m olan bir karedir. 1 m = 10 dm olduğuna göre örtünün alanı kaç dm²’dir?', '100 dm²', ['10 dm²', '1000 dm²', '40 dm²'],
    'Kenarı 10 dm olan karenin alanı 10 × 10 = 100 dm²’dir. Yani 1 m² = 100 dm².', 2, d_izgara('Piknik örtüsü', 10, 10, '10 dm', '1 m = 10 dm', 'Her küçük kare 1 dm²'), 'Kenarı 1 metre olan kare, 10’a 10 küçük kareye bölünmüş')
add(C, '1 dm² kaç cm²’dir?', '100 cm²', ['10 cm²', '1000 cm²', '10 000 cm²'],
    '1 dm = 10 cm’dir. Kenarı 10 cm olan karenin alanı 10 × 10 = 100 cm²’dir.', 1, d_izgara('1 dm²', 10, 10, '10 cm', '1 dm = 10 cm', 'Her küçük kare 1 cm²'), 'Kenarı 1 desimetre olan kare, 100 küçük kareye bölünmüş')
for v, df in [(12, 3)]:
    add(C, f'{v} m² kaç dm²’dir?', f'{n(v * 100)} dm²', [f'{n(v * 10)} dm²', f'{n(v * 1000)} dm²', f'{n(v * 10000)} dm²'],
        f'1 m² = 100 dm² olduğundan {v} m² = {v} × 100 = {n(v * 100)} dm².', df, d_metin('Alan birimleri', [('1 m² = 100 dm²', BLUE), ('1 dm² = 100 cm²', GREEN), (f'{v} m² = ? dm²', ORANGE)]), 'Alan birimleri dönüşüm tablosu')
add(C, '5 m² kaç cm²’dir?', '50 000 cm²', ['500 cm²', '5000 cm²', '500 000 cm²'],
    '1 m² = 100 dm² = 10 000 cm². 5 m² = 5 × 10 000 = 50 000 cm².', 4, d_metin('Alan birimleri', [('1 m² = 100 dm²', BLUE), ('1 dm² = 100 cm²', GREEN), ('5 m² = ? cm²', ORANGE)]), 'Alan birimleri dönüşüm tablosu')
add(C, 'Kaan’ın masa örtüsünün alanı 2400 cm²’dir. Bu alan kaç dm²’dir?', '24 dm²', ['240 dm²', '2,4 dm²', '24 000 dm²'],
    'Büyük birime geçerken 100’e böleriz: 2400 ÷ 100 = 24 dm².', 3, d_metin('Masa örtüsü', [('Alan: 2400 cm²', GREEN), ('1 dm² = 100 cm²', BLUE), ('2400 cm² = ? dm²', ORANGE)]), 'Masa örtüsü alanı 2400 santimetrekare')
add(C, 'Aşağıdakilerden hangisi 4 m²’ye eşittir?', '400 dm²', ['40 dm²', '4000 cm²', '400 cm²'],
    '4 m² = 4 × 100 = 400 dm² = 40 000 cm². Seçeneklerden yalnızca 400 dm² eşittir.', 3, d_metin('Hangisi eşit?', [('4 m²', BLUE), ('1 m² = 100 dm²', GREEN), ('1 m² = 10 000 cm²', PURPLE)]), '4 metrekare ve dönüşüm bilgileri')
add(C, 'Elif’in bahçe kulübü dört tarh hazırladı. Alanları 3 m², 290 dm², 31 000 cm² ve 28 000 cm²’dir. En büyük tarhın alanı hangisidir?', '31 000 cm²', ['3 m²', '290 dm²', '28 000 cm²'],
    'Hepsini dm²’ye çevirelim: 3 m² = 300 dm², 290 dm², 31 000 cm² = 310 dm², 28 000 cm² = 280 dm². En büyüğü 310 dm², yani 31 000 cm².', 5, d_metin('Dört tarh', [('3 m²   ·   290 dm²', GREEN), ('31 000 cm²   ·   28 000 cm²', GREEN), ('Hangisi en büyük?', ORANGE)]), 'Dört tarhın alanları farklı birimlerle')
add(C, 'Bir şehrin yüz ölçümünü belirtmek için en uygun alan ölçme birimi hangisidir?', 'km²', ['m²', 'dm²', 'cm²'],
    'Şehir gibi çok geniş alanlar km² ile ifade edilir. m², dm² ve cm² daha küçük alanlar içindir.', 1, d_metin('Uygun birim', [('Defter kapağı → cm²', BLUE), ('Sınıfın tabanı → m²', GREEN), ('Bir şehir → ?', ORANGE)]), 'Alanlar ve uygun birimler')
add(C, 'Göl kenarındaki piknik alanı 2 m’ye 3 m boyutlarında dikdörtgen bir örtüyle kaplandı. Örtünün alanı kaç dm²’dir?', '600 dm²', ['6 dm²', '60 dm²', '6000 dm²'],
    'Alan 2 × 3 = 6 m²’dir. 6 m² = 6 × 100 = 600 dm².', 3, d_izgara('Piknik örtüsü', 3, 2, '2 m', '3 m', 'Her kare 1 m²'), '2 metreye 3 metre örtü, 6 kareye bölünmüş')
assert len(Q[C]) == 9

# ---------- MAT.6.4.2 (9) üçgen ve paralelkenar alanı ----------
C = 'MAT.6.4.2'
for a, h, s, df in [(8, 5, 6, 2), (12, 7, 9, 3), (15, 6, 8, 3)]:
    add(C, f'Görseldeki paralelkenarın taban uzunluğu {a} cm, bu tabana ait yüksekliği {h} cm’dir. Paralelkenarın alanı kaç cm²’dir?', f'{a * h} cm²', [f'{a * h // 2} cm²' if a * h % 2 == 0 else f'{n(a * h / 2)} cm²', f'{2 * (a + h)} cm²', f'{a * h + 10} cm²'],
        f'Paralelkenarın alanı = taban × yükseklik = {a} × {h} = {a * h} cm².', df, d_para('Paralelkenar', a, h, 'par', f'{a} cm', f'{h} cm'), f'Paralelkenar; taban {a}, yükseklik {h} santimetre')
for a, h, kind, df in [(10, 6, 'tri', 2), (14, 8, 'tri', 3), (6, 9, 'obt', 4)]:
    add(C, f'Görseldeki üçgenin taban uzunluğu {a} cm, bu tabana ait yüksekliği {h} cm’dir. Üçgenin alanı kaç cm²’dir?', f'{a * h // 2} cm²', [f'{a * h} cm²', f'{a + h} cm²', f'{2 * (a + h)} cm²'],
        f'Üçgenin alanı = (taban × yükseklik) ÷ 2 = ({a} × {h}) ÷ 2 = {a * h // 2} cm².' + (' Geniş açılı üçgende yükseklik üçgenin dışına düşebilir; hesap aynıdır.' if kind == 'obt' else ''), df,
        d_para('Üçgen', a, h, kind, f'{a} cm', f'{h} cm'), f'Üçgen; taban {a}, yükseklik {h} santimetre')
add(C, 'Alanı 48 cm² olan bir paralelkenarın taban uzunluğu 8 cm’dir. Bu tabana ait yükseklik kaç santimetredir?', '6 cm', ['12 cm', '40 cm', '4 cm'],
    'Taban × yükseklik = alan: 8 × ? = 48, yükseklik = 48 ÷ 8 = 6 cm.', 4, d_para('Paralelkenar', 8, 6, 'par', '8 cm', '?', ((500, 300), 'Alan = 48 cm²')), 'Paralelkenar; alan 48, taban 8, yükseklik soru işareti')
add(C, 'Alanı 24 cm² olan bir üçgenin taban uzunluğu 8 cm’dir. Bu tabana ait yükseklik kaç santimetredir?', '6 cm', ['3 cm', '12 cm', '16 cm'],
    '(8 × yükseklik) ÷ 2 = 24 ise 8 × yükseklik = 48, yükseklik = 6 cm.', 5, d_para('Üçgen', 8, 6, 'tri', '8 cm', '?'), 'Üçgen; alan 24, taban 8, yükseklik soru işareti')
add(C, 'Kaan, paralelkenarın alanını hesaplarken tabana ait yüksekliği çizecek. Yükseklik tabanla nasıl olmalıdır?', 'Tabana dik olmalı', ['Tabana paralel olmalı', 'Yan kenara eşit olmalı', 'Tabanın yarısı kadar olmalı'],
    'Yükseklik, karşı kenardan tabana dik olarak çizilen doğru parçasıdır. Görseldeki dik açı işareti bunu gösterir.', 2, d_para('Yükseklik', 0, 0, 'par'), 'Paralelkenarda tabana dik çizilmiş kesikli yükseklik')
assert len(Q[C]) == 9

# ---------- MAT.6.4.3 (8) alan problemleri ----------
C = 'MAT.6.4.3'
add(C, 'Görseldeki L biçimli çiçek tarhının alanı kaç m²’dir?', '28 m²', ['36 m²', '24 m²', '20 m²'],
    'Tarhı iki dikdörtgene ayıralım: 8 × 2 = 16 m² ve 3 × 4 = 12 m² (üst kol 3 m geniş, 4 m yüksek). Toplam 16 + 12 = 28 m².', 4,
    d_bilesik('L biçimli tarh', 'L', {'dim': (8, 6, 3, 2), 't': [((0, -.6), '8 m', GREEN), ((4.6, 1), '2 m', GREEN), ((-1.5, 6.6), '3 m', GREEN), ((-4.7, 3), '6 m', GREEN)]}), 'L biçimli tarh: alt kenar 8, sol kenar 6, üst kol 3, alt kol yüksekliği 2 metre')
add(C, 'Görseldeki L biçimli bahçenin alanı kaç m²’dir?', '22 m²', ['30 m²', '18 m²', '26 m²'],
    'Alt dikdörtgen 6 × 2 = 12 m², üst dikdörtgen 2 × 5 = 10 m² (5 = 7 − 2). Toplam 12 + 10 = 22 m².', 4,
    d_bilesik('L biçimli bahçe', 'L', {'dim': (6, 7, 2, 2), 't': [((0, -.6), '6 m', GREEN), ((3.6, 1), '2 m', GREEN), ((-2, 7.5), '2 m', GREEN), ((-3.7, 3.5), '7 m', GREEN)]}), 'L biçimli bahçe: alt kenar 6, sol kenar 7, üst kol 2, alt kol yüksekliği 2 metre')
add(C, 'Görseldeki kulübe cephesi bir dikdörtgen ile bir üçgenden oluşuyor. Cephenin alanı kaç m²’dir?', '30 m²', ['36 m²', '24 m²', '42 m²'],
    'Dikdörtgen: 6 × 4 = 24 m². Üçgen: (6 × 2) ÷ 2 = 6 m². Toplam 24 + 6 = 30 m².', 4,
    d_bilesik('Kulübe cephesi', 'ev', {'dim': (6, 4, 2), 't': [((0, -.6), '6 m', GREEN), ((3.6, 2), '4 m', GREEN), ((.6, 5), '2 m', ORANGE)]}), 'Kulübe cephesi: dikdörtgen 6 ye 4, üstte yüksekliği 2 olan üçgen')
add(C, 'Uzun kenarı 3 m, kısa kenarı 2 m olan dikdörtgen bir zemin, bir kenarı 50 cm olan kare fayanslarla boşluksuz kaplanacak. Kaç fayans gerekir?', 24, [6, 12, 48],
    'Zemin 3 × 2 = 6 m² = 60 000 cm². Bir fayans 50 × 50 = 2500 cm². 60 000 ÷ 2500 = 24 fayans. (Ya da 6 sıra × 4 sütun.)', 5, d_izgara('Fayans döşeme', 6, 4, '2 m', '3 m', 'Her kare 50 cm × 50 cm'), '3 metreye 2 metre zemin, 6’ya 4 fayans')
add(C, 'Üçgen biçimli bir tarhın tabanı 6 m, yüksekliği 4 m’dir. Her metrekareye 3 fide dikilecektir. Kaç fide gerekir?', 36, [72, 12, 30],
    'Alan (6 × 4) ÷ 2 = 12 m². 12 × 3 = 36 fide.', 4, d_para('Üçgen tarh', 6, 4, 'tri', '6 m', '4 m'), 'Üçgen tarh; taban 6, yükseklik 4 metre')
add(C, '10 m’ye 6 m boyutlarındaki dikdörtgen bahçenin içinden, görseldeki gibi taban uzunluğu 2 m olan paralelkenar biçiminde bir yol geçiyor. Yol dışında kalan çimenli alan kaç m²’dir?', '48 m²', ['60 m²', '12 m²', '52 m²'],
    'Bahçe 10 × 6 = 60 m². Yol bir paralelkenar: taban 2 m, yükseklik 6 m, alanı 12 m². Çimen 60 − 12 = 48 m².', 5,
    d_bilesik('Bahçe ve yol', 'yol', {'dim': (10, 6, 2), 't': [((3, -.6), '10 m', GREEN), ((5.6, 3), '6 m', GREEN), ((-1.2, -.6), '2 m', ORANGE)]}), 'Dikdörtgen bahçe 10’a 6, içinden tabanı 2 metre paralelkenar yol')
add(C, 'Tabanı 8 m, yüksekliği 6 m olan üçgen tarh ile kısa kenarı 4 m olan dikdörtgen tarhın alanları eşittir. Dikdörtgen tarhın uzun kenarı kaç metredir?', '6 m', ['12 m', '24 m', '8 m'],
    'Üçgenin alanı (8 × 6) ÷ 2 = 24 m². Dikdörtgen: 4 × ? = 24, uzun kenar 6 m.', 5, d_metin('Eşit alanlar', [('Üçgen: taban 8 m, yükseklik 6 m', GREEN), ('Dikdörtgen: kısa kenar 4 m', BLUE), ('Alanlar eşit → uzun kenar?', ORANGE)]), 'Üçgen ve dikdörtgen tarh bilgileri')
add(C, 'Alanı 40 m² olan paralelkenar biçimli bir tarh, bir köşegeni boyunca iki üçgen tarha ayrılıyor. Üçgen tarhlardan birinin alanı kaç m²’dir?', '20 m²', ['40 m²', '10 m²', '80 m²'],
    'Köşegen paralelkenarı eş iki üçgene ayırır. Her biri 40 ÷ 2 = 20 m².', 3, d_para('Köşegenle bölünmüş tarh', 0, 0, 'par', None, None, ((500, 520), 'Tarhın alanı = 40 m²'), True), 'Paralelkenar tarh, alan 40 metrekare')
assert len(Q[C]) == 8

# ---------- MAT.6.4.4 (8) π sayısı ----------
C = 'MAT.6.4.4'
add(C, 'Nibiru Hoca bir tabağı ölçtü: çapı 20 cm, çevresi 62,8 cm. Tabakta çember uzunluğunun çapa oranı kaçtır?', '3,14', ['2', '42,8', '82,8'],
    'Oran = çevre ÷ çap = 62,8 ÷ 20 = 3,14.', 3, d_cember('Tabak', '20 cm', 'cap', note='Çevre = 62,8 cm'), 'Tabak; çap 20, çevre 62,8 santimetre')
add(C, 'Bulut’un bisiklet tekerleğinin çapı 50 cm, çevresi 157 cm’dir. Tekerlekte çember uzunluğunun çapa oranı kaçtır?', '3,14', ['3,5', '107', '207'],
    'Oran = 157 ÷ 50 = 3,14.', 3, d_cember('Bisiklet tekerleği', '50 cm', 'cap', note='Çevre = 157 cm'), 'Tekerlek; çap 50, çevre 157 santimetre')
add(C, 'Bütün çemberlerde çember uzunluğunun çapa oranı için hangisi doğrudur?', 'Hep aynı sayıdır (π).', ['Büyük çemberde daha büyüktür.', 'Küçük çemberde daha büyüktür.', 'Her çemberde farklıdır.'],
    'Çember ne kadar büyük olursa olsun çevre ÷ çap hep aynı sabit sayıdır. Bu sayıya π denir, yaklaşık 3,14’tür.', 2, d_metin('π makinesi', [('Tabak: 62,8 ÷ 20 = 3,14', BLUE), ('Tekerlek: 157 ÷ 50 = 3,14', GREEN), ('Halka: 31,4 ÷ 10 = ?', ORANGE)]), 'Üç farklı çemberin ölçümleri')
add(C, 'π sayısı için aşağıdakilerden hangisi doğrudur?', 'Çember uzunluğunun çapa oranıdır.', ['Çapın çember uzunluğuna oranıdır.', 'Çember uzunluğunun yarıçapa oranıdır.', 'Yarıçapın çapa oranıdır.'],
    'π = çember uzunluğu ÷ çap. Yarıçapa oranı 2π olur, yarıçapın çapa oranı ise 1/2’dir.', 3, d_cember('π nedir?', 'çap', 'cap', note='π = çember uzunluğu ÷ çap'), 'Çember ve çapı')
add(C, 'Yarıçapı 5 cm olan bir çemberin çapı kaç santimetredir?', '10 cm', ['5 cm', '2,5 cm', '15 cm'],
    'Çap, yarıçapın iki katıdır: 2 × 5 = 10 cm.', 1, d_cember('Çember', '5 cm', 'yaricap'), 'Çember; yarıçap 5 santimetre')
add(C, 'Ela çapı 7 cm olan bir halkanın çevresini 22 cm ölçtü. Bu halkada çevrenin çapa oranı yaklaşık kaçtır?', 'Yaklaşık 3,14', ['Yaklaşık 2', 'Yaklaşık 15', 'Yaklaşık 29'],
    '22 ÷ 7 ≈ 3,14. Ölçümler π’ye yakın bir değer verir.', 3, d_cember('Halka', '7 cm', 'cap', note='Çevre ≈ 22 cm'), 'Halka; çap 7, çevre 22 santimetre')
add(C, 'Mete üç çemberi ölçtü: 1. çember çap 10 cm, çevre 31,4 cm · 2. çember çap 20 cm, çevre 62,8 cm · 3. çember çap 10 cm, çevre 50 cm. Hangi ölçümde hata yapılmıştır?', '3. çember', ['1. çember', '2. çember', 'Hiçbirinde'],
    'Çevre ÷ çap hep π ≈ 3,14 olmalı. 31,4 ÷ 10 = 3,14 ve 62,8 ÷ 20 = 3,14 doğru; 50 ÷ 10 = 5 olamaz.', 4, d_metin('Mete’nin ölçümleri', [('1. çap 10 cm · çevre 31,4 cm', BLUE), ('2. çap 20 cm · çevre 62,8 cm', GREEN), ('3. çap 10 cm · çevre 50 cm', PURPLE)]), 'Üç çemberin ölçüm tablosu')
add(C, 'Bir çemberin çapı iki katına çıkarılırsa çember uzunluğu nasıl değişir?', 'İki katına çıkar.', ['Değişmez.', 'Yarıya iner.', 'Dört katına çıkar.'],
    'Çember uzunluğu = π × çap. Çap iki katına çıkınca çevre de iki katına çıkar.', 4, d_metin('Çap ve çevre', [('Çevre = π × çap', BLUE), ('Çap: 10 cm → 20 cm', GREEN), ('Çevre: ? ', ORANGE)]), 'Çap ve çevre ilişkisi')
assert len(Q[C]) == 8

# ---------- MAT.6.4.5 (8) çember uzunluğu ----------
C = 'MAT.6.4.5'
add(C, 'Sahadaki orta yuvarlağın yarıçapı 2 m’dir. Orta yuvarlağın çevresi kaç metredir? (π yerine 3 alınız.)', '12 m', ['6 m', '4 m', '24 m'],
    'Çap = 2 × 2 = 4 m. Çevre = π × çap = 3 × 4 = 12 m.', 3, d_cember('Orta yuvarlak', '2 m', 'yaricap', note='π = 3'), 'Orta yuvarlak; yarıçap 2 metre')
add(C, 'Çapı 20 cm olan bir top bir tam tur döndüğünde kaç santimetre yol alır? (π yerine 3 alınız.)', '60 cm', ['40 cm', '23 cm', '120 cm'],
    'Bir turda çember uzunluğu kadar yol alır: 3 × 20 = 60 cm.', 3, d_cember('Top', '20 cm', 'cap', note='π = 3'), 'Top; çap 20 santimetre')
add(C, 'Yarıçapı 2 m olan orta yuvarlağın çevresinde 3 tur koşan bir oyuncu kaç metre koşar? (π yerine 3 alınız.)', '36 m', ['12 m', '18 m', '72 m'],
    'Bir tur: 3 × 4 = 12 m. Üç tur: 3 × 12 = 36 m.', 4, d_cember('Isınma turu', '2 m', 'yaricap', note='π = 3 · 3 tur'), 'Orta yuvarlak, yarıçap 2 metre, 3 tur')
add(C, 'Ağız kısmı çember biçiminde olan bir kupanın ağız çapı 30 cm’dir. Kupanın ağzının çevresi kaç santimetredir? (π yerine 3 alınız.)', '90 cm', ['60 cm', '33 cm', '45 cm'],
    'Çevre = 3 × 30 = 90 cm.', 2, d_cember('Kupanın ağzı', '30 cm', 'cap', note='π = 3'), 'Kupa ağzı; çap 30 santimetre')
add(C, 'Çapı 10 cm olan bir halkanın uzunluğu kaç santimetredir? (π yerine 3,14 alınız.)', '31,4 cm', ['13,14 cm', '314 cm', '15,7 cm'],
    'Çevre = π × çap = 3,14 × 10 = 31,4 cm.', 3, d_cember('Halka', '10 cm', 'cap', note='π = 3,14'), 'Halka; çap 10 santimetre')
add(C, 'Yarıçapı 10 cm olan bir tabağın kenar uzunluğu kaç santimetredir? (π yerine 3,14 alınız.)', '62,8 cm', ['31,4 cm', '314 cm', '20 cm'],
    'Çap = 2 × 10 = 20 cm. Çevre = 3,14 × 20 = 62,8 cm.', 4, d_cember('Tabak', '10 cm', 'yaricap', note='π = 3,14'), 'Tabak; yarıçap 10 santimetre')
add(C, 'Çevresi 36 cm olan bir çemberin çapı kaç santimetredir? (π yerine 3 alınız.)', '12 cm', ['6 cm', '18 cm', '108 cm'],
    'Çevre = 3 × çap. 36 = 3 × çap, çap = 36 ÷ 3 = 12 cm.', 5, d_cember('Çember', '?', 'cap', note='Çevre = 36 cm · π = 3'), 'Çember; çevre 36, çap soru işareti')
add(C, 'Çapı 50 cm olan bir bisiklet tekerleği 10 tur döndüğünde bisiklet kaç metre ilerler? (π yerine 3 alınız.)', '15 m', ['1,5 m', '150 m', '5 m'],
    'Bir tur: 3 × 50 = 150 cm. On tur: 1500 cm = 15 m.', 5, d_cember('Tekerlek', '50 cm', 'cap', note='π = 3 · 10 tur'), 'Tekerlek; çap 50 santimetre, 10 tur')
assert len(Q[C]) == 8

# ---------- MAT.6.4.6 (8) merkez açı ve yay ----------
C = 'MAT.6.4.6'
add(C, 'Dönme dolapta eşit aralıklı 12 kabin vardır. Merkezden iki komşu kabine çizilen ışınlar arasındaki merkez açı kaç derecedir?', '30°', ['12°', '36°', '60°'],
    'Tam tur 360°’dir. 360° ÷ 12 = 30°.', 3, d_merkez('Dönme dolap', 30, '?', None, -90, 12), 'Çember üzerinde eşit aralıklı 12 kabin, iki komşu kabin arası açı soru işareti')
add(C, 'Bir pizza merkezden geçen kesimlerle 8 eş dilime ayrıldı. Bir dilimin merkez açısı kaç derecedir?', '45°', ['8°', '40°', '90°'],
    '360° ÷ 8 = 45°.', 2, d_merkez('8 eş dilim', 45, '?', None, -90, 8), 'Çember 8 eş parçaya bölünmüş, bir dilimin açısı soru işareti')
add(C, 'Dönme dolapta 30°’lik merkez açının gördüğü yay 2 m’dir. 60°’lik merkez açının gördüğü yay kaç metredir?', '4 m', ['2 m', '6 m', '1 m'],
    'Merkez açı iki katına çıkınca gördüğü yay da iki katına çıkar: 2 × 2 = 4 m.', 3, d_merkez('Merkez açı ve yay', 60, '60°', '?', -90, note='30° → 2 m'), '60 derecelik merkez açı, yay soru işareti')
add(C, 'Şenlik sahnesi yarım çember biçimindedir. Merkez açısı 180° olan yay, çemberin ne kadarıdır?', 'Yarısı', ['Çeyreği', 'Tamamı', 'Üçte biri'],
    '180°, 360°’nin yarısıdır. Bu yüzden yay çemberin yarısıdır.', 2, d_merkez('Yarım çember sahne', 180, '180°', None, 180), '180 derecelik merkez açı')
add(C, '90°’lik merkez açının gördüğü yay, çemberin kaçta kaçıdır?', '1/4', ['1/2', '1/3', '1/9'],
    '90 ÷ 360 = 1/4. Yay çemberin dörtte biridir.', 3, d_merkez('Çeyrek tur', 90, '90°', None, -90), '90 derecelik merkez açı')
add(C, '120°’lik merkez açının gördüğü yay, çemberin kaçta kaçıdır?', '1/3', ['1/4', '1/2', '1/12'],
    '120 ÷ 360 = 1/3.', 4, d_merkez('Merkez açı', 120, '120°', None, -90), '120 derecelik merkez açı')
add(C, 'Uzunluğu 36 cm olan bir çemberde 90°’lik merkez açının gördüğü yayın uzunluğu kaç santimetredir?', '9 cm', ['18 cm', '12 cm', '4 cm'],
    '90°, tam turun dörtte biridir. Yay = 36 ÷ 4 = 9 cm.', 5, d_merkez('Yay uzunluğu', 90, '90°', '?', -90, note='Çember uzunluğu = 36 cm'), '36 santimetrelik çemberde 90 derecelik yay')
add(C, 'Merkez açının köşesi nerededir?', 'Çemberin merkezinde', ['Çemberin üzerinde', 'Çemberin dışında', 'Çapın bir ucunda'],
    'Köşesi çemberin merkezinde olan, kenarları yarıçaplar olan açıya merkez açı denir.', 1, d_merkez('Merkez açı', 70, 'α', None, -60), 'Merkezde α açısı ve gördüğü yay')
assert len(Q[C]) == 8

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
json.dump(summary, open('/home/claude/soru/ozet5.json', 'w'), ensure_ascii=False)
print({k: len(v) for k, v in Q.items()}, 'toplam', sum(len(v) for v in Q.values()), counts)
