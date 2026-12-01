import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api';
import { readSoundSettings, writeSoundSettings } from '../../lib/glassSounds';
import './universe-arcade.css';
import { OwnRecord } from './MasteryStars';
import { GoalLine, Reflection } from './Personal';
import { MysteryGame } from './MysteryGame';
import { EscapeGame } from './EscapeGame';
import './arcade-more.css';

/**
 * Öğrenme Evreni animasyonlu oyunlar (owner, 24–25 Nov 2026: "çok güzel olmuş bunun gibi yapalım"; Aşama 0 of the
 * game roadmap). The approved prototype, now on real sessions:
 *  - Bilgi Görevi / Süreli Meydan Okuma → Meteor Avı (long options or a picture → cards, same feedback);
 *  - Kavram Eşleştirme → Takımyıldız;  Sırala → Roket Montajı.
 * Each answer goes to the server the moment it is given (/items/:seq/check) and the reply drives the animation; the
 * key never reaches the device before the answer, the first check locks the item, XP is paid once at the end by the
 * server. Look follows the grade: 4–6 big and playful, 7–8 game-like, 9–12 calm. Sound follows the student's own
 * setting and can be switched off here; reduced motion turns the animations into simple fades.
 */
type Item = { seq: number; kind: string; repeat: boolean; content: any };
type Session = { session: any; items: Item[] };
type Check = { correct: boolean; partial: number; key: any; explanation: string | null };

export const ARCADE_KINDS: Record<string, string> = { CHOICE: 'meteor', TIMED: 'meteor', MATCH: 'sky', ORDER: 'rocket' };
/** The play can run as an animated game when its kind has one and every item is of that game's content. */
export function arcadeGame(data: Session | null, style?: string | null): string | null {
  // Gizem Dosyası and Kaçış Odası: story frames over approved questions of the outcome (owner, 26 Nov 2026)
  if ((style === 'mystery' || style === 'escape') && ['CHOICE', 'TIMED'].includes(data?.session?.template?.kind) && (data?.items?.length || 0) >= 3 && data!.items.every((it) => it.kind === 'QUESTION')) return style;
  const game = ARCADE_KINDS[data?.session?.template?.kind];
  if (!game || !data?.items?.length) return null;
  const need = game === 'meteor' ? 'QUESTION' : game === 'sky' ? 'PAIRS' : 'SEQUENCE';
  return data.items.every((it) => it.kind === need && !(game === 'sky' && it.content?.mode === 'MEMORY')) ? game : null;
}
/**
 * Yeni oyunlar (owner, 1 Dec 2026: "mini oyunları yapalım, önceliğimiz bu olsun"): the four kinds that had no animated
 * game get one — Gezegen Kartları (hafıza), Uzay Telsizi (boşluk), Yörünge Hesabı (adım adım), Kara Delik (final).
 * `arcadeGame` keeps its old answers; this one adds the new games on top of it.
 */
const FINAL_KINDS = ['QUESTION', 'PAIRS', 'SEQUENCE', 'CLOZE', 'STEPS'];
export function arcadeGameV2(data: Session | null, style?: string | null): string | null {
  const base = arcadeGame(data, style); if (base) return base;
  const kind = data?.session?.template?.kind, items = data?.items || [];
  if (!items.length) return null;
  if (kind === 'MEMORY' && items.every((it) => it.kind === 'PAIRS')) return 'cards';
  if (kind === 'FILL' && items.every((it) => it.kind === 'CLOZE')) return 'radio';
  if (kind === 'MATH_STEPS' && items.every((it) => it.kind === 'STEPS')) return 'orbit';
  if (kind === 'FINAL' && items.every((it) => FINAL_KINDS.includes(it.kind))) return 'blackhole';
  return null;
}
/** Display-only marking of a typed answer after the server has checked it (the server's result is what counts). */
const norm = (v: unknown) => String(v ?? '').normalize('NFC').replace(/\s+/g, ' ').trim().replace(/^[\s"'(]+|[\s"'.,;:!?)]+$/g, '').toLocaleLowerCase('tr-TR');
export function looksRight(rule: any, given: unknown) {
  if (rule?.numeric) { const n = Number(String(given ?? '').replace(/\s/g, '').replace(',', '.')); if (Number.isFinite(n) && Math.abs(n - rule.numeric.value) <= Math.max(1e-9, rule.numeric.tolerance ?? 1e-9)) return true; }
  const g = norm(given); return !!g && (rule?.accept || []).some((a: string) => norm(a) === g);
}
const firstAccept = (rule: any) => rule?.accept?.[0] ?? (rule?.numeric ? String(rule.numeric.value).replace('.', ',') : '');
const bandOf = (grade: number) => (grade && grade <= 6 ? 'a' : grade && grade <= 8 ? 'b' : 'c');
const shuffle = <T,>(a: T[]) => { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const PRAISE = ['Süpersin!', 'Tam isabet!', 'Harika gidiyorsun!', 'Bravo, aynen böyle!', 'Yıldız gibi parladın!'];
const CHEER = ['Olsun, birlikte bakalım.', 'Neredeyse! Doğrusu burada.', 'Hata yapmak öğrenmenin parçası.'];
const reduced = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/* ---------- sound: synthesised, follows the student's setting ---------- */
let ac: AudioContext | null = null;
function tone(f: number, t = 0, d = 0.15, type: OscillatorType = 'sine', v = 0.18) {
  const s = readSoundSettings(); if (!s.enabled) return;
  try {
    const C = (window as any).AudioContext || (window as any).webkitAudioContext; if (!C) return;
    ac = ac || new C(); const a = ac!; if (a.state === 'suspended') void a.resume();
    const o = a.createOscillator(), g = a.createGain(), vol = v * Math.max(0.2, s.volume / 0.35);
    o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, a.currentTime + t); g.gain.linearRampToValueAtTime(Math.min(0.4, vol), a.currentTime + t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + t + d); o.connect(g).connect(a.destination); o.start(a.currentTime + t); o.stop(a.currentTime + t + d + 0.05);
  } catch { /* no audio on this device */ }
}
const sfx = {
  good: () => { tone(660, 0, 0.12, 'triangle'); tone(990, 0.09, 0.2, 'triangle'); },
  bad: () => { tone(220, 0, 0.22, 'sine', 0.14); tone(180, 0.12, 0.25, 'sine', 0.12); },
  tap: () => tone(520, 0, 0.06, 'square', 0.05),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.25, 'triangle')),
  launch: () => { for (let i = 0; i < 14; i++) tone(120 + i * 45, i * 0.07, 0.12, 'sawtooth', 0.05); },
};

