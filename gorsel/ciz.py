# Eksik soru görselleri — ANUNEX kendi çizimi (cairo). Çıktı: out/<soru-id>.png + gorsel-paketi.json
import cairocffi as cairo, json, math, os
R = json.load(open('eksik.json'))
os.makedirs('out', exist_ok=True)
INK, MUTE, LINE, BG, ACC, ACC2, SOFT = (0.12, 0.14, 0.2), (0.42, 0.45, 0.52), (0.82, 0.84, 0.88), (1, 1, 1), (0.16, 0.39, 0.85), (0.93, 0.45, 0.13), (0.94, 0.96, 1.0)
FONT = 'Inter'
manifest = {}

def canvas(w, h):
    s = cairo.ImageSurface(cairo.FORMAT_RGB24, w, h); c = cairo.Context(s)
    c.set_source_rgb(*BG); c.paint(); return s, c
def font(c, size, bold=False): c.select_font_face(FONT, cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD if bold else cairo.FONT_WEIGHT_NORMAL); c.set_font_size(size)
def text(c, s, x, y, size=26, bold=False, col=INK, align='left'):
    font(c, size, bold); e = c.text_extents(s)
    dx = {'left': 0, 'center': -e[2] / 2 - e[0], 'right': -e[2] - e[0]}[align]
    c.set_source_rgb(*col); c.move_to(x + dx, y); c.show_text(s); c.new_path(); return e[2]
def rrect(c, x, y, w, h, r=14):
    c.new_sub_path(); c.arc(x + w - r, y + r, r, -math.pi / 2, 0); c.arc(x + w - r, y + h - r, r, 0, math.pi / 2); c.arc(x + r, y + h - r, r, math.pi / 2, math.pi); c.arc(x + r, y + r, r, math.pi, 3 * math.pi / 2); c.close_path()
def stroke(c, col=INK, w=3): c.set_source_rgb(*col); c.set_line_width(w); c.stroke()
def fill(c, col): c.set_source_rgb(*col); c.fill()
def line(c, x1, y1, x2, y2, col=INK, w=3): c.move_to(x1, y1); c.line_to(x2, y2); stroke(c, col, w)
def arrow(c, x1, y1, x2, y2, col=INK, w=3, head=14):
    line(c, x1, y1, x2, y2, col, w); a = math.atan2(y2 - y1, x2 - x1)
    c.move_to(x2, y2); c.line_to(x2 - head * math.cos(a - 0.4), y2 - head * math.sin(a - 0.4)); c.line_to(x2 - head * math.cos(a + 0.4), y2 - head * math.sin(a + 0.4)); c.close_path(); fill(c, col)
def wrap(c, s, maxw, size, bold=False):
    font(c, size, bold); words, lines, cur = s.split(), [], ''
    for wd in words:
        t = (cur + ' ' + wd).strip()
        if c.text_extents(t)[2] > maxw and cur: lines.append(cur); cur = wd
        else: cur = t
    return lines + ([cur] if cur else [])
def save(i, s, alt):
    qid = R[i]['id']; s.write_to_png(f'out/{qid}.png'); manifest[qid] = alt

def table(i, title, head, rows, alt, colw=None, w=1200):
    n = len(head); colw = colw or [(w - 80) / n] * n; rh = 64
    h = 110 + rh * (len(rows) + 1) + 40
    s, c = canvas(w, h); text(c, title, 40, 62, 30, True)
    x0, y0 = 40, 100
    rrect(c, x0, y0, sum(colw), rh * (len(rows) + 1), 12); fill(c, SOFT)
    c.rectangle(x0, y0, sum(colw), rh); fill(c, (0.86, 0.91, 1.0))
    x = x0
    for k, hd in enumerate(head): text(c, hd, x + colw[k] / 2, y0 + 41, 24, True, align='center'); x += colw[k]
    for r, row in enumerate(rows):
        y = y0 + rh * (r + 1)
        line(c, x0, y, x0 + sum(colw), y, LINE, 2); x = x0
        for k, v in enumerate(row): text(c, str(v), x + colw[k] / 2, y + 41, 25, False, align='center'); x += colw[k]
    x = x0
    for k in range(1, n): x += colw[k - 1]; line(c, x, y0, x, y0 + rh * (len(rows) + 1), LINE, 2)
    rrect(c, x0, y0, sum(colw), rh * (len(rows) + 1), 12); stroke(c, (0.6, 0.66, 0.78), 2)
    save(i, s, alt)

