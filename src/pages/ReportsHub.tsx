import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Building2, GraduationCap, UserRound } from 'lucide-react';
import { api } from '../api';
import { useAuth } from '../auth';
import { Reports } from './Reports';
import { InstitutionFrozenReport } from '../components/InstitutionFrozenReport';
import { RubricArchiveDirectory } from '../components/RubricArchiveDirectory';
import { SchoolReport } from '../components/SchoolReport';
import { PeekLink } from '../components/PeekCard';
import './reports-hub.css';

/**
 * Raporlar üçe bölünür (owner, 30 Nov 2026: "raporlar 3e bölünmeli kurum, öğretmen ve öğrenci"). The institution
 * manager chooses Kurum / Öğretmen / Öğrenci; every other role keeps the report page it had.
 */
export const REPORT_TABS: Array<[string, string, string]> = [['kurum', 'Kurum', 'Okulun geneli, şube ve kazanım'], ['ogretmen', 'Öğretmen', 'Öğretmenlerin öğrencilere verdikleri'], ['ogrenci', 'Öğrenci', 'Karne ve kazanım eksikleri']];
const ICONS: Record<string, any> = { kurum: Building2, ogretmen: GraduationCap, ogrenci: UserRound };

export function ReportsHub() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  if (user?.role !== 'INSTITUTION_MANAGER') return <Reports />;
  const tab = REPORT_TABS.some(([k]) => k === params.get('tab')) ? params.get('tab')! : params.get('studentId') ? 'ogrenci' : 'kurum';
  const go = (k: string) => { const next = new URLSearchParams(params); next.set('tab', k); if (k !== 'ogrenci') next.delete('studentId'); setParams(next, { replace: true }); };
  return <div className="rhub">
    <div className="rhub-tabs" role="tablist" aria-label="Rapor türü">{REPORT_TABS.map(([k, label, hint]) => { const Icon = ICONS[k]; return <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => go(k)}><Icon size={20} aria-hidden="true" /><span><strong>{label}</strong><small>{hint}</small></span></button>; })}</div>
    {tab === 'kurum' && <div className="rhub-panel">
      <div className="page-head"><div><span className="eyebrow">Kurum raporu</span><h1>Okulun geneli</h1><p>Her sınıf düzeyinin son sınavı kendiliğinden açılır. Kademe, şube ya da sınav seçince rapor yenilenir.</p></div></div>
      <SchoolReport />
      {/* 30 Nov 2026: the hand-picked exam report and the written/rubric archive stay, folded away below */}
      <details className="rhub-more"><summary>Gelişmiş: sınavları kendim seçeyim</summary>
        <InstitutionFrozenReport institutionId={user.institution_id || ''} />
        <div className="approved-report-auxiliary"><RubricArchiveDirectory institutionId={user.institution_id || ''} userId={user.id} superAdmin={false} /></div>
      </details>
    </div>}
    {tab === 'ogretmen' && <TeacherReport />}
    {tab === 'ogrenci' && <Reports studentOnly />}
  </div>;
}

/** Öğretmen raporu: what each teacher gave students and how far they got. Support, not ranking. */
export function TeacherReport() {
  const [rows, setRows] = useState<any[] | null>(null); const [error, setError] = useState(''); const [studioOff, setStudioOff] = useState(false);
  const [staff, setStaff] = useState<any[]>([]);
  useEffect(() => {
    void api<any>('/api/teacher-tests').then((r) => setRows(teacherRows(r.tests || [], r.quickTests || [])))
      .catch((e) => { if (e?.code === 'FEATURE_DISABLED' || /etkin değil/.test(String(e?.message || ''))) setStudioOff(true); else setError(e.message); setRows([]); });
    // 30 Nov 2026: every teacher is listed and opens the teacher summary, even when the test studio is off
    void api<any>('/api/users').then((r) => setStaff(Array.isArray(r?.users) ? r.users.filter((u: any) => ['TEACHER', 'GUIDANCE_TEACHER'].includes(u.role) && u.active !== 0) : [])).catch(() => setStaff([]));
  }, []);
  const all = rows ? mergeTeachers(rows, staff) : null;
  return <div className="rhub-panel">
    <div className="page-head"><div><span className="eyebrow">Öğretmen raporu</span><h1>Öğretmenlerin öğrencilere verdikleri</h1><p>Ödev, online sınav, yazdırılan ve hızlı testler; ödevlerde kaç öğrencinin tamamladığı. Öğretmenleri sıralamak için değil, desteğin nereye gerektiğini görmek içindir. Bir öğretmenin adına basınca özeti açılır.</p></div></div>
    {error && <div className="alert error" role="alert">{error}</div>}
    {studioOff && <div className="panel"><p className="muted" style={{ margin: 0 }}>Test ve ödev sayıları, kurumunuzda Test Stüdyosu açılınca burada görünür. Öğretmen özetleri (şubelerindeki gidişat, destek grupları) şimdiden açılabilir.</p></div>}
    {all === null ? <p className="muted">Yükleniyor…</p> : !all.length ? <div className="panel"><p className="muted" style={{ margin: 0 }}>Henüz öğretmenlerin öğrencilere verdiği bir test yok.</p></div> :
      <div className="table-card rhub-table"><table><thead><tr><th>Öğretmen</th><th>Ödev</th><th>Tamamlanan</th><th>Online sınav</th><th>Yazdırılan</th><th>Hızlı test</th><th></th></tr></thead>
        <tbody>{all.map((r) => <tr key={r.id}><td><strong><PeekLink kind="teacher" id={r.id}>{r.name}</PeekLink></strong></td><td>{studioOff ? '—' : r.homework}</td><td>{r.total ? `${r.done} / ${r.total} (%${Math.round((r.done / r.total) * 100)})` : '—'}</td><td>{studioOff ? '—' : r.online}</td><td>{studioOff ? '—' : r.printed}</td><td>{studioOff ? '—' : r.quick}</td><td>{studioOff ? null : <Link to="/soru-havuzu/testlerim">Testleri</Link>}</td></tr>)}</tbody></table></div>}
  </div>;
}

/** Teachers who gave work first (as before), then the rest of the staff with nothing yet. */
export function mergeTeachers(rows: any[], staff: any[]) {
  const seen = new Set(rows.map((r) => r.id));
  const rest = staff.filter((u) => !seen.has(u.id)).map((u) => ({ id: u.id, name: u.display_name || u.name || '', homework: 0, done: 0, total: 0, online: 0, printed: 0, quick: 0 }))
    .sort((a, b) => a.name.localeCompare(b.name, 'tr'));
  return [...rows, ...rest];
}

export function teacherRows(tests: any[], quick: any[]) {
  const rows = new Map<string, any>();
  const row = (t?: { id: string; name: string }) => { if (!t) return null; if (!rows.has(t.id)) rows.set(t.id, { id: t.id, name: t.name, homework: 0, done: 0, total: 0, online: 0, printed: 0, quick: 0 }); return rows.get(t.id); };
  for (const t of tests) { const r = row(t.teacher); if (!r) continue; if (t.kind === 'HOMEWORK') { r.homework++; r.done += t.homework?.done || 0; r.total += t.homework?.total || 0; } else if (t.kind === 'ONLINE') r.online++; else if (t.kind === 'PRINTED') r.printed++; }
  for (const q of quick) { const r = row(q.teacher); if (r) r.quick++; }
  return [...rows.values()].filter((r) => r.homework + r.online + r.printed + r.quick > 0).sort((a, b) => a.name.localeCompare(b.name, 'tr'));
}
