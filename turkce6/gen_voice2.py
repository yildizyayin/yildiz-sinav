import sys, json, os
sys.path.insert(0, '/home/claude/seri/t6b')
from senaryo2 import EP2, OPT2, LAUGH, DEC, V
from timing import build
PZ = {'t6-gul-d': 2.0, 't6-gul-a': 2.4, 't6-kal-tez': 3.0}
P = json.load(open('plans.json'))
for k, e in EP2.items():
    pz = {key: PZ[n] for key, n in LAUGH.get(k, {}).items()}
    sids = list(e['scenes']); last = sids[-1]
    if e['tarz'] == 'SITKOM': pz[(last, len(e['scenes'][last]) - 1)] = 4.5
    for sid, lines in e['scenes'].items():
        for i, ln in enumerate(lines):
            if 'kazandı' in ln[1] or 'kazananı' in ln[1]: pz[(sid, i)] = pz.get((sid, i), 0) + 3.5
    spec, plan = build(k, e, V, pz)
    for sid, (did, who, text, opts) in DEC.get(k, {}).items():
        spec['clips'][did] = [who, text]; spec['voices'][who] = {"name": V[who][0], "voice": V[who][1], "style": ""}
    # sese giden kopya (zamanlar ses için önemsiz) ve yerel kopya (gülme payları dahil)
    json.dump(spec, open(f'/home/claude/wt-ses/data/video-stories/{k}-voice.json', 'w'), ensure_ascii=False, indent=1)
    json.dump(spec, open(f'/home/claude/seri/t6b/voice/{k}-voice.json', 'w'), ensure_ascii=False, indent=1)
    P[k] = plan
json.dump(P, open('plans.json', 'w'), ensure_ascii=False, indent=1)
n = sum(len(s) for e in EP2.values() for s in e['scenes'].values()) + sum(len(d) for d in DEC.values())
print('bölüm', len(EP2), 'ses işi', n)
