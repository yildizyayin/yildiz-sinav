import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth';
import { LogoUpload, useBrand } from '../components/InstitutionLogo';
import './institution-home.css';
import { openPeek } from '../components/PeekCard';
import { AttendanceApprovals } from '../components/AttendanceApprovals';
import { StaffingToday } from '../components/StaffingToday';

// same words as the exam center (ExamCenterHub)
const EXAM_STATUS: Record<string, string> = {DRAFT:'Taslak',ACTIVE:'Hazır',CLOSED:'Kapandı',ARCHIVED:'Arşivde'};
const LEVELS = [{ id: 'ILKOKUL', label: 'İlkokul', min: 1, max: 4 }, { id: 'ORTAOKUL', label: 'Ortaokul', min: 5, max: 8 }, { id: 'LISE', label: 'Lise', min: 9, max: 12 }];
const DAYS = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

type Task = { tone: 'bad' | 'warn' | 'ok'; title: string; detail: string; action: string; to: string };

/** What the manager should do today, each with the one button that does it (owner, 30 Nov 2026: "Bugün"). */
export function todayTasks(today: any, cards: any[] = []): Task[] {
  if (!today) return [];
  const tasks: Task[] = [];
  const missing = today.attendanceMissing || [], teacherless = today.classesWithoutTeacher || [];
  if (missing.length) tasks.push({ tone: 'bad', title: `${missing.length} şubenin bugünkü yoklaması alınmadı`, detail: missing.slice(0, 5).map((c: any) => c.name).join(', ') + (missing.length > 5 ? ` ve ${missing.length - 5} şube daha` : ''), action: 'Yoklamaya git', to: '/attendance' });
  if (teacherless.length) tasks.push({ tone: 'warn', title: `${teacherless.length} şubeye öğretmen atanmadı`, detail: teacherless.slice(0, 5).map((c: any) => c.name).join(', '), action: 'Öğretmen ata', to: '/teacher-assignments' });
  if (today.studentsWithoutAccount) tasks.push({ tone: 'warn', title: `${today.studentsWithoutAccount} öğrencinin giriş hesabı yok`, detail: 'Toplu açıp kartlarını yazdırabilirsiniz.', action: 'Hesap aç', to: '/access-accounts' });
  if (today.studentsWithoutNumber) tasks.push({ tone: 'warn', title: `${today.studentsWithoutNumber} öğrencinin numarası eksik`, detail: 'Numarası olmayan öğrenciye hesap açılamaz.', action: 'Öğrencilere git', to: '/students' });
  const pending = Number(cards.find((c: any) => c.label === 'Bekleyen Optik')?.value || 0);
  if (pending) tasks.push({ tone: 'ok', title: `${pending} optik okuma değerlendirme bekliyor`, detail: 'Okunan kâğıtları kontrol edip sonuçları hazırlayın.', action: 'Değerlendir', to: '/exam-center' });
  return tasks;
}

/** Students by grade, then by section (owner, 15 Dec 2026: "5-50, 6-45 … 5lere tıkladığında 5/a 20, 5/b 30"). */
export function studentsByGrade(classes: any[]): { grade: number; total: number; sections: { name: string; n: number }[] }[] {
  const m = new Map<number, { grade: number; total: number; sections: { name: string; n: number }[] }>();
  for (const c of classes) { const g = Number(c.gradeLevel) || 0; const row = m.get(g) || { grade: g, total: 0, sections: [] }; row.total += Number(c.studentCount || 0); row.sections.push({ name: c.name, n: Number(c.studentCount || 0) }); m.set(g, row); }
  return [...m.values()].sort((a, b) => a.grade - b.grade);
}
/** Teachers by subject (owner, 15 Dec 2026: "matematiği tıkladığında matematikte kaç öğretmen var"). A teacher with no assignment yet is listed apart. */
export function teachersBySubject(teachers: any[]): { subject: string; names: string[] }[] {
  const m = new Map<string, string[]>();
  for (const t of teachers) { const subs = t.subjects?.length ? t.subjects : ['Ders atanmamış']; for (const sb of subs) m.set(sb, [...(m.get(sb) || []), t.name]); }
  return [...m.entries()].map(([subject, names]) => ({ subject, names })).sort((a, b) => (a.subject === 'Ders atanmamış' ? 1 : 0) - (b.subject === 'Ders atanmamış' ? 1 : 0) || b.names.length - a.names.length || a.subject.localeCompare(b.subject, 'tr'));
}

