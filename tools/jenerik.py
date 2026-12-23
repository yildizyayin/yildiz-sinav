# ANUNEX Sınıfı jeneriği (yeniden, 23 Ara 2026): sitkom tarzı swing, 12 sn; 10.45 sn'de "ANUNEX Sınıfı!" korosu (Gemini klipleri). Tüm notalar bizim.
import sys, glob, wave, numpy as np; sys.path.insert(0, '/home/claude/seri/tools'); import music2 as M
SR = M.SR; s = M.Song(); s.inst(0, 61); s.inst(1, 0); s.inst(2, 32); s.inst(3, 65); s.inst(M.DR, 0, True)
b = 60 / 138; sw = lambda i: i * b + (b * .17 if i % 2 else 0)   # swung eighths
chords = [['C4', 'E4', 'G4', 'A4'], ['F3', 'A3', 'C4', 'Eb4'], ['C4', 'E4', 'G4', 'Bb4'], ['G3', 'B3', 'D4', 'F4']]
bass = [['C2', 'E2', 'G2', 'A2'], ['F2', 'A2', 'C3', 'D3'], ['C2', 'E2', 'G2', 'Bb2'], ['G2', 'B2', 'D3', 'F3']]
melody = [('E5', 0, 1), ('G5', 1, 1), ('A5', 2, 1.5), ('G5', 3.5, .5), ('C6', 4, 2), ('A5', 6, 1), ('G5', 7, 1), ('F5', 8, 1), ('A5', 9, 1), ('C6', 10, 1.5), ('Bb5', 11.5, .5), ('A5', 12, 2), ('G5', 14, 2),
          ('E5', 16, 1), ('G5', 17, 1), ('A5', 18, 1), ('C6', 19, 1), ('D6', 20, 2), ('C6', 22, 2)]
for bar in range(6):
    T = bar * 4 * b; ch = chords[bar % 4]; bs = bass[bar % 4]
    for k in range(4): s.n(T + k * b, 2, bs[k], b * .9, 95)
    for k in (1, 3): [s.n(T + k * b, 1, n, b * .5, 70) for n in ch]
    for k in range(8): s.n(T + sw(k) / 1, M.DR, 42 if k % 2 == 0 else 46, .1, 50)
    s.n(T + b, M.DR, 38, .2, 60); s.n(T + 3 * b, M.DR, 38, .2, 60); s.n(T, M.DR, 36, .2, 80); s.n(T + 2 * b, M.DR, 36, .2, 70)
for n, st, d in melody:
    t = st * b; s.n(t, 0, n, d * b * .95, 108); s.n(t, 3, M.midi(n) - 12, d * b * .95, 80)
E = 24 * b   # ≈ 10.43 s: stop-time hit, the class shouts "ANUNEX Sınıfı!"
for n in ['C3', 'G3', 'C4', 'E4', 'G4', 'C5']: s.n(E, 0, n, 1.4, 120); s.n(E, 1, n, 1.2, 100)
s.n(E, 2, 'C2', 1.2, 110); s.n(E, M.DR, 49, 1.5, 120); s.n(E, M.DR, 36, .3, 120); s.n(E - .2, M.DR, 38, .1, 100); s.n(E - .1, M.DR, 38, .1, 110)
x = M.reverb(s.render(12.2), .18, 1.2)
def readpcm(f):
    w = open(f, 'rb').read(); i = w.find(b'data'); n = int.from_bytes(w[i + 4:i + 8], 'little'); d = w[i + 8:i + 8 + n]
    k = d.find(b'C2PA', max(0, len(d) - 40000)); d = d[:k] if k > 0 else d; d = d[:len(d) // 2 * 2]
    a = np.frombuffer(d, np.int16).astype(float) / 32768; return np.interp(np.arange(0, len(a), 24000 / SR), np.arange(len(a)), a)   # 24k → 44.1k
ch = np.zeros(int(2.0 * SR)); rng = np.random.default_rng(5)
for f in sorted(glob.glob('/home/claude/wt-ses/voice-out/mat513b/anunex-sinifi-*.wav')):
    a = readpcm(f); a = a / (np.abs(a).max() or 1); o = int(rng.uniform(0, .05) * SR); L = min(len(a), len(ch) - o); ch[o:o + L] += a[:L] * rng.uniform(.7, 1)
ch = M.reverb(ch / (np.abs(ch).max() or 1), .2, .8)
i0 = int((E - .02) * SR); L = min(len(ch), len(x) - i0); x = x / np.abs(x).max() * .75; x[i0:i0 + L] += ch[:L] * .9
M.save('jen-okul-full', x, fade_out=.6, peak=.85)
