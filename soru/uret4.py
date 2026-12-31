# 6. sınıf matematik · 3. Tema (Geometrik Şekiller) · MAT.6.3.1–6.3.4 · şablonla, yapay zekâsız
import json, hashlib, os, random, math, shutil
from cizim import *
OUT = '/home/claude/soru/paket4'; shutil.rmtree(OUT, ignore_errors=True)
random.seed(64); Q = {}
def add(code, stem, correct, wrong, solution, diff, draw, alt):
    Q.setdefault(code, []).append(dict(stem=stem, correct=str(correct), wrong=[str(w) for w in wrong], solution=solution, diff=diff, draw=draw, alt=alt))
rad = math.radians
# ---------- çizimler ----------
def d_paralel(theta, labels, title='İki paralel doğru ve bir kesen', hi=()):
    """labels: {'a':'a', ...} bölgeler: a üst-sağ, b üst-sol, c alt-sol, d alt-sağ (üst kesişim); e,f,g,h alt kesişim"""
    def f(p):
        im, d = canvas(title); y1, y2 = 200, 400
        d.line([90, y1, 910, y1], fill=BLUE, width=5); d.line([90, y2, 910, y2], fill=BLUE, width=5)
        ctext(d, (935, y1), 'd₁', 26, BLUE, True); ctext(d, (935, y2), 'd₂', 26, BLUE, True)
        t = rad(theta); dx = math.cos(t) / math.sin(t)
        xm1 = 500 + (300 - y1) * dx; xm2 = 500 + (300 - y2) * dx
        x_top = 500 + (300 - 70) * dx; x_bot = 500 + (300 - 530) * dx
        d.line([x_bot, 530, x_top, 70], fill=ORANGE, width=5); ctext(d, (x_top + 22, 70), 'k', 26, ORANGE, True)
        for (cx, cy), names in (((xm1, y1), 'abcd'), ((xm2, y2), 'efgh')):
            for nm, ang in zip(names, (theta / 2, (180 + theta) / 2, 180 + theta / 2, (360 + 180 + theta) / 2)):
                if nm in labels:
                    r = 62; a = rad(ang); x = cx + r * math.cos(a); y = cy - r * math.sin(a)
                    col = RED if nm in hi else INK
                    ctext(d, (x, y), labels[nm], 26 if len(labels[nm]) < 4 else 22, col, True)
        ctext(d, (500, 540), 'd₁ // d₂', 22, MUTED)
        save(im, p)
    return f
