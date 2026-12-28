# ANUNEX TV giriş sesi — tamamen sentezle üretilmiş (bizim)
import numpy as np, sys, wave
SR = 48000; D = 5.4; N = int(SR * D); t = np.arange(N) / SR
def env(a, d, start, length):
    e = np.zeros(N); i0 = int(start * SR); n = int(length * SR); x = np.arange(n) / SR
    seg = np.minimum(1, x / max(a, 1e-4)) * np.exp(-np.maximum(0, x - a) / d); e[i0:i0 + n] = seg[:max(0, min(n, N - i0))]; return e
def bell(f, start, dur=2.5, amp=.2, bright=1.0):
    e = env(.004, dur / 3, start, dur); return amp * e * (np.sin(2 * np.pi * f * t) + .35 * bright * np.sin(2 * np.pi * f * 2.01 * t) + .15 * bright * np.sin(2 * np.pi * f * 3.98 * t))
def noise_sweep(start, length, f0, f1, amp):
    rng = np.random.default_rng(1); n = rng.standard_normal(N); out = np.zeros(N); i0 = int(start * SR); i1 = min(N, int((start + length) * SR))
    y = 0.0; seg = np.zeros(i1 - i0)
    for k in range(i1 - i0):
        u = k / (i1 - i0); fc = f0 * (f1 / f0) ** u; a = 1 - np.exp(-2 * np.pi * fc / SR); y += a * (n[i0 + k] - y); seg[k] = y * (u ** 1.5 if f1 > f0 else (1 - u) ** 1.2)
    out[i0:i1] = seg / (np.abs(seg).max() + 1e-9) * amp; return out
def main(V):
    pass
    if V == 'ortaokul': notes = [523.25, 659.25, 783.99, 987.77, 1174.66]; chord = [261.63, 329.63, 392.0, 523.25, 587.33]; low = 65.4
    else: notes = [440.0, 523.25, 659.25, 783.99, 880.0]; chord = [146.83, 220.0, 261.63, 349.23, 440.0]; low = 55.0
    s = noise_sweep(0.0, 1.85, 300, 6000, .25)
    for i, f in enumerate(notes): s += bell(f, .15 + i * .09 * (1 if V == 'ortaokul' else 1.15), 1.4, .07)
    # vuruş: alçak boom + akor ("ta-dum": iki vuruş)
    s += .55 * env(.002, .35, 1.85, 1.6) * np.sin(2 * np.pi * low * t * (1 + .5 * np.exp(-np.maximum(0, t - 1.85) * 8)))
    for f in chord: s += bell(f, 1.86, 3.2, .09, .8)
    for f in chord: s += bell(f * (1.5 if V == 'ortaokul' else 1.335), 2.35, 2.8, .07, .9)
    s += .25 * env(.002, .08, 2.55, .4) * np.sin(2 * np.pi * (600 + 900 * np.exp(-np.maximum(0, t - 2.55) * 18)) * t)  # TV "blop"
    s += noise_sweep(2.9, .7, 2000, 9000, .06)
    s += noise_sweep(4.1, .9, 5000, 200, .22)
    s = np.tanh(s * 1.3) * .85
    st = np.stack([s, np.roll(s, 240) * .96], 1)
    st = (st / np.abs(st).max() * .89 * 32767).astype(np.int16)
    w = wave.open(f'ses_{V}.wav', 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(st.tobytes()); w.close(); print('ok', V)
if __name__ == '__main__': main(sys.argv[1])
