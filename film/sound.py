# Yağmurda Penaltı — ses tasarımı (kendi üretimimiz): yağmur, trib\u00fcn, koro, efektler, müzik
import sys, wave, numpy as np
sys.path.insert(0, '/home/claude/seri/tools'); from music2 import Song, reverb, SR
DUR = 88.0; N = int(DUR * SR); rng = np.random.default_rng(3)
def rd(p):
    w = wave.open(p); sr = w.getframerate(); ch = w.getnchannels(); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(float) / 32768
    if ch == 2: x = x.reshape(-1, 2).mean(1)
    if sr != SR: x = np.interp(np.arange(0, len(x), sr / SR), np.arange(len(x)), x)
    return x
def put(buf, x, t, g=1.0):
    i = int(t * SR); j = min(N, i + len(x)); buf[i:j] += x[:j - i] * g
def noise(n, lo, hi):
    w = rng.standard_normal(n); f = np.fft.rfft(w); fr = np.fft.rfftfreq(n, 1 / SR); f[(fr < lo) | (fr > hi)] = 0; f *= 1 / np.maximum(fr, 40) ** .35; y = np.fft.irfft(f, n); return y / np.abs(y).max()
def env(n, pts):  # pts: [(t, v)]
    tt = np.arange(n) / SR; return np.interp(tt, [p[0] for p in pts], [p[1] for p in pts])
SX = '/home/claude/seri/ep551/sfx/'
amb = np.zeros(N); crowd = np.zeros(N); fx = np.zeros(N); mus = np.zeros(N)
# rain: steady hiss + tin roof patter + close drops
rain = noise(N, 800, 9000) * .5 + noise(N, 200, 1200) * .35
drops = np.zeros(N); idx = rng.integers(0, N - 400, 9000); k = np.exp(-np.arange(300) / 40) * np.sin(np.arange(300) * .9)
for i in idx: drops[i:i + 300] += k * rng.uniform(.05, .25)
muff = env(N, [(0, 1), (40.6, 1), (41, .45), (46.3, .45), (46.6, 1), (58.4, 1), (59, .55), (70, .55), (70.3, 1), (88, 1)])
amb = (rain * .55 + drops * .5) * env(N, [(0, 0), (1, 1), (88, 1)])
# crowd bed (stadium murmur) with energy envelope
bed = rd(SX + 'tribun-fon.wav'); bed = np.tile(bed, int(np.ceil(N / len(bed))))[:N]
cr_env = env(N, [(0, .7), (12, .9), (15, .5), (22, .6), (30, .9), (38, 1.1), (40.5, .2), (46.4, .2), (46.6, .9), (50, .6), (58.4, .35), (70, .15), (73.3, .15), (75.2, 1.4), (84, 1.2), (88, 1)])
crowd += bed * .5 * cr_env
for t, f, g in [(1.0, 'chant-kartallar', .9), (6.0, 'chant-kartallar', 1.0), (30.0, 'cheer', .5), (32.5, 'cheer', .5), (35.0, 'cheer', .6), (46.8, 'crowd', .5), (75.0, 'goal', 1.0), (75.3, 'chant-gol', 1.0), (79.0, 'cheer', .8), (82.5, 'chant-bulut', 1.0), (85.0, 'chant-bulut', .9)]:
    put(crowd, rd(SX + f + '.wav'), t, g)
# whistle, kicks, slide, net
for t, f, g in [(21.3, 'whistle', .8), (48.0, 'whistle', .9), (54.3, 'whistle', .6), (69.4, 'whistle', .9), (22.35, 'sy-top', .9), (73.35, 'sy-top', 1.0), (40.6, 'thump', 1.0), (41.4, 'thump', .7), (74.8, 'boom', .35), (15.6, 'whoosh', .9), (48.3, 'alert', .3), (78.3, 'firework', .5), (80.5, 'firework', .5)]:
    put(fx, rd(SX + f + '.wav'), t, g)
# footsteps splashes while running
for t in np.arange(23.6, 40.3, .19): put(fx, noise(int(.08 * SR), 300, 5000) * np.exp(-np.arange(int(.08 * SR)) / 600) * .25, t)
for t in np.arange(70.4, 73.2, .3): put(fx, noise(int(.08 * SR), 300, 5000) * np.exp(-np.arange(int(.08 * SR)) / 600) * .3, t)
# slide: long muddy swoosh
sl = noise(int(1.6 * SR), 150, 3000) * env(int(1.6 * SR), [(0, 0), (.1, 1), (1.6, 0)]); put(fx, sl * .7, 40.5)
# heartbeat + breath in subjective moments
hb = np.zeros(int(.5 * SR)); tt = np.arange(len(hb)) / SR; hb += np.sin(2 * np.pi * 55 * tt) * np.exp(-tt * 18); hb[int(.18 * SR):] += (np.sin(2 * np.pi * 50 * tt) * np.exp(-tt * 20))[:len(hb) - int(.18 * SR)] * .7
for t in list(np.arange(38.5, 46.5, .75)) + list(np.arange(58.6, 69.4, .85)): put(fx, hb * .9, t)
br = noise(int(1.2 * SR), 300, 2500) * env(int(1.2 * SR), [(0, 0), (.5, 1), (1.2, 0)])
for t in [42.6, 44.0, 45.3, 59.0, 61.2, 63.4]: put(fx, br * .25, t)
# score: string ostinato + timpani build, silence at the foul, a low note at the penalty, full on the goal
s = Song(); s.inst(0, 48); s.inst(1, 48); s.inst(2, 47); s.inst(3, 60); s.inst(4, 48)
for b in range(int((40.2 - 18.5) / .25)):
    t = 18.5 + b * .25; s.n(t, 0, ['D3', 'D3', 'F3', 'D3', 'A3', 'D3', 'F3', 'E3'][b % 8], .22, 70 + int(b * .9))
for t in np.arange(26, 40.2, .5): s.n(t, 2, 'D2', .3, 80 + int((t - 26) * 2))
s.n(59.0, 1, 'D2', 10.0, 60); s.n(64.0, 1, 'A1', 5.5, 55)
for i, (c, d) in enumerate([(['D3', 'F#3', 'A3', 'D4'], 2.0), (['G3', 'B3', 'D4', 'G4'], 2.0), (['A3', 'C#4', 'E4', 'A4'], 2.0), (['D3', 'F#3', 'A3', 'D4', 'F#4'], 6.0)]):
    for nn in c: s.n(75.3 + i * 2.0, 4, nn, d, 100)
    s.n(75.3 + i * 2.0, 3, c[-1].replace('3', '4'), d, 95); s.n(75.3 + i * 2.0, 2, 'D2', .5, 110)
m = s.render(DUR); m = m[:N] if len(m) >= N else np.pad(m, (0, N - len(m))); m /= (np.abs(m).max() or 1); mus = reverb(m, .3, 2.2)[:N]
mix = amb * .55 * (0.5 + .5 * muff) + crowd * .65 * muff + fx * .8 + mus * .5
mix = mix / np.abs(mix).max() * .9
w = wave.open('sfx_mix.wav', 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes()); w.close(); print('ok')
