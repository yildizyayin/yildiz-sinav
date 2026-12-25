import json, subprocess, sys, os
plan = json.load(open('/home/claude/seri/sezon2/plan.json'))
out = json.load(open('times.json')) if os.path.exists('times.json') else {}
for n in sys.argv[1:]:
    k = f'tur-sitkom{n}'; qs = [f"{sid}:{t}" for sid, t in plan[k]['cues']]
    r = subprocess.run(['python3', 'finish.py', f'out{n}', f'{k}.mp4', *qs], capture_output=True, text=True, check=True).stdout.split('\n')
    times = [float(l.split()[1]) for l in r if l and l.split()[0] in qs]; total = float([l for l in r if l.startswith('total')][0].split()[1])
    out[k] = {'cues': times, 'dur': total}; print(k, times, total)
json.dump(out, open('times.json', 'w'), indent=1)
