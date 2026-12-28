# Nibiru giriş/çıkış sesleri — sentez (bizim)
import numpy as np, sys, wave
import ses
def build(V, mode):
    D = 5.4 if mode == 'giris' else 4.6; ses.N = N = int(ses.SR * D); ses.t = t = np.arange(N) / ses.SR
    hi = V == 'ortaokul'; chord = [261.63, 329.63, 392.0, 523.25, 587.33] if hi else [146.83, 220.0, 261.63, 349.23, 440.0]
    s = np.zeros(N)
    if mode == 'giris':
        s += .18 * ses.env(1.2, 2.0, 0, 2.0) * np.sin(2 * np.pi * 42 * t) * (1 + .3 * np.sin(2 * np.pi * .7 * t))   # uzay uğultusu
        s += ses.noise_sweep(0.0, 1.62, 150, 4000, .18)
        s += .6 * ses.env(.002, .4, 1.6, 1.8) * np.sin(2 * np.pi * 50 * t * (1 + .6 * np.exp(-np.maximum(0, t - 1.6) * 9)))  # parlama vuruşu
        for i, f in enumerate([1046.5, 1318.5, 1568.0, 2093.0]): s += ses.bell(f * (1 if hi else .75), 1.62 + i * .05, 1.6, .05)
        for f in chord: s += ses.bell(f, 2.62, 2.6, .09, .8)          # ta-
        for f in chord: s += ses.bell(f * (1.5 if hi else 1.335), 3.05, 2.2, .07, .9)  # -dum
        s += ses.noise_sweep(4.25, 1.0, 600, 9000, .25)               # dalış
    else:
        for f in chord: s += ses.bell(f, .05, 2.4, .06, .6)
        s += ses.noise_sweep(1.15, 1.0, 400, 3000, .14)                # logo girdabı
        s += .35 * ses.env(.002, .06, 2.08, .3) * np.sin(2 * np.pi * (900 - 600 * np.minimum(1, np.maximum(0, t - 2.08) * 8)) * t)  # "vup"
        s += ses.noise_sweep(2.35, 1.1, 5000, 300, .22)                # uzaya kaçış
        for i, f in enumerate([2093.0, 2637.0]): s += ses.bell(f, 3.4 + i * .08, 1.0, .05)  # pırıltı
    s = np.tanh(s * 1.3) * .85; st = np.stack([s, np.roll(s, 240) * .96], 1); st = (st / np.abs(st).max() * .89 * 32767).astype(np.int16)
    w = wave.open(f'ses_{mode}_{V}.wav', 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(ses.SR); w.writeframes(st.tobytes()); w.close()
for V in ('ortaokul', 'lise'):
    for m in ('giris', 'cikis'): build(V, m); print('ok', V, m)