def d_poly(title, pts, vlab=(), angles={}, ticks=(), par=(), diag=False, right=(), sides={}):
    def f(p):
        im, d = canvas(title)
        P = [tuple(map(float, q)) for q in pts]; n = len(P)
        d.polygon(P, fill=(239, 246, 255), outline=BLUE); d.line(P + [P[0]], fill=BLUE, width=5)
        if diag and n == 4:
            d.line([P[0], P[2]], fill=ORANGE, width=4); d.line([P[1], P[3]], fill=ORANGE, width=4)
        cx = sum(q[0] for q in P) / n; cy = sum(q[1] for q in P) / n
        for i, lab in enumerate(vlab):
            x, y = P[i]; vx, vy = x - cx, y - cy; L = math.hypot(vx, vy) or 1
            ctext(d, (x + vx / L * 34, y + vy / L * 34), lab, 28, INK, True)
        for i, txt in angles.items():
            x, y = P[i]; vx, vy = cx - x, cy - y; L = math.hypot(vx, vy) or 1
            ctext(d, (x + vx / L * 62, y + vy / L * 62), txt, 24, RED, True)
        for i, txt in sides.items():
            a, b = P[i], P[(i + 1) % n]; mx, my = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2; vx, vy = mx - cx, my - cy; L = math.hypot(vx, vy) or 1
            ctext(d, (mx + vx / L * 30, my + vy / L * 30), txt, 24, GREEN, True)
        for (i, j, k) in ticks:  # i-j kenarına k çentik
            a, b = P[i], P[j]; mx, my = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2; ux, uy = b[0] - a[0], b[1] - a[1]; L = math.hypot(ux, uy); ux, uy = ux / L, uy / L
            for t in range(k): o = (t - (k - 1) / 2) * 9; d.line([mx + ux * o - uy * 10, my + uy * o + ux * 10, mx + ux * o + uy * 10, my + uy * o - ux * 10], fill=INK, width=3)
        for (i, j) in par:  # paralel ok işaretleri
            a, b = P[i], P[j]; mx, my = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2; ux, uy = b[0] - a[0], b[1] - a[1]; L = math.hypot(ux, uy); ux, uy = ux / L, uy / L
            d.polygon([(mx + ux * 12, my + uy * 12), (mx - ux * 6 - uy * 9, my - uy * 6 + ux * 9), (mx - ux * 6 + uy * 9, my - uy * 6 - ux * 9)], fill=INK)
        for i in right:
            x, y = P[i]; a = P[(i - 1) % n]; b = P[(i + 1) % n]
            def u(q): L = math.hypot(q[0] - x, q[1] - y); return ((q[0] - x) / L, (q[1] - y) / L)
            ua, ub = u(a), u(b); s = 24
            d.line([x + ua[0] * s, y + ua[1] * s, x + ua[0] * s + ub[0] * s, y + ua[1] * s + ub[1] * s, x + ub[0] * s, y + ub[1] * s], fill=INK, width=3)
        save(im, p)
    return f
def d_kosegen(title, kind, labels=True, info=None):
    shapes = {'par': [(300, 420), (700, 420), (800, 200), (400, 200)], 'dik': [(280, 430), (720, 430), (720, 190), (280, 190)],
              'eskenar': [(500, 460), (720, 310), (500, 160), (280, 310)], 'kare': [(500, 470), (680, 310), (500, 150), (320, 310)]}
    def f(p):
        im, d = canvas(title); P = shapes[kind]
        d.line(P + [P[0]], fill=LINE, width=3)
        d.line([P[0], P[2]], fill=ORANGE, width=6); d.line([P[1], P[3]], fill=PURPLE, width=6)
        O = ((P[0][0] + P[2][0]) / 2, (P[0][1] + P[2][1]) / 2); d.ellipse([O[0] - 7, O[1] - 7, O[0] + 7, O[1] + 7], fill=INK)
        ctext(d, (O[0] + 26, O[1] + 4), 'O', 24, INK, True)
        for i, lab in enumerate('ABCD'):
            x, y = P[i]; vx, vy = x - O[0], y - O[1]; L = math.hypot(vx, vy); ctext(d, (x + vx / L * 30, y + vy / L * 30), lab, 26, INK, True)
        def tick(a, b, k, col):
            mx, my = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2; ux, uy = b[0] - a[0], b[1] - a[1]; L = math.hypot(ux, uy); ux, uy = ux / L, uy / L
            for t in range(k): o = (t - (k - 1) / 2) * 9; d.line([mx + ux * o - uy * 11, my + uy * o + ux * 11, mx + ux * o + uy * 11, my + uy * o - ux * 11], fill=col, width=3)
        eq = kind in ('dik', 'kare')
        tick(P[0], O, 1, INK); tick(O, P[2], 1, INK); tick(P[1], O, 1 if eq else 2, INK); tick(O, P[3], 1 if eq else 2, INK)
        if kind in ('eskenar', 'kare'):
            s = 22; d.line([O[0] + s, O[1], O[0] + s, O[1] - s, O[0], O[1] - s], fill=INK, width=3)
        if info: ctext(d, (500, 525), info, 24, MUTED)
        save(im, p)
    return f
