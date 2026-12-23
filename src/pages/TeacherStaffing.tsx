import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CalendarClock, Check, History, LogOut, Save, Search, UserRoundCog, Users, X } from 'lucide-react';
import { api, post, qs } from '../api';
import { useAuth } from '../auth';
import './staffing.css';

/**
 * Öğretmen atamaları (owner, 1 Dec 2026): bir öğretmen 1–12 bütün şubelere, hem matematik hem fiziğe ya da yalnız
 * 5/A ve 7/C matematiğe girebilir; izinde vekil girer (bugün / tarih aralığı / X ders); öğretmen başka şubelere
 * alınabilir ya da okuldan ayrılabilir. Made for managers who want it simple: pick a teacher, tick the classes, save.
 */
type Row = { id: string; userId: string; classId: string; subjectId: string | null; type: 'SUBJECT' | 'GUIDANCE'; kind: 'REGULAR' | 'SUBSTITUTE'; forUserId?: string | null; forName?: string | null; startsOn?: string | null; endsOn?: string | null; lessonLimit?: number | null; lessonsUsed: number; pending: boolean };
type Teacher = { id: string; name: string; role: string; active: boolean; assignments: Row[] };
type Data = { today: string; season: any; seasons: any[]; classes: { id: string; name: string; gradeLevel: number; section: string }[]; subjects: { id: string; name: string }[]; teachers: Teacher[]; openSlots: any[]; substitutes: (Row & { today: boolean })[]; history: any[] };
const GUIDE = 'G';
const keyOf = (r: { subjectId: string | null }) => r.subjectId || GUIDE;
const shortDate = (d?: string | null) => d ? new Date(`${d}T12:00:00`).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }) : '';
const REASON: Record<string, string> = { MANUAL: 'kaldırıldı', MOVED: 'başka şubeye alındı', LEFT: 'okuldan ayrıldı', EXPIRED: 'süresi bitti', LIMIT: 'ders sayısı doldu' };

export function substituteSpan(r: Pick<Row, 'startsOn' | 'endsOn' | 'lessonLimit' | 'lessonsUsed' | 'pending'>) {
  if (r.lessonLimit) return `${r.lessonsUsed}/${r.lessonLimit} ders girildi`;
  if (r.startsOn && r.startsOn === r.endsOn) return `yalnız ${shortDate(r.startsOn)}`;
  if (r.endsOn) return `${r.pending ? `${shortDate(r.startsOn)} – ` : ''}${shortDate(r.endsOn)} tarihine kadar`;
  return '';
}

/** "Matematik: 5/A, 7/C · Fizik: 9/A" — long lists become a count. */
export function teacherSummary(rows: Row[], className: (id: string) => string, subjectName: (id: string | null) => string) {
  const groups = new Map<string, string[]>();
  for (const r of rows.filter((x) => x.kind === 'REGULAR' && !x.pending)) { const k = subjectName(r.subjectId); (groups.get(k) || groups.set(k, []).get(k)!).push(className(r.classId)); }
  if (!groups.size) return 'Henüz ders atanmadı';
  return [...groups].map(([s, cs]) => `${s}: ${cs.length > 5 ? `${cs.length} şube` : cs.sort((a, b) => a.localeCompare(b, 'tr', { numeric: true })).join(', ')}`).join(' · ');
}

