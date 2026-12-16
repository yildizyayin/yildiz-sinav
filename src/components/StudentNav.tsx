import { CalendarDays, Home, PenLine, UserRound } from 'lucide-react';
import { NavLink, useLocation } from 'react-router-dom';
import { NibiruMark } from './NibiruMark';

/**
 * Öğrenci menüsü (owner, 16 Dec 2026: "öğrenciye en iyi şekilde sunacak gibi tasarla"). Fifteen bare icons became five
 * places a student thinks in: Ana Sayfa · Nibiru · Çalış · Takvim · Ben. The closed rail shows the five with a word
 * under each; open (hover, keyboard or the phone menu) it lists every page under its place. Pages the institution
 * switched off stay hidden, and a page the list does not know lands under "Ben" so nothing disappears.
 */
type Item = { to: string; label: string; icon: any };
const NibiruIcon = ({ size = 19 }: { size?: number }) => <NibiruMark size={size} state="active" title="" />;
export const STUDENT_GROUPS: Array<{ key: string; label: string; icon: any; paths: string[] }> = [
  { key: 'home', label: 'Ana Sayfa', icon: Home, paths: ['/', '/notifications'] },
  { key: 'nibiru', label: 'Nibiru', icon: NibiruIcon, paths: ['/nibiru', '/evren'] },
  { key: 'calis', label: 'Çalış', icon: PenLine, paths: ['/assignments', '/question-practice', '/wrong-answers', '/my-books', '/worksheets', '/cevap-anahtarlari'] },
  { key: 'takvim', label: 'Takvim', icon: CalendarDays, paths: ['/calendar', '/attendance', '/rehberligim', '/rehberime-yaz'] },
  { key: 'ben', label: 'Ben', icon: UserRound, paths: ['/my-results', '/karne', '/student-growth', '/academic-target', '/profile'] },
];

export function studentGroups(items: Item[]) {
  const known = new Set(STUDENT_GROUPS.flatMap((g) => g.paths));
  return STUDENT_GROUPS.map((g) => ({ ...g, items: [...g.paths.map((p) => items.find((i) => i.to === p)).filter(Boolean) as Item[], ...(g.key === 'ben' ? items.filter((i) => !known.has(i.to)) : [])] }))
    .filter((g) => g.items.length);
}

export function StudentNav({ items, onNavigate }: { items: Item[]; onNavigate: () => void }) {
  const { pathname } = useLocation();
  const on = (to: string) => (to === '/' ? pathname === '/' : pathname === to || pathname.startsWith(`${to}/`));
  return <nav className="student-nav" aria-label="Öğrenci menüsü">
    {studentGroups(items).map((g) => {
      const Icon = g.icon, active = g.items.some((i) => on(i.to));
      return <section key={g.key} className={`sn-group${active ? ' active' : ''}`}>
        <NavLink to={g.items[0].to} end={g.items[0].to === '/'} onClick={onNavigate} className="sn-head" aria-label={g.label}><Icon size={22} /><span>{g.label}</span></NavLink>
        {g.items.filter((i) => i.label !== g.label).length > 0 && g.items.length > 1 && <div className="sn-items">{g.items.filter((i) => i.label !== g.label).map((i) => <NavLink key={i.to} to={i.to} end={i.to === '/'} onClick={onNavigate} className={({ isActive }) => `sn-item${isActive ? ' active' : ''}`}>{i.label}</NavLink>)}</div>}
      </section>;
    })}
  </nav>;
}
