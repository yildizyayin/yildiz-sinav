import { useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { api } from '../api';
import './makeup.css';

/**
 * Telafi önerisi (owner, 1 Dec 2026: "öğrenci bir dersi kaçırınca kartta görünsün, öğretmene öneri çıksın"). From the
 * teacher's own lesson attendance of the last two weeks: who missed which outcome. One tap gives them an Öğrenme Evreni
 * review task of that outcome; it disappears from here once given. Nothing goes to parents.
 */
const d = (x: string) => new Date(`${x}T12:00:00`).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' });
const title = (v: string) => String(v || '').toLocaleLowerCase('tr-TR').replace(/(^|\s)\S/g, (c) => c.toLocaleUpperCase('tr-TR'));
export function makeupSentence(g: { className: string; date: string; outcome: { code: string; title: string }; students: { name: string }[] }) {
  const n = g.students.length;
  const who = n <= 2 ? g.students.map((s) => title(s.name)).join(' ve ') : `${n} öğrenci`;
  return `${g.className}: ${who}, ${d(g.date)} dersinde işlediğiniz ${g.outcome.code} “${g.outcome.title}” kazanımını kaçırdı.`;
}
export function MakeupSuggestions() {
  const [items, setItems] = useState<any[]>([]); const [busy, setBusy] = useState(''); const [msg, setMsg] = useState(''); const [error, setError] = useState('');
  const load = () => api<any>('/api/school/lesson/makeup').then((r) => setItems(r.items || [])).catch(() => setItems([]));
  useEffect(() => { void load(); }, []);
  if (!items.length && !msg) return null;
  const give = async (g: any) => {
    const k = `${g.classId}|${g.outcome.id}`; setBusy(k); setError(''); setMsg('');
    try { await api('/api/reporting/universe/tasks', { method: 'POST', body: JSON.stringify({ outcomeId: g.outcome.id, studentIds: g.students.map((s: any) => s.id), note: `Telafi: ${d(g.date)} dersinde işlenen kazanım` }) });
      setMsg(`${g.students.length} öğrenciye telafi görevi verildi. Öğrenme Evreni'nde günün görevlerinde ilk sırada görecekler.`); await load(); }
    catch (e: any) { setError(e?.message || 'Görev verilemedi.'); } finally { setBusy(''); }
  };
  return <section className="mk" aria-labelledby="mk-title">
    <h2 id="mk-title"><RotateCcw size={18} /> Telafi önerileri</h2>
    {msg && <div className="alert success" role="status">{msg}</div>}{error && <div className="alert error" role="alert">{error}</div>}
    <ul>{items.map((g) => { const k = `${g.classId}|${g.outcome.id}`; return <li key={k}><p>{makeupSentence(g)}</p>
      {g.students.length > 2 && <small>{g.students.map((s: any) => title(s.name)).join(', ')}</small>}
      <button type="button" className="secondary" disabled={!!busy} onClick={() => void give(g)}>{busy === k ? 'Veriliyor…' : 'Telafi görevi ver'}</button></li>; })}</ul>
  </section>;
}