/* ---------- particles on one fixed canvas, only while something is flying ---------- */
type P = { x: number; y: number; vx: number; vy: number; g: number; life: number; d: number; r: number; c: string; sq?: boolean; rot?: number; puff?: boolean };
let parts: P[] = [];
let fxCanvas: HTMLCanvasElement | null = null;
let raf = 0;
function frame() {
  const c = fxCanvas; if (!c) { raf = 0; return; }
  const x = c.getContext('2d'); if (!x) { raf = 0; return; }
  x.clearRect(0, 0, innerWidth, innerHeight);
  parts = parts.filter((p) => p.life > 0 && p.y < innerHeight + 40);
  for (const p of parts) {
    p.vy += p.g; p.x += p.vx; p.y += p.vy; p.life -= p.d; x.globalAlpha = Math.max(0, p.life); x.fillStyle = p.c;
    if (p.puff) { x.beginPath(); x.arc(p.x, p.y, p.r * (1.6 - p.life * 0.6), 0, 7); x.fill(); }
    else if (p.sq) { x.save(); x.translate(p.x, p.y); x.rotate((p.rot = (p.rot || 0) + 0.1)); x.fillRect(-p.r / 2, -p.r / 2, p.r, p.r * 0.6); x.restore(); }
    else { x.beginPath(); x.arc(p.x, p.y, p.r, 0, 7); x.fill(); }
  }
  x.globalAlpha = 1;
  raf = parts.length ? requestAnimationFrame(frame) : 0;
}
const kick = () => { if (!raf && typeof requestAnimationFrame !== 'undefined') raf = requestAnimationFrame(frame); };
function burst(x: number, y: number, colors: string[], n = 28, speed = 6, grav = 0.12) {
  if (reduced()) n = Math.min(n, 6);
  for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = Math.random() * speed + 1; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: grav, life: 1, d: Math.random() * 0.02 + 0.012, r: Math.random() * 4 + 2, c: colors[i % colors.length], sq: Math.random() < 0.4 }); }
  kick();
}
function confetti(n = 140) {
  const cols = ['#ffd166', '#5aa8ff', '#3ee08f', '#ff6b7d', '#b69cff'];
  for (let i = 0; i < (reduced() ? 20 : n); i++) parts.push({ x: Math.random() * innerWidth, y: -20 - Math.random() * 200, vx: (Math.random() - 0.5) * 2, vy: Math.random() * 3 + 2, g: 0.04, life: 1, d: 0.004, r: Math.random() * 5 + 3, c: cols[i % 5], sq: true, rot: Math.random() * 6 });
  kick();
}
const smoke = (x: number, y: number) => { parts.push({ x: x + (Math.random() - 0.5) * 30, y, vx: (Math.random() - 0.5) * 1.5, vy: Math.random() * 1.5 + 0.5, g: -0.01, life: 1, d: 0.012, r: Math.random() * 14 + 8, c: 'rgba(200,210,240,.35)', puff: true }); kick(); };
const center = (el: Element | null): [number, number] => { if (!el) return [innerWidth / 2, innerHeight / 2]; const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };

function Nibiru({ mood, size = 64 }: { mood: '' | 'happy' | 'oops'; size?: number }) {
  return <div className={`ua-nb ${mood}`} style={{ ['--s' as any]: `${size}px` }} aria-hidden="true"><i className="ua-nb-ring" /><i className="ua-nb-body" /><i className="ua-nb-eyes"><b /><b /></i><i className="ua-nb-mouth" /></div>;
}

function StarField() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current; if (!c) return; const x = c.getContext('2d'); if (!x) return;
    let stars: any[] = [], id = 0, alive = true;
    const size = () => { const r = devicePixelRatio || 1, b = c.getBoundingClientRect(); c.width = b.width * r; c.height = b.height * r; x.setTransform(r, 0, 0, r, 0, 0); stars = Array.from({ length: Math.round((b.width * b.height) / 4200) }, () => ({ x: Math.random() * b.width, y: Math.random() * b.height, r: Math.random() * 1.3 + 0.2, s: Math.random() * 0.2 + 0.03, p: Math.random() * 6 })); };
    size();
    const still = reduced();
    const draw = (t: number) => { if (!alive) return; const b = c.getBoundingClientRect(); x.clearRect(0, 0, b.width, b.height); for (const s of stars) { if (!still) { s.y += s.s; if (s.y > b.height) s.y = 0; } x.globalAlpha = 0.35 + (0.5 + 0.5 * Math.sin(t / 700 + s.p)) * 0.65; x.fillStyle = '#fff'; x.beginPath(); x.arc(s.x, s.y, s.r, 0, 7); x.fill(); } x.globalAlpha = 1; if (!still) id = requestAnimationFrame(draw); };
    id = requestAnimationFrame(draw);
    addEventListener('resize', size);
    return () => { alive = false; cancelAnimationFrame(id); removeEventListener('resize', size); };
  }, []);
  return <canvas ref={ref} className="ua-stars" aria-hidden="true" />;
}