def d_metin(title, lines):
    def f(p):
        im, d = canvas(title)
        for i, (s, c) in enumerate(lines): box(d, 80, 120 + i * 100, 840, 80, fill=LIGHT, outline=c, width=3); ctext(d, (500, 160 + i * 100), s, 26, INK, True)
        save(im, p)
    return f

# ---------- MAT.6.3.1 (13) ----------
C = 'MAT.6.3.1'
L8 = {k: k for k in 'abcdefgh'}
for pair, ans, wrong, why, df in [
    ('ae', 'Yöndeş açılar', ['İç ters açılar', 'Dış ters açılar', 'Komşu bütünler açılar'], 'a ve e açıları iki kesişim noktasında aynı konumdadır (sağ üst). Bu yüzden yöndeş açılardır.', 2),
    ('ce', 'İç ters açılar', ['Yöndeş açılar', 'Dış ters açılar', 'Ters açılar'], 'c ve e açıları iki paralel doğrunun arasında, kesenin farklı yanlarındadır. Bu yüzden iç ters açılardır.', 3),
    ('bh', 'Dış ters açılar', ['İç ters açılar', 'Yöndeş açılar', 'Komşu bütünler açılar'], 'b ve h açıları paralel doğruların dışında, kesenin farklı yanlarındadır. Bu yüzden dış ters açılardır.', 3),
    ('df', 'İç ters açılar', ['Dış ters açılar', 'Yöndeş açılar', 'Ters açılar'], 'd ve f açıları paralel doğruların arasında, kesenin farklı yanlarındadır.', 3),
    ('ag', 'Dış ters açılar', ['Yöndeş açılar', 'İç ters açılar', 'Komşu bütünler açılar'], 'a ve g açıları paralel doğruların dışında, kesenin farklı yanlarındadır.', 3),
    ('bf', 'Yöndeş açılar', ['İç ters açılar', 'Dış ters açılar', 'Ters açılar'], 'b ve f açıları iki kesişim noktasında aynı konumdadır (sol üst).', 2)]:
    add(C, f'Görselde d₁ ve d₂ paralel doğruları k keseniyle kesilmiştir. {pair[0]} ile {pair[1]} açıları hangi açı çiftine örnektir?', ans, wrong, why, df, d_paralel(60, L8, hi=tuple(pair)), f'Paralel doğrular ve kesen; {pair[0]} ve {pair[1]} açıları kırmızı')
for th, ask, lab, ans, wrong, why, df in [
    (60, 'e', {'a': '60°', 'e': '?'}, 60, [120, 30, 90], 'a ile e yöndeş açılardır; paralel doğrularda yöndeş açılar eşittir.', 2),
    (65, 'b', {'a': '65°', 'b': '?'}, 115, [65, 25, 125], 'a ile b komşu açılardır ve bir doğru açı oluşturur: 180° − 65° = 115°.', 2),
    (70, 'e', {'c': '70°', 'e': '?'}, 70, [110, 20, 140], 'c ile e iç ters açılardır; paralel doğrularda iç ters açılar eşittir.', 3),
    (55, 'h', {'b': '125°', 'h': '?'}, 125, [55, 35, 145], 'b ile h dış ters açılardır; paralel doğrularda dış ters açılar eşittir.', 3),
    (50, 'f', {'a': '50°', 'f': '?'}, 130, [50, 40, 140], 'a ile e yöndeştir, e = 50°. e ile f komşu açılardır: 180° − 50° = 130°.', 4)]:
    add(C, f'Görselde d₁ ve d₂ paralel doğruları k keseniyle kesilmiştir. Soru işaretiyle gösterilen {ask} açısı kaç derecedir?', f'{ans}°', [f'{w}°' for w in wrong], why, df, d_paralel(th, lab), 'Paralel doğrular ve kesen; bir açı verilmiş, bir açı soru işareti')
