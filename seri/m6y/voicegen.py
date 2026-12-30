import json, os
exec(open('senaryo.py').read()); exec(open('senaryo_a.py').read()); exec(open('senaryo_b.py').read())
OUT = '/home/claude/wt-ses/data/video-stories'; os.makedirs('plan', exist_ok=True)
for key, e in EP.items():
    spec = {"story": key, "voices": {}, "scenes": {}, "clips": {}}; cues = []
    for sid, lines in e['scenes'].items():
        t = .5; segs = []
        for ln in lines:
            w, txt = ln[0], ln[1]; spec['voices'][w] = {"name": V[w][0], "voice": V[w][1], "style": ""}
            d = max(2.2, len(txt) / 13.5); segs.append({"at": [round(t, 1), round(t + d, 1)], "lines": [[w, txt]]}); t += d
            if len(ln) > 2: cues.append([sid, round(t + .9, 1)]); t += 1.8
            t += .6
        spec['scenes'][sid] = segs
    json.dump(spec, open(f'{OUT}/{key}-voice.json', 'w'), ensure_ascii=False, indent=1)
    plan = {"cues": cues, "d": {s: round(v[-1]['at'][1] + 1.2, 1) for s, v in spec['scenes'].items()}, "segs": {s: [x['at'] for x in v] for s, v in spec['scenes'].items()}}
    json.dump(plan, open(f'plan/{key}.json', 'w'), ensure_ascii=False)
# Nehir ses denemesi yapıldı (30.12.2026); sahip seçimi bana bıraktı: Aoede.
print(len(EP), 'bölüm yazıldı')
