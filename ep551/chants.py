# Tribün koroları: Gemini koro klipleri üst üste + kendi davul ritmimiz + kalabalık uğultusu (ANUNEX, 24.12.2026)
import sys, glob, wave, numpy as np
sys.path.insert(0, '/home/claude/seri/tools'); from music2 import Song, reverb, SR
OUT = '/home/claude/seri/ep551/sfx/'
def pcm(f):
    b = open(f, 'rb').read(); o = 12; data = None; rate = 24000
    while o < len(b) - 8:
        cid = b[o:o+4]; n = int.from_bytes(b[o+4:o+8], 'little')
        if cid == b'fmt ': rate = int.from_bytes(b[o+12:o+16], 'little')
        if cid == b'data': data = b[o+8:o+8+n]; break
        o += 8 + n + (n % 2)
    if data[:4] == b'RIFF': k = data.find(b'data', 12); data = data[k+8:]
    k = data.rfind(b'C2PA')
    if k > 0 and len(data) - k < 20000: data = data[:k]
    if len(data) % 2: data = data[:-1]
    x = np.frombuffer(data, dtype='<i2').astype(np.float64) / 32768
    # trim silence
    idx = np.where(np.abs(x) > .02)[0]; x = x[max(0, idx[0] - 200): idx[-1] + 400] if len(idx) else x
    return np.interp(np.arange(0, len(x), rate / SR), np.arange(len(x)), x)
def shift(x, r): return np.interp(np.arange(0, len(x) - 1, r), np.arange(len(x)), x)
rng = np.random.default_rng(7)
def crowd(n):  # pink-ish noise uğultu
    w = rng.standard_normal(n); f = np.fft.rfft(w); fr = np.fft.rfftfreq(n, 1 / SR); f *= 1 / np.maximum(fr, 60) ** .5; f[fr > 3500] *= .3; y = np.fft.irfft(f, n); return y / np.abs(y).max()
def drums(beats, dur, bpm):
    s = Song(); s.inst(9, 0, drum=True); b = 60 / bpm
    for t, note, v in beats: s.n(t * b, 9, note, .2, v)
    return s.render(dur)
def chant(name, files, reps, bpm, pattern, extra=1):
    clips = [pcm(f) for f in files]
    if len(clips) < 8:  # az ses varsa perde kaydırılmış kopyalarla kalabalıklaştır
        clips = clips + [shift(c, r) for c in clips for r in (.94, 1.05, .9)][: 10 - len(clips)]
    L = max(len(c) for c in clips); period = int(60 / bpm * 4 * SR)  # bir ölçü = bir slogan
    dur = period * reps + SR; mix = np.zeros(dur)
    for r in range(reps):
        for i, c in enumerate(clips):
            o = r * period + int(rng.uniform(0, .07) * SR); c2 = c[: min(len(c), period + SR)] * rng.uniform(.6, 1.0)
            mix[o: o + len(c2)] += c2[: len(mix) - o]
    mix /= np.abs(mix).max(); mix = reverb(mix, .35, 1.8)
    beats = []
    for r in range(reps):
        for t, note, v in pattern: beats.append((r * 4 + t, note, v))
    dr = drums(beats, dur / SR, bpm); dr /= (np.abs(dr).max() or 1)
    cr = crowd(dur)
    m = min(len(mix), len(dr)); mix, dr, cr = mix[:m], dr[:m], cr[:m]
    y = mix * 1.0 + dr * .55 + cr * .16 * extra
    k = int(.25 * SR); y[:k] *= np.linspace(0, 1, k); k = int(.8 * SR); y[-k:] *= np.linspace(1, 0, k)
    y = y / np.abs(y).max() * .85; w = wave.open(OUT + name + '.wav', 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((y * 32767).astype(np.int16).tobytes()); w.close(); print(name, len(clips), round(dur / SR, 1))
V = '/home/claude/wt-ses/voice-out/mat551b/'
BD, SN, HC = 36, 40, 39   # bas davul, trampet, el çırpma
# "Kar-tal-lar!" ritmi: güm güm güm-güm-güm
DAVUL = [(0, BD, 120), (1, BD, 120), (2, BD, 115), (2.5, BD, 115), (3, BD, 127), (0, HC, 90), (1, HC, 90), (2, HC, 90), (3, HC, 100)]
for nm, bpm in [('kartallar', 108), ('bulut', 112), ('kenan', 112), ('gol', 120), ('haydi', 104), ('simsekler', 108)]:
    fs = sorted(glob.glob(V + nm + '-*.wav')); chant('chant-' + nm, fs, 3 if nm != 'gol' else 4, bpm, DAVUL + ([(3.5, SN, 110)] if nm == 'gol' else []))
# uzun tribün uğultusu + davul (maç fonu)
dur = 40; dr = drums([(b, BD, 100 if b % 4 else 120) for b in range(int(dur * 100 / 60))] + [(b + .5, HC, 70) for b in range(0, int(dur * 100 / 60), 2)], dur, 100)
cw = crowd(len(dr)); y = cw * .5 + dr / np.abs(dr).max() * .25; y = y / np.abs(y).max() * .7
w = wave.open(OUT + 'tribun-fon.wav', 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((y * 32767).astype(np.int16).tobytes()); w.close(); print('tribun-fon')
