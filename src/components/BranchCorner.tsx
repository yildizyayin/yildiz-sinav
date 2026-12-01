import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { api } from '../api';
import './branch-corner.css';

/**
 * Branş köşesi (owner, 1 Dec 2026): the teacher's branch, the outcomes most of their students still find hard, and a
 * tool that fits the branch. One tap gives exactly those students an Öğrenme Evreni task.
 */
export function cornerSentence(o: { code: string; title: string; weak: number; measured: number; average: number }) {
  return `${o.code} “${o.title}”: ${o.measured} öğrenciden ${o.weak}’i %50’nin altında (ortalama %${o.average}).`;
}
export function BranchCorner() {
  const [d, setD] = useState<any>(null); const [busy, setBusy] = useState(''); const [msg, setMsg] = useState(''); const [error, setError] = useState('');
  useEffect(() => { void api<any>('/api/school/lesson/branch-corner').then(setD).catch(() => setD(null)); }, []);
  if (!d?.subject || (!d.outcomes?.length && !d.tool)) return null;
  const give = async (o: any) => {
    setBusy(o.id); setError(''); setMsg('');
    try { await api('/api/reporting/universe/tasks', { method: 'POST', body: JSON.stringify({ outcomeId: o.id, studentIds: o.studentIds, note: `${o.code} tekrarı` }) }); setMsg(`${o.studentIds.length} öğrenciye ${o.code} görevi verildi.`); }
    catch (e: any) { setError(e?.message || 'Görev verilemedi.'); } finally { setBusy(''); }
  };
  return <section className="bc" aria-labelledby="bc-title">
    <h2 id="bc-title"><Compass size={18} /> {d.subject.name} köşesi</h2>
    {msg && <div className="alert success" role="status">{msg}</div>}{error && <div className="alert error" role="alert">{error}</div>}
    {d.outcomes.length > 0 && <><p className="bc-sub">Son sınavlarda sınıflarınızda en çok zorlanılan kazanımlar</p>
      <ul>{d.outcomes.map((o: any) => <li key={o.id}><div className="bc-bar" aria-hidden="true"><i style={{ width: `${Math.max(4, o.average)}%` }} /></div><p>{cornerSentence(o)}</p>
        <div className="bc-act"><button type="button" className="secondary" disabled={!!busy} onClick={() => void give(o)}>{busy === o.id ? 'Veriliyor…' : `${o.weak} öğrenciye görev ver`}</button><Link to="/quick-tests">Hızlı test</Link><Link to="/kazanim-videolari">Video</Link></div></li>)}</ul></>}
    {d.tool && <div className="bc-tool"><b>{d.tool.title}</b><p>{d.tool.text}</p><Link to={d.tool.to}>{d.tool.label} →</Link></div>}
  </section>;
}