add(C, 'Görselde d₁ ve d₂ paralel doğruları k keseniyle kesilmiştir. Aşağıdaki açılardan hangisi a açısına eşit değildir?', 'b', ['e', 'c', 'g'],
    'a ile e yöndeş, a ile c ters, a ile g dış ters açılardır; hepsi eşittir. b ise a ile bütünler olduğundan a’ya eşit değildir (a dar açı olduğundan).', 4, d_paralel(60, L8), 'Paralel doğrular ve kesen, sekiz açı a–h')
add(C, 'Görselde d₁ ve d₂ paralel doğruları k keseniyle kesilmiştir. a açısı 3x + 15 derece, e açısı 75 derecedir. Buna göre x kaçtır?', 20, [25, 15, 30],
    'a ile e yöndeş açılardır ve eşittir: 3x + 15 = 75, 3x = 60, x = 20.', 5, d_paralel(75, {'a': '3x+15', 'e': '75°'}), 'a açısı 3x+15, e açısı 75 derece')
assert len(Q[C]) == 13

# ---------- MAT.6.3.2 (13) ----------
C = 'MAT.6.3.2'
PARL = [(260, 420), (720, 420), (820, 200), (360, 200)]; YAM = [(220, 420), (780, 420), (640, 200), (360, 200)]; YAM2 = [(240, 430), (760, 430), (700, 210), (300, 210)]
add(C, 'Görselde paralel iki doğru, birbirine paralel iki kesenle kesilmiştir. Oluşan dörtgen aşağıdakilerden hangisidir?', 'Paralelkenar', ['Yamuk', 'Üçgen', 'Beşgen'],
    'Hem doğrular hem kesenler kendi aralarında paraleldir; karşılıklı kenarlar ikişer ikişer paralel olan dörtgen paralelkenardır.', 2, d_poly('İki paralel doğru, iki paralel kesen', PARL, 'ABCD', par=((0, 1), (3, 2), (0, 3), (1, 2))), 'Karşılıklı kenarları paralel dörtgen')
add(C, 'Görselde paralel iki doğru, birbirine paralel olmayan iki kesenle kesilmiştir. Oluşan dörtgen aşağıdakilerden hangisidir?', 'Yamuk', ['Paralelkenar', 'Dikdörtgen', 'Kare'],
    'Yalnızca bir çift kenar (doğrular üzerindekiler) paraleldir; kesenler paralel değildir. Bu dörtgen yamuktur.', 2, d_poly('İki paralel doğru, paralel olmayan iki kesen', YAM, 'ABCD', par=((0, 1), (3, 2))), 'Yalnızca alt ve üst kenarı paralel dörtgen')
add(C, 'Kaan’ın uçan kamerasıyla çektiği görselde iki paralel sokak, iki caddeyle kesişiyor. Caddeler birbirine paralel değilse aradaki blok hangi dörtgen biçimindedir?', 'Yamuk', ['Paralelkenar', 'Eşkenar dörtgen', 'Dikdörtgen'],
    'Sokaklar paralel, caddeler paralel değil: yalnızca bir çift karşılıklı kenar paraleldir. Bu yamuktur.', 3, d_poly('Uçan kameradan sokaklar', YAM2, 'ABCD', par=((0, 1), (3, 2))), 'Sokak bloğu, yamuk biçiminde')
