# 6. sınıf matematik — MAT.6.1.3 "Kulüp Seçimi" (28 Eylül – 2 Ekim). Sahip onayı 29.12.2026.
import json
V = {"O": ["Leyla Öğretmen", "Vindemiatrix"], "B": ["Bulut", "Fenrir"], "M": ["Kenan", "Achird"], "N": ["Nibiru Hoca", "Charon"], "L": ["Elif", "Sulafat"]}
Q = 'Q'
SC = {
 's1': [('N', 'Eylülün son haftası. Okulda kulüpler kuruluyor!'),
        ('L', 'Panoya bakın! Bilim Kulübü on iki kişi, Satranç Kulübü on üç kişi.'),
        ('O', 'Her kulüp üyelerini eşit takımlara ayıracak. En az iki takım olacak, her takımda en az iki kişi.')],
 's2': [('M', 'Bilim Kulübü kolay! İkişerli altı takım, üçerli dört takım, dörderli üç takım, altışarlı iki takım.'),
        ('O', 'On ikinin birden ve kendisinden başka bölenleri de var. Böyle sayılara bileşik sayı denir.'),
        ('B', 'Satranç Kulübü on üç kişi. İkişer yaptık, biri arttı. Üçer yaptık, yine biri arttı. Dörder yaptık, yine arttı!'),
        ('L', 'On üç sadece bire ve kendisine bölünüyor!'),
        ('O', 'İşte böyle sayılara asal sayı denir. Asal sayıların tam iki böleni vardır: bir ve kendisi.'),
        ('N', 'On üç asal sayı mıdır?', Q),
        ('L', 'Evet! Bölenleri yalnızca bir ve on üç.')],
 's3': [('N', 'Panodaki diğer kulüplere bakalım. Müzik dokuz, resim on beş, spor on bir kişi.'),
        ('N', 'Şu sayılardan hangisi bileşik sayıdır?', Q),
        ('M', 'On beş! On beş, üç çarpı beş. Birden ve kendisinden başka bölenleri var.')],
 's4': [('O', 'Şimdi bileşik sayıları asal parçalarına ayıralım. Buna çarpan ağacı diyoruz.'),
        ('O', 'On iki, iki çarpı altı. Altı da iki çarpı üç. Dallar asal sayılara gelince biter.'),
        ('N', 'On ikinin asal çarpanları hangileridir?', Q),
        ('B', 'İki ve üç! Yani on iki eşittir iki çarpı iki çarpı üç.')],
 's5': [('L', 'Panoya yeni bir kâğıt asılmış: Uyku Kulübü, bir üye. Üyesi de Kuantum!'),
        ('B', 'Peki bir, asal sayı mı?'),
        ('N', 'Bir neden asal sayı değildir?', Q),
        ('O', 'Çünkü asal sayıların tam iki farklı böleni vardır. Birin ise tek böleni var, o da kendisi.'),
        ('M', 'Kuantum, senin kulübün de tek üyeli kaldı!')]}
key = 'mat613'
spec = {"story": key, "voices": {}, "scenes": {}, "clips": {}}; cues = []
for sid, lines in SC.items():
    t = .5; segs = []
    for ln in lines:
        w, txt = ln[0], ln[1]; spec['voices'][w] = {"name": V[w][0], "voice": V[w][1], "style": ""}
        d = max(2.2, len(txt) / 13.5); segs.append({"at": [round(t, 1), round(t + d, 1)], "lines": [[w, txt]]}); t += d
        if len(ln) > 2: cues.append([sid, round(t + .9, 1)]); t += 1.8
        t += .6
    spec['scenes'][sid] = segs
json.dump(spec, open(f'/home/claude/wt-ses/data/video-stories/{key}-voice.json', 'w'), ensure_ascii=False, indent=1)
plan = {"cues": cues, "d": {sid: round(v[-1]['at'][1] + 1.2, 1) for sid, v in spec['scenes'].items()}, "segs": {sid: [s['at'] for s in v] for sid, v in spec['scenes'].items()}}
json.dump(plan, open('/home/claude/seri/m613/plan.json', 'w'), ensure_ascii=False, indent=1); print(json.dumps(plan))
