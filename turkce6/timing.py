# Zamanlama: replikler + soru beklemesi + sitkomda gülme/alkış payı. Ses dosyası sırası (sN-i-0) değişmez.
import json, os
def build(key, e, V, pauses={}):
    spec = {"story": key, "voices": {}, "scenes": {}, "clips": {}}; cues = []
    for sid, lines in e['scenes'].items():
        t = .5; segs = []
        for i, ln in enumerate(lines):
            w, tx = ln[0], ln[1]; spec['voices'][w] = {"name": V[w][0], "voice": V[w][1], "style": ""}
            d = max(2.2, len(tx) / 13.5); segs.append({"at": [round(t, 1), round(t + d, 1)], "lines": [[w, tx]]}); t += d
            if len(ln) > 2: cues.append([sid, round(t + .9, 1)]); t += 1.8
            t += .6 + pauses.get((sid, i), 0)
        spec['scenes'][sid] = segs
    last = list(e['scenes'])[-1]
    plan = {"cues": cues, "d": {sid: round(v[-1]['at'][1] + 1.2 + pauses.get((sid, len(v) - 1), 0), 1) for sid, v in spec['scenes'].items()},
            "segs": {sid: [s['at'] for s in v] for sid, v in spec['scenes'].items()}}
    return spec, plan
