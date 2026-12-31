# Kullanım: python3 make.py <key> <çıktı-adı> build|stills <t...>|render
import json, sys, subprocess, os, time, shutil
key, name, mode = sys.argv[1], sys.argv[2], sys.argv[3]
D = '/home/claude/seri/m6x'; os.chdir(D)
P = json.load(open(f'/home/claude/seri/m6y/plan/{key}.json')); ep = open(f'/home/claude/seri/m6y/ep/{key}.js').read()
plates = json.loads(ep.split('// PLATES:')[1].split('\n')[0]) if '// PLATES:' in ep else []
def build():
    src = open('/home/claude/yildiz-sinav/scripts/video-stories/tur-sitkom6-render.html').read()
    a = src.index('const EPNO = 6;'); b = src.index('window.S = S;')
    SG = {'d': P['d'], **P['segs']}
    html = src[:a] + f'const EPNO = 600;\nwindow.PLATES = {json.dumps(plates)};\nconst SG = {json.dumps(SG)};\n' + open('fix_faces.js').read() + '\n' + open('kit.js').read() + '\n' + open('/home/claude/seri/m6y/kit6y.js').read() + '\n' + ep + '\n' + src[b:]
    import sys as _s; _s.path.insert(0, '/home/claude/seri/m6x'); from patch_html import patch; html = patch(html)
    open(f'y_{key}.html', 'w').write(html.replace('</script>', 'window.ready = Promise.all([window.ready, platesReady]).then(() => true);\n</script>', 1))
build()
if mode == 'stills':
    subprocess.run(['node', 'stills.cjs', f'y_{key}.html', *sys.argv[4:]], check=True)
    from PIL import Image
    fs = [f'chk_{a.split(":")[0]}_{a.split(":")[1]}.jpg' for a in sys.argv[4:]]
    o = Image.new('RGB', (1280, 270 * ((len(fs) + 2) // 3)))
    for i, f in enumerate(fs): o.paste(Image.open(f).resize((426, 240)), ((i % 3) * 427, (i // 3) * 270))
    o.save(f'/tmp/st_{key}.jpg'); print(f'/tmp/st_{key}.jpg')
if mode in ('render', 'finish'):
    V = f'/home/claude/seri/t6b/voice/{key}-voice.json' if os.path.exists(f'/home/claude/seri/t6b/voice/{key}-voice.json') else f'/home/claude/wt-ses/data/video-stories/{key}-voice.json'; A = f'/home/claude/wt-ses/voice-out/{key}'
    if not os.path.exists(f'bed/{key}.wav'): shutil.copy('/home/claude/seri/son7/bed/mat562.wav', f'bed/{key}.wav')
    sids = list(P['d']); half = (len(sids) + 1) // 2 if len(sids) > 2 else 1
    jobs = []
    for j, part in enumerate((sids[:2], sids[2:]) if mode == 'render' else ()):
        out = f'yout_{key}_{j}'; shutil.rmtree(out, ignore_errors=True)
        jobs.append(subprocess.Popen(['node', 'build-voiced.cjs', V, A, out, f'y_{key}.html', *part], stdout=open(f'ylog_{key}_{j}.txt', 'w'), stderr=subprocess.STDOUT))
    for p in jobs: p.wait()
    out = f'yout_{key}'; shutil.rmtree(out, ignore_errors=True); os.makedirs(out); tim = {}
    for j in (0, 1):
        o = f'yout_{key}_{j}'
        for f in os.listdir(o):
            if f.startswith('s'): shutil.copy(f'{o}/{f}', out)
        tim.update(json.load(open(f'{o}/timing.json')))
    json.dump(tim, open(f'{out}/timing.json', 'w'))
    cues = [f'{s}:{t}' for s, t in P['cues']]
    r = subprocess.run(['python3', 'finish.py', out, f'/tmp/{key}.mp4', *cues], capture_output=True, text=True); print(r.stdout, r.stderr[-500:])
    I = '/home/claude/seri/intro'
    fc = "[0:v]scale=1280:720:flags=lanczos,fps=24,setsar=1[v0];[1:v]fps=24,setsar=1[v1];[2:v]scale=1280:720:flags=lanczos,fps=24,setsar=1[v2];[0:a]aresample=48000,aformat=channel_layouts=stereo,volume=0.8[a0];[1:a]aresample=48000,aformat=channel_layouts=stereo[a1];[2:a]aresample=48000,aformat=channel_layouts=stereo,volume=0.8[a2];[v0][a0][v1][a1][v2][a2]concat=n=3:v=1:a=1[v][a]"
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{I}/anunex-tv-giris-ortaokul.mp4', '-i', f'/tmp/{key}.mp4', '-i', f'{I}/anunex-tv-cikis-ortaokul.mp4', '-filter_complex', fc, '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-movflags', '+faststart', f'/home/claude/cikti/{name}.mp4'], check=True)
    dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f'/home/claude/cikti/{name}.mp4'], capture_output=True, text=True).stdout)
    print('BITTI', name, round(dur, 1), os.path.getsize(f'/home/claude/cikti/{name}.mp4'))
