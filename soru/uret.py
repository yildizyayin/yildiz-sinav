# 6. sınıf matematik · 1. Tema (1) · MAT.6.1.1–6.1.4 · şablonla, yapay zekâsız soru üretimi
import json, hashlib, os, random, math, shutil
from cizim import *
from ek import ek
OUT = '/home/claude/soru/paket'; shutil.rmtree(OUT, ignore_errors=True)
random.seed(61)
Q = {}  # kod -> liste
def add(code, stem, correct, wrong, solution, diff, draw, alt, hint=None):
    Q.setdefault(code, []).append(dict(stem=stem, correct=str(correct), wrong=[str(w) for w in wrong], solution=solution, diff=diff, draw=draw, alt=alt, hint=hint))

# ---------------- çizimler ----------------
def d_dizilis(n, r, c):
    def f(p):
        im, d = canvas(f'{n} sandalye · bir diziliş')
        s = min(60, int(820 / c)), ; s = s[0]; gx = (W - c * s) / 2; gy = 100 + (400 - r * s) / 2
        for i in range(r):
            for j in range(c):
                x, y = gx + j * s, gy + i * s; d.rounded_rectangle([x + 6, y + 6, x + s - 6, y + s - 6], 8, fill=(191, 219, 254), outline=BLUE, width=2)
                d.rectangle([x + 10, y + 8, x + s - 10, y + 16], fill=BLUE)
        ctext(d, (W / 2, 520), f'{r} sıra, her sırada {c} sandalye', 26, MUTED)
        save(im, p)
    return f
def d_dogru(s, k=5):
    def f(p):
        im, d = canvas(f'Kuantum {ek(s,'er')} atlıyor')
        x0, x1, y = 60, 940, 330; mx = s * k; d.line([x0, y, x1, y], fill=INK, width=4)
        X = lambda v: x0 + (x1 - x0) * v / (mx + s * .4)
        for v in range(0, mx + 1):
            if v % s == 0 or (s <= 8 and True):
                h = 16 if v % s == 0 else 7; d.line([X(v), y - h, X(v), y + h], fill=INK if v % s == 0 else LINE, width=3 if v % s == 0 else 1)
        for i in range(k):
            a, b = X(i * s), X((i + 1) * s); d.arc([a, y - 120, b, y + 40], 200, 340, fill=ORANGE, width=5)
        for i in range(k + 1): ctext(d, (X(i * s), y + 44), str(i * s), 26, INK, True)
        ctext(d, (X(mx) + 50, y - 30), '…', 40, MUTED)
        save(im, p)
    return f
def d_alan(A, a, b):
    def f(p):
        im, d = canvas(f'Alanı {A} birimkare olan dikdörtgen')
        s = min(44, int(700 / b), int(330 / a)); gx = (W - b * s) / 2; gy = 110 + (360 - a * s) / 2
        for i in range(a):
            for j in range(b): d.rectangle([gx + j * s, gy + i * s, gx + (j + 1) * s, gy + (i + 1) * s], fill=(220, 252, 231), outline=GREEN, width=1)
        d.rectangle([gx, gy, gx + b * s, gy + a * s], outline=GREEN, width=4)
        ctext(d, (W / 2, gy - 22), f'{b} birim', 24, INK, True); ctext(d, (gx - 50, gy + a * s / 2), f'{a} birim', 24, INK, True)
        ctext(d, (W / 2, 525), 'Kenar uzunlukları doğal sayıdır.', 24, MUTED)
        save(im, p)
    return f
def d_kartlar(title, items, hi=None, sub=None, w=150):
    def f(p):
        im, d = canvas(title); n = len(items); gap = 22; ww = min(w, int((W - 80 - gap * (n - 1)) / n)); x = (W - (n * ww + (n - 1) * gap)) / 2
        for i, s in enumerate(items):
            q = s == '?'; card(d, x + i * (ww + gap), 220, ww, 120, s, 40 if len(s) < 6 else 28, fill=(254, 243, 199) if q else 'white', outline=ORANGE if q else BLUE)
        if sub: ctext(d, (W / 2, 450), sub, 26, MUTED)
        save(im, p)
    return f