def card(i, title, rows, alt, w=1200):
    s0, c0 = canvas(10, 10); body = [(k, wrap(c0, v, w - 470, 25)) for k, v in rows]
    h = 130 + sum(max(1, len(l)) * 36 + 30 for _, l in body) + 30
    s, c = canvas(w, h); rrect(c, 30, 30, w - 60, h - 60, 22); fill(c, SOFT); rrect(c, 30, 30, w - 60, h - 60, 22); stroke(c, (0.6, 0.66, 0.78), 2)
    text(c, title, 70, 92, 30, True, ACC); y = 140
    for k, l in body:
        text(c, k, 70, y + 8, 24, True)
        for j, ln in enumerate(l): text(c, ln, 420, y + 8 + j * 36, 25)
        y += max(1, len(l)) * 36 + 30
    save(i, s, alt)

# ---------------- tablolar ----------------
table(2, 'Bir haftalık uygulama: öğrenci ortalamaları', ['', 'Uygulama öncesi', 'Uygulama sonrası'], [['Uyku süresi', '6 sa 45 dk', '7 sa 30 dk'], ['Enerji düzeyi (1–10)', '6,5', '8,5']], 'Tablo: uyku süresi öncesi 6 saat 45 dakika, sonrası 7 saat 30 dakika; enerji düzeyi öncesi 6,5, sonrası 8,5.', [420, 370, 370])
table(4, 'Kur’an-ı Kerim’in temel nicel özellikleri', ['Özellik', 'Sayı'], [['Sure sayısı', '114'], ['Ayet sayısı', '6.236'], ['Cüz sayısı', '30']], 'Tablo: sure sayısı 114, ayet sayısı 6.236, cüz sayısı 30.')
table(19, 'Lastik hava basıncı deneyi', ['Hava basıncı (psi)', 'Aşınma hızı (mm/ay)', 'Yakıt tüketimi (L/100 km)'], [['28', '0,45', '7,8'], ['30', '0,38', '7,2'], ['32', '0,32', '6,5'], ['34', '0,28', '6,0']], 'Tablo: 28, 30, 32, 34 psi için aşınma hızı 0,45; 0,38; 0,32; 0,28 mm/ay ve yakıt tüketimi 7,8; 7,2; 6,5; 6,0 L/100 km.')
table(20, 'Bitki hücresi (B) ve hayvan hücresi (H)', ['Yapı', 'Bitki hücresi (B)', 'Hayvan hücresi (H)'], [['Kloroplast', '2', '0'], ['Mitokondri', '12', '18'], ['Hücre duvarı', 'var', 'yok'], ['Koful', 'büyük', 'küçük']], 'Tablo: kloroplast B 2, H 0; mitokondri B 12, H 18; hücre duvarı B var, H yok; koful B büyük, H küçük.')
table(31, 'Isı iletim ölçümü', ['Malzeme', 'Ölçülen değer (W/mK)'], [['Alüminyum', '250,0'], ['Çelik', '50,0'], ['Keramik', '5,0'], ['Bakır', '1.000,5']], 'Tablo: alüminyum 250,0; çelik 50,0; keramik 5,0; bakır 1.000,5 W/mK.')
table(34, 'Ampul parlaklığı gözlemleri', ['Pil gerilimi', 'Ampul sayısı', 'Parlaklık (1–4)'], [['1,5 V', '1', '2'], ['3 V', '1', '4'], ['4,5 V', '1', '4'], ['3 V', '2', '2']], 'Tablo: 1,5 V bir ampul parlaklık 2; 3 V bir ampul 4; 4,5 V bir ampul 4; 3 V iki ampul 2.')
table(44, 'Bu hafta hobilere harcanan süre (sınır: 10 saat)', ['Aile üyesi', 'Harcanan süre (saat)'], [['Anne', '9'], ['Mehmet', '9'], ['Ayşe', '6'], ['Ali', '9']], 'Tablo: Anne 9 saat, Mehmet 9 saat, Ayşe 6 saat, Ali 9 saat; haftalık sınır 10 saat.')
table(69, 'Örüntü tablosu', ['Adım', '1', '2', '3', '…', '9'], [['Değer', '8', '11', '14', '…', '?']], 'Tablo: 1. adım 8, 2. adım 11, 3. adım 14, 9. adım soru işareti.')
table(71, 'Algoritma tablosu: her girdiyi 2 ile çarp', ['Girdi', '10', '20', '30'], [['Çıktı', '?', '?', '?']], 'Tablo: girdiler 10, 20, 30; kural 2 ile çarp; çıktılar soru işareti.')
table(73, 'Algoritma tablosu: her sayıya 4 ekle', ['Başlangıç', '5', '6', '7'], [['Çıktı', '?', '?', '?']], 'Tablo: başlangıç 5, 6, 7; kural 4 ekle; çıktılar soru işareti.')
table(79, 'Algoritma tablosu: 3 ile çarp, sonra 2 çıkar', ['Girdi', '6', '8', '10'], [['Çıktı', '?', '?', '?']], 'Tablo: girdiler 6, 8, 10; kural 3 ile çarp sonra 2 çıkar; çıktılar soru işareti.')
table(80, 'Algoritma tablosu', ['Girdi', 'Çıktı'], [['10', '23'], ['12', '27']], 'Tablo: girdi 10 çıktı 23, girdi 12 çıktı 27.')
table(85, 'Ölçüm tablosu', ['Açı', 'Ölçü'], [['1. açı', '80°'], ['2. açı', '100°']], 'Tablo: 1. açı 80 derece, 2. açı 100 derece.')
table(87, 'Kesişen iki doğrunun açıları', ['Açı', '1', '2', '3', '4'], [['Ölçü', '40°', '140°', '40°', '140°']], 'Tablo: dört açı 40, 140, 40 ve 140 derece.')

