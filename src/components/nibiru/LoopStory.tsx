import { useState } from 'react';
import { BookOpen, FastForward, Gamepad2, PlayCircle } from 'lucide-react';
import { api } from '../../api';
import { VideoStoryPlayer, type Story } from '../videostory/VideoStoryPlayer';

/**
 * Nibiru fen döngüsü, step 1 (owner, 2 Dec 2026): the outcome's Videolu Hikâye, played inside the study. When it ends
 * the viewing is recorded for the loop (its first choices tell the teacher about misconceptions) and the student
 * moves on to the mini game. A story finished well in the last 30 days may be skipped.
 */
export function LoopStory({ loopId, story, onState, onError }: {
  loopId: string;
  story: { id: string; title: string; poster?: string | null; minutes?: number; skippable?: boolean };
  onState: (s: any) => void;
  onError: (m: string) => void;
}) {
  const [full, setFull] = useState<Story | null>(null);
  const [runId, setRunId] = useState('');
  const [busy, setBusy] = useState(false);
  const [next, setNext] = useState<any>(null);

  const start = async () => {
    setBusy(true); onError('');
    try {
      const r = await api<any>(`/api/video-stories/${encodeURIComponent(story.id)}`);
      const run = await api<any>(`/api/video-stories/${encodeURIComponent(story.id)}/runs`, { method: 'POST', body: '{}' });
      setFull(r.story); setRunId(run.runId);
    } catch (e: any) { onError(e?.message || 'Hikâye açılamadı.'); }
    setBusy(false);
  };
  const finished = async () => {
    try { setNext(await api<any>(`/api/nibiru/coach/loops/${encodeURIComponent(loopId)}/story-done`, { method: 'POST', body: JSON.stringify({ runId }) })); }
    catch (e: any) { onError(e?.message || 'Hikâye kaydedilemedi.'); }
  };
  const skip = async () => {
    setBusy(true); onError('');
    try { onState(await api<any>(`/api/nibiru/coach/loops/${encodeURIComponent(loopId)}/story-skip`, { method: 'POST', body: '{}' })); }
    catch (e: any) { onError(e?.message || 'Atlanamadı.'); setBusy(false); }
  };

  if (full && runId) return <section className="nl-card nl-story">
    <h2><BookOpen size={20} aria-hidden="true" /> {full.title}</h2>
    <VideoStoryPlayer story={full} runId={runId} onFinish={() => void finished()} />
    {next && <div className="nl-actions"><button type="button" className="primary" onClick={() => onState(next)}><Gamepad2 size={16} aria-hidden="true" /> Hikâye bitti, mini oyuna geç</button></div>}
  </section>;

  return <section className="nl-card nl-story-intro">
    <h2><PlayCircle size={20} aria-hidden="true" /> Önce Nibiru Hoca ile kazanımın hikâyesini izle</h2>
    {story.poster && <img className="nl-story-poster" src={story.poster} alt="" />}
    <p><b>{story.title}</b>{story.minutes ? ` · yaklaşık ${story.minutes} dk` : ''}. Hikâye arada durup sana soru sorar; seçimlerin hikâyeyi değiştirir. Hikâyeden sonra mini oyun, en sonda 5 soruluk mini test var.</p>
    <div className="nl-actions">
      <button type="button" className="primary" disabled={busy} onClick={() => void start()}><PlayCircle size={16} aria-hidden="true" /> {busy ? 'Hazırlanıyor…' : 'Hikâyeyi başlat'}</button>
      {story.skippable && <button type="button" className="ghost" disabled={busy} onClick={() => void skip()}><FastForward size={16} aria-hidden="true" /> Bu hikâyeyi yakın zamanda iyi bitirdim, oyuna geç</button>}
    </div>
  </section>;
}
