import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, CheckCircle2, ClipboardCheck, Gamepad2, LifeBuoy, PlayCircle } from 'lucide-react';
import { api } from '../../api';

/**
 * Nibiru planım (owner, 2 Dec 2026: "hikayeli videoları münferit öğrenci izleyemeyecek sistem ona başarısız olduğu
 * konularda uyarı verecek"). In Öğrenme Evreni: the studies Nibiru (or the teacher) opened for the student — the
 * running one first with its next step, then the finished ones. Shown only when there is something to show.
 */
const NEXT: Record<string, { label: string; icon: any }> = {
  STORY: { label: 'Hikâyeyi izle', icon: BookOpen },
  GAME: { label: 'Mini oyunu oyna', icon: Gamepad2 },
  MINI_TEST: { label: 'Mini teste geç', icon: ClipboardCheck },
  STUDY: { label: 'Çalışmaya devam et', icon: PlayCircle },
};
const DONE: Record<string, string> = { PASSED: 'Tamamlandı', TEACHER_REVIEW: 'Öğretmeninle çalışacaksın', CLOSED: 'Kapandı' };

export function NibiruPlanCard() {
  const [plan, setPlan] = useState<{ active: any[]; waiting: any[]; waitingMore: number; done: any[] } | null>(null);
  // owner, 2 Dec 2026: "Öğretmenimden iste" — a student may ask for a story study; the teacher approves
  const [ask, setAsk] = useState<any[]>([]);
  const [asking, setAsking] = useState(false);
  const [askMsg, setAskMsg] = useState('');
  const loadAsk = () => api<any>('/api/nibiru/requests').then((r) => setAsk(Array.isArray(r?.stories) ? r.stories : [])).catch(() => undefined);
  useEffect(() => { void loadAsk(); }, []);
  const request = async (storyId: string) => {
    setAskMsg('');
    try { await api('/api/nibiru/requests', { method: 'POST', body: JSON.stringify({ storyId }) }); setAskMsg('İsteğin öğretmenine gitti. Onaylayınca çalışma burada görünür.'); await loadAsk(); }
    catch (e: any) { setAskMsg(e?.message || 'İstek gönderilemedi.'); }
  };
  useEffect(() => {
    let live = true;
    api<any>('/api/nibiru/coach/plan').then((r) => { if (live && r && Array.isArray(r.active)) setPlan({ active: r.active, waiting: Array.isArray(r.waiting) ? r.waiting : [], waitingMore: Number(r.waitingMore || 0), done: Array.isArray(r.done) ? r.done : [] }); }).catch(() => undefined);
    return () => { live = false; };
  }, []);
  if ((!plan || (!plan.active.length && !plan.waiting.length && !plan.done.length)) && !ask.length) return null;
  const p = plan || { active: [], waiting: [], waitingMore: 0, done: [] };
  return <section className="panel nibiru-plan" aria-labelledby="np-h" style={{ display: 'grid', gap: 12 }}>
    <div><h2 id="np-h" className="um-h2" style={{ margin: 0 }}>Nibiru planım</h2>
      <p className="muted" style={{ margin: '4px 0 0' }}>Zorlandığın konular için Nibiru’nun hazırladığı çalışmalar: hikâye, mini oyun ve 5 soruluk mini test.</p></div>
    {p.active.map((l) => {
      const n = NEXT[l.step] || NEXT.STUDY; const Icon = n.icon;
      return <div key={l.id} style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', padding: 12, borderRadius: 16, border: '1px solid var(--line, #dfe5f2)' }}>
        {l.story?.poster && <img src={l.story.poster} alt="" style={{ width: 120, aspectRatio: '16/9', objectFit: 'cover', borderRadius: 10 }} />}
        <div style={{ flex: 1, minWidth: 200 }}>
          <strong>{l.outcome.code} · {l.outcome.title}</strong>
          <div className="muted" style={{ fontSize: 13 }}>{l.outcome.subjectName}{l.story ? ` · ${l.story.title}` : ''}{l.fromTeacher ? ` · öğretmenin verdi${l.dueAt ? `, son gün ${new Date(`${l.dueAt}T12:00:00`).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })}` : ''}` : ''}</div>
        </div>
        <Link className="primary" to={`/kazanim-calismasi/${encodeURIComponent(l.id)}`}><Icon size={16} aria-hidden="true" /> {n.label}</Link>
      </div>;
    })}
    {p.waiting.length > 0 && <div style={{ display: 'grid', gap: 6 }}>
      <strong style={{ fontSize: 14 }}>Sırada</strong>
      <ol style={{ margin: 0, paddingLeft: 20, display: 'grid', gap: 4 }}>{p.waiting.map((l) => <li key={l.id}>{l.outcome.code} · {l.outcome.title}</li>)}</ol>
      {p.waitingMore > 0 && <small className="muted">ve {p.waitingMore} çalışma daha. Nibiru bunları teker teker açar.</small>}
    </div>}
    {ask.length > 0 && <details>
      <summary style={{ cursor: 'pointer' }}>Öğretmenimden iste</summary>
      <p className="muted" style={{ margin: '6px 0' }}>Zorlandığın bir konunun hikâyeli çalışmasını öğretmeninden isteyebilirsin.</p>
      <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 6 }}>{ask.map((a) => <li key={a.storyId} style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <span style={{ flex: 1, minWidth: 200 }}>{a.outcome.code} · {a.title}</span>
        {a.pending ? <small className="muted">İstendi, öğretmenin yanıtı bekleniyor</small> : <button type="button" className="secondary" disabled={asking} onClick={() => { setAsking(true); void request(a.storyId).finally(() => setAsking(false)); }}>İste</button>}
      </li>)}</ul>
      {askMsg && <p role="status" style={{ margin: '6px 0 0' }}>{askMsg}</p>}
    </details>}
    {p.done.length > 0 && <details>
      <summary style={{ cursor: 'pointer' }}>Biten çalışmalar ({p.done.length})</summary>
      <ul style={{ listStyle: 'none', padding: 0, margin: '8px 0 0', display: 'grid', gap: 6 }}>{p.done.map((l) => <li key={l.id} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        {l.status === 'PASSED' ? <CheckCircle2 size={16} aria-hidden="true" color="#16a34a" /> : <LifeBuoy size={16} aria-hidden="true" />}
        <Link to={`/kazanim-calismasi/${encodeURIComponent(l.id)}`}>{l.outcome.code} · {l.outcome.title}</Link>
        <small className="muted">{DONE[l.status] || ''}{l.badge ? ' · rozet' : ''}</small>
      </li>)}</ul>
    </details>}
  </section>;
}