# ---------------- kartlar (Sosyal) ----------------
for i in (135, 136, 137, 138): card(i, 'Okul meclisi', [('Karar öncesi', 'farklı adaylar önerilerini açıkladı'), ('Katılım veya oy', 'sonuç herkesin görebileceği şekilde duyuruldu'), ('Karar sonrası', 'temsilcilerin sonraki dönemde yeniden seçilmesi gerekiyor')], 'Okul meclisi kartı: karar öncesi adaylar önerilerini açıkladı; sonuç herkese duyuruldu; temsilciler sonraki dönemde yeniden seçilecek.')
for i in (139, 140, 141, 142): card(i, 'Grafik malzemeleri', [('Kaynak', 'karton'), ('Kullanım kararı', 'sağlam kartonları farklı projelerde yeniden kullanmak'), ('Beklenen sonuç', 'malzeme israfını azaltmak'), ('Korunacak koşul', 'sağlamlık ve güvenli kullanımı kontrol etmek')], 'Grafik malzemeleri kartı: kaynak karton; sağlam kartonlar yeniden kullanılacak; israf azalacak; sağlamlık ve güvenlik kontrol edilecek.')
for i in (143, 144, 145): card(i, 'Kaynaklı sunum', [('Dijital durum', 'Kaynaklı sunum'), ('Gözlenen güçlük', 'kaynağı belirsiz görselin sunuma eklenmesi'), ('Bilinçli yaklaşım', 'kullanım koşulu ve kaynağı belli bir görsel seçmek'), ('Paylaşılacak ürün', 'sunumda kaynak gösterme kartı')], 'Kaynaklı sunum kartı: kaynağı belirsiz görsel sorunu; kaynağı belli görsel seçmek; sunumda kaynak gösterme kartı.')

# ---------------- kroki ----------------
def kroki(i):
    s, c = canvas(1000, 760); cx, cy = 500, 390
    c.rectangle(40, 40, 920, 690); fill(c, (0.96, 0.98, 0.93)); c.rectangle(40, 40, 920, 690); stroke(c, LINE, 2)
    text(c, 'Örnek kroki: yeryüzü şekilleri', 70, 90, 28, True)
    for (dx, dy, name) in ((0, -1, 'Sırt'), (1, 0, 'Dere'), (0, 1, 'Ova'), (-1, 0, 'Yamaç')):
        x, y = cx + dx * 300, cy + dy * 230
        line(c, cx + dx * 60, cy + dy * 60, x - dx * 60, y - dy * 50, MUTE, 2)
        rrect(c, x - 80, y - 32, 160, 64, 14); fill(c, (1, 1, 1)); rrect(c, x - 80, y - 32, 160, 64, 14); stroke(c, ACC, 3)
        text(c, name, x, y + 9, 26, True, align='center')
    c.arc(cx, cy, 52, 0, 2 * math.pi); fill(c, ACC); text(c, 'İl', cx, cy - 4, 20, True, (1, 1, 1), 'center'); text(c, 'merkezi', cx, cy + 20, 16, True, (1, 1, 1), 'center')
    ox, oy = 870, 150
    for a, l in ((0, 'K'), (90, 'D'), (180, 'G'), (270, 'B')):
        r = math.radians(a); arrow(c, ox, oy, ox + 48 * math.sin(r), oy - 48 * math.cos(r), INK, 2, 10)
        text(c, l, ox + 72 * math.sin(r), oy - 72 * math.cos(r) + 8, 20, True, align='center')
    save(i, s, 'Kroki: il merkezinin kuzeyinde Sırt, doğusunda Dere, güneyinde Ova, batısında Yamaç; yön oku K-D-G-B.')
for i in (127, 128, 129, 130): kroki(i)

