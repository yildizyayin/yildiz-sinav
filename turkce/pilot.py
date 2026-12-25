# Türkçe yeniden yazım — pilot: T.O.5.13 (öyküleyici metinde hikâye unsurları). Özgün metin, 10 soru, görseller.
import json, base64, os
exec(open('base.py').read())
os.makedirs('img', exist_ok=True)

METIN_BASLIK = 'Çınardaki Mavi Ev'
METIN = ("Ocak ayının soğuk bir cumartesi sabahıydı. Defne, mahallenin kuş gözlem kulübüne yeni katılmıştı. "
 "Kulübün sorumlusu Hakan Bey, parktaki ağaçlara asılacak kuş evlerini çocuklara dağıttı. Defne'nin görevi, "
 "parkın en yaşlı çınarının dalına mavi kuş evini yerleştirmekti.\n\n"
 "Defne merdivenin ikinci basamağına çıkınca ellerinin titrediğini fark etti. Yükseklikten korkuyordu ama bunu kimseye "
 "söylememişti. Kuş evini merdivenin dibine bırakıp aşağı indi. Arkadaşı Mert yanına geldi: \"İstersen birlikte yapalım,\" dedi. "
 "Mert merdiveni sıkıca tuttu. Defne her basamakta derin bir nefes aldı ve gözünü daldan ayırmadı.\n\n"
 "Mavi kuş ev sonunda dala bağlandı. Öğleden sonra parkı dolaşan çocuklar, kuş evinin önünde tüylerini kabartmış iki serçe gördü. "
 "Defne o akşam defterine şunu yazdı: \"Bugün yalnızca bir kuş evi asmadım; korkumla birlikte bir basamak daha çıktım.\"")

def ust(): return f'{METIN_BASLIK}\n\n{METIN}\n\n'

