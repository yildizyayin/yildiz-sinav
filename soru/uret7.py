# 6. sınıf matematik · 6. Tema (Veriden Olasılığa) · MAT.6.6.1 · şablonla, yapay zekâsız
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

OUT = '/home/claude/soru/paket7'; shutil.rmtree(OUT, ignore_errors=True); random.seed(67)
C = 'MAT.6.6.1'
def wrongs(s, t):
    c = Fr(s, t); cands = [Fr(t - s, t), Fr(s, t - s) if t - s else Fr(1, t), Fr(1, s), Fr(s, 2 * t), Fr(s + 1, t), Fr(1, t)]
    out = []
    for w in cands:
        if w != c and w not in out and 0 < w: out.append(w)
    return [fs(w) for w in out[:3]]
CTX = [
 ('Bulut basketbolda {t} serbest atış yaptı, {s} tanesi basket oldu.', 'Bulut’un bir serbest atışta basket atma olasılığı', 'Basket', 'Kaçan', 20, 15),
 ('Ela okçulukta {t} ok attı, {s} tanesi hedefin ortasına isabet etti.', 'Ela’nın bir atışta hedefin ortasını vurma olasılığı', 'Orta', 'Diğer', 25, 10),
 ('Nibiru Hoca {t} fasulye tohumu ekti, {s} tanesi çimlendi.', 'Bir tohumun çimlenme olasılığı', 'Çimlendi', 'Çimlenmedi', 40, 30),
 ('Mete {t} gün boyunca okul servisini izledi, servis {s} gün geç kaldı.', 'Servisin geç kalma olasılığı', 'Geç', 'Zamanında', 30, 6),
 ('Kaan Kasım ayının {t} gününde havayı kaydetti, {s} gün yağmur yağdı.', 'Kasım’da bir günün yağmurlu olma olasılığı', 'Yağmurlu', 'Yağmursuz', 30, 12),
 ('Defne voleybolda {t} servis attı, {s} servisi karşı sahaya düştü.', 'Defne’nin servisinin karşı sahaya düşme olasılığı', 'Başarılı', 'Hatalı', 16, 12),
 ('Can kâğıt uçağını {t} kez fırlattı, uçak {s} kez hedef çemberin içine kondu.', 'Uçağın hedefe konma olasılığı', 'Hedefte', 'Dışarıda', 24, 8),
 ('Bir fabrikada kontrol edilen {t} ampulden {s} tanesi arızalı çıktı.', 'Bir ampulün arızalı çıkma olasılığı', 'Arızalı', 'Sağlam', 50, 5),
 ('Elif torbadan bir bilye çekip rengini yazıp geri koydu. {t} çekilişte {s} kez kırmızı geldi.', 'Elif’in torbadan kırmızı bilye çekme olasılığı', 'Kırmızı', 'Diğer', 36, 9),
 ('Zeynep okul kütüphanesinde {t} öğrenciyi gözlemledi, {s} tanesi bilim kitabı ödünç aldı.', 'Bir öğrencinin bilim kitabı ödünç alma olasılığı', 'Bilim', 'Diğer', 45, 18),
 ('Ali hedef tahtasına {t} atış yaptı, {s} atış kırmızı halkaya geldi.', 'Ali’nin kırmızı halkayı vurma olasılığı', 'Kırmızı halka', 'Diğer', 28, 7),
 ('Kenan bowling oynarken {t} atışın {s} tanesinde bütün lobutları devirdi.', 'Kenan’ın bir atışta bütün lobutları devirme olasılığı', 'Hepsi', 'Bazısı', 18, 6),
 ('Bir bahçıvan {t} fidan dikti, {s} tanesi tuttu.', 'Bir fidanın tutma olasılığı', 'Tuttu', 'Tutmadı', 60, 48),
 ('Leyla Öğretmen {t} sabah sınıfa giren ilk öğrenciyi not etti; {s} sabah ilk gelen Nehir oldu.', 'Nehir’in sınıfa ilk gelme olasılığı', 'Nehir', 'Başkası', 20, 8),
 ('Mert {t} kez ip atladı, {s} denemede 50 atlayışı geçti.', 'Mert’in 50 atlayışı geçme olasılığı', 'Geçti', 'Geçemedi', 12, 9),
 ('Bir kafede {t} müşteriden {s} tanesi ıhlamur sipariş etti.', 'Bir müşterinin ıhlamur isteme olasılığı', 'Ihlamur', 'Diğer', 80, 20),
 ('Bir otobüs durağında {t} gün gözlem yapıldı, {s} gün otobüs dolu geldi.', 'Otobüsün dolu gelme olasılığı', 'Dolu', 'Boş yer var', 25, 15),
 ('Kaan {t} kez telefonuyla fotoğraf çekti, {s} fotoğraf bulanık çıktı.', 'Bir fotoğrafın bulanık çıkma olasılığı', 'Bulanık', 'Net', 40, 4),
 ('Bir pazarcı {t} karpuzu kesti, {s} tanesi olgun çıktı.', 'Bir karpuzun olgun çıkma olasılığı', 'Olgun', 'Ham', 32, 24),
 ('Nehir {t} kez kâğıt helikopter bıraktı, {s} kez dönerek indi.', 'Helikopterin dönerek inme olasılığı', 'Döndü', 'Dönmedi', 15, 12),
 ('Kuantum’un {t} gün boyunca sabah mamasını bitirip bitirmediği not edildi; {s} gün bitirdi.', 'Kuantum’un mamasını bitirme olasılığı', 'Bitirdi', 'Bitirmedi', 21, 14),
 ('Bir okul bahçesinde {t} öğle arası boyunca gözlem yapıldı; {s} gün güvercinler bahçeye kondu.', 'Güvercinlerin bahçeye konma olasılığı', 'Kondu', 'Konmadı', 24, 18)]
