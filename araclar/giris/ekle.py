# Var olan video hikâyelere ANUNEX TV giriş ve çıkışı ekler (sahip, 29–30 Aralık 2026: "tüm videoların başına ve sonuna
# anunex tanıtımımızı koymamız gerekiyor … eski yüklenenler dahil"). İlk sahneye giriş, son sahnelere çıkış eklenir;
# ilk sahnedeki soru zamanları giriş süresi kadar kaydırılır. Not alanına işaret konur, iki kez eklenmez.
# Kullanım: python3 ekle.py <repo> <önek...>   (ör. mat5 fb5)
import json, glob, os, subprocess, sys
REPO, PREFIXES = sys.argv[1], sys.argv[2:]
INTRO = '/home/claude/seri/intro'
MARK = 'Başında ve sonunda ANUNEX TV tanıtımı vardır.'
def probe(p):
    o = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-show_streams', '-show_format', '-of', 'json', p], capture_output=True, text=True).stdout)
    v = next(s for s in o['streams'] if s['codec_type'] == 'video'); a = next((s for s in o['streams'] if s['codec_type'] == 'audio'), None)
    num, den = map(int, v['r_frame_rate'].split('/')); return int(v['width']), int(v['height']), num / den, a is not None, float(o['format']['duration'])
def build(scene, out, pre, post):
    w, h, fps, has_a, _ = probe(scene); fps = round(fps, 3)
    ins, f, n = [], [], 0
    parts = ([pre] if pre else []) + [scene] + ([post] if post else [])
    for p in parts: ins += ['-i', p]
    for i, p in enumerate(parts):
        f.append(f'[{i}:v]scale={w}:{h}:force_original_aspect_ratio=decrease,pad={w}:{h}:(ow-iw)/2:(oh-ih)/2,fps={fps},setsar=1,format=yuv420p[v{i}]')
        pa = probe(p)[3]
        vol = ',volume=0.8' if p != scene else ''
        f.append(f'[{i}:a]aresample=48000,aformat=channel_layouts=stereo{vol}[a{i}]' if pa else f'anullsrc=r=48000:cl=stereo,atrim=0:{probe(p)[4]}[a{i}]')
    f.append(''.join(f'[v{i}][a{i}]' for i in range(len(parts))) + f'concat=n={len(parts)}:v=1:a=1[v][a]')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *ins, '-filter_complex', ';'.join(f), '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '27', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-ar', '48000', '-movflags', '+faststart', out], check=True)
for path in sorted(glob.glob(f'{REPO}/data/video-stories/*.json')):
    if path.endswith('-voice.json'): continue
    key = os.path.basename(path).split('-')[0]
    if not any(key.startswith(p) for p in PREFIXES): continue
    raw = open(path).read(); s = json.loads(raw); note = s.get('note') or ''
    l2 = raw.split('\n')[1] if '\n' in raw else ''; ind = (len(l2) - len(l2.lstrip())) or None
    if MARK in note or key in ('mat612', 'tur6'): print('zaten var', key); continue
    lvl = 'lise' if int(s['gradeLevel']) >= 9 else 'ortaokul'
    pre, post = f'{INTRO}/anunex-tv-giris-{lvl}.mp4', f'{INTRO}/anunex-tv-cikis-{lvl}.mp4'
    ilen = probe(pre)[4]
    g = s['graph']; start = g['start']
    for sid, sc in g['scenes'].items():
        a, b = sid == start, bool(sc.get('end'))
        if not (a or b): continue
        media = f"{REPO}/public{sc['media']}"; tmp = media + '.tmp.mp4'
        build(media, tmp, pre if a else None, post if b else None)
        os.replace(tmp, media)
        if a:
            for c in sc.get('cues', []): c['at'] = round(c['at'] + ilen, 2); c['rewindTo'] = round(c['rewindTo'] + ilen, 2)
        sc['duration'] = round(probe(media)[4], 1)
        mb = os.path.getsize(media) / 1048576
        assert mb < 25, f'{media} {mb:.1f} MiB'
    s['note'] = (note + ' ' + MARK).strip()
    txt = json.dumps(s, ensure_ascii=False, indent=ind) + ('\n' if raw.endswith('\n') else '')
    open(path, 'w').write(txt); print('tamam', key, flush=True)