# ---------------- Mezopotamya / Anadolu kartları ----------------
def miras(i):
    s, c = canvas(1200, 560)
    for k, (ttl, cap) in enumerate((('Mezopotamya kartı', 'Uruk’ta yazı izli tablet'), ('Anadolu kartı', 'Hattuşa’da Aslanlı Kapı'))):
        x = 40 + k * 580; rrect(c, x, 40, 540, 480, 20); fill(c, SOFT); rrect(c, x, 40, 540, 480, 20); stroke(c, (0.6, 0.66, 0.78), 2)
        text(c, ttl, x + 270, 90, 28, True, ACC, 'center'); text(c, cap, x + 270, 490, 24, False, INK, 'center')
        if k == 0:
            rrect(c, x + 150, 130, 240, 320, 26); fill(c, (0.80, 0.66, 0.48)); rrect(c, x + 150, 130, 240, 320, 26); stroke(c, (0.55, 0.42, 0.28), 3)
            for r in range(8):
                y = 170 + r * 36; line(c, x + 175, y + 14, x + 365, y + 14, (0.62, 0.48, 0.33), 1.5)
                for j in range(6):
                    wx = x + 185 + j * 30 + (r % 2) * 8; c.move_to(wx, y); c.line_to(wx + 12, y + 5); c.line_to(wx, y + 10); c.close_path(); fill(c, (0.45, 0.33, 0.2))
        else:
            stone = (0.72, 0.70, 0.64); dark = (0.45, 0.43, 0.38)
            c.rectangle(x + 90, 160, 120, 290); fill(c, stone); c.rectangle(x + 330, 160, 120, 290); fill(c, stone)
            c.move_to(x + 210, 450); c.line_to(x + 210, 260); c.curve_to(x + 230, 190, x + 310, 190, x + 330, 260); c.line_to(x + 330, 450); c.close_path(); fill(c, (0.98, 0.95, 0.88))
            for bx, d in ((x + 210, -1), (x + 330, 1)):
                c.save(); c.translate(bx, 300); c.scale(-d, 1)
                c.move_to(0, -40); c.curve_to(-60, -60, -85, -10, -80, 30); c.line_to(-60, 60); c.line_to(0, 70); c.close_path(); fill(c, (0.55, 0.52, 0.46))
                c.arc(-50, -10, 6, 0, 2 * math.pi); fill(c, dark)
                for m in range(4): c.arc(-30 + m * 3, -40 + m * 20, 18, math.pi * 0.9, math.pi * 1.6); stroke(c, dark, 2)
                c.restore()
            for yy in range(190, 450, 52): line(c, x + 90, yy, x + 210, yy, dark, 1.5); line(c, x + 330, yy, x + 450, yy, dark, 1.5)
    save(i, s, 'İki kart: Mezopotamya kartında Uruk’ta yazı izli kil tablet çizimi; Anadolu kartında Hattuşa’da Aslanlı Kapı çizimi (temsilî çizim).')
for i in (131, 132, 133, 134): miras(i)

# ---------------- Fen ----------------
def f9():
    s, c = canvas(1000, 700); cx, cy, R0 = 500, 370, 220
    text(c, 'Model: işaretli top, merkezdeki modelin çevresinde', 40, 60, 26, True)
    c.arc(cx, cy, R0, 0, 2 * math.pi); c.set_dash([10, 10]); stroke(c, MUTE, 2); c.set_dash([])
    c.arc(cx, cy, 60, 0, 2 * math.pi); fill(c, (0.3, 0.55, 0.9)); text(c, 'Dünya', cx, cy + 8, 22, True, (1, 1, 1), 'center'); text(c, 'modeli', cx, cy + 32, 16, True, (1, 1, 1), 'center')
    for k, a in enumerate((270, 0, 90, 180)):
        r = math.radians(a); x, y = cx + R0 * math.cos(r), cy + R0 * math.sin(r)
        c.arc(x, y, 34, 0, 2 * math.pi); fill(c, (0.85, 0.86, 0.9)); c.arc(x, y, 34, 0, 2 * math.pi); stroke(c, INK, 2)
        mx, my = x - 26 * math.cos(r), y - 26 * math.sin(r); c.arc(mx, my, 8, 0, 2 * math.pi); fill(c, ACC2)
        text(c, f'{k + 1}', x + 50 * math.cos(r), y + 50 * math.sin(r) + 9, 24, True, MUTE, 'center')
    arrow(c, cx + 120, cy - 250, cx + 200, cy - 200, ACC, 3)
    text(c, 'turuncu nokta: işaret', 40, 670, 22, False, MUTE)
    save(9, s, 'Model: merkezde Dünya modeli; işaretli top dört konumda, işaret her konumda merkeze bakıyor; dolanma yönü oku.')
f9()

def moon(c, x, y, r, lit):  # lit: 'none','right','left','full','same'
    c.arc(x, y, r, 0, 2 * math.pi); fill(c, (0.18, 0.2, 0.26))
    if lit == 'full': c.arc(x, y, r, 0, 2 * math.pi); fill(c, (0.96, 0.94, 0.84))
    elif lit in ('right', 'left'):
        a0, a1 = (-math.pi / 2, math.pi / 2) if lit == 'right' else (math.pi / 2, 3 * math.pi / 2)
        c.move_to(x, y - r); c.arc(x, y, r, a0, a1); c.close_path(); fill(c, (0.96, 0.94, 0.84))
    c.arc(x, y, r, 0, 2 * math.pi); stroke(c, (0.5, 0.52, 0.6), 2)