for i, (cumle, olay, e1, e2, t, s) in enumerate(CTX):
    c = Fr(s, t)
    add(C, cumle.format(t=t, s=s) + f' Gözleme dayalı olarak {olay[0].lower() + olay[1:] if olay[0] in "ABCÇDEFGHIİJKLMNOÖPRSŞTUÜVYZ" and not olay.split()[0].endswith("’un") and not olay.split()[0].endswith("’ın") and not olay.split()[0].endswith("’in") and not olay.split()[0].endswith("’ün") else olay} kaçtır?', fs(c), wrongs(s, t),
        f'Gözleme dayalı olasılık = olayın gerçekleşme sayısı ÷ toplam deneme sayısı = {s}/{t}' + (f' = {fs(c)}.' if fs(c) != f'{s}/{t}' else '.'), 2 if i < 8 else 3,
        d_tablo('Gözlem sonuçları', ['Sonuç', 'Sayı'], [(e1, s), (e2, t - s), ('Toplam', t)]), f'Tablo: {e1} {s}, {e2} {t - s}, toplam {t}')
assert len(Q[C]) == 22
# iki kişiyi karşılaştırma
for (a, s1, t1), (b, s2, t2), ctx, df in [
    (('Bulut', 15, 20), ('Kenan', 4, 10), 'serbest atış', 3), (('Ela', 12, 16), ('Defne', 15, 25), 'servis', 3),
    (('Ali', 6, 8), ('Can', 14, 20), 'hedef atışı', 4), (('Mete', 9, 12), ('Mert', 16, 20), 'ip atlama denemesi', 4),
    (('Zeynep', 18, 30), ('Elif', 10, 20), 'okçuluk atışı', 4), (('Nehir', 7, 10), ('Defne', 12, 20), 'basket denemesi', 4),
    (('A tohumu', 24, 40), ('B tohumu', 18, 24), 'çimlenme', 4), (('Kırmızı servis', 3, 15), ('Mavi servis', 5, 20), 'geç kalma', 5)]:
    p1, p2 = Fr(s1, t1), Fr(s2, t2); assert p1 != p2
    win = a if p1 > p2 else b
    add(C, f'{a} {t1} {ctx} denemesinde {s1}, {b} {t2} denemede {s2} kez başarılı oldu. Gözleme dayalı olasılıklara göre hangisinin başarılı olma olasılığı daha yüksek tahmin edilir?' if ctx not in ('çimlenme', 'geç kalma') else
        (f'Ekilen {t1} A tohumundan {s1}’i, {t2} B tohumundan {s2}’i çimlendi. Hangi tohumun çimlenme olasılığı daha yüksek tahmin edilir?' if ctx == 'çimlenme' else f'Kırmızı servis {t1} günde {s1} kez, mavi servis {t2} günde {s2} kez geç kaldı. Hangi servisin geç kalma olasılığı daha yüksek tahmin edilir?'),
        win if ctx not in ('çimlenme', 'geç kalma') else win, [b if win == a else a, 'İkisi eşittir', 'Karşılaştırılamaz'],
        f'{a}: {s1}/{t1} = {fs(p1)}, {b}: {s2}/{t2} = {fs(p2)}. Karşılaştırınca {win} daha yüksektir. Sadece başarı sayılarına değil, deneme sayılarına da bakılır.', df,
        d_tablo('Karşılaştırma', ['', 'Başarılı', 'Deneme'], [(a, s1, t1), (b, s2, t2)]), f'Tablo: {a} {s1}/{t1}, {b} {s2}/{t2}')