export function TeacherStaffing() {
  const { user } = useAuth();
  const [institutions, setInstitutions] = useState<any[]>([]);
  const [institutionId, setInstitutionId] = useState(user?.role === 'SUPER_ADMIN' ? '' : (user?.institution_id || ''));
  const [seasonId, setSeasonId] = useState('');
  const [data, setData] = useState<Data | null>(null);
  const [pickId, setPickId] = useState('');
  const [find, setFind] = useState('');
  const [msg, setMsg] = useState(''); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);

  useEffect(() => { if (user?.role === 'SUPER_ADMIN') void api<any>('/api/institutions').then((r) => { setInstitutions(r.institutions || []); if (!institutionId && r.institutions?.[0]) setInstitutionId(r.institutions[0].id); }).catch(() => {}); }, [user?.role]);
  const scopeQs = (extra: Record<string, string> = {}) => qs({ ...(user?.role === 'SUPER_ADMIN' ? { institutionId } : {}), ...extra });
  const load = async (sid = seasonId) => {
    if (user?.role === 'SUPER_ADMIN' && !institutionId) return;
    try { const r = await api<Data>(`/api/staffing/overview${scopeQs(sid ? { seasonId: sid } : {})}`); setData(r); if (!sid && r.season) setSeasonId(r.season.id); }
    catch (e: any) { setError(e?.message || 'Atamalar yüklenemedi.'); }
  };
  useEffect(() => { void load(''); }, [institutionId]);
  const call = async (path: string, body: any, ok: (r: any) => string) => {
    setBusy(true); setError(''); setMsg('');
    try { const r = await post<any>(path, { ...body, ...(user?.role === 'SUPER_ADMIN' ? { institutionId } : {}), seasonId }); setMsg(ok(r)); await load(); return true; }
    catch (e: any) { setError(e?.message || 'İşlem yapılamadı.'); return false; } finally { setBusy(false); }
  };

  const className = useMemo(() => { const m = new Map((data?.classes || []).map((c) => [c.id, c.name])); return (id: string) => m.get(id) || '—'; }, [data]);
  const subjectName = useMemo(() => { const m = new Map((data?.subjects || []).map((s) => [s.id, s.name])); return (id: string | null) => id ? (m.get(id) || 'Ders') : 'Rehberlik'; }, [data]);
  const teachers = data?.teachers || [];
  const activeTeachers = teachers.filter((t) => t.active);
  const covering = useMemo(() => { const m = new Map<string, string[]>(); for (const s of data?.substitutes || []) if (s.forUserId) { const n = teachers.find((t) => t.id === s.userId)?.name || ''; const l = m.get(s.forUserId) || []; if (!l.includes(n)) l.push(n); m.set(s.forUserId, l); } return m; }, [data]);
  const shown = teachers.filter((t) => t.name.toLocaleLowerCase('tr').includes(find.toLocaleLowerCase('tr')));
  const picked = teachers.find((t) => t.id === pickId) || null;

  return <div className="staffing">
    <div className="page-head"><div><span className="eyebrow">Kadro</span><h1>Öğretmen Atamaları</h1><p>Öğretmeni seçin, gireceği dersleri ve şubeleri işaretleyin. İzin, vekil, şube değişikliği ve ayrılış da buradan.</p></div>
      <div className="st-head-tools">
        {user?.role === 'SUPER_ADMIN' && <select aria-label="Kurum" value={institutionId} onChange={(e) => { setInstitutionId(e.target.value); setSeasonId(''); setPickId(''); }}>{institutions.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}</select>}
        {(data?.seasons?.length || 0) > 1 && <select aria-label="Akademik yıl" value={seasonId} onChange={(e) => { setSeasonId(e.target.value); void load(e.target.value); }}>{data!.seasons.map((s) => <option key={s.id} value={s.id}>{s.academic_year}</option>)}</select>}
      </div></div>
    {error && <div className="alert error" role="alert">{error}</div>}
    {msg && <div className="alert success" role="status">{msg}</div>}
    {data && !data.season && <div className="empty">Önce bir akademik yıl ve şubeler tanımlayın.</div>}

    {data?.season && <>
      <OpenSlots slots={data.openSlots} teachers={activeTeachers} busy={busy} onGive={(slots) => call('/api/staffing/handover', { slots }, (r) => `${r.created} ders yeni öğretmenine verildi.`)} />
      <TodaySubstitutes rows={data.substitutes} teachers={teachers} className={className} subjectName={subjectName} busy={busy} onEnd={(id) => call(`/api/staffing/assignment/${id}/end`, {}, () => 'Vekillik bitirildi.')} />

      <div className="st-main">
        <aside className="st-list" aria-label="Öğretmenler">
          <label className="st-find"><Search size={16} /><input placeholder="Öğretmen ara" value={find} onChange={(e) => setFind(e.target.value)} /></label>
          {!teachers.length && <div className="empty">Önce Kullanıcılar ekranından öğretmenleri ekleyin.</div>}
          <ul>{shown.map((t) => {
            const away = covering.get(t.id);
            return <li key={t.id}><button type="button" className={`${t.id === pickId ? 'on' : ''}${t.active ? '' : ' gone'}`} onClick={() => { setPickId(t.id); setMsg(''); setError(''); if (window.innerWidth < 860) setTimeout(() => document.querySelector('.st-detail')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60); }}>
              <strong>{t.name}{t.role === 'GUIDANCE_TEACHER' && <em className="st-tag">Rehber</em>}{!t.active && <em className="st-tag mute">Ayrıldı</em>}{away && <em className="st-tag warn">Vekili: {away.join(', ')}</em>}</strong>
              <small>{t.active ? teacherSummary(t.assignments, className, subjectName) : 'Hesap donduruldu'}</small>
            </button></li>;
          })}</ul>
        </aside>
        <section className="st-detail">
          {!picked ? <div className="st-hint"><Users size={28} /><p>Soldan bir öğretmen seçin.</p></div>
            : <TeacherPanel key={picked.id + (data.season?.id || '')} teacher={picked} data={data} teachers={activeTeachers} busy={busy} className={className} subjectName={subjectName}
                onSave={(items) => call(`/api/staffing/teacher/${picked.id}/plan`, { items }, (r) => `Kaydedildi: ${r.added} şube eklendi${r.closed ? `, ${r.closed} şube çıkarıldı` : ''}.`)}
                onSubstitute={(body) => call('/api/staffing/substitute', { ...body, absentUserId: picked.id }, (r) => `Vekil atandı (${r.created} ders). Vekil öğretmene bildirim gitti.`)}
                onEnd={(id) => call(`/api/staffing/assignment/${id}/end`, {}, () => 'Vekillik bitirildi.')}
                onLeave={() => call(`/api/staffing/teacher/${picked.id}/leave`, {}, (r) => `${picked.name} okuldan ayrıldı olarak işaretlendi. ${r.closed} ders boşa çıktı; yukarıdan yeni öğretmenlerine verebilirsiniz.`)} />}
        </section>
      </div>

      {data.history.length > 0 && <details className="st-history"><summary><History size={16} /> Geçmiş ({data.history.length})</summary>
        <table><thead><tr><th>Öğretmen</th><th>Ders</th><th>Tarih</th><th>Durum</th></tr></thead><tbody>
          {data.history.map((h) => <tr key={h.id}><td>{h.teacher}{h.kind === 'SUBSTITUTE' && <small> (vekil{h.forName ? `, ${h.forName} yerine` : ''})</small>}</td><td>{h.className} {h.subjectName}</td><td>{shortDate(h.startsOn)} – {shortDate(h.endedOn)}</td><td>{REASON[h.endReason] || '—'}</td></tr>)}
        </tbody></table></details>}
    </>}
  </div>;
}

