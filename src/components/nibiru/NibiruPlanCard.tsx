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
  useEffect(() => {
    let live = true;
    api<any>('/api/nibiru/coach/plan').then((r) => { if (live && r && Array.isArray(r.active)) setPlan({ active: r.active, waiting: Array.isArray(r.waiting) ? r.waiting : [], waitingMore: Number(r.waitingMore || 0), done: Array.isArray(r.done) ? r.done : [] }); }).catch(() => undefined);
    return () => { live = false; };
  }, []);
  if (!plan || (!plan.active.length && !plan.waiting.length && !plan.done.length)) return null;
  return <section className="panel nibiru-plan" aria-labelledby="np-h" style={{ display: 'grid', gap: 12 }}>
    <div><h2 id="np-h" className="um-h2" style={{ margin: 0 }}>Nibiru planım</h2>
      <p className="muted" style={{ margin: '4px 0 0' }}>Zorlandığın konular için Nibiru’nun hazırladığı çalışmalar: hikâye, mini oyun ve 5 soruluk mini test.</p></div>
    {plan.active.map((l) => {
      const n = NEXT[l.step] || NEXT.STUDY; const Icon = n.icon;
      return <div key={l.id} style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', padding: 12, borderRadius: 16, border: '1px solid var(--line, #dfe5f2)' }}>
        {l.story?.poster && <img src={l.story.poster} alt="" style={{ width: 120, aspectRatio: '16/9', objectFit: 'cover', borderRadius: 10 }} />}
        <div style={{ flex: 1, minWidth: 200 }}>
          <strong>{l.outcome.code} · {l.outcome.title}</strong>
          <div className="muted" style={{ fontSize: 13 }}>{l.outcome.subjectName}{l.story ? ` · ${l.story.title}` : ''}</div>
        </div>
        <Link className="primary" to={`/kazanim-calismasi/${encodeURIComponent(l.id)}`}><Icon size={16} aria-hidden="true" /> {n.label}</Link>
      </div>;
    })}
    {plan.waiting.length > 0 && <div style={{ display: 'grid', gap: 6 }}>
      <strong style={{ fontSize: 14 }}>Sırada</strong>
      <ol style={{ margin: 0, paddingLeft: 20, display: 'grid', gap: 4 }}>{plan.waiting.map((l) => <li key={l.id}>{l.outcome.code} · {l.outcome.title}</li>)}</ol>
      {plan.waitingMore > 0 && <small className="muted">ve {plan.waitingMore} çalışma daha. Nibiru bunları teker teker açar.</small>}
    </div>}
    {plan.done.length > 0 && <details>
      <summary style={{ cursor: 'pointer' }}>Biten çalışmalar ({plan.done.length})</summary>
      <ul style={{ listStyle: 'none', padding: 0, margin: '8px 0 0', display: 'grid', gap: 6 }}>{plan.done.map((l) => <li key={l.id} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        {l.status === 'PASSED' ? <CheckCircle2 size={16} aria-hidden="true" color="#16a34a" /> : <LifeBuoy size={16} aria-hidden="true" />}
        <Link to={`/kazanim-calismasi/${encodeURIComponent(l.id)}`}>{l.outcome.code} · {l.outcome.title}</Link>
        <small className="muted">{DONE[l.status] || ''}{l.badge ? ' · rozet' : ''}</small>
      </li>)}</ul>
    </details>}
  </section>;
}