def d_paket(k, packs=4):
    def f(p):
        im, d = canvas(f'Kalemler {ek(k,'li')} paketlerde')
        pw = 180; gap = 30; x0 = (W - (packs * pw + (packs - 1) * gap)) / 2
        for i in range(packs):
            x = x0 + i * (pw + gap); box(d, x, 150, pw, 260, fill=(239, 246, 255), outline=BLUE, width=3)
            cols = math.ceil(k / 2); sp = (pw - 30) / cols
            for j in range(k):
                cx = x + 15 + sp * (j % cols) + sp / 2; cy = 190 + (j // cols) * 110
                d.rectangle([cx - 7, cy, cx + 7, cy + 80], fill=YEL, outline=INK); d.polygon([(cx - 7, cy), (cx + 7, cy), (cx, cy - 18)], fill=(253, 230, 138), outline=INK)
        ctext(d, (W / 2, 470), f'Her pakette {k} kalem var.', 26, MUTED)
        save(im, p)
    return f
def d_tags(title, nums, color=BLUE, sub=None):
    def f(p):
        im, d = canvas(title); n = len(nums); ww = 190; gap = 30; x = (W - (n * ww + (n - 1) * gap)) / 2
        for i, s in enumerate(nums):
            xx = x + i * (ww + gap); d.polygon([(xx, 230), (xx + 30, 190), (xx + ww, 190), (xx + ww, 330), (xx + 30, 330)], fill='white', outline=color)
            d.ellipse([xx + 22, 252, xx + 38, 268], outline=color, width=3); ctext(d, (xx + ww / 2 + 15, 260), s, 36, INK, True)
        if sub: ctext(d, (W / 2, 440), sub, 26, MUTED)
        save(im, p)
    return f
def d_kitap(N):
    def f(p):
        im, d = canvas('Kütüphane bağış kampanyası')
        for i in range(9):
            y = 420 - i * 30; c = [BLUE, ORANGE, GREEN, PURPLE, RED][i % 5]; d.rounded_rectangle([170 + (i % 3) * 8, y, 420 + (i % 3) * 8, y + 26], 4, fill=c)
        box(d, 520, 200, 380, 170, fill=(239, 246, 255), outline=BLUE, width=3)
        ctext(d, (710, 250), 'Toplanan kitap', 28, MUTED); ctext(d, (710, 315), f'{N}', 64, INK, True)
        save(im, p)
    return f
def d_soz(title, lines):
    def f(p):
        im, d = canvas(title)
        for i, (s, c) in enumerate(lines): box(d, 80, 120 + i * 105, 840, 82, fill=LIGHT, outline=c, width=3); ctext(d, (500, 161 + i * 105), s, 28, INK, True)
        save(im, p)
    return f
def d_pano(clubs):
    def f(p):
        im, d = canvas('Kulüp panosu')
        d.rectangle([60, 90, 940, 500], fill=(180, 130, 80)); d.rectangle([75, 105, 925, 485], fill=(222, 184, 135))
        cols = [(254, 240, 138), (191, 219, 254), (187, 247, 208), (251, 207, 232)]
        for i, (name, n) in enumerate(clubs):
            x = 105 + i * 205; d.rectangle([x, 170, x + 180, 400], fill=cols[i % 4], outline=INK, width=2); d.ellipse([x + 80, 158, x + 100, 178], fill=RED)
            ctext(d, (x + 90, 230), name, 24, INK, True); ctext(d, (x + 90, 300), str(n), 56, INK, True); ctext(d, (x + 90, 360), 'üye', 22, MUTED)
        save(im, p)
    return f
def d_agac(root, l, r, ll, lr, rl, rr):
    def f(p):
        im, d = canvas('Çarpan ağacı')
        nodes = {'k': (500, 120, root), 'l': (320, 250, l), 'r': (680, 250, r), 'll': (230, 390, ll), 'lr': (410, 390, lr), 'rl': (590, 390, rl), 'rr': (770, 390, rr)}
        for a, b in [('k', 'l'), ('k', 'r'), ('l', 'll'), ('l', 'lr'), ('r', 'rl'), ('r', 'rr')]: d.line([nodes[a][:2], nodes[b][:2]], fill=LINE, width=4)
        for k, (x, y, s) in nodes.items():
            q = str(s) == '?'; d.ellipse([x - 48, y - 48, x + 48, y + 48], fill=(254, 243, 199) if q else 'white', outline=ORANGE if q else BLUE, width=4); ctext(d, (x, y), str(s), 36, INK, True)
        save(im, p)
    return f
def d_tablo(a, b, painted, cols=10):
    def f(p):
        im, d = canvas(f'{a}–{b} sayı tablosu: asal sayılar boyanıyor')
        s = 80; n = b - a + 1; rows = math.ceil(n / cols); gx = (W - cols * s) / 2; gy = 110
        for i in range(n):
            v = a + i; x = gx + (i % cols) * s; y = gy + (i // cols) * s
            d.rectangle([x, y, x + s, y + s], fill=(196, 181, 253) if v in painted else 'white', outline=LINE, width=2); ctext(d, (x + s / 2, y + s / 2), str(v), 28, INK, True)
        save(im, p)
    return f
def d_takvim(a, b, n, na='Kartallar', nb='Şimşekler'):
    def f(p):
        im, d = canvas('Saha takvimi')
        cols = 12 if n <= 36 else 15; s = 70 if cols == 12 else 60; gx = (W - cols * s) / 2; gy = 110; L = a * b // math.gcd(a, b)
        for v in range(1, n + 1):
            x = gx + ((v - 1) % cols) * s; y = gy + ((v - 1) // cols) * 78
            d.rectangle([x + 3, y, x + s - 3, y + 68], fill='white', outline=LINE, width=2); ctext(d, (x + s / 2, y + 22), str(v), 20 if cols == 15 else 22, INK, True)
            if v % a == 0 and v < L: d.ellipse([x + 8, y + 42, x + 24, y + 58], fill=ORANGE)
            if v % b == 0 and v < L: d.ellipse([x + s - 24, y + 42, x + s - 8, y + 58], fill=BLUE)
        yy = gy + math.ceil(n / cols) * 78 + 30
        d.ellipse([200, yy, 222, yy + 22], fill=ORANGE); d.text((232, yy - 2), f'{na}: {a} günde bir', font=font(24), fill=INK)
        d.ellipse([560, yy, 582, yy + 22], fill=BLUE); d.text((592, yy - 2), f'{nb}: {b} günde bir', font=font(24), fill=INK)
        save(im, p)
    return f
def d_seritler(a, b, unit, ca='Turuncu', cb='Mavi'):
    def f(p):
        im, d = canvas('İki kurdele')
        mx = max(a, b); L = 760
        for i, (v, c, nm) in enumerate([(a, ORANGE, ca), (b, BLUE, cb)]):
            y = 170 + i * 150; d.rounded_rectangle([120, y, 120 + L * v / mx, y + 60], 10, fill=c)
            ctext(d, (120 + L * v / mx / 2, y + 30), f'{v} {unit}', 30, 'white', True); d.text((120, y - 36), nm, font=font(24), fill=MUTED)
        ctext(d, (W / 2, 500), 'Hepsi eşit uzunlukta parçalara kesilecek, artan olmayacak.', 24, MUTED)
        save(im, p)
    return f
def d_huni(a, b):
    def f(p):
        im, d = canvas('Saha kenarındaki huniler')
        for i, (n, c) in enumerate([(a, ORANGE), (b, BLUE)]):
            per = 12
            for j in range(n):
                x = 110 + (j % per) * 66; y = 140 + i * 190 + (j // per) * 70
                d.polygon([(x, y + 50), (x + 40, y + 50), (x + 20, y)], fill=c, outline=INK)
            ctext(d, (930, 190 + i * 190), str(n), 36, c, True)
        save(im, p)
    return f
def d_fayans(a, b):
    def f(p):
        im, d = canvas('Döşenecek zemin')
        s = min(600 / b, 320 / a); gx = (W - b * s) / 2; gy = 130
        d.rectangle([gx, gy, gx + b * s, gy + a * s], fill=(254, 249, 195), outline=INK, width=4)
        ctext(d, (W / 2, gy - 25), f'{b} dm', 28, INK, True); ctext(d, (gx - 55, gy + a * s / 2), f'{a} dm', 28, INK, True)
        ctext(d, (W / 2, 515), 'Eş kare fayanslar, kesilmeden ve boşluk kalmadan', 24, MUTED)
        save(im, p)
    return f
def d_lamba(a, b, T):
    def f(p):
        im, d = canvas('İki ışık aynı anda yandı')
        for i, (v, c) in enumerate([(a, RED), (b, GREEN)]):
            y = 180 + i * 150; d.ellipse([60, y - 35, 130, y + 35], fill=c); d.line([170, y, 930, y], fill=INK, width=3)
            for t in range(0, T + 1):
                x = 170 + 760 * t / T
                if t % v == 0: d.ellipse([x - 9, y - 9, x + 9, y + 9], fill=c); ctext(d, (x, y + 32), str(t), 18, MUTED)
            d.text((150, y - 60), f'{v} saniyede bir yanıyor', font=font(22), fill=INK)
        ctext(d, (W / 2, 520), 'saniye', 22, MUTED)
        save(im, p)
    return f
def d_iki_sayi(a, na, b, nb):
    def f(p):
        im, d = canvas('Hazırlanacak paketler')
        card(d, 140, 180, 320, 200, '', fill=(254, 243, 199), outline=ORANGE); ctext(d, (300, 245), str(a), 64, INK, True); ctext(d, (300, 325), na, 28, MUTED)
        card(d, 540, 180, 320, 200, '', fill=(219, 234, 254), outline=BLUE); ctext(d, (700, 245), str(b), 64, INK, True); ctext(d, (700, 325), nb, 28, MUTED)
        ctext(d, (W / 2, 470), 'Her pakette eşit sayıda; hiçbiri artmayacak.', 26, MUTED)
        save(im, p)
    return f
def d_otobus(a, b):
    def f(p):
        im, d = canvas('Durak tabelası')
        box(d, 140, 120, 720, 330, fill=(15, 23, 42), outline=INK)
        ctext(d, (500, 170), 'İLK SEFER 08.00', 32, YEL, True)
        ctext(d, (500, 260), f'Hat 1 · her {a} dakikada bir', 32, 'white', True)
        ctext(d, (500, 340), f'Hat 2 · her {b} dakikada bir', 32, 'white', True)
        ctext(d, (500, 410), 'İki otobüs 08.00’de birlikte kalktı.', 24, (148, 163, 184))
        save(im, p)
    return f

# ---------------- MAT.6.1.1 ----------------
C = 'MAT.6.1.1'
for n, r, c, non, others, df in [(24, 4, 6, 9, [3, 8, 12], 2), (36, 4, 9, 8, [3, 6, 12], 3), (48, 6, 8, 10, [3, 12, 16], 3)]:
    fs = [x for x in range(1, n + 1) if n % x == 0]
    add(C, f'Ela, okul şenliği için {n} sandalyeyi her sırada eşit sayıda sandalye olacak biçimde dizecek. Görselde bu dizilişlerden biri gösterilmiştir. Buna göre bir sıradaki sandalye sayısı aşağıdakilerden hangisi olamaz?',
        non, others, f'Bir sıradaki sandalye sayısı {n} sayısının bir çarpanı olmalıdır. {n} sayısının çarpanları: {", ".join(map(str, fs))}. {non} bu listede yoktur, çünkü {n} sayısı {non} ile kalansız bölünmez.', df, d_dizilis(n, r, c), f'{r} sıra ve her sırada {c} sandalyeden oluşan diziliş')
for s, non, mult, df in [(6, 64, [42, 54, 72], 2), (7, 74, [49, 63, 84], 3), (8, 68, [56, 72, 96], 3)]:
    add(C, f'Okulun kedisi Kuantum, sayı doğrusunda 0’dan başlayarak her seferinde {s} birim atlıyor. Görselde ilk atlayışları gösterilmiştir. Kuantum bu şekilde atlamaya devam ederse aşağıdaki sayılardan hangisinin üzerine basmaz?',
        non, mult, f'Kuantum yalnızca {s} sayısının katlarına basar. {", ".join(map(str, mult))} sayıları {s} ile kalansız bölünür. {non} ise {s} ile bölündüğünde {non % s} kalanını verir, yani {s} sayısının katı değildir.', df, d_dogru(s), f'0’dan başlayıp {ek(s,'er')} atlanan sayı doğrusu')
for A, a, b, non, others, df in [(36, 4, 9, 8, [4, 9, 12], 3), (40, 5, 8, 6, [4, 8, 10], 3)]:
    add(C, f'Kaan, birim karelerden alanı {A} birimkare olan dikdörtgenler oluşturuyor. Görseldeki dikdörtgen bunlardan biridir. Kenar uzunlukları doğal sayı olduğuna göre Kaan’ın oluşturduğu bir dikdörtgenin kenar uzunluğu aşağıdakilerden hangisi olamaz?',
        non, others, f'Dikdörtgenin alanı kısa kenar ile uzun kenarın çarpımıdır. Kenar uzunlukları {A} sayısının çarpanları olmalıdır. {A} sayısı {non} ile kalansız bölünmediği için {non} birimlik bir kenar olamaz.', df, d_alan(A, a, b), f'{a} birime {b} birim, alanı {A} birimkare olan dikdörtgen')
for n, items, ans, wrong, df in [(18, ['1', '2', '3', '?', '9', '18'], 6, [4, 5, 8], 2), (28, ['1', '2', '4', '?', '14', '28'], 7, [6, 8, 12], 3), (45, ['1', '3', '5', '?', '15', '45'], 9, [7, 10, 12], 3)]:
    add(C, f'Ela, {n} sayısının bütün çarpanlarını küçükten büyüğe kartlara yazdı. Görselde kartlardan birinin üzeri kapatılmıştır. Kapalı kartta hangi sayı yazmaktadır?',
        ans, wrong, f'Çarpanlar çiftler hâlinde bulunur: ' + ', '.join(f'{x} × {n // x}' for x in range(1, n + 1) if n % x == 0 and x * x <= n) + f'. Listede eksik olan çarpan {ek(ans,'dir')}.', df, d_kartlar(f'{n} sayısının çarpanları', items), f'{n} sayısının çarpanlarının yazılı olduğu kartlar, biri kapalı')
for k, ans, wrong, df in [(6, 54, [44, 58, 62], 2), (8, 72, [60, 76, 84], 3)]:
    add(C, f'Bir kırtasiyede kalemler yalnızca {ek(k,'li')} paketler hâlinde satılıyor. Kaan, sınıfı için hiç açık paket kalmayacak şekilde tam paketler alacak. Buna göre Kaan’ın aldığı toplam kalem sayısı aşağıdakilerden hangisi olabilir?',
        ans, wrong, f'Tam paketlerle alınan kalem sayısı {k} sayısının bir katı olmalıdır. {ans} = {k} × {ans // k} olduğundan {ans} olabilir. Diğer sayılar {k} ile kalansız bölünmez.', df, d_paket(k), f'Her birinde {k} kalem bulunan paketler')

# ---------------- MAT.6.1.2 ----------------
C = 'MAT.6.1.2'
for num, div, ans, wrong, sol, df in [
    ('4?8', 3, 6, [2, 4, 5], 'Bir sayının 3 ile tam bölünebilmesi için rakamları toplamı 3’ün katı olmalıdır. 4 + 8 = 12 olduğundan boşluğa 0, 3, 6 ya da 9 gelebilir. Seçeneklerde yalnızca 6 vardır.', 3),
    ('7?5', 9, 6, [3, 4, 8], 'Bir sayının 9 ile tam bölünebilmesi için rakamları toplamı 9’un katı olmalıdır. 7 + 5 = 12 olduğundan 12 + 6 = 18 olur. Boşluğa 6 gelmelidir.', 3),
    ('5?2', 6, 8, [1, 4, 6], 'Bir sayının 6 ile tam bölünebilmesi için hem 2 hem 3 ile bölünmesi gerekir. Sayı 2 ile biter, yani çifttir. 5 + 2 = 7 olduğundan boşluğa gelen rakamla toplam 3’ün katı olmalıdır: 7 + 8 = 15. Doğru cevap 8’dir.', 4)]:
    items = list(num)
    add(C, f'Ela’nın kartlarıyla oluşturduğu üç basamaklı sayının bir rakamı kapalıdır. Bu sayı {div} ile kalansız bölündüğüne göre kapalı kartta aşağıdaki rakamlardan hangisi yazıyor olabilir?',
        ans, wrong, sol, df, d_kartlar(f'{div} ile kalansız bölünen sayı', items, w=160), f'Rakam kartları: {num.replace("?", "kapalı kart")}')
add(C, 'Okul kütüphanesinin bağış kampanyasında görseldeki kadar kitap toplandı. Kitaplar hiç artmayacak şekilde sınıflara eşit paylaştırılacak. Buna göre kitaplar aşağıdaki sınıf sayılarından hangisine eşit olarak paylaştırılamaz?',
    9, [3, 4, 6], '1236 çift sayıdır ve rakamları toplamı 1 + 2 + 3 + 6 = 12’dir. 12, 3’ün katı olduğu için 3 ve 6 ile bölünür. Son iki basamak 36, 4’ün katı olduğu için 4 ile bölünür. 12, 9’un katı olmadığı için 1236 sayısı 9 ile kalansız bölünmez.', 3, d_kitap(1236), 'Toplanan kitap sayısı: 1236')
add(C, 'Başka bir okulda kampanya sonunda görseldeki kadar kitap toplandı. Kitaplar hiç artmayacak şekilde eşit gruplara ayrılacak. Buna göre grup sayısı aşağıdakilerden hangisi olabilir?',
    5, [2, 4, 9], '1785 sayısı 5 ile bittiği için 5 ile kalansız bölünür. Tek sayı olduğundan 2 ve 4 ile bölünmez. Rakamları toplamı 1 + 7 + 8 + 5 = 21’dir; 21, 9’un katı olmadığı için 9 ile de bölünmez.', 3, d_kitap(1785), 'Toplanan kitap sayısı: 1785')
add(C, 'Kantindeki ürünlerin barkod numaraları görseldeki etiketlerde yazıyor. Bu numaralardan hangisi 4 ile kalansız bölünür?',
    3716, [2534, 4126, 1918], 'Bir sayının 4 ile tam bölünebilmesi için son iki basamağının oluşturduğu sayı 4’ün katı olmalıdır. 16, 4’ün katıdır; 34, 26 ve 18 değildir.', 3, d_tags('Barkod numaraları', ['2534', '4126', '3716', '1918']), 'Dört barkod numarası etiketi')
add(C, 'Görseldeki etiketlerde dört sayı yazıyor. Bu sayılardan hangisi 9 ile kalansız bölünür?',
    4815, [5124, 6213, 3481], 'Rakamları toplamı 9’un katı olan sayılar 9 ile kalansız bölünür. 4 + 8 + 1 + 5 = 18 (9’un katı). Diğerlerinin rakamları toplamı 12, 12 ve 16’dır.', 3, d_tags('Sayı etiketleri', ['5124', '6213', '3481', '4815'], PURPLE), 'Dört sayı etiketi')
add(C, 'Kaan, görseldeki sayılardan hem 2 hem de 5 ile kalansız bölünen sayıyı arıyor. Kaan hangi sayıyı seçmelidir?',
    3470, [2345, 1802, 905], 'Hem 2 hem 5 ile kalansız bölünen bir sayı 10 ile de bölünür; birler basamağı 0 olmalıdır. Yalnızca 3470’in birler basamağı 0’dır.', 2, d_tags('Hangi sayı?', ['2345', '1802', '3470', '905'], GREEN), 'Dört sayı etiketi')
add(C, 'Görseldeki sayılardan hangisi 6 ile kalansız bölünür?',
    2514, [3125, 4138, 1534], 'Bir sayının 6 ile bölünebilmesi için hem 2 hem 3 ile bölünmesi gerekir. 3125 tek sayıdır. 4138’in rakamları toplamı 16, 1534’ünki 13’tür; 3’ün katı değildir. 2514 çifttir ve rakamları toplamı 12’dir.', 4, d_tags('Sayı etiketleri', ['3125', '2514', '4138', '1534'], ORANGE), 'Dört sayı etiketi')
add(C, 'Ela, tahtaya görseldeki bilgiyi yazdı. Buna göre 9 ile kalansız bölünen her doğal sayı aşağıdakilerden hangisiyle de kesinlikle kalansız bölünür?',
    3, [2, 5, 6], 'Rakamları toplamı 9’un katı olan bir sayının rakamları toplamı 3’ün de katıdır, çünkü 9’un her katı 3’ün de katıdır. Bu yüzden 9 ile bölünen her sayı 3 ile de bölünür. 27 gibi tek sayılar 2 ve 6 ile, 18 gibi sayılar 5 ile bölünmez.', 4, d_soz('Tahtadaki bilgi', [('9 ile bölünebilme: rakamları toplamı 9’un katı', PURPLE), ('Örnek: 27 → 2 + 7 = 9', BLUE), ('Örnek: 18 → 1 + 8 = 9', BLUE)]), 'Tahtada 9 ile bölünebilme kuralı ve iki örnek')
add(C, 'Kaan, görseldeki sayıyı 5 ile böldüğünde kalanın kaç olacağını bölme yapmadan bulmak istiyor. Kalan kaçtır?',
    3, [0, 1, 4], 'Bir sayının 5 ile bölümünden kalan, birler basamağındaki rakamın 5 ile bölümünden kalana eşittir. Birler basamağı 8’dir; 8’in 5 ile bölümünden kalan 3’tür.', 3, d_kartlar('5 ile bölümünden kalan?', ['5', '3', '8'], w=160), 'Rakam kartları: 5, 3, 8 (538)')
add(C, 'Görseldeki sayıya en az kaç eklenirse elde edilen sayı 3 ile kalansız bölünür?',
    2, [0, 1, 3], 'Rakamları toplamı 7 + 4 + 2 = 13’tür. 13’ten büyük en küçük 3’ün katı 15’tir. Rakamlar toplamını 2 artırmak için sayıya 2 eklenmelidir: 742 + 2 = 744 ve 7 + 4 + 4 = 15.', 4, d_kartlar('3 ile bölünmesi için?', ['7', '4', '2'], w=160), 'Rakam kartları: 7, 4, 2 (742)')
add(C, 'Görseldeki dört basamaklı sayının birler basamağı kapalıdır. Bu sayı 10 ile kalansız bölündüğüne göre kapalı kartta hangi rakam yazmaktadır?',
    0, [5, 2, 1], 'Bir sayının 10 ile kalansız bölünebilmesi için birler basamağı 0 olmalıdır.', 1, d_kartlar('10 ile kalansız bölünüyor', ['5', '7', '3', '?'], w=160), 'Rakam kartları: 5, 7, 3 ve kapalı kart')

# ---------------- MAT.6.1.3 ----------------
C = 'MAT.6.1.3'
for clubs, p, df in [([('Bilim', 15), ('Satranç', 21), ('Müzik', 17), ('Resim', 27)], 17, 2), ([('Drama', 25), ('Robotik', 33), ('Doğa', 23), ('Okuma', 39)], 23, 3), ([('Spor', 14), ('Yazarlık', 29), ('Dans', 35), ('Kodlama', 22)], 29, 3)]:
    others = [str(n) for _, n in clubs if n != p]
    add(C, 'Görseldeki panoda kulüplerin üye sayıları yazıyor. Her kulüp üyelerini eşit sayıda kişiden oluşan takımlara ayıracak. En az iki takım olacak ve her takımda en az iki kişi bulunacak. Buna göre hangi kulübün üyeleri bu şekilde takımlara ayrılamaz?',
        f'{[nm for nm, n in clubs if n == p][0]} ({p})', [f'{nm} ({n})' for nm, n in clubs if n != p],
        f'{p} asal sayıdır; yalnızca 1’e ve kendisine bölünür. Bu yüzden en az iki kişilik eşit takımlara ayrılamaz. ' + ', '.join(f'{n} = {[d for d in range(2, n) if n % d == 0][0]} × {n // [d for d in range(2, n) if n % d == 0][0]}' for _, n in clubs if n != p) + ' olduğundan diğer kulüpler eşit takımlara ayrılabilir.', df, d_pano(clubs), 'Kulüp panosunda dört kulübün üye sayıları')
add(C, 'Kaan, 60 sayısını görseldeki çarpan ağacıyla asal çarpanlarına ayırıyor. Soru işareti yerine hangi sayı gelmelidir?',
    5, [10, 4, 3], '10 = 2 × 5 olduğundan soru işaretinin yerine 5 gelir. Ağacın dalları asal sayılara ulaşınca biter: 60 = 2 × 3 × 2 × 5.', 2, d_agac(60, 6, 10, 2, 3, 2, '?'), '60 sayısının çarpan ağacı, bir dal kapalı')
add(C, 'Ela, 84 sayısını görseldeki çarpan ağacıyla asal çarpanlarına ayırıyor. Soru işareti yerine hangi sayı gelmelidir?',
    7, [6, 9, 11], '21 = 3 × 7 olduğundan soru işaretinin yerine 7 gelir. Böylece 84 = 2 × 2 × 3 × 7 olur.', 3, d_agac(84, 4, 21, 2, 2, 3, '?'), '84 sayısının çarpan ağacı, bir dal kapalı')
add(C, 'Kaan, ekranda görülen sayıyı asal çarpanlarının çarpımı biçiminde yazmak istiyor. Aşağıdakilerden hangisi doğrudur?',
    '2 × 2 × 2 × 3 × 3', ['2 × 2 × 3 × 3', '2 × 3 × 3 × 4', '8 × 9'], '72 = 8 × 9, 8 = 2 × 2 × 2, 9 = 3 × 3. Asal çarpanlarına ayrılmış biçim 2 × 2 × 2 × 3 × 3’tür. 4, 8 ve 9 asal sayı değildir; 2 × 2 × 3 × 3 ise 36 eder.', 4, d_kartlar('Asal çarpanlarına ayır', ['72', '=', '?'], w=200), '72 = ? yazılı ekran')
add(C, 'Ela, ekranda görülen sayıyı asal çarpanlarının çarpımı biçiminde yazmak istiyor. Aşağıdakilerden hangisi doğrudur?',
    '2 × 3 × 3 × 5', ['2 × 3 × 5', '2 × 5 × 9', '3 × 3 × 10'], '90 = 9 × 10 = 3 × 3 × 2 × 5. 9 ve 10 asal değildir; 2 × 3 × 5 ise 30 eder.', 3, d_kartlar('Asal çarpanlarına ayır', ['90', '=', '?'], w=200), '90 = ? yazılı ekran')
add(C, 'Görseldeki kartlardan hangisinin üzerindeki sayının asal çarpanları yalnızca 2 ve 3’tür?',
    48, [30, 42, 50], '48 = 2 × 2 × 2 × 2 × 3 olduğundan asal çarpanları 2 ve 3’tür. 30’un asal çarpanları arasında 5, 42’ninkiler arasında 7, 50’ninkiler arasında 5 vardır.', 3, d_kartlar('Hangi sayı?', ['30', '42', '48', '50']), 'Dört sayı kartı: 30, 42, 48, 50')
pr = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29]
add(C, 'Ela, görseldeki 1–30 sayı tablosunda asal sayıları boyuyor. Ela asal sayılardan birini boyamayı unutmuştur. Boyanmamış olan asal sayı hangisidir?',
    23, [21, 25, 27], '23 yalnızca 1’e ve kendisine bölündüğü için asaldır ama boyanmamıştır. 21 = 3 × 7, 25 = 5 × 5, 27 = 3 × 9 bileşik sayılardır.', 3, d_tablo(1, 30, [x for x in pr if x != 23]), '1’den 30’a kadar sayı tablosu, asal sayıların çoğu boyalı')
pr2 = [31, 37, 41, 43, 47, 53, 59]
add(C, 'Kaan, görseldeki 31–60 sayı tablosunda asal sayıları boyuyor. Kaan asal sayılardan birini boyamayı unutmuştur. Boyanmamış olan asal sayı hangisidir?',
    47, [49, 51, 57], '47 yalnızca 1’e ve kendisine bölünür. 49 = 7 × 7, 51 = 3 × 17, 57 = 3 × 19 bileşik sayılardır.', 4, d_tablo(31, 60, [x for x in pr2 if x != 47]), '31’den 60’a kadar sayı tablosu, asal sayıların çoğu boyalı')
add(C, 'Görselde 13 ve 12 sayılarının bölenleri gösterilmiştir. 13 asal sayı, 12 bileşik sayıdır. Buna göre bir doğal sayının asal sayı olması için aşağıdakilerden hangisi gereklidir?',
    'Tam iki farklı böleni olmalıdır.', ['Tek sayı olmalıdır.', 'En az üç böleni olmalıdır.', '10’dan büyük olmalıdır.'], 'Asal sayıların tam iki farklı böleni vardır: 1 ve kendisi. 2 çift olduğu hâlde asaldır; 9 tek olduğu hâlde asal değildir. Bu yüzden tek olmak yeterli ya da gerekli değildir.', 2, d_soz('Bölenler', [('13 → 1, 13', GREEN), ('12 → 1, 2, 3, 4, 6, 12', ORANGE)]), '13 ve 12 sayılarının bölenleri')
add(C, 'Görseldeki kartlardan hangisinin üzerindeki sayı bileşik sayıdır?',
    51, [53, 59, 61], '51 = 3 × 17 olduğundan 1 ve kendisinden başka bölenleri de vardır; bileşik sayıdır. Rakamları toplamı 5 + 1 = 6 olduğu için 3 ile bölündüğü kolayca görülür. 53, 59 ve 61 asal sayılardır.', 4, d_kartlar('Hangisi bileşik?', ['53', '51', '59', '61']), 'Dört sayı kartı: 53, 51, 59, 61')

# ---------------- MAT.6.1.4 ----------------
C = 'MAT.6.1.4'
for a, b, ans, wrong, n, df in [(4, 6, 12, [24, 10, 18], 24, 2), (6, 8, 24, [48, 14, 16], 36, 3), (5, 6, 30, [60, 11, 25], 45, 3)]:
    add(C, f'Kartallar sahaya {a} günde bir, Şimşekler {b} günde bir çıkıyor. Görseldeki takvimde iki takımın ilk antrenman günleri işaretlenmiştir. İki takım sahaya ilk kez ayın kaçıncı günü birlikte çıkar?',
        ans, wrong, f'Kartallar {ek(a,'in')} katı olan günlerde, Şimşekler {ek(b,'in')} katı olan günlerde sahaya çıkar. İki listedeki ilk ortak gün {a} ile {b} sayılarının en küçük ortak katıdır: {ans}. {wrong[0]} {'da' if ek(wrong[0],'e').endswith('a') else 'de'} ortak kattır ama ilk ortak gün değildir.', df, d_takvim(a, b, n), f'Saha takvimi: Kartallar {a} günde bir, Şimşekler {b} günde bir')
add(C, 'Saha kenarında görseldeki gibi turuncu ve mavi huniler var. Huniler, her grupta tek renk olacak ve bütün gruplarda eşit sayıda huni bulunacak şekilde gruplanacak. Hiç huni artmayacağına göre bir grupta en çok kaç huni olabilir?',
    6, [3, 2, 12], '18 ve 24 sayılarının ortak bölenleri 1, 2, 3 ve 6’dır. Bir gruptaki huni sayısı en çok 6 olabilir. 12, 18’i bölmediği için olamaz.', 3, d_huni(18, 24), '18 turuncu ve 24 mavi huni')
for a, b, ans, wrong, df in [(24, 36, 12, [6, 4, 72], 3), (30, 45, 15, [5, 3, 90], 3)]:
    add(C, f'Ela’nın {a} cm’lik turuncu ve {b} cm’lik mavi kurdelesi var. Kurdeleleri hiç artmayacak şekilde eşit uzunlukta parçalara kesecek. Parçalar mümkün olduğunca uzun olacağına göre bir parçanın uzunluğu kaç cm olur?',
        ans, wrong, f'Parça uzunluğu hem {a} hem {b} sayısını tam bölmelidir. Ortak bölenlerin en büyüğü {ek(ans,'dir')}. {wrong[2]} ise iki sayının ortak katıdır; parça kurdeleden uzun olamaz.', df, d_seritler(a, b, 'cm'), f'{a} cm ve {b} cm uzunluğunda iki kurdele')
for a, b, ans, wrong, df in [(12, 18, 6, [24, 12, 9], 4), (18, 30, 15, [6, 45, 30], 4)]:
    g = math.gcd(a, b)
    add(C, f'Görseldeki dikdörtgen biçimindeki zemin, birbirinin aynısı kare fayanslarla kesilmeden ve boşluk kalmadan döşenecek. Fayanslar mümkün olan en büyük boyutta seçilirse kaç fayans gerekir?',
        ans, wrong, f'Karenin kenarı hem {a} hem {b} sayısını tam bölmelidir. En büyük ortak bölen {g} olduğundan fayansın kenarı {g} dm olur. Kısa kenara {a // g}, uzun kenara {b // g} fayans sığar: {a // g} × {b // g} = {ans} fayans.', df, d_fayans(a, b), f'{a} dm ile {b} dm boyutlarında dikdörtgen zemin')
add(C, 'Görseldeki kırmızı ışık 4 saniyede bir, yeşil ışık 6 saniyede bir yanıyor. İki ışık başlangıçta aynı anda yandı. Başlangıç hariç, ilk 1 dakika içinde iki ışık kaç kez aynı anda yanar?',
    5, [4, 6, 10], '4 ve 6 sayılarının en küçük ortak katı 12’dir; ışıklar her 12 saniyede bir birlikte yanar. 60 saniyede 12, 24, 36, 48 ve 60. saniyelerde olmak üzere 5 kez birlikte yanarlar.', 4, d_lamba(4, 6, 24), 'Kırmızı ışık 4, yeşil ışık 6 saniyede bir yanıyor; 24 saniyelik zaman çizelgesi')
add(C, 'Kaan, görseldeki kalem ve silgileri paketleyecek. Her pakette eşit sayıda kalem ve eşit sayıda silgi olacak, hiçbiri artmayacak. Buna göre Kaan en çok kaç paket hazırlayabilir?',
    12, [6, 4, 60], 'Paket sayısı hem 24’ü hem 36’yı tam bölmelidir. Ortak bölenlerin en büyüğü 12’dir. 12 pakette her birine 2 kalem ve 3 silgi düşer.', 3, d_iki_sayi(24, 'kalem', 36, 'silgi'), '24 kalem ve 36 silgi')
add(C, 'Bahçe kulübü görseldeki elma ve armut fidanlarını sıralara dikecek. Her sırada eşit sayıda elma ve eşit sayıda armut fidanı olacak, hiç fidan artmayacak. Buna göre en çok kaç sıra oluşturulabilir?',
    6, [3, 12, 72], 'Sıra sayısı hem 30’u hem 42’yi tam bölmelidir. Ortak bölenlerin en büyüğü 6’dır. Her sırada 5 elma ve 7 armut fidanı olur.', 3, d_iki_sayi(30, 'elma fidanı', 42, 'armut fidanı'), '30 elma ve 42 armut fidanı')
add(C, 'Görseldeki durak tabelasına göre iki otobüs 08.00’de birlikte kalktı. İki otobüs bu duraktan ilk kez saat kaçta yine birlikte kalkar?',
    '09.00', ['08.35', '08.30', '10.00'], '15 ve 20 sayılarının en küçük ortak katı 60’tır. Otobüsler 60 dakika, yani 1 saat sonra yine birlikte kalkar: 09.00.', 4, d_otobus(15, 20), 'Durak tabelası: Hat 1 her 15, Hat 2 her 20 dakikada bir')

# ---------------- paketle ----------------
letters = 'ABCD'; counts = {l: 0 for l in letters}; summary = []
for code, items in Q.items():
    short = code.replace('.', ''); base = f'{OUT}/Kazanimlar/{short}'; os.makedirs(f'{base}/Gorseller', exist_ok=True); sorular = []
    for i, q in enumerate(items, 1):
        qid = f'{short}-{i:02d}'; img = f'{base}/Gorseller/{qid}.jpg'; q['draw'](img)
        data = open(img, 'rb').read()
        opts = [q['correct']] + q['wrong']; assert len(set(opts)) == 4, (qid, opts)
        # doğru cevabın yeri dengeli dağılsın
        target = min(letters, key=lambda l: (counts[l], random.random())); rest = q['wrong'][:]; random.shuffle(rest)
        sec = {}; it = iter(rest)
        for l in letters: sec[l] = q['correct'] if l == target else next(it)
        counts[target] += 1
        sorular.append({'id': qid, 'kazanim': code, 'kaynak_etiketi': f'ANUNEX · 6. Sınıf Matematik · {qid}', 'soru': q['stem'], 'secenekler': sec, 'dogru_cevap': target,
                        'yazili_cozum': q['solution'], 'ipucu': q['hint'], 'zorluk': q['diff'],
                        'gorsel': {'dosya': f'Kazanimlar/{short}/Gorseller/{qid}.jpg', 'bayt': len(data), 'sha256': hashlib.sha256(data).hexdigest()}, 'gorsel_aciklamasi': q['alt'], 'cozum_videosu': None})
        summary.append((qid, q['stem'], sec, target, q['solution'], q['diff']))
    json.dump({'kazanim': {'kod': code, 'sinif': 6, 'konu_anlatimi': None}, 'sorular': sorular}, open(f'{base}/Sorular.json', 'w'), ensure_ascii=False, indent=1)
json.dump(summary, open('/home/claude/soru/ozet.json', 'w'), ensure_ascii=False)
print({k: len(v) for k, v in Q.items()}, 'toplam', sum(len(v) for v in Q.values()), counts)
