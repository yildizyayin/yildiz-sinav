# python3 finish.py <out dir> <mp4 name> sid:t ...  → joins scenes, prints whole-video times for picture times
import json, subprocess, sys
out, name, qs = sys.argv[1], sys.argv[2], sys.argv[3:]
d = json.load(open(f'{out}/timing.json')); sids = sorted(d, key=lambda s: int(s[1:]))
open(f'{out}/list.txt', 'w').write(''.join(f"file '{s}.mp4'\n" for s in sids))
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', f'{out}/list.txt', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '24', '-pix_fmt', 'yuv420p', '-af', 'alimiter=limit=0.89:level=false,loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-movflags', '+faststart', name], check=True)
dur = lambda f: float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]))
def toNew(sid, t):
    p = d[sid]['pts']
    for k in range(1, len(p)):
        if t <= p[k][1] or k == len(p) - 1:
            a, b = p[k-1], p[k]; sp = b[1] - a[1]; return b[0] if sp <= 0 else a[0] + (b[0] - a[0]) * min(1, max(0, (t - a[1]) / sp))
off = 0; offs = {}
for s in sids: offs[s] = off; off += dur(f'{out}/{s}.mp4')
for q in qs: sid, t = q.split(':'); print(q, round(offs[sid] + toNew(sid, float(t)), 2))
print('total', round(dur(name), 2))