add(C, 'Görseldeki yamukta kaç çift paralel kenar vardır?', 1, [2, 0, 4], 'Yamukta yalnızca bir çift karşılıklı kenar paraleldir.', 1, d_poly('Yamuk', YAM, 'ABCD', par=((0, 1), (3, 2))), 'Yamuk ABCD')
add(C, 'Görseldeki paralelkenarda kaç çift paralel kenar vardır?', 2, [1, 4, 0], 'Paralelkenarda karşılıklı kenarlar ikişer ikişer paraleldir: 2 çift.', 1, d_poly('Paralelkenar', PARL, 'ABCD', par=((0, 1), (3, 2), (0, 3), (1, 2))), 'Paralelkenar ABCD')
add(C, 'Görseldeki ABCD paralelkenarında |AB| = 9 cm’dir. |DC| kaç santimetredir?', '9 cm', ['4,5 cm', '18 cm', '6 cm'], 'Paralelkenarda karşılıklı kenarlar eşittir: |DC| = |AB| = 9 cm.', 2, d_poly('Paralelkenar', PARL, 'ABCD', sides={0: '9 cm', 2: '?'}), 'Paralelkenar; AB 9 cm, DC soru işareti')
add(C, 'Görseldeki ABCD paralelkenarında |AD| = 5 cm’dir. |BC| kaç santimetredir?', '5 cm', ['10 cm', '2,5 cm', '9 cm'], 'Paralelkenarda karşılıklı kenarlar eşittir: |BC| = |AD| = 5 cm.', 2, d_poly('Paralelkenar', PARL, 'ABCD', sides={3: '5 cm', 1: '?'}), 'Paralelkenar; AD 5 cm, BC soru işareti')
add(C, 'Görseldeki ABCD paralelkenarında A açısı 65°’dir. C açısı kaç derecedir?', '65°', ['115°', '25°', '130°'], 'Paralelkenarda karşılıklı açılar eşittir: m(C) = m(A) = 65°.', 3, d_poly('Paralelkenar', PARL, 'ABCD', angles={0: '65°', 2: '?'}), 'Paralelkenar; A 65 derece, C soru işareti')
add(C, 'Görseldeki ABCD paralelkenarında A açısı 65°’dir. B açısı kaç derecedir?', '115°', ['65°', '25°', '295°'], 'Paralelkenarda komşu açılar bütünlerdir: 180° − 65° = 115°.', 3, d_poly('Paralelkenar', PARL, 'ABCD', angles={0: '65°', 1: '?'}), 'Paralelkenar; A 65 derece, B soru işareti')
add(C, 'Görseldeki ABCD paralelkenarının kenar uzunlukları 6 cm ve 9 cm’dir. Paralelkenarın çevresi kaç santimetredir?', '30 cm', ['15 cm', '54 cm', '24 cm'], 'Karşılıklı kenarlar eşit: 6 + 9 + 6 + 9 = 30 cm.', 2, d_poly('Paralelkenar', PARL, 'ABCD', sides={0: '9 cm', 3: '6 cm'}), 'Paralelkenar; kenarlar 9 cm ve 6 cm')
add(C, 'Görseldeki ABCD yamuğunda AB ve DC kenarları paraleldir. A açısı 70° ise D açısı kaç derecedir?', '110°', ['70°', '20°', '140°'], 'Paralel kenarlar arasındaki AD keseninde A ve D açıları aynı tarafta iç açılardır; toplamları 180°’dir: 180° − 70° = 110°.', 4, d_poly('Yamuk', YAM, 'ABCD', angles={0: '70°', 3: '?'}, par=((0, 1), (3, 2))), 'Yamuk; A 70 derece, D soru işareti')
add(C, 'Görseldeki ABCD yamuğunda AB ve DC kenarları paraleldir. B açısı 58° ise C açısı kaç derecedir?', '122°', ['58°', '32°', '132°'], 'BC keseninde B ve C açıları aynı tarafta iç açılardır, toplamları 180°: 180° − 58° = 122°.', 4, d_poly('Yamuk', YAM, 'ABCD', angles={1: '58°', 2: '?'}, par=((0, 1), (3, 2))), 'Yamuk; B 58 derece, C soru işareti')
add(C, 'Ela iki paralel doğruyu iki kesenle kesip bir dörtgen oluşturdu. Dörtgenin karşılıklı kenarları ikişer ikişer eşit olduğuna göre bu dörtgen için hangisi kesinlikle doğrudur?', 'Paralelkenardır.', ['Karedir.', 'Yamuktur.', 'Açıları dik açıdır.'],
    'Karşılıklı kenarları ikişer ikişer eşit olan dörtgen paralelkenardır. Kare ve dikdörtgen de olabilir ama bu bilgilerle kesin olan paralelkenar olmasıdır.', 4, d_poly('Ela’nın dörtgeni', PARL, 'ABCD', ticks=((0, 1, 1), (3, 2, 1), (0, 3, 2), (1, 2, 2))), 'Karşılıklı kenarları eşit işaretli dörtgen')