assert len(Q[C]) == 30
# çok sonuçlu tablolar
TB = [('Ela’nın okları', ['Sağ', 'Sol', 'Orta'], [10, 6, 4], 'Ela’nın okunun sağa sapma'),
      ('Kantinde satılan içecekler', ['Ayran', 'Meyve suyu', 'Su', 'Süt'], [12, 9, 15, 4], 'Bir öğrencinin ayran alma'),
      ('Kaan’ın hava kayıtları', ['Güneşli', 'Bulutlu', 'Yağmurlu'], [14, 10, 6], 'Bir günün bulutlu olma'),
      ('Torbadan çekilen bilyeler', ['Kırmızı', 'Mavi', 'Yeşil', 'Sarı'], [8, 12, 6, 14], 'Mavi bilye çekme')]
for title, labs, vals, olay in TB:
    t = sum(vals); k = 0 if 'ayran' not in olay and 'Mavi' not in olay and 'bulutlu' not in olay else (0 if 'ayran' in olay else (1 if 'bulutlu' in olay else 1))
    s = vals[k]; c = Fr(s, t)
    add(C, f'Görseldeki sütun grafiği {t} gözlemin sonucunu göstermektedir. Gözleme dayalı olarak {olay if '’' in olay.split()[0] else olay[0].lower() + olay[1:]} olasılığı kaçtır?', fs(c), wrongs(s, t),
        f'{labs[k]} {s} kez, toplam {t} gözlem: {s}/{t} = {fs(c)}.', 3, d_sutun(title.split(': ')[-1], labs, vals, step=2, ylab='Sayı'), f'Sütun grafiği: ' + ', '.join(f'{l} {v}' for l, v in zip(labs, vals)))
    mx = labs[vals.index(max(vals))]
    add(C, f'Görseldeki gözlem sonuçlarına göre bir sonraki gözlemde hangi sonucun gelme olasılığı en yüksek tahmin edilir?', mx, ([l for l in labs if l != mx] + ['Hepsinin olasılığı eşittir'])[:3],
        f'En çok gözlenen sonuç {mx} ({max(vals)} kez). Gözleme dayalı olasılığı en yüksek olan odur.', 2, d_sutun(title.split(': ')[-1], labs, vals, step=2, ylab='Sayı'), f'Sütun grafiği: ' + ', '.join(f'{l} {v}' for l, v in zip(labs, vals)))
