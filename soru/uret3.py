# 6. sınıf matematik · 2. Tema · MAT.6.2.1–6.2.3 · şablonla, yapay zekâsız
import json, hashlib, os, random, math, shutil
from cizim import *
from ek import ek
OUT = '/home/claude/soru/paket3'; shutil.rmtree(OUT, ignore_errors=True)
random.seed(63); Q = {}
def add(code, stem, correct, wrong, solution, diff, draw, alt):
    Q.setdefault(code, []).append(dict(stem=stem, correct=str(correct), wrong=[str(w) for w in wrong], solution=solution, diff=diff, draw=draw, alt=alt))
# ---------- çizimler ----------
def d_terazi(left, right, title='Terazi dengede'):
    """left/right: liste ('kutu'|'bilye'|('agirlik',n)|('paket',lab))"""
    def f(p):
        im, d = canvas(title); d.polygon([(500, 470), (460, 530), (540, 530)], fill=MUTED); d.line([500, 470, 500, 260], fill=INK, width=8)
        d.line([180, 260, 820, 260], fill=INK, width=10)
        for cx in (260, 740): d.line([cx, 260, cx - 120, 360], fill=MUTED, width=3); d.line([cx, 260, cx + 120, 360], fill=MUTED, width=3); d.arc([cx - 150, 300, cx + 150, 420], 0, 180, fill=INK, width=6)
        for side, cx in ((left, 260), (right, 740)):
            x = cx - 115; y = 392
            for it in side:
                w = 54 if it == 'kutu' else (22 if it == 'bilye' else (74 if it[0] == 'agirlik' else 62))
                if x + w > cx + 120: x = cx - 115; y -= 50
                if it == 'kutu': d.rectangle([x, y - 46, x + 48, y], fill=(253, 230, 138), outline=INK, width=3); ctext(d, (x + 24, y - 23), '?', 26, INK, True)
                elif it == 'bilye': d.ellipse([x, y - 20, x + 20, y], fill=(96, 165, 250), outline=INK, width=2)
                else:
                    kind, lab = it; d.rounded_rectangle([x, y - 46, x + w - 6, y], 8, fill=(203, 213, 225) if kind == 'agirlik' else (254, 215, 170), outline=INK, width=3); ctext(d, (x + (w - 6) / 2, y - 23), str(lab), 20, INK, True)
                x += w
        save(im, p)
    return f