assert len(Q[C]) == 13

# ---------- MAT.6.3.3 (12) ----------
C = 'MAT.6.3.3'
for kind, ans, wrong, txt, why, df in [
    ('par', 'Paralelkenar', ['Kare', 'Yamuk', 'Eşkenar dörtgen'], 'Köşegenler birbirini ortalıyor, eşit ve dik değil.', 'Köşegenleri birbirini ortalayan dörtgen paralelkenardır. Köşegenler eşit ya da dik olmadığından kare, dikdörtgen veya eşkenar dörtgen değildir.', 3),
    ('dik', 'Dikdörtgen', ['Eşkenar dörtgen', 'Yamuk', 'Kare'], 'Köşegenler birbirini ortalıyor ve eşit.', 'Köşegenleri eşit ve birbirini ortalayan dörtgen dikdörtgendir. Köşegenler dik olmadığından kare değildir.', 3),
    ('eskenar', 'Eşkenar dörtgen', ['Dikdörtgen', 'Kare', 'Yamuk'], 'Köşegenler birbirini dik ortalıyor, eşit değil.', 'Köşegenleri birbirini dik ortalayan dörtgen eşkenar dörtgendir. Köşegenler eşit olmadığından kare değildir.', 3),
    ('kare', 'Kare', ['Dikdörtgen', 'Eşkenar dörtgen', 'Paralelkenar'], 'Köşegenler eşit ve birbirini dik ortalıyor.', 'Köşegenleri eşit ve birbirini dik ortalayan dörtgen karedir.', 3)]:
    add(C, f'Defne, katlanır köprü için iki çubuğu O noktasından birleştirdi. Görselde çubuklar (köşegenler) ve işaretleri verilmiştir. Çubukların uçları birleştirilince oluşan ABCD dörtgeni hangisidir?', ans, wrong, why, df, d_kosegen('Katlanır köprü', kind, info=txt), f'Köşegenleri işaretli dörtgen: {txt}')
for q, ans, wrong, why, df in [
    ('Köşegenleri birbirini ortalayan ama eşit ve dik olmayan dörtgen hangisidir?', 'Paralelkenar', ['Kare', 'Dikdörtgen', 'Eşkenar dörtgen'], 'Köşegenleri yalnızca birbirini ortalıyorsa dörtgen paralelkenardır.', 2),
    ('Köşegenleri eşit uzunlukta olan ve birbirini ortalayan ama dik kesişmeyen dörtgen hangisidir?', 'Dikdörtgen', ['Eşkenar dörtgen', 'Kare', 'Yamuk'], 'Köşegenleri eşit ve birbirini ortalayan dörtgen dikdörtgendir; dik değilse kare değildir.', 2),
    ('Köşegenleri birbirini dik ortalayan ama eşit olmayan dörtgen hangisidir?', 'Eşkenar dörtgen', ['Dikdörtgen', 'Kare', 'Paralelkenar'], 'Köşegenleri birbirini dik ortalayan dörtgen eşkenar dörtgendir.', 2),
    ('Aşağıdakilerden hangisinin köşegenleri hem eşittir hem de birbirini dik ortalar?', 'Kare', ['Dikdörtgen', 'Eşkenar dörtgen', 'Yamuk'], 'Kare, hem dikdörtgenin (eşit köşegen) hem eşkenar dörtgenin (dik köşegen) özelliğini taşır.', 3)]:
    add(C, q, ans, wrong, why, df, d_metin('Köşegenler ve dörtgenler', [('Birbirini ortalar → paralelkenar', BLUE), ('+ eşit → dikdörtgen', GREEN), ('+ dik → eşkenar dörtgen', PURPLE)]), 'Köşegen özellikleri tablosu')
