# 6. sınıf matematik — MAT.6.1.1 "Şenlik Sandalyeleri" (sahip onayı 28.12.2026: "onaylıyorum...")
import json
V = {"O": ["Leyla Öğretmen", "Vindemiatrix"], "B": ["Bulut", "Fenrir"], "M": ["Kenan", "Achird"], "N": ["Nibiru Hoca", "Charon"]}
Q = 'Q'
EP = {'mat611': ('MAT.6.1.1', 'Şenlik Sandalyeleri', {
 's1': [('N', 'Eylül. ANUNEX Ortaokulu\'nda yeni yılın ilk haftası. Geçen yılın beş A sınıfı artık altı A!'),
        ('O', 'Çocuklar, tanışma şenliği için yirmi dört sandalyemiz var. Hepsini eşit sıralara dizeceğiz, boşta sandalye kalmayacak.'),
        ('M', 'Kolay! Tek sıra yaparız, yirmi dört sandalye yan yana.'),
        ('B', 'O zaman en kenardakiler sahneyi dürbünle izler!')],
 's2': [('O', 'Başka nasıl dizebiliriz? Haydi deneyelim.'),
        ('B', 'İki sıra, on ikişer sandalye.'),
        ('M', 'Üç sıra, sekizer sandalye.'),
        ('B', 'Dört sıra, altışar sandalye! Bence en güzeli bu.'),
        ('O', 'Her diziliş bir çarpma işlemi. Bir, iki, üç, dört, altı, sekiz, on iki ve yirmi dört, yirmi dördün çarpanlarıdır. Yani yirmi dördü kalansız bölen sayılardır.'),
        ('N', 'Yirmi dört sandalyeyi altı sıraya eşit dizersek her sırada kaç sandalye olur?', Q),
        ('M', 'Dört! Dört çarpı altı da, altı çarpı dört de yirmi dört eder.')],
 's3': [('M', 'Bir de beşli sıra deneyelim.'),
        ('B', 'Beş sıraya dörder sandalye koyduk ama dört sandalye arta kaldı!'),
        ('N', 'Beş, neden yirmi dördün çarpanı değildir?', Q),
        ('O', 'Çünkü yirmi dört beşe kalansız bölünmüyor. Beşerli dizince sandalye arta kalıyor.'),
        ('O', 'Çarpanlar hep çift çift gelir: bir ile yirmi dört, iki ile on iki, üç ile sekiz, dört ile altı.')],
 's4': [('O', 'Şenlikte bir de bayrak yarışı var. Kenan üç adımda bir, Bulut dört adımda bir koni koyacak.'),
        ('M', 'Üç, altı, dokuz, on iki...'),
        ('B', 'Dört, sekiz, on iki... Aa, on ikide konilerimiz üst üste geldi!'),
        ('O', 'Üçer üçer sayınca üçün katlarını buluruz. Katlar sonsuza kadar sürer, çarpanlar ise sınırlıdır.'),
        ('N', 'Kenan\'ın yedinci konisi kaçıncı adımda olur?', Q),
        ('M', 'Yirmi birinci adımda! Yedi çarpı üç, yirmi bir.')],
 's5': [('O', 'Son bir düşünme sorusu. Gelecek yıl şenliğe otuz altı sandalye gelirse ne olur?'),
        ('N', 'Otuz altı sandalyeyle hangi diziliş yapılamaz?', Q),
        ('B', 'Sekiz eşit sıra yapılamaz! Otuz altı sekize kalansız bölünmüyor, dört sandalye arta kalır.'),
        ('O', 'Harika bir muhakeme! Şenlik başlasın!'),
        ('M', 'Kuantum, o sandalye senin değil!')]})}
plan = {}
for key, (code, title, scenes) in EP.items():
    spec = {"story": key, "voices": {}, "scenes": {}, "clips": {}}; cues = []
    for sid, lines in scenes.items():
        t = 6.0 if sid == 's1' else .5; segs = []
        for ln in lines:
            w, txt = ln[0], ln[1]; spec['voices'][w] = {"name": V[w][0], "voice": V[w][1], "style": ""}
            d = max(2.2, len(txt) / 13.5); segs.append({"at": [round(t, 1), round(t + d, 1)], "lines": [[w, txt]]}); t += d
            if len(ln) > 2: cues.append([sid, round(t + .9, 1)]); t += 1.8
            t += .6
        spec['scenes'][sid] = segs
    json.dump(spec, open(f'/home/claude/wt-ses/data/video-stories/{key}-voice.json', 'w'), ensure_ascii=False, indent=1)
    plan[key] = {"code": code, "title": title, "cues": cues, "d": {sid: round(v[-1]['at'][1] + 1.2, 1) for sid, v in spec['scenes'].items()}, "segs": {sid: [s['at'] for s in v] for sid, v in spec['scenes'].items()}}
json.dump(plan, open('/home/claude/seri/m6/plan.json', 'w'), ensure_ascii=False, indent=1)
for k, p in plan.items(): print(k, p['code'], p['title'], p['cues'], p['d'])
