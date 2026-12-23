# ANUNEX own-music helper (rebuilt 23 Dec 2026): notes → GeneralUser GS soundfont via tinysoundfont → wav. All notes ours.
import numpy as np, tinysoundfont, wave, re
SF = '/tmp/gugs/GeneralUser-GS-main/GeneralUser-GS.sf2'; SR = 44100; DR = 9; OUT = '/home/claude/seri/sfx/'
NOTE = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
def midi(n):
    if isinstance(n, int): return n
    m = re.match(r'([A-G])([#b]?)(-?\d)', n); v = NOTE[m[1]] + (1 if m[2] == '#' else -1 if m[2] == 'b' else 0); return 12 * (int(m[3]) + 1) + v
class Song:
    def __init__(self): self.ev = []; self.progs = {}
    def inst(self, ch, prog, drum=False): self.progs[ch] = (prog, drum)
    def n(self, t, ch, note, d, vel=90): self.ev.append((t, ch, midi(note), d, vel))
    def render(self, dur):
        syn = tinysoundfont.Synth(samplerate=SR, gain=-3); sf = syn.sfload(SF)
        for ch, (p, drum) in self.progs.items(): syn.program_select(ch, sf, 128 if drum else 0, p, is_drums=drum) if drum else syn.program_select(ch, sf, 0, p)
        evs = []
        for t, ch, m, d, v in self.ev: evs.append((t, 1, ch, m, v)); evs.append((t + d, 0, ch, m, 0))
        evs.sort(key=lambda e: (e[0], e[1])); out = []; now = 0.0
        for t, on, ch, m, v in evs:
            if t > now: n = int((t - now) * SR); out.append(np.frombuffer(syn.generate(n), dtype=np.float32)); now += n / SR
            (syn.noteon(ch, m, min(127, v)) if on else syn.noteoff(ch, m))
        if dur > now: out.append(np.frombuffer(syn.generate(int((dur - now) * SR)), dtype=np.float32))
        a = np.concatenate(out).reshape(-1, 2).mean(axis=1); return a[:int(dur * SR)]
def reverb(x, wet=.25, dec=1.6):
    ir_n = int(dec * SR); rng = np.random.default_rng(3); ir = rng.standard_normal(ir_n) * np.exp(-np.linspace(0, 7, ir_n)); ir /= np.abs(ir).sum() / 8
    y = np.convolve(x, ir)[:len(x)] if len(x) < 400000 else fftconv(x, ir)
    return (1 - wet) * x + wet * y
def fftconv(x, ir):
    n = len(x) + len(ir); N = 1 << (n - 1).bit_length(); return np.fft.irfft(np.fft.rfft(x, N) * np.fft.rfft(ir, N), N)[:len(x)]
def save(name, x, fade_in=0, fade_out=.3, peak=.8):
    x = np.array(x, dtype=np.float64)
    if fade_in: k = int(fade_in * SR); x[:k] *= np.linspace(0, 1, k)
    if fade_out: k = int(fade_out * SR); x[-k:] *= np.linspace(1, 0, k)
    m = np.abs(x).max() or 1; x = x / m * peak; w = wave.open(OUT + name + '.wav', 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype(np.int16).tobytes()); w.close(); print(name, round(len(x) / SR, 1))
