import { useCallback, useEffect, useRef, useState } from 'react';
import { Maximize2, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { api } from '../../api';
import './video-story.css';

/**
 * Videolu Hikâye oynatıcısı (owner, 1 Dec 2026). Our own videos, so questions open right on the picture:
 *  - at a cue the video stops and asks; right → a burst and the story goes on; wrong the first time → "bu kısmı bir
 *    daha izleyelim" and the part is played again; wrong again → the answer and why, then on;
 *  - at a scene's end a decision picks the next scene (Black Mirror style); a misconception path shows why, then rejoins;
 *  - no skipping past a question; the next possible scenes are loaded ahead so a choice plays at once.
 * The server checks every answer; this file never knows the key.
 */
export type StoryCue = { id: string; at: number; rewindTo: number; kind: 'CHOICE' | 'CLOZE' | 'LETTERS' | 'NUMBER' | 'SEQUENCE' | 'STEPS'; prompt: string; public: any; voice?: string | null };
export type StoryScene = { title: string; media: string; poster: string | null; duration: number; next: string | null; end: boolean; cues: StoryCue[]; decision: { id: string; prompt: string; voice?: string | null; options: { id: string; text: string; to: string }[] } | null };
export type Story = { id: string; title: string; summary?: string; note?: string | null; graph: { start: string; scenes: Record<string, StoryScene>; reactions?: { right?: string[]; second?: string; wrong?: string; reveal?: string; end?: string } | null } };
type Check = { correct: boolean; tries: number; reveal: { answer: string | null; explain: string | null; voice?: string | null } | null };

/** Nibiru speaks: one voice at a time; a new line stops the old one; muted means silent. */
let voice: HTMLAudioElement | null = null; let queue: string[] = [];
export function hush() { queue = []; try { voice?.pause(); } catch { /* none */ } }
export function say(srcs: Array<string | null | undefined>, muted: boolean, delay = 0) {
  hush(); if (muted) return;
  queue = srcs.filter(Boolean) as string[];
  const next = () => { const src = queue.shift(); if (!src) return; try { voice = voice || new Audio(); voice.src = src; voice.onended = next; void voice.play().catch(() => undefined); } catch { /* no audio here */ } };
  if (delay) setTimeout(next, delay); else next();
}
type Phase = 'ready' | 'playing' | 'paused' | 'cue' | 'decision' | 'end';

const blobs = new Map<string, Promise<string>>();
const load = (src: string) => { if (!blobs.has(src)) blobs.set(src, fetch(src).then((r) => (r.ok ? r.blob() : Promise.reject(new Error('video')))).then((b) => URL.createObjectURL(b)).catch(() => src)); return blobs.get(src)!; };

let audio: AudioContext | null = null;
function tone(kind: 'right' | 'wrong' | 'choose', muted: boolean) {
  if (muted) return;
  try {
    audio = audio || new (window.AudioContext || (window as any).webkitAudioContext)();
    const notes = kind === 'right' ? [523.25, 659.25, 783.99, 1046.5] : kind === 'wrong' ? [311.13, 233.08] : [440, 660];
    notes.forEach((f, i) => { const o = audio!.createOscillator(), g = audio!.createGain(), t = audio!.currentTime + i * (kind === 'wrong' ? .18 : .09);
      o.type = kind === 'wrong' ? 'triangle' : 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.16, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + .35);
      o.connect(g).connect(audio!.destination); o.start(t); o.stop(t + .4); });
  } catch { /* no sound here */ }
}

