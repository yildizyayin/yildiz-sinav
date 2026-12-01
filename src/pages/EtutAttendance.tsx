import { useEffect, useState } from 'react';
import { CalendarClock, CheckCircle2, LifeBuoy } from 'lucide-react';
import { api } from '../api';
import './etut.css';

/**
 * Etütlerim (owner, 1 Dec 2026): the etüt, course and extra-lesson groups a teacher runs — when they meet, who is in
 * them — and a one-screen attendance: everyone is ticked as present, untick who did not come, save.
 */
const KIND: Record<string, string> = { ETUT: 'Etüt', KURS: 'Kurs', EK_DERS: 'Ek ders' };
export const dayTr = (d?: string | null) => d ? new Date(`${d}T12:00:00`).toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' }) : '';
const title = (v: string) => String(v || '').toLocaleLowerCase('tr-TR').replace(/(^|\s)\S/g, (c) => c.toLocaleUpperCase('tr-TR'));

export function EtutAttendance() {
  const [data, setData] = useState<any>(null); const [error, setError] = useState('');
  const load = () => api<any>('/api/v2/etut/mine').then(setData).catch((e) => setError(e.message));
  useEffect(() => { void load(); }, []);
  return <div className="page etut">
    <div className="page-head"><div><span className="eyebrow">Destek</span><h1>Etütlerim</h1><p className="muted">Size verilen etüt, kurs ve ek ders grupları. Grup günü yoklamayı buradan alırsınız; takviminizde de görünür.</p></div></div>
    {error && <div className="alert error">{error}</div>}
    {data && !data.groups.length && <div className="empty"><LifeBuoy size={22} /> Size verilmiş bir etüt grubu yok. Gruplar kurum yöneticisinin Destek ekranından kurulur.</div>}
    {(data?.groups || []).map((g: any) => <Group key={g.id} g={g} onSaved={load} />)}
  </div>;
}

function Group({ g, onSaved }: { g: any; onSaved: () => void }) {
  const [day, setDay] = useState<string>(g.day || ''); const [rows, setRows] = useState<any[]>(g.students);
  const [here, setHere] = useState<Set<string>>(() => new Set(g.students.filter((s: any) => s.present !== false).map((s: any) => s.id)));
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState(''); const [error, setError] = useState('');
  const pick = async (d: string) => { setDay(d); setMsg(''); try { const r = await api<any>(`/api/v2/etut/mine?date=${d}`); const x = r.groups.find((y: any) => y.id === g.id); if (x) { setRows(x.students); setHere(new Set(x.students.filter((s: any) => s.present !== false).map((s: any) => s.id))); } } catch (e: any) { setError(e.message); } };
  const save = async () => { setBusy(true); setError(''); try { const r = await api<any>(`/api/v2/etut/${encodeURIComponent(g.id)}/attendance`, { method: 'POST', body: JSON.stringify({ date: day, present: [...here] }) }); setMsg(`Kaydedildi: ${r.present} geldi, ${r.absent} gelmedi.`); onSaved(); } catch (e: any) { setError(e.message); } finally { setBusy(false); } };
  const taken = rows.some((s) => s.present != null);
  return <section className="etut-card" aria-label={g.title}>
    <header><span className="etut-kind">{KIND[g.kind] || 'Etüt'}</span><div><h2>{g.title}</h2><small>{[g.schedule, g.outcome ? `${g.outcome.code} ${g.outcome.title}` : null, `${g.students.length} öğrenci`].filter(Boolean).join(' · ')}</small></div>
      {g.next && <span className="etut-next"><CalendarClock size={15} /> {g.today ? 'Bugün' : `Sıradaki: ${dayTr(g.next)}`}</span>}</header>
    {!g.pastDays.length && !g.day ? <p className="muted">Grubun gün ve saati henüz belirlenmedi ya da ilk etüt günü gelmedi.</p> : <>
      <div className="etut-days" role="radiogroup" aria-label="Etüt günü">{(g.pastDays.length ? g.pastDays : [g.day]).filter(Boolean).map((d: string) => <button key={d} type="button" role="radio" aria-checked={day === d} className={day === d ? 'on' : ''} onClick={() => void pick(d)}>{d === g.pastDays[0] && g.today ? 'Bugün' : dayTr(d)}</button>)}</div>
      <p className="etut-hint">{taken ? 'Bu günün yoklaması alınmış; değiştirip yeniden kaydedebilirsiniz.' : 'Herkes geldi sayılır; gelmeyenlerin işaretini kaldırın.'}</p>
      <ul className="etut-list">{rows.map((s) => <li key={s.id}><label><input type="checkbox" checked={here.has(s.id)} onChange={() => setHere((x) => { const n = new Set(x); n.has(s.id) ? n.delete(s.id) : n.add(s.id); return n; })} /> <span>{title(s.name)}</span><small>{s.className}</small></label></li>)}</ul>
      {error && <div className="alert error">{error}</div>}{msg && <div className="alert success"><CheckCircle2 size={15} /> {msg}</div>}
      <div className="etut-foot"><span>{here.size} geldi · {rows.length - here.size} gelmedi</span><button type="button" className="primary" disabled={busy || !day} onClick={() => void save()}>Yoklamayı kaydet</button></div>
    </>}
  </section>;
}