def f10():
    s, c = canvas(1000, 460)
    for k in range(2):
        x = 260 + k * 480; c.rectangle(x - 200, 40, 400, 340); fill(c, (0.08, 0.09, 0.14))
        c.arc(x, 210, 120, 0, 2 * math.pi); fill(c, (0.9, 0.89, 0.82))
        for (dx, dy, rr) in ((-40, -30, 26), (30, 20, 34), (-10, 60, 18), (50, -50, 14)): c.arc(x + dx, 210 + dy, rr, 0, 2 * math.pi); fill(c, (0.72, 0.71, 0.66))
        text(c, f'{k + 1}. görsel', x, 425, 26, True, INK, 'center')
    save(10, s, 'İki fotoğraf çizimi: iki görselde de Ay’ın aynı yüzü, aynı lekelerle görünüyor; tarih bilgisi yok.')
f10()
def f11():
    s, c = canvas(1200, 420); text(c, 'Öğrencilerin modeli', 40, 60, 28, True)
    for k, (nm, pc, lt) in enumerate((('Yeni Ay', '%0', 'none'), ('İlk Dördüncü', '%50', 'right'), ('Dolunay', '%100', 'full'), ('Son Dördüncü', '%50', 'left'))):
        x = 160 + k * 290; moon(c, x, 210, 100, lt); text(c, nm, x, 355, 25, True, INK, 'center'); text(c, pc, x, 392, 24, False, MUTE, 'center')
    save(11, s, 'Model: Yeni Ay yüzde 0, İlk Dördüncü yüzde 50 sağ yarı aydınlık, Dolunay yüzde 100, Son Dördüncü yüzde 50 sol yarı aydınlık.')
f11()
def f13():
    s, c = canvas(900, 520); c.rectangle(60, 40, 520, 440); fill(c, (0.08, 0.09, 0.14)); moon(c, 320, 260, 150, 'left')
    rrect(c, 610, 150, 250, 110, 14); fill(c, (1, 0.95, 0.7)); text(c, 'Etiket:', 630, 192, 22, True); text(c, '“Son dördün”', 630, 232, 24)
    text(c, 'Tarih: ?', 630, 320, 24, False, MUTE); text(c, 'Çekim yönü: ?', 630, 360, 24, False, MUTE)
    save(13, s, 'Fotoğraf çizimi: Ay’ın sol yarısı aydınlık; etiket son dördün; tarih ve çekim yönü bilinmiyor.')
f13()
def f15():
    s, c = canvas(1000, 640); x = 470
    rrect(c, x - 60, 60, 120, 520, 20); fill(c, (0.93, 0.94, 0.97)); rrect(c, x - 60, 60, 120, 520, 20); stroke(c, INK, 3)
    for n in range(0, 11):
        y = 110 + n * 42; line(c, x - 60, y, x - 30, y, INK, 2); text(c, f'{n}', x - 80, y + 8, 20, False, INK, 'right')
    text(c, 'N', x - 80, 92, 20, True, INK, 'right')
    yp = 110 + 6 * 42; c.rectangle(x - 55, yp - 4, 110, 8); fill(c, (0.85, 0.15, 0.15))
    for (ey, lab, yv) in ((150, 'Öğrenci 1: 5 N', 110 + 5 * 42), (560, 'Öğrenci 2: 7 N', 110 + 7 * 42)):
        ex = 820; c.save(); c.translate(ex, ey); c.scale(1, 0.55); c.arc(0, 0, 34, 0, 2 * math.pi); c.restore(); stroke(c, INK, 3); c.arc(ex - 10, ey, 9, 0, 2 * math.pi); fill(c, INK)
        c.set_dash([10, 8]); line(c, ex - 40, ey, x - 60, yv, ACC2, 3); c.set_dash([])
        text(c, lab, ex, ey + (60 if ey > 300 else -50), 24, True, INK, 'center')
    text(c, 'gösterge', x + 75, yp + 8, 20, False, (0.85, 0.15, 0.15))
    save(15, s, 'Dinamometre ölçeği 0–10 N; gösterge 6 N çizgisinde; yukarıdan bakan öğrenci 5 N, aşağıdan bakan öğrenci 7 N okuyor.')
f15()
def heart(c, x, y, k):
    c.save(); c.translate(x, y); c.scale(k, k); c.move_to(0, 60); c.curve_to(-120, -20, -60, -110, 0, -50); c.curve_to(60, -110, 120, -20, 0, 60); c.restore()
