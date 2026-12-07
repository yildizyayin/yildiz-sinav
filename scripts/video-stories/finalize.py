#!/usr/bin/env python3
"""Sesli kurgunun sonuçlarını hikâyeye işler: python3 finalize.py <wav dir> <out dir> <repo> [slug] [hikâye json]

DİKKAT: soru zamanlarını (at, rewindTo) ÇİZİM zamanı sayar ve sesli zamana çevirir. Daha önce işlenmiş bir hikâyede
zamanlar zaten çevrilmiştir; yeniden işlemeden önce eski timing.json ile çizim zamanına geri çevirin (7 Ara 2026).
"""
import hashlib, json, os, shutil, subprocess, sys

wav, out, repo = sys.argv[1:4]
slug = sys.argv[4] if len(sys.argv) > 4 else 'fb511'
story_p = os.path.join(repo, sys.argv[5] if len(sys.argv) > 5 else 'data/video-stories/fb511-gunes.json')
story = json.load(open(story_p))
g = story['graph']
pub = os.path.join(repo, 'public/video-hikaye')
os.makedirs(os.path.join(pub, f'{slug}/ses'), exist_ok=True)
os.makedirs(os.path.join(pub, 'nibiru'), exist_ok=True)

def mp3(src, dst):
    src = strip(src)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', src, '-af', 'highpass=f=70,lowpass=f=8500:poles=2,lowpass=f=9500:poles=2,afade=t=in:d=0.03,silenceremove=start_periods=1:start_threshold=-45dB:stop_periods=-1:stop_threshold=-45dB:stop_duration=0.6,loudnorm=I=-18:TP=-2,areverse,afade=t=in:d=0.05,areverse',
                    '-ac', '1', '-ar', '44100', '-b:a', '64k', dst], check=True)

def strip(src):
    # a whole WAV inside the PCM (some Gemini models): drop the inner header, it is a click
    import struct, tempfile
    raw = open(src, 'rb').read(); i = raw.find(b'data', 12); d = raw[i + 8:]
    if d[:4] == b'RIFF': d = d[d.find(b'data') + 8:]
    # Gemini's C2PA provenance chunk after the samples is a crackle when played (owner, 7 Dec 2026): cut it off
    k = d.find(b'C2PA')
    while k >= 0:
        end = k + 8 + struct.unpack('<I', d[k + 4:k + 8])[0]
        if len(d) - 1 <= end <= len(d) + 1: d = d[:k]; break
        k = d.find(b'C2PA', k + 1)
    d = d[:len(d) // 2 * 2]
    h = b'RIFF' + struct.pack('<I', 36 + len(d)) + b'WAVEfmt ' + struct.pack('<IHHIIHH', 16, 1, 1, 24000, 48000, 2, 16) + b'data' + struct.pack('<I', len(d))
    t = tempfile.NamedTemporaryFile(suffix='.wav', delete=False); t.write(h + d); t.close(); return t.name

timing = json.load(open(os.path.join(out, 'timing.json')))
for sid, sc in g['scenes'].items():
    shutil.copy(os.path.join(out, f'{sid}.mp4'), os.path.join(pub, slug, f'{sid}.mp4'))
    shutil.copy(os.path.join(out, f'{sid}.jpg'), os.path.join(pub, slug, f'{sid}.jpg'))
    tm = timing[sid]; sc['duration'] = tm['duration']
    def mv(t):
        # picture time → spoken time, through the scene's stretch points
        p = tm['pts']
        for (a0, b0), (a1, b1) in zip(p, p[1:]):
            if t <= b1 or (a1, b1) == tuple(p[-1]):
                return round(a0 + (a1 - a0) * (0 if b1 == b0 else min(1, max(0, (t - b0) / (b1 - b0)))), 1)
        return t
    for c in sc['cues']:
        c['at'] = mv(c['at']); c['rewindTo'] = mv(c.get('rewindTo', 0))
        mp3(os.path.join(wav, f"{c['id']}.wav"), os.path.join(pub, f'{slug}/ses', f"{c['id']}.mp3"))
        c['voice'] = f"/video-hikaye/{slug}/ses/{c['id']}.mp3"
        # the spoken explanation tells the answer: an unguessable name, handed out only with the reveal
        h = hashlib.sha256((c['id'] + c.get('explain', '') + story['id']).encode()).hexdigest()[:12]
        mp3(os.path.join(wav, f"x-{c['id']}.wav"), os.path.join(pub, f'{slug}/ses', f"x-{c['id']}-{h}.mp3"))
        c['explainVoice'] = f"/video-hikaye/{slug}/ses/x-{c['id']}-{h}.mp3"
    if sc.get('decision'):
        d = sc['decision']['id']
        mp3(os.path.join(wav, f'{d}.wav'), os.path.join(pub, f'{slug}/ses', f'{d}.mp3'))
        sc['decision']['voice'] = f'/video-hikaye/{slug}/ses/{d}.mp3'
react = {}
for k in ['right1', 'right2', 'right3', 'second', 'wrong', 'reveal', 'end']:
    if os.path.exists(os.path.join(wav, f'r-{k}.wav')): mp3(os.path.join(wav, f'r-{k}.wav'), os.path.join(pub, 'nibiru', f'{k}.mp3'))
g['reactions'] = {'right': [f'/video-hikaye/nibiru/right{i}.mp3' for i in (1, 2, 3)], 'second': '/video-hikaye/nibiru/second.mp3',
                  'wrong': '/video-hikaye/nibiru/wrong.mp3', 'reveal': '/video-hikaye/nibiru/reveal.mp3', 'end': '/video-hikaye/nibiru/end.mp3'}
story.setdefault('note', ('ANUNEX’in kendi hazırladığı animasyon; ortaokul kadrosu: Nibiru Hoca, Ela, Kaan ve kedi Kuantum. '
                 'Seslendirme yapay zekâ sesidir (Gemini). Gerçek gözlem görüntüsü değildir; temsilî öğretim animasyonudur.'))
json.dump(story, open(story_p, 'w'), ensure_ascii=False, indent=2); open(story_p, 'a').write('\n')
print('tamam', {s: v['duration'] for s, v in timing.items()})