add(C, 'Görseldeki ABCD paralelkenarında köşegenler O noktasında kesişiyor. |AO| = 5 cm ise |AC| kaç santimetredir?', '10 cm', ['5 cm', '2,5 cm', '15 cm'], 'Paralelkenarda köşegenler birbirini ortalar: |OC| = |AO| = 5 cm, |AC| = 10 cm.', 3, d_kosegen('Paralelkenar', 'par', info='|AO| = 5 cm'), 'Paralelkenar, AO 5 cm')
add(C, 'Görseldeki ABCD paralelkenarında |BD| = 14 cm’dir. |OD| kaç santimetredir?', '7 cm', ['14 cm', '28 cm', '3,5 cm'], 'Köşegenler birbirini ortaladığından |OD| = 14 ÷ 2 = 7 cm.', 3, d_kosegen('Paralelkenar', 'par', info='|BD| = 14 cm'), 'Paralelkenar, BD 14 cm')
add(C, 'Görseldeki ABCD dikdörtgeninde |AC| = 12 cm’dir. |BD| kaç santimetredir?', '12 cm', ['6 cm', '24 cm', '10 cm'], 'Dikdörtgenin köşegenleri eşittir: |BD| = |AC| = 12 cm.', 3, d_kosegen('Dikdörtgen', 'dik', info='|AC| = 12 cm'), 'Dikdörtgen, AC 12 cm')
add(C, 'Görseldeki ABCD dikdörtgeninde |AC| = 12 cm’dir. |OB| kaç santimetredir?', '6 cm', ['12 cm', '3 cm', '24 cm'], 'Köşegenler eşit ve birbirini ortalar: |BD| = 12 cm, |OB| = 6 cm.', 4, d_kosegen('Dikdörtgen', 'dik', info='|AC| = 12 cm'), 'Dikdörtgen, AC 12 cm')
assert len(Q[C]) == 12

# ---------- MAT.6.3.4 (12) ----------
C = 'MAT.6.3.4'
TRI = [(250, 450), (780, 450), (430, 150)]
for a, b, df in [(60, 70, 1), (45, 85, 2), (38, 102, 2)]:
    c = 180 - a - b
    add(C, f'Görseldeki ABC üçgeninde A açısı {a}°, B açısı {b}°’dir. C açısı kaç derecedir?', f'{c}°', [f'{a + b}°', f'{360 - a - b}°', f'{c + 10}°'],
        f'Üçgenin iç açılarının toplamı 180°’dir: 180° − ({a}° + {b}°) = {c}°.', df, d_poly('Üçgen', TRI, 'ABC', angles={0: f'{a}°', 1: f'{b}°', 2: '?'}), f'Üçgen; A {a}, B {b} derece, C soru işareti')