def f22():
    s, c = canvas(900, 560); text(c, 'Kas görseli', 40, 60, 28, True)
    heart(c, 380, 300, 2.3); fill(c, (0.86, 0.3, 0.33)); heart(c, 380, 290, 1.5); fill(c, (0.98, 0.86, 0.86))
    heart(c, 380, 300, 2.3); stroke(c, (0.5, 0.1, 0.12), 3)
    arrow(c, 700, 230, 560, 260, INK, 3); rrect(c, 700, 190, 150, 70, 12); fill(c, (1, 0.95, 0.7)); text(c, '? kası', 775, 235, 26, True, INK, 'center')
    text(c, 'işaretli bölge: kalbin duvarı', 40, 530, 22, False, MUTE)
    save(22, s, 'Kalp çizimi; kalbin duvarındaki kaslar ok ile işaretli, etiket boş.')
f22()
def f24():
    s, c = canvas(1200, 460)
    for k, nm in enumerate(('Üst kol', 'Bağırsak duvarı', 'Kalp duvarı')):
        x = 40 + k * 390; rrect(c, x, 40, 360, 360, 18); fill(c, SOFT); text(c, f'{k + 1}. {nm}', x + 180, 435, 25, True, INK, 'center')
        cx, cy = x + 180, 220
        if k == 0:
            c.save(); c.translate(cx, cy); c.scale(1.6, 0.8); c.arc(0, 0, 80, 0, 2 * math.pi); c.restore(); fill(c, (0.85, 0.36, 0.36))
            for j in range(-6, 7): line(c, cx + j * 18, cy - 50, cx + j * 18, cy + 50, (0.6, 0.15, 0.15), 3)
        elif k == 1:
            for j in range(5):
                c.save(); c.translate(cx - 110 + j * 55, cy + (j % 2) * 30 - 15); c.scale(1, 0.35); c.arc(0, 0, 60, 0, 2 * math.pi); c.restore(); fill(c, (0.93, 0.6, 0.55))
            for j in range(5): line(c, cx - 140, cy - 40 + j * 20, cx + 140, cy - 40 + j * 20 + 8, (0.7, 0.35, 0.3), 1.5)
        else:
            heart(c, cx, cy + 10, 1.5); fill(c, (0.86, 0.3, 0.33))
    save(24, s, 'Üç görsel: 1 üst kol kası, 2 bağırsak duvarı, 3 kalp duvarı.')
f24()
def f25():
    s, c = canvas(1100, 520); text(c, 'Kol iskeleti görseli', 40, 60, 28, True)
    def bone(x1, y1, x2, y2, w):
        line(c, x1, y1, x2, y2, (0.82, 0.76, 0.62), w); c.arc(x1, y1, w * 0.7, 0, 2 * math.pi); fill(c, (0.82, 0.76, 0.62)); c.arc(x2, y2, w * 0.7, 0, 2 * math.pi); fill(c, (0.82, 0.76, 0.62))
    c.rectangle(0, 0, 1100, 520); c.set_source_rgba(0, 0, 0, 0); c.fill()
    bone(120, 300, 560, 300, 36); bone(600, 290, 980, 230, 22); bone(600, 318, 980, 300, 18)
    for (x1, y1, x2, y2, w) in ((120, 300, 560, 300, 36), (600, 290, 980, 230, 22), (600, 318, 980, 300, 18)):
        pass
    text(c, 'omuz', 120, 380, 22, False, MUTE, 'center'); text(c, 'dirsek', 580, 380, 22, True, ACC, 'center'); text(c, 'el bileği', 980, 360, 22, False, MUTE, 'center')
    arrow(c, 340, 170, 340, 270, INK, 3); rrect(c, 270, 110, 140, 56, 12); fill(c, (1, 0.95, 0.7)); text(c, 'eklem', 340, 147, 24, True, INK, 'center')
    save(25, s, 'Kol iskeleti çizimi: üst kol kemiği ve ön kol kemikleri dirsekte birleşiyor; eklem etiketi yanlışlıkla üst kol kemiğinin ortasına konmuş.')
