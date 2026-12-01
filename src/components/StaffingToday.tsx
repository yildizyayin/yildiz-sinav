import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, CalendarClock } from 'lucide-react';
import { api } from '../api';
import './staffing-today.css';

/**
 * Yöneticinin Bugün ekranı (owner, 1 Dec 2026): lessons left without a teacher, and who substitutes today.
 * Nothing shows when everything is covered.
 */
const span = (r: any) => r.lessonLimit ? `${r.lessonsUsed}/${r.lessonLimit} ders` : r.endsOn && r.endsOn !== r.startsOn ? `${new Date(`${r.endsOn}T12:00:00`).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })} tarihine kadar` : 'bugün';
export function StaffingToday() {
  const [d, setD] = useState<any>(null);
  useEffect(() => { void api<any>('/api/staffing/today').then(setD).catch(() => setD(null)); }, []);
  if (!d || (!d.openCount && !d.substitutes?.length)) return null;
  return <section className="stf-today" aria-label="Öğretmen atamaları">
    {d.openCount > 0 && <div className="stf-box warn"><AlertTriangle size={20} /><div><strong>{d.openCount} dersin öğretmeni yok</strong>
      <small>{d.openSlots.slice(0, 4).map((s: any) => `${s.className} ${s.subjectName}`).join(', ')}{d.openCount > 4 ? ' …' : ''}</small></div>
      <Link className="inst-btn outline" to="/teacher-assignments">Öğretmen ver</Link></div>}
    {d.substitutes?.length > 0 && <div className="stf-box"><CalendarClock size={20} /><div><strong>Bugün {d.substitutes.length} derse vekil giriyor</strong>
      <small>{d.substitutes.slice(0, 4).map((s: any) => `${s.className} ${s.subjectName}: ${s.teacher}${s.forName ? ` (${s.forName} yerine, ${span(s)})` : ''}`).join(' · ')}</small></div>
      <Link className="inst-btn outline" to="/teacher-assignments">Düzenle</Link></div>}
  </section>;
}