export function UniverseArcade({ data, onDone, style }: { data: Session; onDone: (s: Session) => void; style?: string | null }) {
  const s = data.session, items = data.items, game = arcadeGameV2(data, style) || 'meteor';
  const band = bandOf(Number(s.gradeLevel));
  const [i, setI] = useState(0);
  const [responses, setResponses] = useState<Record<number, any>>({});
  const [stats, setStats] = useState({ correct: 0, combo: 0, best: 0 });
  const [mood, setMood] = useState<{ m: '' | 'happy' | 'oops'; text: string; n: number }>({ m: '', text: game === 'mystery' ? 'Dedektif, bir dava var! Her ipucu bir soruyla açılıyor.' : game === 'escape' ? 'Kapı kilitli! Eşyaları istediğin sırayla aç, rakamları topla.' : game === 'meteor' ? 'Meteorlar geliyor! Doğru cevabı taşıyana dokun.' : game === 'sky' ? 'Soldaki yıldızı sağdaki eşine sürükle ya da ikisine sırayla dokun.' : game === 'cards' ? 'Kartları çevir, birbirinin eşi olan iki kartı bul!' : game === 'radio' ? 'Telsiz mesajı kesik geldi! Eksik kelimeleri tamamla, sonra gönder.' : game === 'orbit' ? 'Roketi yörüngeye oturtalım: her adım bir kat yukarı!' : game === 'blackhole' ? 'Kara deliğin çekimi başladı! Her doğru cevap motorlara güç veriyor.' : 'Parçaları alttan başlayarak yerleştir, sonra roketi kontrol et.', n: 0 });
  const [result, setResult] = useState<Session | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [sound, setSound] = useState(() => readSoundSettings().enabled);
  const fx = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = fx.current; if (!c) return; fxCanvas = c;
    const size = () => { const r = devicePixelRatio || 1; c.width = innerWidth * r; c.height = innerHeight * r; c.getContext('2d')?.setTransform(r, 0, 0, r, 0, 0); };
    size(); addEventListener('resize', size);
    return () => { removeEventListener('resize', size); if (fxCanvas === c) fxCanvas = null; parts = []; };
  }, []);

  const say = (m: '' | 'happy' | 'oops', text: string) => setMood((x) => ({ m, text, n: x.n + 1 }));
  const scored = (ok: boolean, el?: Element | null, gentle = false) => {
    setStats((x) => { const combo = ok ? x.combo + 1 : 0; return { correct: x.correct + (ok ? 1 : 0), combo, best: Math.max(x.best, combo) }; });
    if (ok) { sfx.good(); if (el && !gentle) { const [x, y] = center(el); const f = document.createElement('div'); f.className = 'ua-float'; f.textContent = '+★'; f.style.left = `${x - 16}px`; f.style.top = `${y - 20}px`; document.body.append(f); setTimeout(() => f.remove(), 1000); } say('happy', pick(PRAISE)); }
    else { sfx.bad(); say('oops', pick(CHEER)); }
  };
  const check = useCallback(async (seq: number, response: any): Promise<Check | null> => {
    setError(''); setResponses((r) => ({ ...r, [seq]: response }));
    try { return await api<Check>(`/api/student-standard/universe/sessions/${encodeURIComponent(s.id)}/items/${seq}/check`, { method: 'POST', body: JSON.stringify({ response }) }); }
    catch (e: any) { setError(e.message || 'Cevap kontrol edilemedi; bağlantını kontrol edip yeniden dene.'); return null; }
  }, [s.id]);

  const finish = async () => {
    setBusy(true); setError('');
    try {
      const out = await api<Session>(`/api/student-standard/universe/sessions/${encodeURIComponent(s.id)}/submit`, { method: 'POST', body: JSON.stringify({ answers: items.map((it) => ({ seq: it.seq, response: responses[it.seq] ?? null })) }) });
      setResult(out); sfx.win(); confetti();
    } catch (e: any) { setError(e.message || 'Gönderilemedi; bağlantını kontrol edip yeniden dene. Cevapların kayıtlı.'); }
    setBusy(false);
  };
  const next = () => { sfx.tap(); if (i + 1 < items.length) setI(i + 1); else void finish(); };
  const toggleSound = () => { const cur = readSoundSettings(); writeSoundSettings({ ...cur, enabled: !sound }); setSound(!sound); };

  const progress = Math.round(((result ? items.length : i) / items.length) * 100);
  const item = items[i];
  return <section className="ua" data-band={band} data-game={game} aria-label={`${s.template?.title || 'Oyun'}: ${s.outcome?.code || ''}`}>
    <canvas ref={fx} className="ua-fx" aria-hidden="true" />
    <StarField />
    <div className="ua-top">
      <div className="ua-progress" role="progressbar" aria-label="İlerleme" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}><i style={{ width: `${progress}%` }} /></div>
      <span className="ua-chip" aria-label={`${stats.correct} doğru`}>★ {stats.correct}</span>
      {stats.combo >= 2 && !result && <span key={stats.combo} className="ua-combo" aria-live="polite">🔥 {stats.combo} üst üste</span>}
      <button type="button" className="ua-icon" onClick={toggleSound} aria-pressed={sound}>{sound ? '🔊' : '🔇'}<span className="sr-only">{sound ? 'Sesi kapat' : 'Sesi aç'}</span></button>
    </div>
    <p className="ua-outcome"><span>Kazanım</span><b>{s.outcome?.code}</b>{s.outcome?.title}</p>
    {item.repeat && !result && <p className="ua-note">Tekrar: bu içeriği daha önce gördün.</p>}
    {!result && game === 'mystery' && <MysteryGame sessionId={s.id} items={items} check={check} scored={scored} say={say} onFinish={() => void finish()} busy={busy} onStep={(n) => setI(Math.min(n, items.length - 1))} />}
    {!result && game === 'escape' && <EscapeGame sessionId={s.id} items={items} check={check} scored={scored} say={say} onFinish={() => void finish()} busy={busy} onStep={(n) => setI(Math.min(n, items.length - 1))} />}
    {!result && game !== 'mystery' && game !== 'escape' && <div className="ua-stage">
      {game === 'meteor' && <Meteor key={item.seq} item={item} band={band} timed={s.timed ? s.secondsPerItem : null} check={check} scored={scored} next={next} last={i + 1 === items.length} busy={busy} />}
      {game === 'sky' && <Sky key={item.seq} item={item} check={check} scored={scored} say={say} next={next} last={i + 1 === items.length} busy={busy} />}
      {game === 'rocket' && <Rocket key={item.seq} item={item} check={check} scored={scored} say={say} next={next} last={i + 1 === items.length} busy={busy} />}
      {game === 'cards' && <PlanetCards key={item.seq} item={item} check={check} scored={scored} say={say} next={next} last={i + 1 === items.length} busy={busy} />}
      {game === 'radio' && <Radio key={item.seq} item={item} check={check} scored={scored} say={say} next={next} last={i + 1 === items.length} busy={busy} />}
      {game === 'orbit' && <Orbit key={item.seq} item={item} check={check} scored={scored} say={say} next={next} last={i + 1 === items.length} busy={busy} />}
      {game === 'blackhole' && <BlackHole key={item.seq} item={item} band={band} index={i} total={items.length} escaped={stats.correct} check={check} scored={scored} say={say} next={next} last={i + 1 === items.length} busy={busy} />}
    </div>}
    {result && <End result={result} best={stats.best} title={s.template?.title} outcome={s.outcome} onDetails={() => onDone(result)} />}
    {error && <div className="ua-error" role="alert">{error}{!result && i + 1 === items.length && <button type="button" className="ua-ghost" onClick={() => void finish()} disabled={busy}>Yeniden gönder</button>}</div>}
    {!result && <div className="ua-talk"><Nibiru mood={mood.m} size={band === 'c' ? 48 : 64} /><p key={mood.n} className="ua-bubble" aria-live="polite">{mood.text}</p></div>}
  </section>;
}