export function VideoStoryPlayer({ story, runId, onFinish }: { story: Story; runId: string; onFinish: (summary: any) => void }) {
  const g = story.graph;
  const video = useRef<HTMLVideoElement>(null), box = useRef<HTMLDivElement>(null);
  const [sceneId, setSceneId] = useState(g.start);
  const [src, setSrc] = useState('');
  const srcScene = useRef(''), readyScene = useRef('');
  const [phase, setPhase] = useState<Phase>('ready');
  const [t, setT] = useState(0);
  const [muted, setMuted] = useState(false);
  const [cue, setCue] = useState<StoryCue | null>(null);
  const [done, setDone] = useState<Record<string, boolean>>({});   // cues finished in this viewing
  const [retry, setRetry] = useState<Record<string, boolean>>({}); // cues waiting for the second try
  const [stars, setStars] = useState(0);
  const [burst, setBurst] = useState(0);
  const [finished, setFinished] = useState(false);
  const scene = g.scenes[sceneId];
  const doneRef = useRef(done); doneRef.current = done;

  // this scene now, and every scene it can lead to next, so a choice plays without waiting
  useEffect(() => {
    let live = true; void load(scene.media).then((u) => { if (live) { srcScene.current = sceneId; setSrc(u); } });
    for (const to of [scene.next, ...(scene.decision?.options.map((o) => o.to) || [])]) if (to && g.scenes[to]) void load(g.scenes[to].media);
    return () => { live = false; };
  }, [sceneId]); // eslint-disable-line react-hooks/exhaustive-deps

  const play = useCallback(() => { const v = video.current; if (!v) return; void v.play().then(() => setPhase('playing')).catch(() => setPhase('paused')); }, []);
  useEffect(() => { if (src && phase !== 'ready') play(); }, [src]); // eslint-disable-line react-hooks/exhaustive-deps

  // watch the clock: stop exactly at an unanswered question; no running past one
  useEffect(() => {
    if (phase !== 'playing') return;
    let raf = 0;
    const tick = () => {
      const v = video.current; if (!v) return;
      if (readyScene.current !== sceneId) { raf = requestAnimationFrame(tick); return; }   // the next scene is still loading
      setT(v.currentTime);
      const due = scene.cues.find((c) => !doneRef.current[c.id] && v.currentTime >= c.at);
      if (due) { v.pause(); v.currentTime = Math.min(v.currentTime, due.at + .05); setCue(due); setPhase('cue'); return; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase, sceneId]); // eslint-disable-line react-hooks/exhaustive-deps

  const ended = async () => {
    if (scene.decision) { setPhase('decision'); return; }
    if (scene.next) { setSceneId(scene.next); setT(0); setPhase('playing'); return; }
    setPhase('end');
    if (!finished) { setFinished(true); try { const r = await api<any>(`/api/video-stories/runs/${runId}/finish`, { method: 'POST', body: '{}' }); onFinish(r.summary); } catch { onFinish(null); } }
  };
  const choose = async (o: { id: string; to: string }) => {
    tone('choose', muted); hush();
    try { await api(`/api/video-stories/runs/${runId}/choice`, { method: 'POST', body: JSON.stringify({ decisionId: scene.decision!.id, optionId: o.id }) }); } catch { /* the story still goes on */ }
    setSceneId(o.to); setT(0); setPhase('playing');
  };
  const cueDone = (c: StoryCue, right: boolean, firstTry: boolean) => {
    hush();
    setDone((d) => ({ ...d, [c.id]: true })); setRetry((r) => ({ ...r, [c.id]: false }));
    if (right && firstTry) setStars((s) => s + 1);
    setCue(null); play();
  };
  const rewatch = (c: StoryCue) => { hush(); const v = video.current; setRetry((r) => ({ ...r, [c.id]: true })); setCue(null); if (v) v.currentTime = Math.max(0, c.rewindTo); play(); };
  const back10 = () => { const v = video.current; if (!v) return; v.currentTime = Math.max(0, v.currentTime - 10); setT(v.currentTime); };
  const toggle = () => { const v = video.current; if (!v) return; if (phase === 'playing') { v.pause(); setPhase('paused'); } else if (phase === 'paused' || phase === 'ready') play(); };
  const full = () => { const el = box.current as any; try { (document.fullscreenElement ? document.exitFullscreen() : el?.requestFullscreen?.())?.catch?.(() => undefined); } catch { /* not offered */ } };
  const explore = (decisionScene: string) => { setSceneId(decisionScene); setPhase('decision'); };
  useEffect(() => { if (video.current) video.current.muted = muted; }, [muted, src]);
  useEffect(() => { if (muted) hush(); }, [muted]);
  useEffect(() => () => hush(), []);
  useEffect(() => {
    if (phase === 'cue' && cue) say([cue.voice], muted, 200);
    else if (phase === 'decision' && scene.decision) say([scene.decision.voice], muted, 300);
    else if (phase === 'end') say([g.reactions?.end], muted, 400);
  }, [phase, cue?.id, sceneId]); // eslint-disable-line react-hooks/exhaustive-deps

  const total = Object.values(g.scenes).reduce((n, s) => n + s.cues.length, 0);
  return <div className={`vs${phase === 'cue' || phase === 'decision' ? ' asking' : ''}`} ref={box}>
    <div className="vs-stage">
      <video ref={video} src={src || undefined} poster={scene.poster || undefined} playsInline preload="auto" onEnded={() => { if (readyScene.current === sceneId) void ended(); }} onLoadedData={() => { readyScene.current = srcScene.current; }}
        onClick={toggle} aria-label={`${story.title}: ${scene.title}`} />
      <div className="vs-top" style={{ justifyContent: 'flex-end' }}><span className="vs-stars" aria-label={`${stars} yıldız`}>★ {stars}<small>/{total}</small></span></div>
      {phase === 'ready' && <button type="button" className="vs-start" onClick={play}><Play size={34} aria-hidden="true" /><b>Hikâyeyi başlat</b><small>{story.summary}</small></button>}
      {burst > 0 && <div className="vs-burst" key={burst} aria-hidden="true">{Array.from({ length: 14 }, (_, i) => <i key={i} style={{ ['--a' as any]: `${i * 25.7}deg` }} />)}</div>}
      {phase === 'cue' && cue && <CueCard key={cue.id + (retry[cue.id] ? '2' : '1')} cue={cue} runId={runId} second={!!retry[cue.id]} muted={muted}
        onRight={(first) => { setBurst((b) => b + 1); tone('right', muted); setTimeout(() => setBurst(0), 1200); const r = g.reactions || {}; say([first ? (r.right || [])[Math.floor(Math.random() * (r.right || []).length)] : r.second], muted, 450); return first; }}
        onWrong={(res) => { tone('wrong', muted); const r = g.reactions || {}; say(res.reveal ? [r.reveal, res.reveal.voice] : [r.wrong], muted, 500); }} onDone={cueDone} onRewatch={rewatch} />}
      {phase === 'decision' && scene.decision && <div className="vs-decision" role="dialog" aria-label={scene.decision.prompt}>
        <p>Sen karar ver</p><h2>{scene.decision.prompt}</h2>
        <div className="vs-choices">{scene.decision.options.map((o, k) => <button key={o.id} type="button" className={`vs-choice c${k % 4}`} onClick={() => void choose(o)}><b>{String.fromCharCode(65 + k)}</b>{o.text}</button>)}</div>
        <small>Seçimin hikâyeyi değiştirir.</small>
      </div>}
      {phase === 'end' && <Ending story={story} stars={stars} total={total} onExplore={explore} onReplay={() => { setDone({}); setRetry({}); setStars(0); setSceneId(g.start); setT(0); setPhase('ready'); }} />}
    </div>
    <div className="vs-bar">
      <button type="button" onClick={toggle} disabled={phase === 'cue' || phase === 'decision' || phase === 'end'} aria-label={phase === 'playing' ? 'Durdur' : 'Oynat'}>{phase === 'playing' ? <Pause size={20} /> : <Play size={20} />}</button>
      <button type="button" onClick={back10} disabled={phase === 'cue' || phase === 'decision' || phase === 'end'} aria-label="10 saniye geri"><RotateCcw size={20} /></button>
      <div className="vs-track" aria-hidden="true"><i style={{ width: `${Math.min(100, (t / scene.duration) * 100)}%` }} />{scene.cues.map((c) => <span key={c.id} className={done[c.id] ? 'on' : ''} style={{ left: `${(c.at / scene.duration) * 100}%` }}>★</span>)}</div>
      <button type="button" onClick={() => setMuted((m) => !m)} aria-label={muted ? 'Sesi aç' : 'Sesi kapat'}>{muted ? <VolumeX size={20} /> : <Volume2 size={20} />}</button>
      <button type="button" onClick={full} aria-label="Tam ekran"><Maximize2 size={20} /></button>
    </div>
  </div>;
}

function Ending({ story, stars, total, onExplore, onReplay }: { story: Story; stars: number; total: number; onExplore: (scene: string) => void; onReplay: () => void }) {
  const decisions = Object.entries(story.graph.scenes).filter(([, s]) => s.decision);
  return <div className="vs-end">
    <div className="vs-end-stars" aria-label={`${total} sorudan ${stars} tanesi ilk denemede doğru`}>{Array.from({ length: total }, (_, i) => <i key={i} className={i < stars ? 'on' : ''}>★</i>)}</div>
    <h2>{stars === total ? 'Muhteşem! Hepsi ilk denemede doğru.' : stars >= total / 2 ? 'Harika iş çıkardın!' : 'Hikâyeyi bitirdin!'}</h2>
    <p>{total} sorudan {stars} tanesini ilk denemede bildin. Sonuç kazanım gezegenine işlendi.</p>
    <div className="vs-end-acts">{decisions.map(([id, s]) => <button key={id} type="button" onClick={() => onExplore(id)}>Öbür yolu keşfet: “{s.decision!.prompt}”</button>)}
      <button type="button" onClick={onReplay}>Baştan izle</button></div>
  </div>;
}

function CueCard({ cue, runId, second, onRight, onWrong, onDone, onRewatch }: { cue: StoryCue; runId: string; second: boolean; muted: boolean;
  onRight: (first: boolean) => boolean; onWrong: (r: Check) => void; onDone: (c: StoryCue, right: boolean, firstTry: boolean) => void; onRewatch: (c: StoryCue) => void }) {
  const [res, setRes] = useState<Check | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const send = async (response: any) => {
    if (busy || res) return; setBusy(true); setErr('');
    try {
      const r = await api<any>(`/api/video-stories/runs/${runId}/check`, { method: 'POST', body: JSON.stringify({ cueId: cue.id, response }) });
      setRes(r); if (r.correct) onRight(r.tries === 1); else onWrong(r);
    } catch (e: any) { setErr(e?.message || 'Gönderilemedi, tekrar dene.'); }
    setBusy(false);
  };
  const right = !!res?.correct, last = !!res && !res.correct && !!res.reveal;
  return <div className={`vs-cue${res ? (right ? ' right' : ' wrong') : ''}`} role="dialog" aria-label={cue.prompt}>
    <p className="vs-cue-tag">{second ? 'İkinci deneme' : KIND[cue.kind]}</p>
    <h3>{cue.prompt}</h3>
    {!res && <CueInput cue={cue} busy={busy} onSend={(r) => void send(r)} />}
    {err && <p className="vs-err" role="alert">{err}</p>}
    {res && <div className="vs-result" aria-live="assertive">
      <b>{right ? (res.tries === 1 ? 'Harika! Doğru 🎉' : 'Bu sefer doğru! 👏') : last ? 'Doğrusu şöyle:' : 'Tam değil. Bu kısmı bir daha izleyelim mi?'}</b>
      {res.reveal?.answer && !right && <span className="vs-answer">{res.reveal.answer}</span>}
      {res.reveal?.explain && <span>{res.reveal.explain}</span>}
      <div className="vs-row">{right || last ? <button type="button" className="vs-go" onClick={() => onDone(cue, right, res.tries === 1)}>Hikâyeye devam ▶</button>
        : <button type="button" className="vs-go" onClick={() => onRewatch(cue)}>↺ Bu kısmı tekrar izle</button>}</div>
    </div>}
  </div>;
}
const KIND: Record<string, string> = { CHOICE: 'Seç', CLOZE: 'Boşluğu doldur', LETTERS: 'Harflerden kelime', NUMBER: 'Sonucu yaz', SEQUENCE: 'Cümleyi tamamla', STEPS: 'İşlem yap' };

function CueInput({ cue, busy, onSend }: { cue: StoryCue; busy: boolean; onSend: (r: any) => void }) {
  const p = cue.public || {};
  const [text, setText] = useState<Record<string, string>>({});
  const [picked, setPicked] = useState<number[]>([]);
  const go = <button type="submit" className="vs-go" disabled={busy}>{busy ? 'Kontrol ediliyor…' : 'Kontrol et'}</button>;
  if (cue.kind === 'CHOICE') return <div className="vs-opts">{(p.options || []).map((o: any) => <button key={o.key} type="button" disabled={busy} onClick={() => onSend({ answer: o.key })}><b>{o.key}</b>{o.text}</button>)}</div>;
  if (cue.kind === 'CLOZE') {
    const parts = String(p.text || '').split(/(\[[a-z0-9]+\])/g);
    return <form onSubmit={(e) => { e.preventDefault(); onSend({ blanks: text }); }}><p className="vs-cloze">{parts.map((x, i) => { const m = /^\[([a-z0-9]+)\]$/.exec(x); return m ? <input key={i} aria-label="Boşluk" autoFocus value={text[m[1]] || ''} onChange={(e) => setText({ ...text, [m[1]]: e.target.value })} /> : <span key={i}>{x}</span>; })}</p><div className="vs-row">{go}</div></form>;
  }
  if (cue.kind === 'NUMBER') return <form onSubmit={(e) => { e.preventDefault(); onSend({ value: text.v || '' }); }} className="vs-row"><input className="vs-num" inputMode="decimal" autoFocus aria-label="Sonuç" value={text.v || ''} onChange={(e) => setText({ v: e.target.value })} />{p.unit && <span className="vs-unit">{p.unit}</span>}{go}</form>;
  if (cue.kind === 'STEPS') return <form onSubmit={(e) => { e.preventDefault(); onSend({ steps: text }); }}><ol className="vs-steps">{(p.steps || []).map((s: any, i: number) => <li key={s.id}><label><span>{s.prompt}</span><input inputMode="decimal" autoFocus={i === 0} value={text[s.id] || ''} onChange={(e) => setText({ ...text, [s.id]: e.target.value })} /></label></li>)}</ol><div className="vs-row">{go}</div></form>;
  // LETTERS and SEQUENCE: tap pieces in order; tap a placed piece to take it back
  const pieces: string[] = cue.kind === 'LETTERS' ? (p.letters || []) : (p.items || []).map((x: any) => x.text);
  const ids: string[] = cue.kind === 'LETTERS' ? [] : (p.items || []).map((x: any) => x.id);
  const send = () => onSend(cue.kind === 'LETTERS' ? { word: picked.map((i) => pieces[i]).join('') } : { order: picked.map((i) => ids[i]) });
  return <div>
    <div className={`vs-slots ${cue.kind === 'LETTERS' ? 'letters' : 'words'}`} aria-label="Cevabın">{cue.kind === 'LETTERS'
      ? pieces.map((_, k) => <button key={k} type="button" className={picked[k] != null ? 'vs-on' : ''} onClick={() => picked[k] != null && setPicked(picked.filter((_, j) => j !== k))}>{picked[k] != null ? pieces[picked[k]] : ''}</button>)
      : picked.length ? picked.map((i, k) => <button key={k} type="button" className="vs-on" onClick={() => setPicked(picked.filter((_, j) => j !== k))}>{pieces[i]}</button>) : <span className="vs-hint">Parçalara sırayla dokun</span>}</div>
    <div className={`vs-tiles ${cue.kind === 'LETTERS' ? 'letters' : 'words'}`}>{pieces.map((x, i) => <button key={i} type="button" disabled={picked.includes(i)} onClick={() => setPicked([...picked, i])}>{x}</button>)}</div>
    <div className="vs-row"><button type="button" className="vs-ghost" onClick={() => setPicked([])} disabled={!picked.length}>Temizle</button><button type="button" className="vs-go" disabled={busy || picked.length !== pieces.length} onClick={send}>{busy ? 'Kontrol ediliyor…' : 'Kontrol et'}</button></div>
  </div>;
}