f25()
def f26():
    s, c = canvas(1200, 460); y = 230
    rrect(c, 60, y - 40, 120, 80, 14); fill(c, (0.3, 0.32, 0.4)); text(c, 'fener', 120, y + 80, 22, True, INK, 'center')
    c.rectangle(440, y - 140, 14, 280); fill(c, (0.4, 0.36, 0.3)); c.rectangle(440, y - 8, 14, 16); fill(c, BG); text(c, 'yarıklı karton', 447, y + 175, 22, True, INK, 'center')
    c.rectangle(1080, y - 170, 18, 340); fill(c, (0.9, 0.9, 0.93)); c.rectangle(1080, y - 170, 18, 340); stroke(c, INK, 2); text(c, 'perde', 1089, y + 205, 22, True, INK, 'center')
    c.move_to(180, y - 20); c.line_to(440, y - 8); c.line_to(440, y + 8); c.line_to(180, y + 20); c.close_path(); c.set_source_rgba(1, 0.85, 0.2, 0.55); c.fill()
    c.move_to(454, y - 8); c.line_to(1080, y - 16); c.line_to(1080, y + 16); c.line_to(454, y + 8); c.close_path(); c.set_source_rgba(1, 0.85, 0.2, 0.55); c.fill()
    c.rectangle(1076, y - 16, 4, 32); fill(c, ACC2)
    for (x1, x2, lab, yy) in ((180, 440, '0,5 m', 60), (180, 1080, '2 m', 30)):
        line(c, x1, yy, x2, yy, MUTE, 2); line(c, x1, yy - 10, x1, yy + 10, MUTE, 2); line(c, x2, yy - 10, x2, yy + 10, MUTE, 2); text(c, lab, (x1 + x2) / 2, yy - 8, 22, True, MUTE, 'center')
    text(c, 'iz: 2 cm', 1000, y - 40, 20, True, ACC2, 'right'); text(c, 'yarık: 1 cm', 470, y - 30, 20, True, INK)
    save(26, s, 'Deney düzeneği: fener, 0,5 m uzakta 1 cm yarıklı karton, 2 m uzakta perde; perdede 2 cm düz ışık izi.')
f26()
def f33():
    s, c = canvas(1100, 560); text(c, 'Devre şeması', 40, 60, 28, True)
    x0, y0, x1, y1 = 180, 140, 920, 460
    line(c, x0, y0, 420, y0); line(c, 520, y0, x1, y0); line(c, x1, y0, x1, 250); line(c, x1, 350, x1, y1); line(c, x1, y1, 640, y1); line(c, 560, y1, x0, y1); line(c, x0, y1, x0, 340); line(c, x0, 260, x0, y0)
    c.rectangle(420, y0 - 18, 100, 36); stroke(c, INK, 3); text(c, 'direnç', 470, y0 - 32, 22, False, MUTE, 'center')
    c.arc(x1, 300, 50, 0, 2 * math.pi); stroke(c, INK, 3); line(c, x1 - 35, 265, x1 + 35, 335); line(c, x1 + 35, 265, x1 - 35, 335); text(c, 'ampul', x1 + 70, 308, 22, False, MUTE)
    line(c, 560, y1 - 40, 560, y1 + 40, INK, 3); line(c, 640, y1 - 22, 640, y1 + 22, INK, 6); line(c, 560, y1, 640, y1, BG, 0.1); text(c, 'pil', 600, y1 + 75, 22, False, MUTE, 'center')
    c.rectangle(560, y1 - 3, 80, 6); fill(c, BG)
    c.arc(x0, 260, 8, 0, 2 * math.pi); fill(c, INK); c.arc(x0, 340, 8, 0, 2 * math.pi); fill(c, INK); line(c, x0, 260, x0, 340, INK, 3); text(c, 'anahtar', x0 - 30, 308, 22, False, MUTE, 'right')
    save(33, s, 'Devre şeması: direnç, ampul ve pil standart sembollerle; anahtar iki uç arasında düz çizgi olarak çizilmiş.')
f33()

# ---------------- Matematik ----------------
def dots_rows(i):
    s, c = canvas(1100, 420); text(c, 'Örüntü tablosu', 40, 56, 28, True)
    for r, n in enumerate((10, 13, 16, None)):
        y = 110 + r * 76; text(c, f'{r + 1}. satır', 40, y + 10, 24, True)
        if n is None: text(c, '?', 200, y + 12, 32, True, ACC2); continue
        for k in range(n): c.arc(200 + k * 46, y, 15, 0, 2 * math.pi); fill(c, ACC if k < 10 else ACC2)
    save(i, s, 'Tablo çizimi: 1. satırda 10, 2. satırda 13, 3. satırda 16 nesne; 4. satır soru işareti.')
