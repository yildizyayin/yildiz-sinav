/** Canlı Kitap sesleri: tarayıcıda üretilir (dosya yok, telif yok). İlk dokunuşla açılır. */
let AC: AudioContext | null = null;
export let soundOn = true;
export const setSound = (v: boolean) => { soundOn = v; };
function ac() { if (!AC) { try { AC = new (window.AudioContext || (window as any).webkitAudioContext)(); } catch { AC = null; } } if (AC && AC.state === 'suspended') void AC.resume(); return AC; }
export const unlockAudio = () => { ac(); };
function noise(a: AudioContext, d: number) { const b = a.createBuffer(1, Math.floor(a.sampleRate * d), a.sampleRate), c = b.getChannelData(0); for (let i = 0; i < c.length; i++) c[i] = Math.random() * 2 - 1; const s = a.createBufferSource(); s.buffer = b; return s; }
function tone(a: AudioContext, f: number, t0: number, d: number, v: number, type: OscillatorType = 'sine', f2?: number) { const o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + d); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(v, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t0 + d); o.connect(g).connect(a.destination); o.start(t0); o.stop(t0 + d + 0.02); }
export function pageSound() { const a = soundOn ? ac() : null; if (!a) return; const t = a.currentTime;
  const n = noise(a, 0.7), bp = a.createBiquadFilter(), hp = a.createBiquadFilter(), g = a.createGain(); bp.type = 'bandpass'; bp.Q.value = 0.9; bp.frequency.setValueAtTime(3200, t); bp.frequency.exponentialRampToValueAtTime(700, t + 0.55); hp.type = 'highpass'; hp.frequency.value = 350;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.22, t + 0.06); g.gain.linearRampToValueAtTime(0.12, t + 0.25); g.gain.linearRampToValueAtTime(0.2, t + 0.42); g.gain.exponentialRampToValueAtTime(0.001, t + 0.65);
  n.connect(bp).connect(hp).connect(g).connect(a.destination); n.start(t); n.stop(t + 0.7);
  const k = noise(a, 0.06), kg = a.createGain(), kf = a.createBiquadFilter(); kf.type = 'lowpass'; kf.frequency.value = 1400; kg.gain.setValueAtTime(0.25, t + 0.6); kg.gain.exponentialRampToValueAtTime(0.001, t + 0.66); k.connect(kf).connect(kg).connect(a.destination); k.start(t + 0.6); k.stop(t + 0.67); }
export function okSound() { const a = soundOn ? ac() : null; if (!a) return; const t = a.currentTime; [784, 988, 1319].forEach((f, i) => { tone(a, f, t + i * 0.08, 0.35, 0.16); tone(a, f * 2, t + i * 0.08, 0.18, 0.04, 'triangle'); }); }
export function winSound() { const a = soundOn ? ac() : null; if (!a) return; const t = a.currentTime; [523, 659, 784, 1046, 1319].forEach((f, i) => tone(a, f, t + i * 0.09, 0.4, 0.13)); }
export function noSound() { const a = soundOn ? ac() : null; if (!a) return; const t = a.currentTime; tone(a, 330, t, 0.16, 0.14, 'triangle', 290); tone(a, 247, t + 0.14, 0.26, 0.14, 'triangle', 220); }
export function tapSound() { const a = soundOn ? ac() : null; if (!a) return; tone(a, 1200, a.currentTime, 0.05, 0.05, 'square'); }
