import { useEffect, useState } from 'react';
import { CheckCheck, Undo2, UserCheck } from 'lucide-react';
import { api } from '../api';
import './attendance-approvals.css';

/**
 * Onay bekleyen yoklamalar (owner, 1 Dec 2026: "yoklama sistem onayına düşsün; kurum yöneticisi onay verirse veliye
 * bildirim gitsin"). On the manager's Bugün screen: everything is selected, one tap approves; a single attendance can
 * be sent back to its teacher with a short note. Nothing shows when nothing waits.
 */
const when = (r: any) => `${new Date(r.date + 'T12:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })}${r.type === 'PERIOD' ? ` · ${r.periodNo}. ders` : ' · günlük'}`;
export function AttendanceApprovals({ institutionId }: { institutionId?: string | null }) {
  const [rows, setRows] = useState<any[] | null>(null); const [pick, setPick] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState(''); const [error, setError] = useState('');
  const [back, setBack] = useState<string | null>(null); const [note, setNote] = useState('');
  const load = () => api<any>(`/api/school/attendance/approvals${institutionId ? `?institutionId=${encodeURIComponent(institutionId)}` : ''}`)
    .then((r) => { const p = Array.isArray(r?.pending) ? r.pending : []; setRows(p); setPick(new Set(p.map((x: any) => x.sessionId))); }).catch(() => setRows([]));
  useEffect(() => { void load(); }, [institutionId]);
  const send = async (ids: string[], action: 'APPROVE' | 'REJECT', why?: string) => {
    setBusy(true); setError(''); setMsg('');
    try { const r = await api<any>('/api/school/attendance/approvals', { method: 'POST', body: JSON.stringify({ sessionIds: ids, action, note: why }) });
      setMsg(action === 'APPROVE' ? `${r.decided} yoklama onaylandı${r.notified ? `, ${r.notified} veliye bildirim gitti` : ', bildirim gidecek gelmeyen ya da geç kalan yok'}.` : 'Yoklama öğretmene geri gönderildi.');
      setBack(null); setNote(''); await load(); }
    catch (e: any) { setError(e?.message || 'İşlem yapılamadı.'); } finally { setBusy(false); }
  };
  if (!rows || (!rows.length && !msg)) return null;
  const all = rows.length > 0 && rows.every((r) => pick.has(r.sessionId));
  return <section className="att-appr" aria-label="Onay bekleyen yoklamalar">
    <header><UserCheck size={20} /><div><h2>Onay bekleyen yoklamalar{rows.length ? ` (${rows.length})` : ''}</h2><p>Onayladığınızda yalnız gelmeyen ve geç kalan öğrencilerin velisine bildirim gider.</p></div>
      {rows.length > 0 && <button type="button" className="primary" disabled={busy || !pick.size} onClick={() => void send([...pick], 'APPROVE')}><CheckCheck size={17} /> {all ? 'Hepsini onayla' : `Seçilenleri onayla (${pick.size})`}</button>}</header>
    {msg && <div className="alert success" role="status">{msg}</div>}
    {error && <div className="alert error" role="alert">{error}</div>}
    {rows.length > 0 && <ul>{rows.map((r) => <li key={r.sessionId}>
      <label><input type="checkbox" checked={pick.has(r.sessionId)} onChange={() => setPick((s) => { const n = new Set(s); n.has(r.sessionId) ? n.delete(r.sessionId) : n.add(r.sessionId); return n; })} />
        <span><strong>{r.className}</strong> {r.subject || ''}<small>{when(r)}{r.teacher ? ` · ${r.teacher}` : ''}</small></span></label>
      <span className={`att-count${r.absent || r.late ? ' warn' : ''}`}>{r.absent || r.late ? `${r.absent ? `${r.absent} gelmedi` : ''}${r.absent && r.late ? ' · ' : ''}${r.late ? `${r.late} geç` : ''}` : 'Herkes geldi'}</span>
      {back === r.sessionId ? <span className="att-back"><input autoFocus placeholder="Öğretmene not (zorunlu)" value={note} onChange={(e) => setNote(e.target.value)} /><button type="button" className="secondary" disabled={busy || note.trim().length < 3} onClick={() => void send([r.sessionId], 'REJECT', note)}>Gönder</button><button type="button" className="link-button" onClick={() => setBack(null)}>Vazgeç</button></span>
        : <button type="button" className="link-button" onClick={() => { setBack(r.sessionId); setNote(''); }}><Undo2 size={15} /> Geri gönder</button>}
    </li>)}</ul>}
  </section>;
}