add(C, 'Görseldeki ikizkenar ABC üçgeninde |AC| = |BC| ve C açısı 40°’dir. A açısı kaç derecedir?', '70°', ['40°', '140°', '50°'], 'Taban açıları eşittir: (180° − 40°) ÷ 2 = 70°.', 3, d_poly('İkizkenar üçgen', [(300, 450), (700, 450), (500, 130)], 'ABC', angles={2: '40°', 0: '?'}, ticks=((0, 2, 1), (1, 2, 1))), 'İkizkenar üçgen; C 40 derece')
add(C, 'Görseldeki dik üçgende bir dar açı 35°’dir. Diğer dar açı kaç derecedir?', '55°', ['35°', '65°', '145°'], 'Dik açı 90°’dir. 180° − 90° − 35° = 55°.', 2, d_poly('Dik üçgen', [(260, 450), (740, 450), (260, 160)], 'ABC', angles={1: '35°', 2: '?'}, right=(0,)), 'Dik üçgen; bir açı 35 derece')
for angs, df in [((80, 95, 105), 3), ((110, 70, 90), 3)]:
    x = 360 - sum(angs)
    add(C, f'Görseldeki ABCD dörtgeninde A, B ve C açıları sırasıyla {angs[0]}°, {angs[1]}° ve {angs[2]}°’dir. D açısı kaç derecedir?', f'{x}°', [f'{x + 20}°', f'{x + 10}°', f'{sum(angs)}°'],
        f'Dörtgenin iç açılarının toplamı 360°’dir: 360° − ({angs[0]}° + {angs[1]}° + {angs[2]}°) = {x}°.', df, d_poly('Dörtgen', [(230, 440), (760, 460), (700, 170), (330, 190)], 'ABCD', angles={0: f'{angs[0]}°', 1: f'{angs[1]}°', 2: f'{angs[2]}°', 3: '?'}), 'Dörtgen; üç açı verilmiş, D soru işareti')
add(C, 'Görseldeki ABCD paralelkenarında A açısı 72°’dir. D açısı kaç derecedir?', '108°', ['72°', '18°', '288°'], 'Paralelkenarda komşu açılar bütünlerdir: 180° − 72° = 108°.', 3, d_poly('Paralelkenar', PARL, 'ABCD', angles={0: '72°', 3: '?'}), 'Paralelkenar; A 72 derece, D soru işareti')
add(C, 'Görseldeki ABCD paralelkenarında A açısı 3x, C açısı 75°’dir. Buna göre x kaçtır?', 25, [35, 15, 75], 'Karşılıklı açılar eşittir: 3x = 75, x = 25.', 5, d_poly('Paralelkenar', PARL, 'ABCD', angles={0: '3x', 2: '75°'}), 'Paralelkenar; A 3x, C 75 derece')
add(C, 'Görseldeki ABCD eşkenar dörtgeninde A açısı 40°’dir. B açısı kaç derecedir?', '140°', ['40°', '50°', '320°'], 'Eşkenar dörtgen bir paralelkenardır; komşu açılar bütünlerdir: 180° − 40° = 140°.', 3, d_poly('Eşkenar dörtgen', [(230, 400), (530, 400), (760, 207), (460, 207)], 'ABCD', angles={0: '40°', 1: '?'}, ticks=((0, 1, 1), (1, 2, 1), (2, 3, 1), (3, 0, 1))), 'Eşkenar dörtgen; A 40 derece')
add(C, 'Görseldeki ABCD yamuğunda AB // DC, A açısı 65° ve B açısı 75°’dir. C ve D açılarının toplamı kaç derecedir?', '220°', ['140°', '180°', '360°'], 'Dörtgenin açılar toplamı 360°: 360° − (65° + 75°) = 220°. Ayrıca D = 115°, C = 105°.', 4, d_poly('Yamuk', YAM, 'ABCD', angles={0: '65°', 1: '75°'}, par=((0, 1), (3, 2))), 'Yamuk; A 65, B 75 derece')
add(C, 'Bir dikdörtgenin köşegeni çizilerek iki üçgen elde ediliyor. Bu üçgenlerden birinin dik açı dışındaki açılarından biri 28° ise diğeri kaç derecedir?', '62°', ['28°', '72°', '152°'], 'Dikdörtgenin açıları 90°’dir; köşegenle oluşan dik üçgende: 180° − 90° − 28° = 62°.', 4, d_poly('Dikdörtgen ve köşegen', [(250, 440), (750, 440), (750, 190), (250, 190)], 'ABCD', right=(0, 1, 2, 3)), 'Dikdörtgen ABCD')
assert len(Q[C]) == 12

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
json.dump(summary, open('/home/claude/soru/ozet4.json', 'w'), ensure_ascii=False)
print({k: len(v) for k, v in Q.items()}, 'toplam', sum(len(v) for v in Q.values()), counts)