function Drill({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return <div className="exam-review-overlay" onClick={onClose}><section className="exam-review-dialog inst-drill" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
    <div className="section-head"><h2>{title}</h2><button className="icon-button" onClick={onClose} aria-label="Kapat">✕</button></div>{children}</section></div>;
}

function greeting(now: Date) { const h = now.getHours(); return h < 11 ? 'Günaydın' : h < 18 ? 'İyi günler' : 'İyi akşamlar'; }

export function InstitutionPanelV2() {
  const { user, institution } = useAuth();
  const { brand, reload } = useBrand();
  const [data, setData] = useState<any>(null); const [error, setError] = useState('');
  const [level, setLevel] = useState<string>('');
  const [drill, setDrill] = useState<null | 'students' | 'teachers'>(null);
  const [pick, setPick] = useState<string | null>(null);
  useEffect(() => { void api<any>('/api/v2/institution-dashboard').then(setData).catch((e) => setError(e.message)); }, []);
  const classes: any[] = data?.classMap || [];
  const levels = LEVELS.filter((l) => classes.some((c) => c.gradeLevel >= l.min && c.gradeLevel <= l.max));
  const busiest = levels.slice().sort((a, b) => classes.filter((c) => c.gradeLevel >= b.min && c.gradeLevel <= b.max).length - classes.filter((c) => c.gradeLevel >= a.min && c.gradeLevel <= a.max).length)[0];
  const activeLevel = levels.find((l) => l.id === level) || busiest;
  const shown = useMemo(() => (activeLevel ? classes.filter((c) => c.gradeLevel >= activeLevel.min && c.gradeLevel <= activeLevel.max) : classes), [classes, activeLevel]);
  if (error) return <div className="alert error">{error}</div>;
  const now = new Date();
  const cards: any[] = data?.cards || [];
  const card = (label: string) => Number(cards.find((c) => c.label === label)?.value || 0);
  const tasks = todayTasks(data?.today, cards);
  const missing = (data?.today?.attendanceMissing || []).length;
  const name = (user?.display_name || '').split(' ')[0];
  return <div className="inst-home">
    <header className="inst-home-head">
      <div>
        <span className="inst-home-date">{now.getDate()} {MONTHS[now.getMonth()]} {now.getFullYear()}, {DAYS[now.getDay()]}</span>
        <h1>{greeting(now)}{name ? `, ${name}` : ''}</h1>
        <p>{institution?.name || data?.institution?.name || 'Kurumunuz'} · bugün yapılacaklar ve şubelerin durumu</p>
      </div>
      <div className="inst-home-actions">
        <Link className="inst-btn" to="/nibiru">Nibiru'ya sor</Link>
        <Link className="inst-btn primary" to="/announcements">Duyuru yap</Link>
      </div>
    </header>
    {brand && !brand.hasLogo && brand.canUpload && <div className="inst-logo-cta"><div><strong>Kurum logonuzu ekleyin</strong><span>Menüde, yazdırılan testlerde ve raporlarda görünür. PNG ya da JPEG, en fazla 1 MB.</span></div><LogoUpload brand={brand} onDone={() => { void reload(); window.dispatchEvent(new Event('anunex-brand-change')); }} /></div>}
    <section className="inst-stats" aria-label="Özet">
      <div className="inst-stat"><span>Bugünkü yoklama</span><strong>{card('Aktif Sınıf') ? `${Math.max(0, card('Aktif Sınıf') - missing)} / ${card('Aktif Sınıf')} şube` : '—'}</strong><small className={missing ? 'warn' : 'ok'}>{missing ? `${missing} şube bekliyor` : 'Tamamlandı'}</small></div>
      <button type="button" className="inst-stat inst-stat-btn" onClick={() => { setDrill('students'); setPick(null); }} aria-label="Öğrencileri sınıf sınıf gör"><span>Öğrenci</span><strong>{data?.quota?.limit ? `${data.quota.used} / ${data.quota.limit}` : card('Aktif Öğrenci')}</strong><small className={data?.quota?.limit && !data.quota.left ? 'warn' : ''}>{data?.quota?.limit ? (data.quota.left ? `lisansta ${data.quota.left} yer var` : 'lisans dolu, ek paket gerekir') : `${card('Aktif Sınıf')} şube`}</small></button>
      <button type="button" className="inst-stat inst-stat-btn" onClick={() => { setDrill('teachers'); setPick(null); }} aria-label="Öğretmenleri ders ders gör"><span>Öğretmen</span><strong>{(data?.teachers || []).length}</strong><small>{teachersBySubject(data?.teachers || []).filter((x) => x.subject !== 'Ders atanmamış').length} ders</small></button>
      <div className="inst-stat"><span>Aktif sınav</span><strong>{card('Aktif Sınav')}</strong><small>{card('Bekleyen Optik') ? `${card('Bekleyen Optik')} okuma bekliyor` : 'Bekleyen okuma yok'}</small></div>
      <div className="inst-stat"><span>Föy</span><strong>{card('Atanmış Föy')}</strong><small>{card('Yayınlanmış Föy')} yayınlanmış föy</small></div>
    </section>
    <AttendanceApprovals />
    <StaffingToday />
    <div className="inst-row">
      <section className="inst-card inst-tasks" aria-labelledby="inst-today-title">
        <div className="inst-card-head"><h2 id="inst-today-title">Bugün yapılacaklar</h2><span>{tasks.length ? `${tasks.length} iş` : ''}</span></div>
        {!data ? <p className="muted">Yükleniyor…</p> : tasks.length ? tasks.map((t) => <div className="inst-task" key={t.title}>
          <span className={`inst-dot ${t.tone}`} aria-hidden="true" />
          <div><strong>{t.title}</strong><small>{t.detail}</small></div>
          <Link className="inst-btn outline" to={t.to}>{t.action}</Link>
        </div>) : <p className="inst-empty">Bugün bekleyen iş yok. Yoklamalar alınmış, her şubenin öğretmeni ve öğrencilerin hesabı var.</p>}
      </section>
      <section className="inst-card inst-exams" aria-labelledby="inst-exams-title">
        <div className="inst-card-head"><h2 id="inst-exams-title">Kurumun sınavları</h2><Link to="/exam-center">Tümü</Link></div>
        {(data?.recentExams || []).slice(0, 5).map((e: any) => <Link className="inst-exam" key={e.id} to={`/exams/${e.id}/evaluate`}>
          <span className="inst-exam-date">{e.exam_date ? String(e.exam_date).slice(5, 10).split('-').reverse().join('.') : '—'}</span>
          <span><strong>{e.title}</strong><small>{e.grade_level ? `${e.grade_level}. sınıf · ` : ''}{Number(e.participant_count) ? `${e.participant_count} öğrenci · ` : ''}{EXAM_STATUS[e.status] || e.status}</small></span>
        </Link>)}
        {data && !(data.recentExams || []).length && <p className="inst-empty">Kurumunuz henüz sınav uygulamadı. <Link to="/exam-center">Sınav merkezine gidin</Link>.</p>}
      </section>
    </div>
    <section className="inst-card" aria-labelledby="inst-map-title">
      <div className="inst-card-head inst-map-head">
        <div><h2 id="inst-map-title">Sınıf haritası</h2><span>Turuncu şubede yoklama ya da öğretmen eksik; dokununca ilgili sayfa açılır.</span></div>
        {levels.length > 1 && <div className="inst-seg" role="tablist" aria-label="Kademe">{levels.map((l) => <button key={l.id} type="button" role="tab" aria-selected={activeLevel?.id === l.id} className={activeLevel?.id === l.id ? 'active' : ''} onClick={() => setLevel(l.id)}>{l.label}</button>)}</div>}
      </div>
      {data && !classes.length && <p className="inst-empty">Aktif dönemde şube yok. <Link to="/students">Öğrencileri toplu ekleyin</Link>; şubeler kendiliğinden açılır.</p>}
      <div className="inst-map">{shown.map((c) => {
        const warn = c.attendanceMissing || c.teacherMissing;
        return <button type="button" key={c.id} className={`inst-class ${warn ? 'warn' : 'ok'}`} onClick={() => openPeek({ kind: 'class', id: c.id })} aria-label={`${c.name} şube özeti`}>
          <span className="inst-class-top"><strong>{c.name}</strong><span className={`inst-dot ${warn ? 'warn' : 'ok'}`} aria-hidden="true" /></span>
          <small>{c.studentCount} öğrenci · {c.teacherName || 'öğretmen yok'}</small>
          <em>{c.attendanceMissing ? 'Yoklama alınmadı' : c.teacherMissing ? 'Öğretmen atanmadı' : 'Her şey yolunda'}</em>
        </button>;
      })}</div>
    </section>
    {drill === 'students' && <Drill title={pick ? `${pick}. sınıf şubeleri` : 'Öğrenciler sınıf sınıf'} onClose={() => setDrill(null)}>
      {data?.quota?.limit ? <p className="muted">Lisans: {data.quota.used} / {data.quota.limit} öğrenci kayıtlı.</p> : null}
      {pick ? <><button type="button" className="ghost" onClick={() => setPick(null)}>← Bütün sınıflar</button><ul className="inst-drill-list">{(studentsByGrade(classes).find((g) => String(g.grade) === pick)?.sections || []).map((x) => <li key={x.name}><span><span>{x.name}</span><strong>{x.n}</strong></span></li>)}</ul></>
        : <ul className="inst-drill-list">{studentsByGrade(classes).map((g) => <li key={g.grade}><button type="button" onClick={() => setPick(String(g.grade))}><span>{g.grade ? `${g.grade}. sınıf` : 'Sınıfı yok'}</span><small>{g.sections.length} şube</small><strong>{g.total}</strong></button></li>)}</ul>}
      {!classes.length && <p className="inst-empty">Aktif dönemde şube yok.</p>}
    </Drill>}
    {drill === 'teachers' && <Drill title={pick ? `${pick} öğretmenleri` : 'Öğretmenler ders ders'} onClose={() => setDrill(null)}>
      {pick ? <><button type="button" className="ghost" onClick={() => setPick(null)}>← Bütün dersler</button><ul className="inst-drill-list">{(teachersBySubject(data?.teachers || []).find((x) => x.subject === pick)?.names || []).map((n) => <li key={n}><span><span>{n}</span></span></li>)}</ul></>
        : <ul className="inst-drill-list">{teachersBySubject(data?.teachers || []).map((x) => <li key={x.subject}><button type="button" onClick={() => setPick(x.subject)}><span>{x.subject}</span><strong>{x.names.length}</strong></button></li>)}</ul>}
      {!(data?.teachers || []).length && <p className="inst-empty">Henüz öğretmen yok. <Link to="/users">Kadroya öğretmen ekleyin</Link>.</p>}
    </Drill>}
  </div>;
}