def harita(fn):
    s, c = canvas(1200, 560); text(c, 'Öykü haritası · Çınardaki Mavi Ev', 40, 56, 28, True)
    kutu = [('Kişiler', 'Defne, Mert, Hakan Bey'), ('Yer', 'Mahalledeki park'), ('Zaman', 'Ocak, bir cumartesi'), ('Sorun', 'Defne yükseklikten korkuyor'), ('Çözüm', '?'), ('Sonuç', 'Kuş evi asılıyor, serçeler geliyor')]
    for k, (b, v) in enumerate(kutu):
        x = 40 + (k % 3) * 380; y = 100 + (k // 3) * 220
        rrect(c, x, y, 350, 190, 18); fill(c, (1, 0.95, 0.7) if v == '?' else SOFT); rrect(c, x, y, 350, 190, 18); stroke(c, (0.6, 0.66, 0.78), 2)
        text(c, b, x + 24, y + 46, 26, True, ACC)
        for j, ln in enumerate(wrap(c, v, 300, 25)): text(c, ln, x + 24, y + 96 + j * 36, 25, v == '?', INK if v != '?' else ACC2)
    s.write_to_png(fn)

def kartlar(fn):
    s, c = canvas(1200, 470)
    olay = [('I', 'Parkta iki serçe kuş evinin önünde görülür.'), ('II', 'Hakan Bey kuş evlerini çocuklara dağıtır.'), ('III', 'Defne kuş evini bırakıp merdivenden iner.'), ('IV', 'Mert, Defne\'ye yardım etmeyi önerir.')]
    for k, (n, v) in enumerate(olay):
        x = 30 + k * 290; rrect(c, x, 40, 260, 390, 18); fill(c, SOFT); rrect(c, x, 40, 260, 390, 18); stroke(c, (0.6, 0.66, 0.78), 2)
        c.arc(x + 130, 110, 40, 0, 2 * math.pi); fill(c, ACC); text(c, n, x + 130, 122, 30, True, (1, 1, 1), 'center')
        for j, ln in enumerate(wrap(c, v, 220, 24)): text(c, ln, x + 130, 210 + j * 36, 24, False, INK, 'center')
    s.write_to_png(fn)

def tablo(fn):
    s, c = canvas(1200, 420); text(c, 'Bir öğrencinin unsur tablosu', 40, 56, 28, True)
    rows = [('1', 'Kişi', 'Hakan Bey'), ('2', 'Yer', 'Çınar ağacının bulunduğu park'), ('3', 'Zaman', 'Ocak ayında bir cumartesi'), ('4', 'Sorun', 'Serçelerin soğukta üşümesi')]
    colw = [120, 260, 740]; x0, y0, rh = 40, 90, 64
    c.rectangle(x0, y0, sum(colw), rh); fill(c, (0.86, 0.91, 1.0))
    for k, h in enumerate(['Satır', 'Unsur', 'Hikâyedeki karşılığı']): text(c, h, x0 + sum(colw[:k]) + colw[k] / 2, y0 + 41, 24, True, INK, 'center')
    for r, row in enumerate(rows):
        y = y0 + rh * (r + 1); c.rectangle(x0, y, sum(colw), rh); fill(c, SOFT if r % 2 else (1, 1, 1)); line(c, x0, y, x0 + sum(colw), y, LINE, 2)
        for k, v in enumerate(row): text(c, v, x0 + sum(colw[:k]) + colw[k] / 2, y + 41, 25, k == 0, INK, 'center')
    c.rectangle(x0, y0, sum(colw), rh * 5); stroke(c, (0.6, 0.66, 0.78), 2)
    s.write_to_png(fn)

def afis(fn):
    s, c = canvas(1000, 560); rrect(c, 40, 30, 920, 500, 26); fill(c, (0.99, 0.95, 0.86)); rrect(c, 40, 30, 920, 500, 26); stroke(c, ACC2, 4)
    text(c, 'Kitap Kulübü Afişi', 500, 92, 32, True, ACC2, 'center'); text(c, '“Çınardaki Mavi Ev”', 500, 140, 28, False, INK, 'center')
    for j, (b, v) in enumerate([('Yer:', 'Mahalledeki park'), ('Zaman:', 'Ocak ayında bir cumartesi'), ('Kişiler:', 'Defne, Mert, Hakan Bey'), ('Olay:', 'Defne kuş evini asamayınca eve döner.')]):
        text(c, b, 120, 220 + j * 72, 27, True); text(c, v, 290, 220 + j * 72, 27)
    s.write_to_png(fn)

harita('img/s05.png'); kartlar('img/s06.png'); tablo('img/s08.png'); afis('img/s10.png')

S = [
 dict(soru=ust()+'Hikâyedeki olaylar nerede geçmektedir?', s={'A': 'Okulun bahçesinde', 'B': 'Mahalledeki parkta', 'C': 'Kuş gözlem kulübünün binasında', 'D': "Defne'nin evinde"}, c='B',
      cz="Kuş evleri \"parktaki ağaçlara\" asılıyor ve çocuklar öğleden sonra \"parkı dolaşıyor\". Kulüp bir topluluktur; olayların geçtiği yer değildir. Defne'nin evi yalnız akşam defter yazarken anılır.", z=1),
 dict(soru=ust()+'Hikâyedeki olaylar hangi zaman diliminde geçmektedir?', s={'A': 'Bahar tatilinde bir sabah', 'B': 'Bir okul günü, teneffüste', 'C': 'Ocak ayında bir akşam', 'D': 'Ocak ayında bir cumartesi, sabahtan öğleden sonraya'}, c='D',
      cz='Metin "Ocak ayının soğuk bir cumartesi sabahıydı" diye başlar; serçeler "öğleden sonra" görülür. Akşam yalnız defterin yazıldığı andır.', z=1),
 dict(soru=ust()+'Hikâyenin başkişisi kimdir ve sorunu çözmesine kim yardım eder?', s={'A': 'Başkişi Defne, yardım eden Mert', 'B': 'Başkişi Mert, yardım eden Defne', 'C': 'Başkişi Defne, yardım eden Hakan Bey', 'D': 'Başkişi Hakan Bey, yardım eden Mert'}, c='A',
      cz='Olaylar Defne\'nin korkusu etrafında gelişir; bu yüzden başkişi Defne\'dir. Merdiveni tutarak yardım eden Mert\'tir. Hakan Bey görevi verir ama sorunun çözümünde rol almaz.', z=2),
 dict(soru=ust()+'Hikâyede Defne\'nin karşılaştığı sorun hangisidir?', s={'A': 'Kuş evlerinin herkese yetmemesi', 'B': 'Yükseklikten korkması', 'C': 'Serçelerin kuş evine yaklaşmaması', 'D': 'Merdivenin kırık olması'}, c='B',
      cz='"Yükseklikten korkuyordu ama bunu kimseye söylememişti" cümlesi sorunu açıkça verir. Serçeler sonunda kuş evine gelir; merdivenle ilgili bir arıza anlatılmaz.', z=1),
 dict(soru=ust()+'Görseldeki öykü haritasında "Çözüm" kutusuna hangisi yazılmalıdır?', s={'A': 'Hakan Bey kuş evlerini dağıtır.', 'B': 'Defne kuş evini bırakıp aşağı iner.', 'C': 'Mert merdiveni tutar, Defne her basamakta nefes alarak çıkar.', 'D': 'İki serçe kuş evinin önünde görülür.'}, c='C',
      cz='Çözüm, sorunun nasıl aşıldığıdır. Defne\'nin korkusu Mert\'in desteği ve kendi nefes alma çabasıyla aşılır. Kuş evlerinin dağıtılması başlangıçtır; aşağı inmesi sorunun bir parçasıdır; serçelerin gelmesi ise sonuçtur.', z=2, img='img/s05.png', alt='Öykü haritası: kişiler Defne, Mert, Hakan Bey; yer mahalledeki park; zaman ocak, bir cumartesi; sorun Defne yükseklikten korkuyor; çözüm soru işareti; sonuç kuş evi asılıyor, serçeler geliyor.'),
 dict(soru=ust()+'Görseldeki olay kartları hikâyedeki oluş sırasına göre nasıl dizilmelidir?', s={'A': 'II – III – IV – I', 'B': 'II – IV – III – I', 'C': 'III – II – IV – I', 'D': 'II – III – I – IV'}, c='A',
      cz='Önce Hakan Bey kuş evlerini dağıtır (II). Defne korkup aşağı iner (III). Ardından Mert yardım önerir (IV). Kuş evi asıldıktan sonra öğleden sonra serçeler görülür (I).', z=2, img='img/s06.png', alt='Dört olay kartı: I serçeler görülür, II Hakan Bey kuş evlerini dağıtır, III Defne merdivenden iner, IV Mert yardım önerir.'),
 dict(soru=ust()+'Defne\'nin akşam defterine yazdığı cümle onun hakkında en çok neyi gösterir?', s={'A': 'Kuşlar hakkında yeni bilgiler öğrendiğini', 'B': 'Korkusunu aşmaya başladığını fark ettiğini', 'C': 'Kulüpten ayrılmaya karar verdiğini', 'D': 'Mert\'e haksızlık ettiğini düşündüğünü'}, c='B',
      cz='"Korkumla birlikte bir basamak daha çıktım" cümlesi, Defne\'nin yalnız bir görevi bitirmediğini, korkusunu aşma yolunda ilerlediğini fark ettiğini gösterir.', z=3),
 dict(soru=ust()+'Görseldeki tabloda bir öğrenci hikâyenin unsurlarını yazmıştır. Hangi satırdaki eşleştirme hikâyeyle uyuşmaz?', s={'A': '1. satır', 'B': '2. satır', 'C': '3. satır', 'D': '4. satır'}, c='D',
      cz='Hakan Bey hikâyedeki kişilerdendir; park ve ocak cumartesisi doğru yer ve zamandır. Hikâyenin sorunu serçelerin üşümesi değil, Defne\'nin yükseklikten korkmasıdır.', z=2, img='img/s08.png', alt='Tablo: 1 kişi Hakan Bey; 2 yer çınar ağacının bulunduğu park; 3 zaman ocak ayında bir cumartesi; 4 sorun serçelerin soğukta üşümesi.'),
 dict(soru=ust()+'Bu hikâyede Mert hiç olmasaydı hangi unsur en çok değişirdi?', s={'A': 'Olayların geçtiği yer', 'B': 'Olayların geçtiği zaman', 'C': 'Sorunun çözülüş biçimi', 'D': 'Defne\'nin kulüpteki görevi'}, c='C',
      cz='Yer, zaman ve Defne\'nin görevi Mert\'ten bağımsızdır. Sorun ise Mert\'in merdiveni tutmasıyla çözülür; Mert olmasaydı Defne korkusunu başka bir yolla aşmak zorunda kalırdı.', z=3),
 dict(soru=ust()+'Kitap kulübü bu hikâye için görseldeki afişi hazırlamıştır. Afişteki bilgilerden hangisi hikâyeyle çelişir?', s={'A': 'Yer', 'B': 'Zaman', 'C': 'Kişiler', 'D': 'Olay'}, c='D',
      cz='Yer, zaman ve kişiler doğrudur. Defne kuş evini bırakıp aşağı inse de eve dönmez; Mert\'in desteğiyle yeniden çıkar ve kuş evini asar. Bu yüzden olay bilgisi yanlıştır.', z=2, img='img/s10.png', alt='Afiş: yer mahalledeki park, zaman ocak ayında bir cumartesi, kişiler Defne, Mert, Hakan Bey, olay Defne kuş evini asamayınca eve döner.'),
]
json.dump(S, open('pilot.json', 'w'), ensure_ascii=False, indent=1)

# önizleme sayfası
def b64(p): return 'data:image/png;base64,' + base64.b64encode(open(p, 'rb').read()).decode()
h = ['<!doctype html><meta charset="utf-8"><title>Türkçe pilot · T.O.5.13</title><style>body{font-family:Inter,system-ui,sans-serif;max-width:860px;margin:24px auto;padding:0 16px;color:#1f2433;line-height:1.5}.m{background:#f3f6ff;border-radius:14px;padding:16px 20px;white-space:pre-wrap}.q{border:1px solid #dde3ef;border-radius:14px;padding:16px 20px;margin:18px 0}.q img{max-width:100%;border:1px solid #e5e7eb;border-radius:10px;margin:8px 0}.o li{margin:2px 0}.k{color:#0b7a3e;font-weight:700}.c{background:#f7f7f2;border-radius:10px;padding:10px 14px;font-size:15px}small{color:#667}</style>',
     '<h1>Türkçe yeniden yazım · pilot</h1><p><b>T.O.5.13</b> · Öyküleyici metinde hikâye unsurlarını belirlemeye yönelik çözümleme yapabilme</p>',
     f'<h2>Metin: {METIN_BASLIK}</h2><div class="m">{METIN}</div><p><small>Her soruda metin tekrar verilir; aşağıda yalnız soru kökü gösterildi.</small></p>']
for i, q in enumerate(S, 1):
    kok = q['soru'].split('\n\n')[-1]
    h.append(f'<div class="q"><b>{i}.</b> {kok}' + (f'<br><img src="{b64(q["img"])}" alt="{q["alt"]}">' if q.get('img') else '') + '<ol class="o" type="A">' + ''.join(f'<li class="{"k" if k == q["c"] else ""}">{v}</li>' for k, v in q['s'].items()) + f'</ol><div class="c"><b>Çözüm:</b> {q["cz"]}</div><small>Zorluk {q["z"]}/5</small></div>')
open('Turkce_Pilot_TO513.html', 'w').write(''.join(h))
from collections import Counter; print(Counter(q['c'] for q in S))