type GameProps = { item: Item; check: (seq: number, r: any) => Promise<Check | null>; scored: (ok: boolean, el?: Element | null, gentle?: boolean) => void; next: () => void; last: boolean; busy: boolean };

function NextButton({ last, busy, onClick, label }: { last: boolean; busy: boolean; onClick: () => void; label?: string }) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => { ref.current?.focus({ preventScroll: true }); }, []);
  return <button ref={ref} type="button" className="ua-next" disabled={busy} onClick={onClick}>{busy ? 'Gönderiliyor…' : last ? 'Bitir' : label || 'Devam'}</button>;
}

/* ---------- Meteor Avı ---------- */
function Meteor({ item, band, timed, check, scored, next, last, busy }: GameProps & { band: string; timed: number | null }) {
  const c = item.content || {};
  const options: any[] = c.options || [];
  const cards = band === 'c' || (c.assets || []).length > 0 || options.some((o) => String(o.text).length > 26) || options.length > 4;
  const spots = useMemo(() => shuffle([[4, 6], [52, 2], [8, 52], [56, 50], [30, 26]]), [item.seq]);
  const motion = useMemo(() => options.map(() => ({ d: (4 + Math.random() * 3).toFixed(1), x: Math.round(Math.random() * 24 - 12), y: Math.round(Math.random() * 24 - 16), delay: (-Math.random() * 4).toFixed(1) })), [item.seq]);
  const [chosen, setChosen] = useState<string | null>(null);
  const [res, setRes] = useState<Check | null>(null);
  const [left, setLeft] = useState<number | null>(timed);
  const [timerOn, setTimerOn] = useState(!!timed);
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});
  useEffect(() => {
    if (!timerOn || res || chosen || left == null) return;
    if (left <= 0) { scored(false, null, true); setRes({ correct: false, partial: 0, key: null, explanation: null }); return; }
    const t = setTimeout(() => setLeft((x) => (x == null ? x : x - 1)), 1000); return () => clearTimeout(t);
  });
  const answer = async (key: string) => {
    if (chosen || res) return; setChosen(key);
    const r = await check(item.seq, { answer: key });
    if (!r) { setChosen(null); return; }
    setRes(r);
    const el = refs.current[key];
    if (r.correct && el) { const [x, y] = center(el); burst(x, y, ['#ffd166', '#fff', '#ff8a3d', '#5aa8ff'], 40, 7); }
    scored(r.correct, el);
  };
  const right = res?.key?.correct as string | undefined;
  const timedOut = !!res && !chosen;
  return <>
    <p className="ua-q">{c.stem}</p>
    {(c.assets || []).map((a: any, k: number) => <img key={k} className="ua-img" src={a.url} alt={a.alt || 'Soru görseli'} />)}
    {timed ? <div className="ua-timer"><button type="button" className="ua-ghost" aria-pressed={timerOn} onClick={() => setTimerOn(!timerOn)}>{timerOn ? `⏱ ${left} sn · süreyi kapat` : 'Süre kapalı'}</button></div> : null}
    <div className={cards ? 'ua-cards' : 'ua-arena'}>
      {options.map((o, k) => {
        const state = res ? (o.key === chosen ? (res.correct ? 'hit' : 'wrong') : o.key === right ? 'reveal' : 'dim') : '';
        const style = cards ? undefined : { left: `${spots.at(k)?.[0] ?? 10}%`, top: `${spots.at(k)?.[1] ?? 10}%`, ['--d' as any]: `${motion.at(k)?.d}s`, ['--x' as any]: `${motion.at(k)?.x}px`, ['--y' as any]: `${motion.at(k)?.y}px`, animationDelay: `${motion.at(k)?.delay}s` };
        return <button key={o.key} ref={(el) => { refs.current[o.key] = el; }} type="button" className={`${cards ? 'ua-card' : 'ua-meteor'} ${state}`} style={style} disabled={!!chosen || !!res} onClick={() => void answer(o.key)} aria-label={`${o.key}) ${o.text}`}>
          {cards ? <><b>{o.key}</b><span>{o.text}</span></> : <><i className="tail" /><i className="rock" /><span>{o.text}</span></>}
        </button>;
      })}
    </div>
    <div className="ua-feedback" aria-live="polite">
      {res && (res.correct ? <span className="good">✓ Doğru!</span> : timedOut ? <span className="bad">Süre doldu; bu soru boş sayılır.</span> : <span className="bad">Doğru cevap {right ? `${right} seçeneği; parlıyor` : 'işaretlendi'}.</span>)}
      {res?.explanation && <span className="why">{res.explanation}</span>}
      {res ? <NextButton last={last} busy={busy} onClick={next} /> : !chosen && <button type="button" className="ua-ghost" onClick={next} disabled={busy}>{last ? 'Boş bırak, bitir' : 'Boş bırak, geç'}</button>}
    </div>
  </>;
}