dots_rows(65)
def dot_steps(i):
    s, c = canvas(1100, 360); text(c, 'Şekil örüntüsü', 40, 56, 28, True)
    for k, n in enumerate((3, 5, 7)):
        x = 80 + k * 340
        for j in range(n): c.arc(x + 20 + (j % 4) * 50, 150 + (j // 4) * 50, 16, 0, 2 * math.pi); fill(c, ACC)
        text(c, f'{k + 1}. adım', x + 90, 320, 24, True, INK, 'center')
    save(i, s, 'Şekil örüntüsü: 1. adımda 3, 2. adımda 5, 3. adımda 7 nokta.')
dot_steps(66)
def sticks(i):
    s, c = canvas(1200, 380); text(c, 'Çubuklarla kare örüntüsü', 40, 56, 28, True); u = 90; x = 70
    for k, n in enumerate((1, 2, 3)):
        y = 130
        for j in range(n + 1): line(c, x + j * u, y, x + j * u, y + u, ACC2, 8)
        for j in range(n): line(c, x + j * u, y, x + (j + 1) * u, y, ACC2, 8); line(c, x + j * u, y + u, x + (j + 1) * u, y + u, ACC2, 8)
        text(c, f'{n} kare · {3 * n + 1} çubuk', x + n * u / 2, 300, 22, True, INK, 'center'); x += n * u + 170
    save(i, s, 'Çubuk örüntüsü: 1 kare 4 çubuk, 2 kare 7 çubuk, 3 kare 10 çubuk.')
sticks(68)
def sq_steps(i):
    s, c = canvas(1200, 380); text(c, 'Kare örüntüsü', 40, 56, 28, True); u = 52; x = 60
    for k, n in enumerate((3, 5, 7)):
        for j in range(n): c.rectangle(x + j * u, 150, u - 4, u - 4); fill(c, ACC if j == n // 2 else (0.6, 0.72, 0.95))
        text(c, f'{k + 1}. adım', x + n * u / 2, 260, 22, True, INK, 'center'); x += n * u + 90
    save(i, s, 'Kare örüntüsü: 1. adım 3 kare, 2. adım 5 kare, 3. adım 7 kare; her adımda iki uca birer kare eklenir.')
sq_steps(70)
def flow(i, start, steps, alt):
    s, c = canvas(1200, 260); x = 50; y = 130
    def box(lbl, w, round_=False, col=SOFT):
        nonlocal x
        rrect(c, x, y - 40, w, 80, 40 if round_ else 12); fill(c, col); rrect(c, x, y - 40, w, 80, 40 if round_ else 12); stroke(c, INK, 2)
        text(c, lbl, x + w / 2, y + 9, 26, True, INK, 'center'); x += w
    box(start, 120, True)
    for st in steps:
        arrow(c, x + 6, y, x + 56, y, INK, 3); x += 60; box(st, 190)
        arrow(c, x + 6, y, x + 56, y, INK, 3); x += 60; box('?', 100, True, (1, 0.95, 0.7))
    save(i, s, alt)
flow(72, '24', ['6 çıkar', '3’e böl'], 'Akış: 24, 6 çıkar, ara sonuç soru işareti, 3’e böl, sonuç soru işareti.')
flow(74, '72', ['9’a böl', '5 ile çarp'], 'Akış: 72, 9’a böl, ara sonuç soru işareti, 5 ile çarp, sonuç soru işareti.')
def angles86():
    s, c = canvas(1100, 420)
    for k, deg in enumerate((80, 100)):
        ox, oy = 150 + k * 520, 330; line(c, ox, oy, ox + 300, oy, INK, 4); r = math.radians(deg)
        line(c, ox, oy, ox + 260 * math.cos(r), oy - 260 * math.sin(r), INK, 4)
        c.arc_negative(ox, oy, 60, 0, -r); stroke(c, ACC2, 3); text(c, f'{deg}°', ox + 95 * math.cos(r / 2), oy - 95 * math.sin(r / 2) + 8, 26, True, ACC2, 'center')
    save(86, s, 'İki ayrı açı çizimi: 80 derecelik açı ve ondan ayrı çizilmiş 100 derecelik açı; ortak köşe ya da kol yok.')
angles86()
def transversal():
    s, c = canvas(1000, 520); line(c, 60, 140, 940, 190, INK, 3); line(c, 60, 400, 940, 330, INK, 3); line(c, 380, 40, 560, 500, ACC, 4)
    text(c, 'd₁', 950, 196, 24, True); text(c, 'd₂', 950, 336, 24, True); text(c, 'k', 575, 500, 24, True, ACC)
    for (px, py, lb) in ((424, 157, 'A'), (522, 375, 'B')): c.arc(px, py, 8, 0, 2 * math.pi); fill(c, ACC2); text(c, lb, px + 16, py - 12, 24, True, ACC2)
    save(88, s, 'Çizim: k doğrusu d₁ doğrusunu A noktasında, d₂ doğrusunu B noktasında kesiyor.')
transversal()
def rects100():
    s, c = canvas(1200, 420); text(c, 'Aynı çevreli üç dikdörtgen', 40, 56, 28, True); u = 34; x = 60
    for (a, b) in ((1, 9), (2, 8), (3, 7)):
        for p in range(a):
            for q in range(b): c.rectangle(x + q * u, 120 + p * u, u, u); stroke(c, LINE, 1)
        c.rectangle(x, 120, b * u, a * u); stroke(c, ACC, 3); text(c, f'{a} × {b}', x + b * u / 2, 120 + 3 * u + 60, 26, True, INK, 'center'); x += b * u + 60
    save(100, s, 'Kareli zeminde üç dikdörtgen: 1×9, 2×8 ve 3×7; hepsinin çevresi aynı.')
rects100()

json.dump(manifest, open('out/gorsel-paketi.json', 'w'), ensure_ascii=False, indent=1)
print(len(manifest), 'görsel')
