import { useEffect, useMemo, useState } from 'react';

/**
 * Sınıf ve ders filtresi (owner, 15 Dec 2026: "filtreleme sınıf ve ders bazlı olmalı en azından rehber veya öğretmen ona
 * uygun iş yapabilmeli"). One bar for every content library — stories, books, labs, games, approvals: grade, subject and
 * a search box, built from what the list holds. The choice is remembered per library in this browser only.
 */
export type Facet = { grade: number | null; subject: string | null; text: string };
const norm = (s: string) => s.toLocaleLowerCase('tr-TR');

export function useLibraryFilter<T>(items: T[] | null | undefined, facet: (x: T) => Facet, key: string) {
  const store = `anunex-filter-${key}`;
  const saved = (() => { try { return JSON.parse(localStorage.getItem(store) || '{}'); } catch { return {}; } })();
  const [grade, setGrade] = useState<string>(saved.grade || '');
  const [subject, setSubject] = useState<string>(saved.subject || '');
  const [q, setQ] = useState('');
  useEffect(() => { try { localStorage.setItem(store, JSON.stringify({ grade, subject })); } catch { /* private window */ } }, [store, grade, subject]);

  const list = items || [];
  const grades = useMemo(() => [...new Set(list.map((x) => facet(x).grade).filter((g): g is number => g != null))].sort((a, b) => a - b), [list]); // eslint-disable-line react-hooks/exhaustive-deps
  const subjects = useMemo(() => [...new Set(list.filter((x) => !grade || String(facet(x).grade) === grade).map((x) => facet(x).subject).filter((s): s is string => Boolean(s)))].sort((a, b) => a.localeCompare(b, 'tr')), [list, grade]); // eslint-disable-line react-hooks/exhaustive-deps
  // a remembered choice that this list does not have would hide everything: drop it
  const g = grade && grades.some((x) => String(x) === grade) ? grade : '';
  const s = subject && subjects.includes(subject) ? subject : '';
  const shown = useMemo(() => { const t = norm(q.trim()); return list.filter((x) => { const f = facet(x); return (!g || String(f.grade) === g) && (!s || f.subject === s) && (!t || norm(f.text).includes(t)); }); }, [list, g, s, q]); // eslint-disable-line react-hooks/exhaustive-deps

  const bar = <div className="panel" role="search" style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'end', padding: 12 }}>
    <label style={{ display: 'grid', gap: 4 }}><span className="muted">Sınıf</span>
      <select value={g} onChange={(e) => { setGrade(e.target.value); setSubject(''); }}><option value="">Tüm sınıflar</option>{grades.map((x) => <option key={x} value={x}>{x}. sınıf</option>)}</select></label>
    <label style={{ display: 'grid', gap: 4 }}><span className="muted">Ders</span>
      <select value={s} onChange={(e) => setSubject(e.target.value)}><option value="">Tüm dersler</option>{subjects.map((x) => <option key={x} value={x}>{x}</option>)}</select></label>
    <label style={{ display: 'grid', gap: 4, flex: '1 1 200px' }}><span className="muted">Ara</span>
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Kazanım kodu, konu ya da başlık" /></label>
    <span className="muted" role="status" style={{ paddingBottom: 8 }}>{shown.length} / {list.length}</span>
  </div>;
  return { bar, shown, filtered: Boolean(g || s || q.trim()) };
}