/* ---------- Takımyıldız ---------- */
function Sky({ item, check, scored, say, next, last, busy }: GameProps & { say: (m: '' | 'happy' | 'oops', t: string) => void }) {
  const c = item.content || {};
  const L: any[] = c.left || [], R: any[] = c.right || [];
  const [links, setLinks] = useState<[string, string][]>([]);
  const [picked, setPicked] = useState<string | null>(null);
  const [res, setRes] = useState<Check | null>(null);
  const [temp, setTemp] = useState<[number, number, number, number] | null>(null);
  const [, redraw] = useState(0);
  const sky = useRef<HTMLDivElement>(null);
  const el = (side: 'L' | 'R', id: string) => sky.current?.querySelector(`[data-side="${side}"][data-id="${id.replace(/["\\]/g, '\\$&')}"] .dot`) as HTMLElement | null;
  const pt = (side: 'L' | 'R', id: string): [number, number] => { const s = sky.current?.getBoundingClientRect(), d = el(side, id)?.getBoundingClientRect(); return s && d ? [d.left + d.width / 2 - s.left, d.top + d.height / 2 - s.top] : [0, 0]; };
  useEffect(() => { const f = () => redraw((x) => x + 1); addEventListener('resize', f); const t = setTimeout(f, 60); return () => { removeEventListener('resize', f); clearTimeout(t); }; }, []);
  const partnerOf = (l: string) => links.find((p) => p[0] === l)?.[1];
  const ownerOf = (r: string) => links.find((p) => p[1] === r)?.[0];
  const chooseLeft = (id: string) => { if (res) return; if (partnerOf(id)) { setLinks(links.filter((p) => p[0] !== id)); setPicked(null); sfx.tap(); return; } setPicked(id); sfx.tap(); };
  const chooseRight = (id: string) => {
    if (res) return;
    if (!picked) { const o = ownerOf(id); if (o) { setLinks(links.filter((p) => p[1] !== id)); sfx.tap(); } return; }
    const nextLinks = [...links.filter((p) => p[0] !== picked && p[1] !== id), [picked, id] as [string, string]];
    setLinks(nextLinks); setPicked(null); sfx.tap();
    const [x, y] = center(el('R', id)); burst(x, y, ['#cfe0ff', '#fff'], 8, 2, 0.05);
    if (nextLinks.length === L.length) say('', 'Hepsi bağlandı. Hazırsan kontrol et!');
  };
  const onDown = (e: React.PointerEvent) => {
    const s = (e.target as HTMLElement).closest('.ua-star') as HTMLElement | null; if (!s || res) return;
    if (s.dataset.side === 'L') { chooseLeft(s.dataset.id!); if (!partnerOf(s.dataset.id!)) { const p = pt('L', s.dataset.id!); setTemp([p[0], p[1], p[0], p[1]]); } }
    else chooseRight(s.dataset.id!);
  };
  const onMove = (e: React.PointerEvent) => { if (!temp || !sky.current) return; const b = sky.current.getBoundingClientRect(); setTemp([temp[0], temp[1], e.clientX - b.left, e.clientY - b.top]); };
  const onUp = (e: React.PointerEvent) => {
    if (!temp) return; setTemp(null);
    const t = (document.elementFromPoint?.(e.clientX, e.clientY) as HTMLElement | null)?.closest('.ua-star') as HTMLElement | null;
    if (t && t.dataset.side === 'R') chooseRight(t.dataset.id!);
  };
  const submit = async () => {
    const r = await check(item.seq, { pairs: links }); if (!r) return; setRes(r);
    const key: [string, string][] = r.key?.pairs || [];
    let good = 0; for (const [l, rr] of links) if (key.some((k) => k[0] === l && k[1] === rr)) { good++; const [x, y] = center(el('R', rr)); burst(x, y, ['#3ee08f', '#fff', '#b69cff'], 16, 4, 0.05); }
    scored(r.correct, sky.current, true);
    say(r.correct ? 'happy' : 'oops', r.correct ? 'Takımyıldız tamam! Hiç hata yapmadın.' : `${good}/${L.length} bağlantı doğru. Yeşil kesikli çizgiler doğru eşleri gösteriyor.`);
  };
  const key: [string, string][] = res?.key?.pairs || [];
  const ok = (l: string, r: string) => key.some((k) => k[0] === l && k[1] === r);
  return <>
    <p className="ua-q">{c.prompt || 'Kavramları eşleriyle birleştir'}</p>
    <div ref={sky} className={`ua-sky${res?.correct ? ' glow' : ''}`} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => setTemp(null)}>
      <svg aria-hidden="true">
        {links.map(([l, r]) => { const a = pt('L', l), b = pt('R', r); return <line key={`${l}-${r}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} className={res ? (ok(l, r) ? 'ok' : 'no') : 'set'} />; })}
        {res && !res.correct && key.filter(([l, r]) => !links.some((p) => p[0] === l && p[1] === r)).map(([l, r]) => { const a = pt('L', l), b = pt('R', r); return <line key={`k-${l}-${r}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} className="key" />; })}
        {temp && <line x1={temp[0]} y1={temp[1]} x2={temp[2]} y2={temp[3]} className="temp" />}
      </svg>
      <div className="ua-col">{L.map((x) => <button key={x.id} type="button" className={`ua-star${picked === x.id ? ' picked' : ''}${partnerOf(x.id) ? ' linked' : ''}`} data-side="L" data-id={x.id} onClick={(e) => { if (e.detail === 0) chooseLeft(x.id); }} aria-pressed={picked === x.id} disabled={!!res}><i className="dot" /><span>{x.text}</span></button>)}</div>
      <div className="ua-col right">{R.map((x) => <button key={x.id} type="button" className={`ua-star${ownerOf(x.id) ? ' linked' : ''}`} data-side="R" data-id={x.id} onClick={(e) => { if (e.detail === 0) chooseRight(x.id); }} disabled={!!res}><i className="dot" /><span>{x.text}</span></button>)}</div>
    </div>
    <p className="ua-hint">{res ? '' : picked ? 'Şimdi sağdan eşini seç.' : 'Soldan bir yıldız seç, sonra sağdaki eşine dokun ya da sürükle. Bağlı yıldıza dokunursan bağ çözülür.'}</p>
    <div className="ua-feedback" aria-live="polite">
      {res ? <><span className={res.correct ? 'good' : 'bad'}>{res.correct ? '✓ Takımyıldız tamam!' : `Kısmen doğru: %${Math.round((res.partial || 0) * 100)}`}</span>{res.explanation && <span className="why">{res.explanation}</span>}<NextButton last={last} busy={busy} onClick={next} label="Sonraki takımyıldız" /></>
        : links.length === L.length && L.length > 0 ? <NextButton last={false} busy={busy} onClick={() => void submit()} label="✨ Kontrol et" />
          : <button type="button" className="ua-ghost" onClick={next} disabled={busy}>{last ? 'Boş bırak, bitir' : 'Boş bırak, geç'}</button>}
    </div>
  </>;
}

