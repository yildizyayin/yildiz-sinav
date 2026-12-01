import { useEffect, useState } from 'react';
import { History } from 'lucide-react';
import { api } from '../api';
import './staffing-today.css';

/**
 * "Siz yokken" (owner, 1 Dec 2026): the teacher back from leave sees, at once, who taught their classes and which
 * outcomes were covered, so the next lesson starts from the right place.
 */
const d = (x?: string | null) => x ? new Date(`${x}T12:00:00`).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }) : '';
export function awaySentence(i: { substitute: string; className: string; subjectName: string; lessons: number; outcomes: { code: string; title: string }[]; ongoing: boolean }) {
  const who = `${i.className} ${i.subjectName} dersinize ${i.substitute}`;
  if (!i.lessons) return `${who} vekil olarak atandı; henüz ders yoklaması almadı.`;
  const topics = i.outcomes.length ? ` ve ${i.outcomes.slice(0, 3).map((o) => `"${o.title}"`).join(', ')}${i.outcomes.length > 3 ? ` ile ${i.outcomes.length - 3} kazanım daha` : ''} işledi` : '';
  return `${who} ${i.lessons} ders girdi${topics}.`;
}
export function WhileAway() {
  const [items, setItems] = useState<any[]>([]);
  useEffect(() => { void api<any>('/api/staffing/while-away').then((r) => setItems(r.items || [])).catch(() => setItems([])); }, []);
  if (!items.length) return null;
  return <section className="stf-away" aria-labelledby="stf-away-title">
    <h2 id="stf-away-title"><History size={18} /> Siz yokken</h2>
    <ul>{items.map((i, n) => <li key={n}><p>{awaySentence(i)}</p><small>{i.ongoing ? 'Vekillik sürüyor' : 'Vekillik bitti'}{i.startsOn ? ` · ${d(i.startsOn)}${i.endsOn && i.endsOn !== i.startsOn ? ` – ${d(i.endsOn)}` : ''}` : ''}</small></li>)}</ul>
  </section>;
}
