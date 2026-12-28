# 6-A'da Bir Gün · Türkçe 6 · 01 Yanlış Yayın (T.D.6.1) — sahip onayı 28.12.2026 "evet onaylıyorum". Sitkom: 2 soru.
import json
V = {"E": ["Ela", "Leda"], "K": ["Kaan", "Puck"], "A": ["Ali", "Algieba"], "O": ["Leyla Öğretmen", "Vindemiatrix"],
     "S": ["Spiker", "Sadaltager"], "U": ["Söyleşi konuğu", "Enceladus"], "Z": ["Kayıt", "Aoede"]}
Q = 'Q'
SC = {
 's1': [('E', 'Okul radyosundan herkese günaydın! Bugünkü konumuz: Türkçenin zenginliği.'),
        ('A', 'Müziği ben veriyorum!'),
        ('K', 'Ali! Bu dünkü maçın kaydı!'),
        ('A', 'Ama kapağında mikrofon vardı, radyo sandım!')],
 's2': [('E', 'Çabuk, başka bir kayıt aç!'),
        ('A', 'Bu uzun, kesin iyidir!'),
        ('E', 'Ali, kırk dakikamız yok, üç dakikamız var!'),
        ('E', 'Üç dakikalık yayında Türkçenin zenginliğini anlatacağız. Hangi kayıt uygun?', Q),
        ('E', 'Önce amaç ve konu, sonra kaynak ve süre. İki dakikalık deyimler kaydı!')],
 's3': [('A', 'Tamam, açıyorum!'),
        ('K', 'Kuantum! Konumuz kedi maması değil!'),
        ('O', 'Bravo altı A, işte radyo yayını böyle olur!'),
        ('A', 'Ben baştan beri biliyordum zaten.')],
 's4': [('K', 'Peki dinlediğimiz kayıt amacımıza uymasaydı ne yapacaktık?', Q),
        ('E', 'Durdurup amacımıza uygun bir kayıt seçecektik. Yarın görüşmek üzere!'),
        ('A', 'Ohh, nihayet bitti...')]}
CLIPS = {'mac': ['S', 'Gooool! İnanılmaz bir gol! Kartallar öne geçti!'],
         'soylesi': ['U', 'Dil, çok eski bir konudur. Şimdi ilk yüzyıla dönelim ve sesleri tek tek inceleyelim.'],
         'deyim': ['Z', 'Deyimler dilimizin renkleridir. Mesela kulak vermek, dikkatle dinlemek demektir.']}
# sahne içi boşluklar (resim zamanı): klip/şaka için satırdan önce eklenecek saniye
PRE = {('s1', 0): 3.0, ('s1', 2): 4.2, ('s2', 2): 5.0, ('s3', 1): 4.0, ('s3', 2): 4.5, ('s3', 3): .6}
key = 'tur6-01'
spec = {"story": key, "voices": {}, "scenes": {}, "clips": {}}; cues = []
for w in set([l[0] for v in SC.values() for l in v] + [c[0] for c in CLIPS.values()]): spec['voices'][w] = {"name": V[w][0], "voice": V[w][1], "style": ""}
for sid, lines in SC.items():
    t = .5; segs = []
    for i, ln in enumerate(lines):
        t += PRE.get((sid, i), 0)
        w, txt_ = ln[0], ln[1]; d = max(2.2, len(txt_) / 13.5); segs.append({"at": [round(t, 1), round(t + d, 1)], "lines": [[w, txt_]]}); t += d
        if len(ln) > 2: cues.append([sid, round(t + .9, 1)]); t += 1.8
        t += .6
    spec['scenes'][sid] = segs
spec['clips'] = CLIPS
json.dump(spec, open(f'/home/claude/wt-ses/data/video-stories/{key}-voice.json', 'w'), ensure_ascii=False, indent=1)
plan = {"cues": cues, "d": {sid: round(v[-1]['at'][1] + (3.5 if sid == 's4' else 1.2), 1) for sid, v in spec['scenes'].items()}, "segs": {sid: [s['at'] for s in v] for sid, v in spec['scenes'].items()}}
json.dump(plan, open('/home/claude/seri/t6/plan.json', 'w'), ensure_ascii=False, indent=1); print(json.dumps(plan))
