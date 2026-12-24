import json, subprocess, sys
plan = json.load(open('/home/claude/seri/son7/plan.json'))
names = {'541': 'okul-bahcesi-citi', '542': 'mozaik-duvari', '543': 'kitap-fuari-standi', '544': 'yeni-antrenman-sahasi', '552': 'mertin-vlogu', '561': 'bilim-senligi', '562': 'yil-sonu-piknigi'}
out = json.load(open('/home/claude/seri/son7/times.json')) if __import__('os').path.exists('/home/claude/seri/son7/times.json') else {}
for k in sys.argv[1:]:
    qs = [f"{sid}:{t}" for sid, t, _ in plan['mat' + k]['cues']]
    r = subprocess.run(['python3', 'finish.py', f'out{k}', f'{names[k]}.mp4', *qs], capture_output=True, text=True, check=True).stdout.split('\n')
    times = [float(l.split()[1]) for l in r if l and l.split()[0] in qs]; total = float([l for l in r if l.startswith('total')][0].split()[1])
    out['mat' + k] = {'cues': times, 'dur': total}; print(k, times, total)
json.dump(out, open('/home/claude/seri/son7/times.json', 'w'), indent=1)