/* ---------- Roket Montajı ---------- */
function Rocket({ item, check, scored, say, next, last, busy }: GameProps & { say: (m: '' | 'happy' | 'oops', t: string) => void }) {
  const c = item.content || {};
  const parts0: any[] = c.items || [];
  const n = parts0.length;
  const [placed, setPlaced] = useState<(string | null)[]>(() => Array(n).fill(null));
  const [res, setRes] = useState<Check | null>(null);
  const [phase, setPhase] = useState<'' | 'bad' | 'ignite' | 'launch'>('');
  const rocket = useRef<HTMLDivElement>(null);
  const slots = useRef<HTMLDivElement>(null);
  const textOf = (id: string | null) => parts0.find((p) => p.id === id)?.text ?? '';
  const put = (id: string) => { if (res) return; const k = placed.indexOf(null); if (k < 0) return; const a = [...placed]; a[k] = id; setPlaced(a); sfx.tap(); const [x, y] = center(slots.current?.children[k] || null); burst(x, y, ['#cfe0ff', '#fff'], 8, 2, 0.05); };
  const takeBack = (k: number) => { if (res || placed[k] == null) return; const a = [...placed]; a[k] = null; setPlaced(a); sfx.tap(); };
  const full = placed.every((x) => x != null);
  const launch = () => {
    setPhase('ignite'); sfx.launch();
    let t = 0; const puff = setInterval(() => { const f = rocket.current?.querySelector('.flame')?.getBoundingClientRect(); if (f) for (let k = 0; k < 3; k++) smoke(f.left + f.width / 2, f.bottom); if (++t > 40) clearInterval(puff); }, 45);
    setTimeout(() => { if (!rocket.current?.isConnected) return; setPhase('launch'); const [x, y] = center(rocket.current); burst(x, y + 80, ['#ffd166', '#ff8a3d', '#fff'], 30, 5); }, 600);
  };
  const submit = async () => {
    const r = await check(item.seq, { order: placed }); if (!r) return;
    setRes(r); scored(r.correct, rocket.current, true);
    if (r.correct) { say('happy', 'Sistemler hazır… 3, 2, 1, ateşle!'); launch(); }
    else { setPhase('bad'); say('oops', 'Bazı parçalar yanlış yerdeydi. Yeşil gösterilen doğru sıra; bir dahakine roket senin!'); setTimeout(() => { if (rocket.current?.isConnected) setPhase(''); }, 600); }
  };
  const keyOrder: string[] = res?.key?.order || [];
  const shown = res && !res.correct ? keyOrder : placed;
  return <>
    <p className="ua-q">{c.prompt || 'Doğru sıraya diz (ilk adım en alta)'}</p>
    <div className="ua-hangar">
      <div className="ua-parts">{parts0.map((p) => <button key={p.id} type="button" className={`ua-part${placed.includes(p.id) ? ' used' : ''}`} onClick={() => put(p.id)} disabled={!!res || placed.includes(p.id)}>{p.text}</button>)}</div>
      <div>
        <div ref={rocket} className={`ua-rocket ${phase === 'ignite' || phase === 'launch' ? 'ignite' : ''} ${phase === 'launch' ? 'launch' : ''}`}>
          <div className="nose" />
          <div ref={slots} className="slots">{shown.map((id, k) => {
            const good = res ? (res.correct || placed.at(k) === keyOrder.at(k)) : false;
            return <button key={k} type="button" className={`slot${id != null ? ' filled' : ''}${res ? (good ? ' lock' : ' fixed') : ''}${phase === 'bad' && !good ? ' bad' : ''}`} onClick={() => takeBack(k)} disabled={!!res} aria-label={`${k + 1}. kat: ${id != null ? textOf(id) : 'boş'}`}>
              <b>{k + 1}</b><span>{id != null ? textOf(id) : k === placed.indexOf(null) ? 'Sıradaki parça' : ''}</span>
            </button>;
          })}</div>
          <div className="fins" /><div className="flame" />
        </div>
        <div className="ua-pad" />
      </div>
    </div>
    <div className="ua-feedback" aria-live="polite">
      {res ? <><span className={res.correct ? 'good' : 'bad'}>{res.correct ? '🚀 Roket yörüngede!' : `Kısmen doğru: %${Math.round((res.partial || 0) * 100)} · doğru sıra roketin üzerinde`}</span>{res.explanation && <span className="why">{res.explanation}</span>}<NextButton last={last} busy={busy} onClick={next} label="Yeni roket" /></>
        : full ? <NextButton last={false} busy={busy} onClick={() => void submit()} label="🚀 Kontrol et ve fırlat" />
          : <button type="button" className="ua-ghost" onClick={next} disabled={busy}>{last ? 'Boş bırak, bitir' : 'Boş bırak, geç'}</button>}
    </div>
  </>;
}

/* ---------- celebration with the server's own result ---------- */
function End({ result, best, title, outcome, onDetails }: { result: Session; best: number; title?: string; outcome?: any; onDetails: () => void }) {
  const r = result.session, total = r.itemCount || result.items.length, correct = r.correct || 0, xp = r.xp || 0;
  const [shownXp, setShownXp] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  // the count-up stops as soon as the screen is gone (left the page, or a test cleared it), so no update runs after it
  useEffect(() => { const t0 = performance.now(); let id = 0; const tick = (t: number) => { if (!box.current?.isConnected) return; const k = Math.min(1, (t - t0) / 1100); setShownXp(Math.round(xp * (1 - Math.pow(1 - k, 3)))); if (k < 1) id = requestAnimationFrame(tick); }; id = requestAnimationFrame(tick); return () => cancelAnimationFrame(id); }, [xp]);
  const pct = total ? correct / total : 0;
  return <div className="ua-end" ref={box}>
    <div className="ua-medal">★<small>ROZET</small></div>
    <h2>{pct >= 0.8 ? 'Muhteşem!' : pct >= 0.5 ? 'Çok iyi!' : 'Güzel başlangıç!'}</h2>
    <div className="ua-stats">
      <div><strong>{correct}/{total}</strong><span>doğru</span></div>
      <div><strong>{shownXp}</strong><span>XP kazandın</span></div>
      <div><strong>{best}</strong><span>en uzun seri</span></div>
    </div>
    <div className="ua-talk"><Nibiru mood="happy" /><p className="ua-bubble">{pct >= 0.8 ? `${title || 'Oyun'} rozetin hazır! Yarın yeni görevlerle buradayım.` : 'Kaçırdıklarını aralıklı tekrarla sana yeniden getireceğim.'}</p></div>
    <OwnRecord p={(result as any).progress} />
    <GoalLine goal={(result as any).progress?.goal} />
    <Reflection sessionId={r.id} initial={r.reflection} />
    {correct > 0 && <p className="ua-small">Gezegenine {correct} yeni parça eklendi; Öğrenme Evreni ana sayfasında görebilirsin.</p>}
    {outcome?.code && <p className="ua-earned">Bu oyunla çalıştığın kazanım: <b>{outcome.code}</b> {outcome.title}. Cevapların bu kazanımın kanıtı olarak karnene işlendi.</p>}
    <p className="ua-small">XP bir ödüldür; karnende yalnız doğru, yanlış ve boşların sayılır.</p>
    <div className="ua-row"><Link className="ua-next" to="/evren">Haritaya dön</Link><button type="button" className="ua-ghost" onClick={onDetails}>Cevapları gör</button></div>
  </div>;
}

type Say = { say: (m: '' | 'happy' | 'oops', t: string) => void };
const PLANETS = ['#ff8a3d', '#5aa8ff', '#3ee08f', '#b69cff', '#ffd166', '#ff6b7d', '#4dd4e6', '#f4a6ff'];

