# Own cues for ANUNEX episodes (rebuilt 23 Dec 2026). All notes and sounds ours.
import sys; sys.path.insert(0, '/home/claude/seri/tools'); import music2 as M, numpy as np
SR = M.SR; rng = np.random.default_rng(11)
# fon-dusunme: gentle thinking bed, 44 s, F major, celesta + soft strings + pizzicato
s = M.Song(); s.inst(0, 8); s.inst(1, 49); s.inst(2, 45); s.inst(M.DR, 0, True)
prog = [['F3', 'A3', 'C4'], ['D3', 'F3', 'A3'], ['Bb2', 'D3', 'F3'], ['C3', 'E3', 'G3']]; mel = ['A5', 'C6', 'F5', 'G5', 'A5', 'G5', 'F5', 'D5']
for i in range(11):
    T = i * 4.0; ch = prog[i % 4]
    for n in ch: s.n(T, 1, n, 4, 38)
    for k in range(4): s.n(T + k, 2, ch[k % 3].replace('3', '2') if k == 0 else ch[k % 3], .3, 45)
    for k in range(4): s.n(T + k + .5, 0, mel[(i * 2 + k) % 8], .45, 40 + (k == 0) * 8)
M.save('sy-fon-dusunme', M.reverb(s.render(44), .3, 2.0), fade_in=1, fade_out=1.5, peak=.6)
# fon-yayin: light upbeat bed, 32 s, C major
s = M.Song(); s.inst(0, 4); s.inst(1, 33); s.inst(M.DR, 0, True)
prog = [['C3', 'E3', 'G3'], ['A2', 'C3', 'E3'], ['F2', 'A2', 'C3'], ['G2', 'B2', 'D3']]
for i in range(16):
    T = i * 2.0; ch = prog[i % 4]
    for k in range(4): s.n(T + k * .5, 1, ch[0], .4, 70)
    for k in range(8): s.n(T + k * .25, 0, ch[k % 3].replace('3', '5').replace('2', '5'), .2, 42)
    for k in range(4): s.n(T + k * .5, M.DR, 42, .1, 35)
    s.n(T, M.DR, 36, .2, 55); s.n(T + 1, M.DR, 38, .2, 40)
M.save('sy-fon-yayin', M.reverb(s.render(32), .15, 1.0), fade_in=.5, fade_out=1, peak=.6)
# devam: "to be continued" stinger
s = M.Song(); s.inst(0, 61); s.inst(1, 48); s.inst(2, 47)
for n in ['C4', 'E4', 'G4']: s.n(0, 0, n, .25, 100)
for n in ['F4', 'A4', 'C5']: s.n(.3, 0, n, .25, 100)
for n in ['G4', 'B4', 'D5', 'G5']: s.n(.6, 0, n, 1.6, 110); s.n(.6, 1, n, 1.8, 90)
s.n(.6, 2, 'G2', .4, 120); M.save('sy-devam', M.reverb(s.render(3), .3, 1.6), fade_out=.6)
# vurgu: short accent
s = M.Song(); s.inst(0, 11); s.inst(1, 47)
for i, n in enumerate(['C6', 'E6', 'G6']): s.n(i * .06, 0, n, .5, 90)
s.n(0, 1, 'C3', .3, 90); M.save('sy-vurgu', M.reverb(s.render(1.2), .3, 1.2), fade_out=.3)
# zafer: victory fanfare
s = M.Song(); s.inst(0, 56); s.inst(1, 61); s.inst(2, 47); s.inst(M.DR, 0, True)
for t, n, d in [(0, 'G4', .2), (.22, 'G4', .2), (.44, 'G4', .2), (.66, 'C5', .9), (1.6, 'E5', .3), (1.9, 'D5', .3), (2.2, 'C5', 1.6)]: s.n(t, 0, n, d, 110)
for t, ch in [(.66, ['C3', 'G3', 'C4', 'E4']), (2.2, ['C3', 'G3', 'C4', 'E4', 'G4'])]:
    for n in ch: s.n(t, 1, n, 1.4, 95)