def d_tablo(title, head, rows):
    def f(p):
        im, d = canvas(title); n = len(head); cw = min(220, 860 // n); x0 = (W - cw * n) / 2; rh = 62; y0 = 110
        for j, h in enumerate(head): box(d, x0 + j * cw, y0, cw, rh, fill=(219, 234, 254), outline=LINE, r=0); ctext(d, (x0 + j * cw + cw / 2, y0 + rh / 2), h, 24, INK, True)
        for i, r in enumerate(rows):
            for j, c in enumerate(r):
                q = c == '?'; box(d, x0 + j * cw, y0 + (i + 1) * rh, cw, rh, fill=(254, 243, 199) if q else 'white', outline=LINE, r=0); ctext(d, (x0 + j * cw + cw / 2, y0 + (i + 1.5) * rh), c, 26, INK, True)
        save(im, p)
    return f
def d_seri(title, terms):
    def f(p):
        im, d = canvas(title); n = len(terms); ww = min(150, (W - 80 - 20 * (n - 1)) // n); x = (W - (n * ww + (n - 1) * 20)) / 2
        for i, s in enumerate(terms):
            q = s == '?'; card(d, x + i * (ww + 20), 220, ww, 110, s, 36 if len(s) < 5 else 26, fill=(254, 243, 199) if q else 'white', outline=ORANGE if q else PURPLE)
            if i < n - 1: ctext(d, (x + i * (ww + 20) + ww + 10, 275), '·', 30, MUTED)
        save(im, p)
    return f
def d_kibrit(steps, kind='kare'):
    def f(p):
        im, d = canvas('Çubuklarla örüntü'); s = 64; x0 = (W - (sum(steps) * s + 90 * (len(steps) - 1))) / 2
        for k, n in enumerate(steps, 1):
            y = 200; xs = x0
            for i in range(n):
                x = xs + i * s
                if kind == 'kare':
                    for a, b in [((x, y), (x + s, y)), ((x, y + s), (x + s, y + s)), ((x + s, y), (x + s, y + s))] + ([((x, y), (x, y + s))] if i == 0 else []): d.line([a, b], fill=ORANGE, width=6)
                else:  # üçgen
                    d.line([(x, y + s), (x + s, y + s)], fill=ORANGE, width=6); d.line([(x, y + s), (x + s / 2, y)], fill=ORANGE, width=6); d.line([(x + s / 2, y), (x + s, y + s)], fill=ORANGE, width=6)
            ctext(d, (xs + n * s / 2, y + s + 50), f'{k}. adım', 24, MUTED); x0 = xs + n * s + 90
        save(im, p)
    return f
def d_nokta(steps):
    def f(p):
        im, d = canvas('Noktalarla örüntü'); x0 = 80
        for k, n in enumerate(steps, 1):
            cols = k; rows = math.ceil(n / cols) if cols else 1; s = 30
            for i in range(n): x = x0 + (i % (k + 1)) * s; y = 160 + (i // (k + 1)) * s; d.ellipse([x, y, x + 20, y + 20], fill=PURPLE)
            ctext(d, (x0 + (k + 1) * s / 2, 470), f'{k}. adım', 22, MUTED); x0 += (k + 1) * s + 80
        save(im, p)
    return f
def d_makine(steps, inp='n', out='?'):
    def f(p):
        im, d = canvas('Sayı makinesi'); n = len(steps) + 2; ww = 150; gap = 40; x = (W - (n * ww + (n - 1) * gap)) / 2
        items = [('GİRİŞ', inp)] + [('İŞLEM', s) for s in steps] + [('ÇIKIŞ', out)]
        for i, (h, s) in enumerate(items):
            xx = x + i * (ww + gap); col = GREEN if h == 'GİRİŞ' else (ORANGE if h == 'ÇIKIŞ' else BLUE)
            box(d, xx, 210, ww, 120, fill='white', outline=col, width=4); ctext(d, (xx + ww / 2, 240), h, 18, MUTED, True); ctext(d, (xx + ww / 2, 290), s, 30, INK, True)
            if i < n - 1: d.polygon([(xx + ww + 8, 262), (xx + ww + gap - 8, 270), (xx + ww + 8, 278)], fill=INK)
        save(im, p)
    return f
def d_kart(title, items, w=170):
    def f(p):
        im, d = canvas(title); n = len(items); gap = 20; ww = min(w, int((W - 80 - gap * (n - 1)) / n)); x = (W - (n * ww + (n - 1) * gap)) / 2
        for i, s in enumerate(items): q = '?' in s; card(d, x + i * (ww + gap), 220, ww, 120, s, 34 if len(s) < 7 else 24, fill=(254, 243, 199) if q else 'white', outline=ORANGE if q else BLUE)
        save(im, p)
    return f

# ---------- MAT.6.2.1 (17) ----------
C = 'MAT.6.2.1'
for k, n, tot, df in [(3, 'kutu', 10, 2), (5, 'kutu', 12, 2), (4, 'kutu', 15, 3)]:
    ans = tot - k
    add(C, f'Nibiru Hoca’nın terazisinin bir kefesinde gizemli kutu ve {k} bilye, diğer kefesinde {tot} bilye var. Terazi dengede olduğuna göre kutuda kaç bilye vardır?', ans, [tot + k, tot, k],
        f'Dengeyi bozmadan iki kefeden {k}’er bilye alınır. Bir kefede yalnız kutu, diğerinde {tot} − {k} = {ans} bilye kalır.', df, d_terazi(['kutu'] + ['bilye'] * k, ['bilye'] * tot), f'Sol kefe: kutu ve {k} bilye, sağ kefe: {tot} bilye')
for b, extra, tot, df in [(2, 4, 20, 3), (3, 3, 18, 3), (2, 6, 16, 3)]:
    ans = (tot - extra) // b
    add(C, f'Kantinde {b} özdeş paket simit ve {extra} tane tek simit, toplam {tot} simite eşittir. Bir pakette kaç simit vardır?', ans, [tot - extra, (tot + extra) // b if (tot + extra) % b == 0 else ans + 2, tot // b if tot // b != ans else ans + 1],
        f'Önce tek simitler çıkarılır: {tot} − {extra} = {tot - extra}. Bu, {b} paketin toplamıdır: {tot - extra} ÷ {b} = {ans}.', df, d_terazi([('paket', 'P')] * b + ['bilye'] * extra, [('agirlik', tot)], 'Paketler ve simitler'), f'{b} paket ve {extra} simit, {tot} simite eşit')
for m, r, df in [(3, 15, 2), (4, 28, 2), (6, 42, 3)]:
    add(C, f'Ela tahtaya “Bir sayının {m} katı {r}’dir.” yazdı. Bu sayı kaçtır?' if False else f'Ela tahtaya bir bilmece yazdı: Bir sayının {m} katı {r} ediyor. Bu sayı kaçtır?', r // m, [r * m, r - m, r + m],
        f'Sayının {m} katı {r} ise sayı {r} ÷ {m} = {r // m}’dir. Kontrol: {m} × {r // m} = {r}.', df, d_kart('Bilmece', [f'{m} × ?', '=', str(r)], 200), f'{m} çarpı soru işareti eşittir {r}')
for a, b, c, df in [(2, 5, 9, 4), (3, 4, 10, 4)]:
    # a kutu + b bilye = 1 kutu + c bilye → (a-1) kutu = c - b
    ans = (c - b) // (a - 1)
    add(C, f'Terazinin bir kefesinde {a} özdeş kutu ve {b} bilye, diğer kefesinde 1 kutu ve {c} bilye var. Terazi dengede olduğuna göre bir kutuda kaç bilye vardır?', ans, [c - b if a > 2 else c - b + 2, c, c + b],
        f'İki kefeden birer kutu ve {b}’er bilye alınır. Bir tarafta {a - 1} kutu, diğer tarafta {c} − {b} = {c - b} bilye kalır. Bir kutu {ans} bilyedir.', df, d_terazi(['kutu'] * a + ['bilye'] * b, ['kutu'] + ['bilye'] * c), f'Sol: {a} kutu ve {b} bilye; sağ: 1 kutu ve {c} bilye')
add(C, 'Kaan’ın elinde bir miktar para vardı. 35 lira harcadıktan sonra 48 lirası kaldı. Kaan’ın başlangıçta kaç lirası vardı?', 83, [13, 73, 48],
    'Kalan para ile harcanan para toplanırsa başlangıçtaki para bulunur: 48 + 35 = 83 lira.', 2, d_kart('Bilinmeyeni bul', ['?', '− 35', '= 48'], 200), 'Soru işareti eksi 35 eşittir 48')
add(C, 'Bir sınıftaki kız öğrenci sayısı, erkek öğrenci sayısından 4 fazladır. Sınıfta 14 kız öğrenci olduğuna göre kaç erkek öğrenci vardır?', 10, [18, 14, 4],
    'Kızlar erkeklerden 4 fazla ise erkekler kızlardan 4 eksiktir: 14 − 4 = 10.', 2, d_tablo('Sınıf', ['Kız', 'Erkek'], [['14', '?']]), 'Kız 14, erkek soru işareti')
add(C, 'Zeynep’in yaşının 2 katının 3 fazlası 25’tir. Zeynep kaç yaşındadır?', 11, [14, 12, 22],
    'İşlemleri geriye doğru yapalım: 25 − 3 = 22, 22 ÷ 2 = 11. Kontrol: 2 × 11 + 3 = 25.', 4, d_makine(['× 2', '+ 3'], '?', '25'), 'Makine: girdi soru işareti, 2 ile çarp, 3 ekle, çıktı 25')
add(C, 'Görseldeki terazide 3 özdeş kutu, 18 kg’lık ağırlıkla dengededir. Buna göre 5 kutu kaç kg gelir?', 30, [18, 6, 90],
    'Bir kutu 18 ÷ 3 = 6 kg’dır. 5 kutu 5 × 6 = 30 kg gelir.', 4, d_terazi(['kutu'] * 3, [('agirlik', '18 kg')]), 'Sol: 3 kutu, sağ: 18 kg')
add(C, 'Mete’nin 3 paket çıkartması ve 4 tek çıkartması var; toplam 31 çıkartması olduğunu söylüyor. Paketlerdeki çıkartma sayıları eşit olduğuna göre bir pakette kaç çıkartma vardır?', 9, [27, 10, 11],
    'Tek çıkartmalar çıkarılır: 31 − 4 = 27. Üç pakette 27 çıkartma vardır: 27 ÷ 3 = 9.', 3, d_terazi([('paket', 'Ç')] * 3 + ['bilye'] * 4, [('agirlik', 31)], 'Çıkartmalar'), '3 paket ve 4 çıkartma, toplam 31')
add(C, 'Can, kalem kutusuna 5 kalem daha koyunca kutudaki kalem sayısı 23 oldu. Kutuda başlangıçta kaç kalem vardı?', 18, [28, 23, 5],
    'Eklenen 5 kalem çıkarılır: 23 − 5 = 18. Kontrol: 18 + 5 = 23.', 1, d_kart('Bilinmeyeni bul', ['?', '+ 5', '= 23'], 200), 'Soru işareti artı 5 eşittir 23')
assert len(Q[C]) == 17, len(Q[C])

# ---------- MAT.6.2.2 (17) ----------
C = 'MAT.6.2.2'
for terms, nxt, wrong, rule, df in [
    ([20, 25, 30], 35, [40, 31, 33], 'Her terim bir öncekinden 5 fazladır.', 1),
    ([7, 11, 15, 19], 23, [21, 27, 22], 'Her terim bir öncekinden 4 fazladır.', 2),
    ([50, 44, 38, 32], 26, [28, 24, 20], 'Her terim bir öncekinden 6 eksiktir.', 2),
    ([3, 6, 12, 24], 48, [30, 36, 27], 'Her terim bir öncekinin 2 katıdır.', 3),
    ([1, 3, 9, 27], 81, [36, 54, 30], 'Her terim bir öncekinin 3 katıdır.', 3),
    ([2, 5, 10, 17], 26, [24, 22, 27], 'Ardışık terimler arasındaki fark 3, 5, 7… biçiminde 2’şer artar.', 5)]:
    add(C, f'Görseldeki sayı örüntüsünde soru işareti yerine hangi sayı gelmelidir?', nxt, wrong, f'{rule} Bu yüzden sonraki terim {nxt}’dir.' if False else f'{rule} Sonraki terim {nxt} olur.', df, d_seri('Sayı örüntüsü', [str(t) for t in terms] + ['?']), 'Sayı örüntüsü: ' + ', '.join(map(str, terms)) + ', ?')
add(C, 'Zeynep ip atlama antrenmanında 1. dakika 20, 2. dakika 25, 3. dakika 30 atlama yaptı. Bu örüntü devam ederse 6. dakikada kaç atlama yapar?', 45, [35, 40, 50],
    'Her dakika 5 fazla atlıyor: 4. dakika 35, 5. dakika 40, 6. dakika 45.', 2, d_tablo('Zeynep’in atlamaları', ['Dakika', 'Atlama'], [['1', '20'], ['2', '25'], ['3', '30'], ['6', '?']]), 'Tablo: dakika ve atlama sayısı')
add(C, 'Görseldeki çubuk örüntüsünde her adımda bir kare ekleniyor. Bu örüntünün 5. adımında kaç çubuk kullanılır?', 16, [13, 20, 15],
    '1. adım 4, 2. adım 7, 3. adım 10 çubuk: her adımda 3 çubuk eklenir. 4. adım 13, 5. adım 16 çubuktur.', 3, d_kibrit([1, 2, 3]), 'Çubuklarla kare örüntüsü: 1, 2 ve 3 kare')
add(C, 'Görseldeki çubuk örüntüsünde her adımda yan yana bir kare ekleniyor. 10. adımda kaç çubuk kullanılır?', 31, [40, 30, 34],
    'Kural: 1 + 3 × adım sayısı. 10. adımda 1 + 3 × 10 = 31 çubuk kullanılır. Her kare ayrı olsaydı 40 olurdu ama kareler bir kenarı paylaşıyor.', 4, d_kibrit([1, 2, 3]), 'Çubuklarla kare örüntüsü: 1, 2 ve 3 kare')
add(C, 'Görseldeki üçgen örüntüsünde her adımda bir üçgen ekleniyor. 4. adımda kaç çubuk kullanılır?', 12, [9, 10, 15],
    'Üçgenler ayrı ayrı çiziliyor; her üçgen 3 çubuk. 4 üçgen için 4 × 3 = 12 çubuk.', 2, d_kibrit([1, 2, 3], 'ucgen'), 'Üçgen örüntüsü: 1, 2 ve 3 üçgen')
add(C, 'Bir örüntünün kuralı “adım sayısının 4 katının 1 fazlası” biçimindedir. Bu örüntünün 7. terimi kaçtır?', 29, [28, 32, 11],
    '7. terim: 4 × 7 + 1 = 28 + 1 = 29.', 3, d_kart('Örüntü kuralı', ['4 × adım + 1'], 360), 'Kural: 4 çarpı adım artı 1')
add(C, 'Bir örüntünün ilk terimleri 5, 8, 11, 14 biçimindedir. Bu örüntünün kuralı aşağıdakilerden hangisidir?', '3 × adım + 2', ['5 × adım', 'adım + 3', '2 × adım + 3'],
    'Terimler 3’er artıyor, kural 3 × adım ile başlar. 1. adımda 3 × 1 = 3, terim 5 olduğundan 2 eklenir: 3 × adım + 2. Kontrol: 3 × 4 + 2 = 14.', 4, d_seri('Sayı örüntüsü', ['5', '8', '11', '14']), 'Sayı örüntüsü: 5, 8, 11, 14')
add(C, 'Bir örüntünün kuralı “adım sayısının 6 katının 2 eksiği” biçimindedir. Bu örüntünün ilk üç terimi aşağıdakilerden hangisidir?', '4, 10, 16', ['6, 12, 18', '8, 14, 20', '4, 8, 12'],
    '1. terim 6 × 1 − 2 = 4, 2. terim 6 × 2 − 2 = 10, 3. terim 6 × 3 − 2 = 16.', 3, d_kart('Örüntü kuralı', ['6 × adım − 2'], 360), 'Kural: 6 çarpı adım eksi 2')
add(C, 'Görseldeki tabloda bir örüntünün adımları ve terimleri verilmiştir. Soru işareti yerine hangi sayı gelmelidir?', 50, [45, 40, 55],
    'Her adımda terim 5 artıyor; kural 5 × adım. 10. adımda 5 × 10 = 50.', 3, d_tablo('Örüntü tablosu', ['Adım', 'Terim'], [['1', '5'], ['2', '10'], ['3', '15'], ['10', '?']]), 'Tablo: adım 1, 2, 3, 10; terim 5, 10, 15, ?')
add(C, 'Görseldeki örüntüde her terim bir öncekinden aynı miktar fazladır. Soru işareti örüntünün 7. terimini gösterdiğine göre bu terim kaçtır?', 22, [20, 24, 26],
    'Birinci terimden üçüncü terime 2 adımda 10 − 4 = 6 artmış; her adımda 3 artıyor. Terimler: 4, 7, 10, 13, 16, 19, 22. Yedinci terim 22’dir.', 5, d_seri('Sayı örüntüsü', ['4', '7', '10', '…', '?']), 'Sayı örüntüsü: 4, 7, 10, … , 7. terim soru işareti')
add(C, 'Bir sayı örüntüsünün ilk terimi 9’dur ve her terim bir öncekinden 7 fazladır. Bu örüntünün 5. terimi kaçtır?', 37, [44, 35, 45],
    'Terimler: 9, 16, 23, 30, 37. Ya da 9 + 4 × 7 = 37 (1. terimden 5. terime 4 adım vardır).', 3, d_seri('Sayı örüntüsü', ['9', '16', '…', '?']), 'Sayı örüntüsü: 9, 16, …, 5. terim soru işareti')
add(C, 'Kaan, ip atlama takımının dizilişini çiziyor: 1. sırada 2, 2. sırada 4, 3. sırada 6 öğrenci var. Bu örüntüye göre 8. sırada kaç öğrenci olur?', 16, [14, 18, 10],
    'Her sırada 2 öğrenci artıyor; kural 2 × sıra numarası. 8. sıra: 2 × 8 = 16.', 2, d_tablo('Diziliş', ['Sıra', 'Öğrenci'], [['1', '2'], ['2', '4'], ['3', '6'], ['8', '?']]), 'Tablo: sıra 1, 2, 3, 8; öğrenci 2, 4, 6, ?')
assert len(Q[C]) == 17, len(Q[C])

# ---------- MAT.6.2.3 (16) ----------
C = 'MAT.6.2.3'
add(C, 'Defne’nin adım robotu her komutta 3 adım atıyor. Komut sayısı n ile gösterilirse robotun attığı adım sayısı hangi ifadeyle gösterilir?', '3n', ['n + 3', '3 + n + 3', 'n − 3'],
    'Her komutta 3 adım; n komutta n tane 3 adım, yani 3 × n = 3n adım.', 2, d_makine(['× 3'], 'n'), 'Makine: n, 3 ile çarp')
add(C, 'Robot başlangıçta 2 adım önde duruyor ve her komutta 3 adım atıyor. 5 komut sonunda başlangıç çizgisinden kaç adım uzakta olur?', 17, [15, 10, 25],
    'Adım sayısı 3n + 2 ifadesiyle bulunur. n = 5 için 3 × 5 + 2 = 17.', 3, d_makine(['× 3', '+ 2'], '5'), 'Makine: 5, 3 ile çarp, 2 ekle')
add(C, 'Görseldeki algoritma “Bir sayı seç, 2 ile çarp, 4 ekle.” biçimindedir. Bu algoritmayı gösteren ifade hangisidir?', '2n + 4', ['4n + 2', 'n + 6', '2(n + 4)'],
    'Seçilen sayı n olsun. Önce 2 ile çarpılır: 2n. Sonra 4 eklenir: 2n + 4. 2(n + 4) olsaydı önce 4 eklenirdi.', 3, d_makine(['× 2', '+ 4'], 'n'), 'Makine: n, 2 ile çarp, 4 ekle')
add(C, '2n + 4 ifadesinde n yerine 10 yazılırsa sonuç kaçtır?', 24, [14, 40, 28],
    '2 × 10 = 20, 20 + 4 = 24.', 2, d_kart('Değer bul', ['2n + 4', 'n = 10'], 260), '2n artı 4, n eşittir 10')
for expr, n, ans, wrong, sol, df in [
    ('5n − 3', 4, 17, [23, 12, 20], '5 × 4 = 20, 20 − 3 = 17.', 2),
    ('4n + 7', 6, 31, [24, 53, 28], '4 × 6 = 24, 24 + 7 = 31.', 2),
    ('3n + 9', 0, 9, [12, 0, 3], '3 × 0 = 0, 0 + 9 = 9.', 3)]:
    add(C, f'{expr} ifadesinde n yerine {n} yazılırsa sonuç kaçtır?', ans, wrong, sol, df, d_kart('Değer bul', [expr, f'n = {n}'], 260), f'{expr}, n eşittir {n}')
add(C, 'Görseldeki tabloda bir algoritmanın girdileri ve çıktıları verilmiştir. Bu algoritmayı gösteren ifade hangisidir?', '3n + 1', ['n + 3', '4n', '2n + 2'],
    'Girdi 1 artınca çıktı 3 artıyor: 3n ile başlar. n = 1 için 3 × 1 = 3, çıktı 4 olduğundan 1 eklenir: 3n + 1. Kontrol: n = 3 için 10.', 4, d_tablo('Girdi · çıktı', ['Girdi (n)', 'Çıktı'], [['1', '4'], ['2', '7'], ['3', '10']]), 'Tablo: 1→4, 2→7, 3→10')
add(C, 'Görseldeki tabloda bir algoritmanın girdileri ve çıktıları verilmiştir. Soru işareti yerine hangi sayı gelmelidir?', 22, [20, 19, 25],
    'Girdi 1 artınca çıktı 4 artıyor; kural 4n − 2 (n = 1 için 2). n = 6 için 4 × 6 − 2 = 22.', 4, d_tablo('Girdi · çıktı', ['Girdi (n)', 'Çıktı'], [['1', '2'], ['2', '6'], ['3', '10'], ['6', '?']]), 'Tablo: 1→2, 2→6, 3→10, 6→?')
add(C, 'Bir kırtasiyede defterin tanesi 15 liradır. Kaan n tane defter alırsa ödeyeceği tutar hangi ifadeyle gösterilir?', '15n', ['n + 15', '15 − n', 'n ÷ 15'],
    'Bir defter 15 lira; n defter n × 15 = 15n lira.', 2, d_kart('Kırtasiye', ['1 defter = 15 TL', 'n defter = ?'], 300), 'Bir defter 15 TL, n defter soru işareti')
add(C, 'Bir taksi açılış ücreti olarak 20 lira, her kilometre için 8 lira alıyor. k kilometrelik yolculuğun ücretini gösteren ifade hangisidir?', '8k + 20', ['20k + 8', '28k', 'k + 28'],
    'Her kilometre 8 lira: 8k. Açılış ücreti bir kez eklenir: 8k + 20.', 4, d_kart('Taksi ücreti', ['Açılış 20 TL', 'Km başına 8 TL'], 300), 'Açılış 20 TL, kilometre başına 8 TL')
add(C, '8k + 20 ifadesine göre 6 km’lik yolculuk kaç lira tutar?', 68, [48, 168, 34],
    '8 × 6 = 48, 48 + 20 = 68 lira.', 3, d_kart('Taksi ücreti', ['8k + 20', 'k = 6'], 260), '8k artı 20, k eşittir 6')
add(C, 'Görseldeki sayı makinesine 7 girilirse çıkış kaç olur?', 18, [21, 10, 24],
    '7 × 3 = 21, 21 − 3 = 18.', 2, d_makine(['× 3', '− 3'], '7'), 'Makine: 7, 3 ile çarp, 3 çıkar')
add(C, 'Görseldeki sayı makinesinden 25 çıktı. Makineye hangi sayı girilmiştir?', 7, [8, 6, 11],
    'İşlemleri tersten yapalım: 25 − 4 = 21, 21 ÷ 3 = 7. Kontrol: 3 × 7 + 4 = 25.', 5, d_makine(['× 3', '+ 4'], '?', '25'), 'Makine: soru işareti, 3 ile çarp, 4 ekle, çıkış 25')
add(C, '“Bir sayının 4 katının 5 eksiği” ifadesi aşağıdakilerden hangisiyle gösterilir? (Sayı n ile gösterilmiştir.)', '4n − 5', ['5n − 4', '4(n − 5)', 'n − 4 − 5'],
    'Sayının 4 katı 4n, bunun 5 eksiği 4n − 5. 4(n − 5) önce 5 çıkarıp sonra 4 ile çarpmak demektir.', 3, d_kart('İfade yaz', ['Sayının 4 katı', '5 eksiği'], 300), 'Sayının 4 katının 5 eksiği')
add(C, 'Ela bir algoritma yazdı: “Bir sayı seç, 5 ekle, sonucu 2 ile çarp.” Seçilen sayı 3 ise algoritmanın sonucu kaçtır?', 16, [11, 13, 10],
    'Sıra önemlidir: 3 + 5 = 8, 8 × 2 = 16. Önce çarpılsaydı 3 × 2 + 5 = 11 olurdu.', 4, d_makine(['+ 5', '× 2'], '3'), 'Makine: 3, 5 ekle, 2 ile çarp')
assert len(Q[C]) == 16, len(Q[C])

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
json.dump(summary, open('/home/claude/soru/ozet3.json', 'w'), ensure_ascii=False)
print({k: len(v) for k, v in Q.items()}, 'toplam', sum(len(v) for v in Q.values()), counts)