/* ---------- Gezegen Kartları (hafıza) ---------- */
function PlanetCards({ item, check, scored, say, next, last, busy }: GameProps & Say) {
  const c = item.content || {};
  const L: any[] = c.left || [], R: any[] = c.right || [];
  const deck = useMemo(() => shuffle([...L.map((x) => ({ ...x, side: 'L' as const })), ...R.map((x) => ({ ...x, side: 'R' as const }))]), [item.seq]);
  const [pairs, setPairs] = useState<[string, string][]>([]);
  const [open, setOpen] = useState<any[]>([]);
  const [res, setRes] = useState<Check | null>(null);
  const grid = useRef<HTMLDivElement>(null);
  const pairIndex = (cd: any) => pairs.findIndex((p) => (cd.side === 'L' ? p[0] : p[1]) === cd.id);
  const isOpen = (cd: any) => open.some((o) => o.id === cd.id && o.side === cd.side);
  const flip = (cd: any, el: HTMLElement) => {
    if (res) return;
    const k = pairIndex(cd);
    if (k >= 0) { setPairs(pairs.filter((_, j) => j !== k)); sfx.tap(); return; }
    if (isOpen(cd) || open.length >= 2) return;
    sfx.tap(); const now = [...open, cd];
    if (now.length < 2) { setOpen(now); return; }
    const [a, b] = now;
    if (a.side === b.side) { setOpen(now); say('oops', 'İki kart aynı türden; bir terim ve bir tanım seçmelisin.'); setTimeout(() => setOpen([]), 800); return; }
    const l = a.side === 'L' ? a : b, r = a.side === 'L' ? b : a;
    const nextPairs = [...pairs, [l.id, r.id] as [string, string]];
    setPairs(nextPairs); setOpen([]);
    const [x, y] = center(el); burst(x, y, [PLANETS[nextPairs.length % PLANETS.length], '#fff'], 14, 3, 0.04);
    say('', nextPairs.length === L.length ? 'Bütün kartlar eşlendi. Hazırsan kontrol et!' : `${nextPairs.length}. çift yörüngede.`);
  };
  const submit = async () => {
    const r = await check(item.seq, { pairs }); if (!r) return; setRes(r);
    scored(r.correct, grid.current, true);
    say(r.correct ? 'happy' : 'oops', r.correct ? 'Bütün gezegenler doğru eşini buldu!' : 'Kırmızı kartların eşi yanlıştı; doğru eşler aşağıda.');
    if (r.correct) { const [x, y] = center(grid.current); burst(x, y, PLANETS, 50, 7); }
  };
  const key: [string, string][] = res?.key?.pairs || [];
  const textOf = (side: 'L' | 'R', id: string) => (side === 'L' ? L : R).find((x) => x.id === id)?.text ?? '';
  return <>
    <p className="ua-q">{c.prompt || 'Eş kartları bul'}</p>
    <div ref={grid} className={`am-cards${res?.correct ? ' win' : ''}`} data-n={deck.length}>
      {deck.map((cd) => {
        const k = pairIndex(cd), up = k >= 0 || isOpen(cd) || !!res;
        const p = k >= 0 ? pairs[k] : null;
        const ok = res && p ? key.some((x) => x[0] === p[0] && x[1] === p[1]) : null;
        return <button key={`${cd.side}${cd.id}`} type="button" className={`am-card${up ? ' up' : ''}${k >= 0 ? ' paired' : ''}${ok === true ? ' ok' : ok === false ? ' no' : ''}`}
          style={k >= 0 ? { ['--pc' as any]: PLANETS[k % PLANETS.length] } : undefined} disabled={!!res} onClick={(e) => flip(cd, e.currentTarget)}
          aria-label={up ? `${cd.text}${k >= 0 ? `, ${k + 1}. çift` : ''}` : 'Kapalı kart'} aria-pressed={k >= 0}>
          <span className="am-in"><span className="am-back" aria-hidden="true"><i /></span><span className="am-front">{k >= 0 && <b>{k + 1}</b>}{cd.text}</span></span>
        </button>;
      })}
    </div>
    {res && !res.correct && <ul className="am-key">{key.map(([l, r]) => <li key={l}><b>{textOf('L', l)}</b> ↔ {textOf('R', r)}</li>)}</ul>}
    <div className="ua-feedback" aria-live="polite">
      {res ? <><span className={res.correct ? 'good' : 'bad'}>{res.correct ? '✓ Hepsi doğru!' : `Kısmen doğru: %${Math.round((res.partial || 0) * 100)}`}</span>{res.explanation && <span className="why">{res.explanation}</span>}<NextButton last={last} busy={busy} onClick={next} label="Yeni kartlar" /></>
        : pairs.length === L.length && L.length > 0 ? <NextButton last={false} busy={busy} onClick={() => void submit()} label="✨ Kontrol et" />
          : <button type="button" className="ua-ghost" onClick={next} disabled={busy}>{last ? 'Boş bırak, bitir' : 'Boş bırak, geç'}</button>}
    </div>
  </>;
}

/* ---------- Uzay Telsizi (boşluk doldurma) ---------- */
function Radio({ item, check, scored, say, next, last, busy }: GameProps & Say) {
  const c = item.content || {};
  const parts = String(c.text || '').split(/(\[[A-Za-z0-9_-]+\])/g);
  const ids = parts.map((p) => p.match(/^\[([A-Za-z0-9_-]+)\]$/)?.[1]).filter(Boolean) as string[];
  const [blanks, setBlanks] = useState<Record<string, string>>({});
  const [res, setRes] = useState<Check | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const filled = ids.every((id) => (blanks[id] || '').trim());
  const submit = async () => {
    const r = await check(item.seq, { blanks }); if (!r) return; setRes(r);
    scored(r.correct, box.current, true);
    say(r.correct ? 'happy' : 'oops', r.correct ? 'Mesaj tertemiz ulaştı! Üs seni duydu.' : 'Mesajın bir kısmı parazitli gitti; doğru kelimeler yeşil yazıldı.');
    if (r.correct) { const [x, y] = center(box.current); burst(x, y, ['#4dd4e6', '#fff', '#3ee08f'], 40, 6); }
  };
  const rules = res?.key?.blanks || {};
  return <>
    <p className="ua-q">{c.prompt || 'Kesik mesajı tamamla'}</p>
    <div ref={box} className={`am-radio${res ? (res.correct ? ' clear' : ' noisy') : ''}`}>
      <div className="am-wave" aria-hidden="true">{Array.from({ length: 24 }, (_, k) => <i key={k} style={{ animationDelay: `${(k % 8) * -0.12}s` }} />)}</div>
      <p className="am-msg"><span className="am-tag">📡 ÜS → GEMİ</span>{parts.map((p, k) => {
        const m = p.match(/^\[([A-Za-z0-9_-]+)\]$/); if (!m) return <span key={k}>{p}</span>;
        const id = m[1]; const ok = res ? looksRight(rules[id], blanks[id]) : null;
        return <span key={k} className={`am-slot${ok === true ? ' ok' : ok === false ? ' no' : ''}`}>
          <input aria-label={`Boşluk ${ids.indexOf(id) + 1}`} value={blanks[id] || ''} disabled={!!res} autoComplete="off" spellCheck={false} size={Math.max(6, (blanks[id] || '').length + 1)}
            onChange={(e) => setBlanks({ ...blanks, [id]: e.target.value })} onKeyDown={(e) => { if (e.key === 'Enter' && filled && !res) void submit(); }} />
          {ok === false && <small>{firstAccept(rules[id])}</small>}
        </span>;
      })}</p>
    </div>
    <div className="ua-feedback" aria-live="polite">
      {res ? <><span className={res.correct ? 'good' : 'bad'}>{res.correct ? '✓ Mesaj ulaştı!' : `Kısmen doğru: %${Math.round((res.partial || 0) * 100)}`}</span>{res.explanation && <span className="why">{res.explanation}</span>}<NextButton last={last} busy={busy} onClick={next} label="Yeni mesaj" /></>
        : filled ? <NextButton last={false} busy={busy} onClick={() => void submit()} label="📡 Gönder" />
          : <button type="button" className="ua-ghost" onClick={next} disabled={busy}>{last ? 'Boş bırak, bitir' : 'Boş bırak, geç'}</button>}
    </div>
  </>;
}