function OpenSlots({ slots, teachers, busy, onGive }: { slots: any[]; teachers: Teacher[]; busy: boolean; onGive: (s: any[]) => Promise<boolean> }) {
  const [to, setTo] = useState<Record<string, string>>({});
  if (!slots.length) return null;
  const k = (s: any) => `${s.classId}|${s.subjectId || GUIDE}`;
  const ready = slots.filter((s) => to[k(s)]);
  return <section className="st-card st-open" aria-label="Boşta kalan dersler">
    <header><AlertTriangle size={20} /><div><h2>Öğretmeni olmayan dersler ({slots.length})</h2><p>Bu derslerin öğretmeni ayrıldı ya da başka şubeye alındı. Yeni öğretmeni seçip verin.</p></div>
      <select aria-label="Hepsini tek öğretmene ver" value="" onChange={(e) => { const v = e.target.value; if (v) setTo(Object.fromEntries(slots.map((s) => [k(s), v]))); }}><option value="">Hepsine aynı öğretmeni seç…</option>{teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></header>
    <ul>{slots.map((s) => <li key={k(s)}><span><strong>{s.className} {s.subjectName}</strong><small>Önceki: {s.lastTeacher} · {REASON[s.endReason] || ''}</small></span>
      <select aria-label={`${s.className} ${s.subjectName} öğretmeni`} value={to[k(s)] || ''} onChange={(e) => setTo({ ...to, [k(s)]: e.target.value })}><option value="">Öğretmen seçin</option>{teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></li>)}</ul>
    <footer><button type="button" className="primary" disabled={busy || !ready.length} onClick={async () => { if (await onGive(ready.map((s) => ({ classId: s.classId, subjectId: s.subjectId, toUserId: to[k(s)] })))) setTo({}); }}><Check size={17} /> {ready.length ? `${ready.length} dersi ver` : 'Öğretmen seçin'}</button></footer>
  </section>;
}

function TodaySubstitutes({ rows, teachers, className, subjectName, busy, onEnd }: { rows: (Row & { today: boolean })[]; teachers: Teacher[]; className: (id: string) => string; subjectName: (id: string | null) => string; busy: boolean; onEnd: (id: string) => void }) {
  if (!rows.length) return null;
  const name = (id: string) => teachers.find((t) => t.id === id)?.name || '';
  return <section className="st-card st-subs" aria-label="Vekil dersler">
    <header><CalendarClock size={20} /><div><h2>Vekil girilen dersler ({rows.length})</h2><p>Süresi dolunca kendiliğinden kapanır. İzindeki öğretmen şubesini görmeye devam eder.</p></div></header>
    <ul>{rows.map((r) => <li key={r.id}><span><strong>{className(r.classId)} {subjectName(r.subjectId)}</strong><small>{name(r.userId)}{r.forName ? `, ${r.forName} yerine` : ''} · {r.pending ? 'başlayacak: ' : ''}{substituteSpan(r)}</small></span>
      <button type="button" className="link-button" disabled={busy} onClick={() => onEnd(r.id)}><X size={15} /> Bitir</button></li>)}</ul>
  </section>;
}

function TeacherPanel({ teacher, data, teachers, busy, className, subjectName, onSave, onSubstitute, onEnd, onLeave }: {
  teacher: Teacher; data: Data; teachers: Teacher[]; busy: boolean; className: (id: string) => string; subjectName: (id: string | null) => string;
  onSave: (items: { subjectId: string | null; classIds: string[] }[]) => Promise<boolean>; onSubstitute: (b: any) => Promise<boolean>; onEnd: (id: string) => void; onLeave: () => Promise<boolean>;
}) {
  const regular = teacher.assignments.filter((r) => r.kind === 'REGULAR' && !r.pending);
  const original = useMemo(() => { const m: Record<string, string[]> = {}; for (const r of regular) (m[keyOf(r)] ||= []).push(r.classId); return m; }, [teacher]);
  const [draft, setDraft] = useState<Record<string, Set<string>>>(() => Object.fromEntries(Object.entries(original).map(([k, v]) => [k, new Set(v)])));
  const keys = Object.keys(draft);
  const [subject, setSubject] = useState(keys[0] || '');
  const [mode, setMode] = useState<'plan' | 'sub' | 'leave'>('plan');
  const grades = useMemo(() => { const m = new Map<number, typeof data.classes>(); for (const c of data.classes) (m.get(c.gradeLevel) || m.set(c.gradeLevel, []).get(c.gradeLevel)!).push(c); return [...m]; }, [data.classes]);
  const changes = keys.map((k) => { const was = new Set(original[k] || []), now = draft[k]; return { k, add: [...now].filter((c) => !was.has(c)).length, del: [...was].filter((c) => !now.has(c)).length }; }).filter((c) => c.add || c.del);
  const sel = draft[subject] || new Set<string>();
  const toggle = (ids: string[], on?: boolean) => setDraft((d) => { const n = new Set(d[subject]); const all = ids.every((i) => n.has(i)); for (const i of ids) (on ?? !all) ? n.add(i) : n.delete(i); return { ...d, [subject]: n }; });
  const addSubject = (k: string) => { if (!k) return; setDraft((d) => d[k] ? d : { ...d, [k]: new Set() }); setSubject(k); };
  const subs = data.substitutes.filter((s) => s.forUserId === teacher.id);
  const asSub = teacher.assignments.filter((r) => r.kind === 'SUBSTITUTE');

  if (!teacher.active) return <div className="st-panel"><h2>{teacher.name}</h2><p className="st-muted">Bu öğretmen okuldan ayrıldı; hesabı donduruldu, geçmiş kayıtlarda adı görünmeye devam eder. Geri dönerse Kullanıcılar ekranından hesabı yeniden açabilirsiniz.</p></div>;
  return <div className="st-panel">
    <header className="st-panel-head"><div><h2>{teacher.name}</h2><p>{teacherSummary(teacher.assignments, className, subjectName)}</p></div>
      <nav className="st-tabs" aria-label="İşlem">
        <button type="button" className={mode === 'plan' ? 'on' : ''} onClick={() => setMode('plan')}><UserRoundCog size={16} /> Dersleri</button>
        <button type="button" className={mode === 'sub' ? 'on' : ''} disabled={!regular.length} onClick={() => setMode('sub')}><CalendarClock size={16} /> Vekil ata</button>
        <button type="button" className={mode === 'leave' ? 'on st-danger' : 'st-danger'} onClick={() => setMode('leave')}><LogOut size={16} /> Okuldan ayrıldı</button>
      </nav></header>

    {(subs.length > 0 || asSub.length > 0) && <ul className="st-notes">
      {subs.map((s) => <li key={s.id}><CalendarClock size={15} /> <span><strong>{className(s.classId)} {subjectName(s.subjectId)}</strong> derslerine {teachers.find((t) => t.id === s.userId)?.name || 'vekil'} giriyor · {substituteSpan(s)}</span><button type="button" className="link-button" disabled={busy} onClick={() => onEnd(s.id)}>Bitir</button></li>)}
      {asSub.map((s) => <li key={s.id}><CalendarClock size={15} /> <span>Vekil olarak <strong>{className(s.classId)} {subjectName(s.subjectId)}</strong> dersine giriyor{s.forName ? ` (${s.forName} yerine)` : ''} · {substituteSpan(s)}</span><button type="button" className="link-button" disabled={busy} onClick={() => onEnd(s.id)}>Bitir</button></li>)}
    </ul>}

    {mode === 'plan' && <div className="st-plan">
      <div className="st-subjects" role="tablist" aria-label="Dersler">
        {keys.map((k) => <button key={k} type="button" role="tab" aria-selected={k === subject} className={k === subject ? 'on' : ''} onClick={() => setSubject(k)}>{k === GUIDE ? 'Rehberlik' : subjectName(k)} <b>{draft[k].size}</b></button>)}
        <select aria-label="Ders ekle" value="" onChange={(e) => addSubject(e.target.value)}><option value="">+ Ders ekle</option>
          {!draft[GUIDE] && <option value={GUIDE}>Rehberlik (sınıfın tüm dersleri)</option>}
          {data.subjects.filter((s) => !draft[s.id]).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
      </div>
      {!subject ? <p className="st-muted">Önce "+ Ders ekle" ile öğretmenin gireceği dersi seçin.</p> : <>
        <div className="st-grid-tools"><span>{subject === GUIDE ? 'Rehberlik yapacağı şubeler' : `${subjectName(subject)} dersine gireceği şubeler`}: <strong>{sel.size}</strong></span>
          <button type="button" className="link-button" onClick={() => toggle(data.classes.map((c) => c.id), true)}>Hepsini seç</button>
          <button type="button" className="link-button" onClick={() => toggle(data.classes.map((c) => c.id), false)}>Temizle</button></div>
        {!data.classes.length && <div className="empty">Bu akademik yılda şube yok.</div>}
        <div className="st-grid">{grades.map(([g, cs]) => { const all = cs.every((c) => sel.has(c.id)); return <div key={g} className="st-row">
          <button type="button" className={`st-grade${all ? ' on' : ''}`} aria-pressed={all} onClick={() => toggle(cs.map((c) => c.id))}>{g}. sınıf</button>
          <div className="st-cells">{cs.map((c) => <button key={c.id} type="button" aria-pressed={sel.has(c.id)} aria-label={c.name} className={sel.has(c.id) ? 'on' : ''} onClick={() => toggle([c.id])}>{c.section}</button>)}</div>
        </div>; })}</div>
      </>}
      <footer className="st-save"><span>{changes.length ? changes.map((c) => `${c.k === GUIDE ? 'Rehberlik' : subjectName(c.k)}: ${c.add ? `+${c.add}` : ''}${c.add && c.del ? ' ' : ''}${c.del ? `−${c.del}` : ''}`).join(' · ') : 'Değişiklik yok'}</span>
        <button type="button" className="primary" disabled={busy || !changes.length} onClick={() => void onSave(changes.map((c) => ({ subjectId: c.k === GUIDE ? null : c.k, classIds: [...draft[c.k]] })))}><Save size={17} /> Kaydet</button></footer>
    </div>}

    {mode === 'sub' && <SubstituteForm rows={regular} teacher={teacher} teachers={teachers.filter((t) => t.id !== teacher.id)} today={data.today} busy={busy} className={className} subjectName={subjectName} onSubmit={async (b) => { if (await onSubstitute(b)) setMode('plan'); }} />}

    {mode === 'leave' && <div className="st-leave">
      <p><strong>{teacher.name}</strong> okuldan ayrıldı olarak işaretlenecek:</p>
      <ul><li>Hesabı dondurulur, silinmez. Giriş yapamaz.</li><li>Girdiği {regular.length} ders boşa çıkar ve yukarıda "Öğretmeni olmayan dersler" listesinde görünür; oradan tek tıkla yeni öğretmenlere verebilirsiniz.</li><li>Sınavlar, yoklamalar ve hazırladığı sorular kurumda kalır.</li></ul>
      <div className="st-actions"><button type="button" className="danger" disabled={busy} onClick={() => void onLeave()}><LogOut size={17} /> Evet, okuldan ayrıldı</button><button type="button" className="ghost" onClick={() => setMode('plan')}>Vazgeç</button></div>
    </div>}
  </div>;
}

function SubstituteForm({ rows, teacher, teachers, today, busy, className, subjectName, onSubmit }: { rows: Row[]; teacher: Teacher; teachers: Teacher[]; today: string; busy: boolean; className: (id: string) => string; subjectName: (id: string | null) => string; onSubmit: (b: any) => void }) {
  const [pick, setPick] = useState<Set<string>>(() => new Set(rows.map((r) => r.id)));
  const [sub, setSub] = useState(''); const [mode, setMode] = useState<'TODAY' | 'RANGE' | 'LESSONS'>('TODAY');
  const [startsOn, setStartsOn] = useState(today); const [endsOn, setEndsOn] = useState(today); const [lessons, setLessons] = useState(1);
  const sorted = [...rows].sort((a, b) => className(a.classId).localeCompare(className(b.classId), 'tr', { numeric: true }));
  const ok = sub && pick.size && (mode !== 'RANGE' || (startsOn && endsOn && endsOn >= startsOn)) && (mode !== 'LESSONS' || (lessons >= 1 && lessons <= 50));
  return <div className="st-sub">
    <p className="st-muted">{teacher.name} izinli ya da raporluyken derslerine kimin gireceğini seçin. {teacher.name} şubelerini görmeye devam eder.</p>
    <fieldset><legend>Hangi derslere?</legend>
      <div className="st-checks">{sorted.map((r) => <label key={r.id}><input type="checkbox" checked={pick.has(r.id)} onChange={() => setPick((s) => { const n = new Set(s); n.has(r.id) ? n.delete(r.id) : n.add(r.id); return n; })} /> {className(r.classId)} {subjectName(r.subjectId)}</label>)}</div></fieldset>
    <label>Vekil öğretmen<select value={sub} onChange={(e) => setSub(e.target.value)}><option value="">Seçin</option>{teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
    <fieldset><legend>Ne kadar süre?</legend>
      <div className="st-seg" role="radiogroup">{([['TODAY', 'Sadece bugün'], ['RANGE', 'Tarih aralığı'], ['LESSONS', 'Ders sayısı']] as const).map(([v, l]) => <button key={v} type="button" role="radio" aria-checked={mode === v} className={mode === v ? 'on' : ''} onClick={() => setMode(v)}>{l}</button>)}</div>
      {mode === 'RANGE' && <div className="st-inline"><label>Başlangıç<input type="date" min={today} value={startsOn} onChange={(e) => setStartsOn(e.target.value)} /></label><label>Bitiş<input type="date" min={startsOn || today} value={endsOn} onChange={(e) => setEndsOn(e.target.value)} /></label></div>}
      {mode === 'LESSONS' && <div className="st-inline"><label>Kaç derse girecek?<input type="number" min={1} max={50} value={lessons} onChange={(e) => setLessons(Number(e.target.value))} /></label><small>Vekil bu kadar ders yoklaması alınca erişimi ertesi gün kapanır.</small></div>}
    </fieldset>
    <div className="st-actions"><button type="button" className="primary" disabled={busy || !ok} onClick={() => onSubmit({ substituteUserId: sub, assignmentIds: [...pick], mode, startsOn, endsOn, lessonLimit: lessons })}><Check size={17} /> Vekili ata</button></div>
  </div>;
}