s.n(.66, 2, 'C2', .4, 120); s.n(2.2, 2, 'C2', .4, 120); s.n(.66, M.DR, 49, .5, 110); s.n(2.2, M.DR, 49, .5, 110)
M.save('sy-zafer', M.reverb(s.render(4.2), .3, 1.8), fade_out=.8)
# zil: school bell (struck metal partials)
t = np.arange(int(2.2 * SR)) / SR; x = sum(a * np.sin(2 * np.pi * f * t) for f, a in [(880, 1), (2420, .5), (4300, .25)]) * np.exp(-t * 2.2)
trem = (np.sin(2 * np.pi * 18 * t) > 0) * .6 + .4; M.save('sy-zil', x * trem, fade_out=.3, peak=.5)
# alkis: applause (many short noise claps)
n = int(4 * SR); x = np.zeros(n)
for _ in range(900):
    at = int(rng.uniform(0, 3.6) * SR); L = int(.012 * SR); c = rng.standard_normal(L) * np.exp(-np.linspace(0, 6, L)); x[at:at + L] += c * rng.uniform(.3, 1)
env = np.minimum(1, np.linspace(0, 4, n)) * np.minimum(1, np.linspace(4, 0, n) * 1.5); M.save('sy-alkis', np.convolve(x * env, [1, -.6], 'same'), peak=.55)
# kahkaha: light audience laugh (pitched noise bursts "ha-ha")
n = int(2.6 * SR); x = np.zeros(n); tt = np.arange(n) / SR
for v in range(14):
    f0 = rng.uniform(180, 320); ph = rng.uniform(0, .2)
    for k in range(6):
        a0 = ph + k * rng.uniform(.17, .23); L = int(.13 * SR); i0 = int(a0 * SR)
        if i0 + L >= n: break
        seg = np.arange(L) / SR; vowel = np.sin(2 * np.pi * f0 * seg) + .5 * np.sin(2 * np.pi * f0 * 2 * seg) + .3 * rng.standard_normal(L)
        x[i0:i0 + L] += vowel * np.sin(np.pi * np.arange(L) / L) * (1 - k / 7)
M.save('sy-kahkaha', M.reverb(x, .35, 1.0), fade_out=.6, peak=.45)
# miyav: cat meow (formant-swept tone)
t = np.arange(int(.9 * SR)) / SR; f = 520 + 380 * np.sin(np.pi * np.clip(t / .8, 0, 1)) ** 1.5; ph = 2 * np.pi * np.cumsum(f) / SR
x = (np.sin(ph) + .6 * np.sin(2 * ph) + .3 * np.sin(3 * ph)) * np.sin(np.pi * np.clip(t / .85, 0, 1)) ** .6
M.save('sy-miyav', M.reverb(x, .15, .6), fade_out=.1, peak=.5)
# kapi: door creak + soft thud
t = np.arange(int(1.2 * SR)) / SR; f = 220 + 160 * t; ph = 2 * np.pi * np.cumsum(f) / SR; cr = np.sign(np.sin(ph)) * (rng.uniform(.6, 1, len(t))) * np.sin(np.pi * t / 1.2) * .3
th = np.zeros_like(t); i0 = int(1.0 * SR); L = len(t) - i0; th[i0:] = np.sin(2 * np.pi * 70 * np.arange(L) / SR) * np.exp(-np.arange(L) / SR * 20)
M.save('sy-kapi', np.convolve(cr, np.ones(30) / 30, 'same') + th, peak=.5)
# whoosh-long / top (ball kick) / kalem (pen scribble)
t = np.arange(int(.9 * SR)) / SR; w = rng.standard_normal(len(t)) * np.sin(np.pi * t / .9) ** 2
M.save('sy-whoosh', np.convolve(w, np.ones(40) / 40, 'same'), peak=.45)
t = np.arange(int(.35 * SR)) / SR; k = np.sin(2 * np.pi * (140 - 200 * t) * t) * np.exp(-t * 18) + .3 * rng.standard_normal(len(t)) * np.exp(-t * 60); M.save('sy-top', k, peak=.6)
t = np.arange(int(1.2 * SR)) / SR; sc = rng.standard_normal(len(t)) * (np.sin(2 * np.pi * 7 * t) > 0) * .5; M.save('sy-kalem', np.convolve(sc, [1, -.9], 'same'), peak=.3)
