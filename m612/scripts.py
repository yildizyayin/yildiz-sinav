# 6. sınıf matematik — MAT.6.1.2 "1236 Kitap" (İlköğretim Haftası, 21–25 Eylül). Sahip onayı 28.12.2026: "evet onaylıyorum".
import json
V = {"O": ["Leyla Öğretmen", "Vindemiatrix"], "B": ["Bulut", "Fenrir"], "M": ["Kenan", "Achird"], "N": ["Nibiru Hoca", "Charon"], "L": ["Elif", "Sulafat"]}
Q = 'Q'
SC = {
 's1': [('N', 'Eylülün üçüncü haftası, İlköğretim Haftası! Okulumuza bağış kitapları geldi.'),
        ('O', 'Tam bin iki yüz otuz altı kitap! Sınıflara ve masalara eşit dağıtacağız, hiç kitap artmayacak.'),
        ('B', 'Okulda on sınıf var. Herkese eşit, çok kolay!'),
        ('M', 'Dur Bulut, önce bölünüp bölünmediğine bakalım. Hem de hiç bölme yapmadan!'),
        ('L', 'Bölme yapmadan mı? Nasıl yani?'),
        ('N', 'Sayıların içinde ipuçları saklıdır. Haydi, desen avına çıkalım!')],
 's2': [('N', 'Onun katlarına bakın: on, yirmi, otuz, kırk. Son basamaklar ne söylüyor?'),
        ('L', 'Hepsi sıfırla bitiyor!'),
        ('N', 'Şimdi de beşin katlarına bakalım: beş, on, on beş, yirmi.'),
        ('M', 'Son basamak ya sıfır ya beş!'),
        ('N', 'İkinin katları ise hep çift rakamla biter: sıfır, iki, dört, altı ya da sekiz.'),
        ('N', 'Bin iki yüz otuz altı kitap, on sınıfa eşit dağıtılabilir mi?', Q),
        ('B', 'Dağıtılamaz! Son basamağı altı, sıfır değil. Ama altı çift, yani ikiye bölünür!')],
 's3': [('N', 'Şimdi üçün katlarının rakamlarını toplayalım. On iki: bir artı iki, üç. Yirmi yedi: iki artı yedi, dokuz.'),
        ('L', 'Toplamların hepsi üçün katı! Dokuzun katlarında da toplam hep dokuzun katı.'),
        ('N', 'Bin iki yüz otuz altının rakamları toplamı kaçtır?', Q),
        ('M', 'On iki! On iki üçün katı ama dokuzun katı değil. Yani üçe bölünür, dokuza bölünmez.')],
 's4': [('O', 'Kitapları dörder dörder paketleyeceğiz. Peki dörde bölünüyor mu?'),
        ('N', 'Dört için son iki basamağa bakarız. Son iki basamak dördün katıysa, sayı da dörde bölünür.'),
        ('N', 'Bin iki yüz otuz altı, hangi sayıya kalansız bölünür?', Q),
        ('L', 'Dörde! Son iki basamak otuz altı, dokuz çarpı dört.')],
 's5': [('B', 'Peki altıya bölünür mü? Altı, iki çarpı üç ediyor.'),
        ('N', 'Bin iki yüz otuz altı, altıya kalansız bölünür mü? Neden?', Q),
        ('L', 'Bölünür! Hem ikiye hem üçe bölündüğü için altıya da bölünür. Hepsini deftere yazdım!'),
        ('O', 'Harika bir çıkarım! Kitaplar yeni sahiplerini bekliyor.'),
        ('M', 'Kuantum! O koli kitaplar için, yatak değil!')]}
key = 'mat612'
spec = {"story": key, "voices": {}, "scenes": {}, "clips": {}}; cues = []
for sid, lines in SC.items():
    t = 6.0 if sid == 's1' else .5; segs = []
    for ln in lines:
        w, txt = ln[0], ln[1]; spec['voices'][w] = {"name": V[w][0], "voice": V[w][1], "style": ""}
        d = max(2.2, len(txt) / 13.5); segs.append({"at": [round(t, 1), round(t + d, 1)], "lines": [[w, txt]]}); t += d
        if len(ln) > 2: cues.append([sid, round(t + .9, 1)]); t += 1.8
        t += .6
    spec['scenes'][sid] = segs
json.dump(spec, open(f'/home/claude/wt-ses/data/video-stories/{key}-voice.json', 'w'), ensure_ascii=False, indent=1)
plan = {"cues": cues, "d": {sid: round(v[-1]['at'][1] + 1.2, 1) for sid, v in spec['scenes'].items()}, "segs": {sid: [s['at'] for s in v] for sid, v in spec['scenes'].items()}}
json.dump(plan, open('/home/claude/seri/m612/plan.json', 'w'), ensure_ascii=False, indent=1); print(json.dumps(plan))
