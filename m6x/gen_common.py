# 6. sınıf matematik ses metinleri — ortak (sahip, 29.12.2026: "tüm matematik evreninin hikâyesini oluştur ... sen çalışmalarını yap")
import json
V = {"O": ["Leyla Öğretmen", "Vindemiatrix"], "B": ["Bulut", "Fenrir"], "M": ["Kenan", "Achird"], "N": ["Nibiru Hoca", "Charon"], "L": ["Elif", "Sulafat"]}
Q = 'Q'

def run(EP, grup):
    global plans
    plans = {}
    for key, SC in EP.items():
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
        plans[key] = {"cues": cues, "d": {sid: round(v[-1]['at'][1] + 1.2, 1) for sid, v in spec['scenes'].items()}, "segs": {sid: [s['at'] for s in v] for sid, v in spec['scenes'].items()}}
    json.dump(plans, open('/home/claude/seri/m6x/plans_'+grup+'.json', 'w'), ensure_ascii=False, indent=1)
    for k, p in plans.items(): print(k, p['cues'], p['d'])