assert len(Q[C]) == 38
# tahmin: kaç kez
for stem, s, t, N, df in [('Bulut’un serbest atışlarda basket olasılığı 3/4 olarak tahmin ediliyor. 40 atış yaparsa yaklaşık kaç basket atması beklenir?', 3, 4, 40, 3),
                          ('Bir tohumun çimlenme olasılığı 4/5 olarak tahmin ediliyor. 50 tohum ekilirse yaklaşık kaçının çimlenmesi beklenir?', 4, 5, 50, 3),
                          ('Servisin geç kalma olasılığı 1/5 olarak tahmin ediliyor. 30 okul gününde servisin yaklaşık kaç gün geç kalması beklenir?', 1, 5, 30, 3),
                          ('Ampullerin arızalı çıkma olasılığı 1/10 olarak tahmin ediliyor. 200 ampulden yaklaşık kaçının arızalı çıkması beklenir?', 1, 10, 200, 4),
                          ('Ela’nın hedefin ortasını vurma olasılığı 2/5 olarak tahmin ediliyor. 25 atışta yaklaşık kaç kez ortayı vurması beklenir?', 2, 5, 25, 4),
                          ('Kasım’da bir günün yağmurlu olma olasılığı 2/5 olarak tahmin ediliyor. Kasım’ın 30 gününde yaklaşık kaç yağmurlu gün beklenir?', 2, 5, 30, 4)]:
    ans = N * s // t
    cand = [w for w in dict.fromkeys([N - ans, ans + t, N // t, ans * 2, ans + 10, ans - 5]) if w != ans and w > 0][:3]
    add(C, stem, ans, cand, f'Beklenen sayı ≈ olasılık × deneme sayısı = {s}/{t} × {N} = {ans}.', df,
        d_metin('Tahmin', [(f'Olasılık: {s}/{t}', BLUE), (f'Deneme sayısı: {N}', GREEN), ('Beklenen sayı: ?', ORANGE)]), f'Olasılık {s}/{t}, deneme {N}')
# kavram
add(C, 'Kaan bugün 20 atışı kaydetti, yarın 40 atış daha kaydedecek. Atış sayısı arttıkça gözleme dayalı olasılık tahmini için ne söylenebilir?', 'Daha güvenilir olur.', ['Daha az güvenilir olur.', 'Hiç değişmez.', 'Her zaman 1 olur.'], 'Deneme sayısı arttıkça gözleme dayalı tahmin gerçek olasılığa yaklaşır, daha güvenilir olur.', 2,
    d_metin('Deneme sayısı', [('20 atış → tahmin', BLUE), ('60 atış → tahmin', GREEN), ('Hangisi daha güvenilir?', ORANGE)]), 'Deneme sayısı ve güvenilirlik')
add(C, 'Mert 5 serbest atışın 5’ini de basket yaptı ve “Benim basket olasılığım 1, hiç kaçırmam” dedi. Bu yorum için hangisi doğrudur?', 'Deneme sayısı az olduğu için bu tahmin güvenilir değildir.', ['Doğrudur; 5/5 = 1.', 'Mert artık hiç kaçıramaz.', 'Olasılık 5’tir.'], 'Az sayıda denemeyle yapılan tahmin yanıltıcı olabilir. Daha çok atış yapıldıkça tahmin değişebilir.', 3,
    d_tablo('Mert’in atışları', ['Sonuç', 'Sayı'], [('Basket', 5), ('Kaçan', 0), ('Toplam', 5)]), 'Tablo: basket 5, kaçan 0, toplam 5')
add(C, 'Gözleme dayalı olasılık değeri için hangisi her zaman doğrudur?', '0 ile 1 arasında (0 ve 1 dahil) bir sayıdır.', ['1’den büyük olabilir.', 'Negatif olabilir.', 'Her zaman 1/2’dir.'], 'Olay sayısı deneme sayısından büyük olamaz ve negatif olamaz; bu yüzden olasılık 0 ile 1 arasındadır.', 3,
    d_metin('Olasılık değeri', [('Hiç olmadıysa → 0', BLUE), ('Her denemede olduysa → 1', GREEN), ('Diğer durumlar → ?', ORANGE)]), 'Olasılık değer aralığı')
add(C, 'Defne 12 gün boyunca okul kapısında gözlem yaptı ve hiçbir gün kar yağmadı. Bu gözleme göre o günlerde kar yağma olasılığı kaç olarak tahmin edilir?', 0, [1, '1/12', 12], 'Olay hiç gerçekleşmedi: 0/12 = 0.', 2,
    d_tablo('Defne’nin gözlemi', ['Sonuç', 'Gün'], [('Kar yağdı', 0), ('Yağmadı', 12), ('Toplam', 12)]), 'Tablo: kar yağdı 0, yağmadı 12')
add(C, 'Bulut’un 20 atışta 15 basket attığı gözlemlendi. Bulut’un bir atışı kaçırma olasılığı kaç olarak tahmin edilir?', '1/4', ['3/4', '1/5', '5/15'], 'Kaçan atış 20 − 15 = 5. 5/20 = 1/4.', 4,
    d_tablo('Bulut’un atışları', ['Sonuç', 'Sayı'], [('Basket', 15), ('Kaçan', '?'), ('Toplam', 20)]), 'Tablo: basket 15, kaçan soru işareti, toplam 20')
add(C, 'Bir gözlemde olayın olma olasılığı 3/8 olarak bulundu. Aynı gözlemde olayın olmama olasılığı kaçtır?', '5/8', ['3/8', '8/3', '1/8'], 'Olma ve olmama durumları toplam denemeyi oluşturur: 1 − 3/8 = 5/8.', 4,
    d_metin('Olma – olmama', [('Olma olasılığı: 3/8', BLUE), ('Olma + olmama = 1', GREEN), ('Olmama olasılığı: ?', ORANGE)]), 'Olma ve olmama olasılığı')
assert len(Q[C]) == 50, len(Q[C])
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
json.dump(summary, open('/home/claude/soru/ozet7.json', 'w'), ensure_ascii=False)
print({k: len(v) for k, v in Q.items()}, 'toplam', sum(len(v) for v in Q.values()), counts)