/* ---------- Yörünge Hesabı (adım adım) ---------- */
function Orbit({ item, check, scored, say, next, last, busy }: GameProps & Say) {
  const c = item.content || {};
  const steps: any[] = c.steps || [];
  const [vals, setVals] = useState<Record<string, string>>({});
  const [res, setRes] = useState<Check | null>(null);
  const space = useRef<HTMLDivElement>(null);
  const done = steps.filter((st, k) => (vals[st.id] || '').trim() && steps.slice(0, k).every((p) => (vals[p.id] || '').trim())).length;
  const rules = res?.key?.steps || {};
  const reached = res ? steps.findIndex((st) => !looksRight(rules[st.id], vals[st.id])) : -1;
  const level = res ? (reached < 0 ? steps.length : reached) : done;
  const submit = async () => {
    const r = await check(item.seq, { steps: vals }); if (!r) return; setRes(r);
    scored(r.correct, space.current, true);
    say(r.correct ? 'happy' : 'oops', r.correct ? 'Yörüngeye oturduk! Bütün hesaplar doğru.' : 'Roket bir adımda takıldı; doğru değer o adımın yanında.');
    if (r.correct) { sfx.launch(); const [x, y] = center(space.current); burst(x, y, ['#ffd166', '#5aa8ff', '#fff'], 50, 7); }
  };
  return <>
    <p className="ua-q">{c.problem}</p>
    <div className="am-orbit-wrap">
      <div ref={space} className={`am-orbit${res?.correct ? ' done' : ''}`} style={{ ['--lv' as any]: steps.length ? level / steps.length : 0 }} aria-hidden="true">
        {steps.map((_, k) => <i key={k} className={`ring${k < level ? ' lit' : ''}`} style={{ ['--k' as any]: (k + 1) / steps.length }} />)}
        <span className="planet" /><span className="arm"><span className="ship">🚀</span></span>
      </div>
      <ol className="am-steps">{steps.map((st, k) => {
        const open = k === 0 || (vals[steps[k - 1].id] || '').trim();
        const ok = res ? looksRight(rules[st.id], vals[st.id]) : null;
        return <li key={st.id} className={ok === true ? 'ok' : ok === false ? 'no' : ''}>
          <label><span>{k + 1}. {st.prompt}</span>
            <input inputMode="decimal" value={vals[st.id] || ''} disabled={!!res || !open} autoComplete="off" onChange={(e) => setVals({ ...vals, [st.id]: e.target.value })}
              onKeyDown={(e) => { if (e.key === 'Enter' && !res && done === steps.length) void submit(); }} /></label>
          {ok === false && <small>Doğrusu: {firstAccept(rules[st.id])}</small>}
        </li>;
      })}</ol>
    </div>
    <div className="ua-feedback" aria-live="polite">
      {res ? <><span className={res.correct ? 'good' : 'bad'}>{res.correct ? '🛰 Yörüngede!' : `Kısmen doğru: %${Math.round((res.partial || 0) * 100)}`}</span>{res.explanation && <span className="why">{res.explanation}</span>}<NextButton last={last} busy={busy} onClick={next} label="Yeni görev" /></>
        : done === steps.length && steps.length > 0 ? <NextButton last={false} busy={busy} onClick={() => void submit()} label="🚀 Hesabı kontrol et" />
          : <button type="button" className="ua-ghost" onClick={next} disabled={busy}>{last ? 'Boş bırak, bitir' : 'Boş bırak, geç'}</button>}
    </div>
  </>;
}

/* ---------- Kara Delik (final): every kind in one escape ---------- */
function BlackHole({ item, band, index, total, escaped, ...g }: GameProps & Say & { band: string; index: number; total: number; escaped: number }) {
  const pull = total ? Math.max(0, 1 - escaped / total) : 1;
  const inner = item.kind === 'QUESTION' ? <Meteor item={item} band={band === 'a' ? 'b' : band} timed={null} {...g} />
    : item.kind === 'PAIRS' ? (item.content?.mode === 'MEMORY' ? <PlanetCards item={item} {...g} /> : <Sky item={item} {...g} />)
      : item.kind === 'SEQUENCE' ? <Rocket item={item} {...g} />
        : item.kind === 'CLOZE' ? <Radio item={item} {...g} />
          : <Orbit item={item} {...g} />;
  return <div className="am-bh" style={{ ['--pull' as any]: pull }}>
    <div className="am-bh-bar" aria-label={`Kaçış: ${escaped} / ${total}`}>
      <span className="am-bh-hole" aria-hidden="true"><i /></span>
      <div className="am-bh-track"><i style={{ width: `${Math.round((escaped / Math.max(1, total)) * 100)}%` }} /><span className="am-bh-ship" style={{ left: `${Math.round((escaped / Math.max(1, total)) * 100)}%` }} aria-hidden="true">🛸</span></div>
      <small>{index + 1}/{total} · {escaped} doğru</small>
    </div>
    {inner}
  </div>;
}
