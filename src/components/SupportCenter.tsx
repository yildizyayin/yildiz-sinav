import { useEffect, useState } from 'react';
import { CheckCircle2, LifeBuoy, Users } from 'lucide-react';
import { api } from '../api';
import './support-center.css';

/**
 * Destek (owner, 30 Nov 2026): students still developing an outcome in recent exams, grouped by outcome, and one
 * press to set up an etüt / course / extra lesson for them with a teacher and a time. Institution manager only.
 */
export const KIND_LABEL: Record<string, string> = { ETUT: 'Etüt', KURS: 'Kurs', EK_DERS: 'Ek ders' };

export function SupportCenter() {
  const [needs, setNeeds] = useState<any>(null); const [groups, setGroups] = useState<any[]>([]);
  const [open, setOpen] = useState(''); const [picked, setPicked] = useState<string[]>([]);
  const [kind, setKind] = useState('ETUT'); const [teacher, setTeacher] = useState(''); const [title, setTitle] = useState('');
  const [plan, setPlan] = useState<Plan>(EMPTY_PLAN); const [planFor, setPlanFor] = useState('');
  const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [notice, setNotice] = useState('');
  const load = async () => {
    try { const [n, g] = await Promise.all([api<any>('/api/v2/support/needs'), api<any>('/api/v2/support/groups')]); setNeeds(n); setGroups(g.groups || []); }
    catch (e: any) { setError(e.message); setNeeds({ outcomes: [], teachers: [] }); }
  };
  useEffect(() => { void load(); }, []);
  const start = (o: any) => { setOpen(o.outcomeId); setPicked(o.students.map((s: any) => s.id)); setKind('ETUT'); setTeacher(''); setPlan(EMPTY_PLAN); setTitle(`${o.code || ''} etüdü`.trim()); setNotice(''); };
  const create = async (o: any) => {
    setBusy(true); setError('');
    try {
      await api('/api/v2/support/groups', { method: 'POST', body: JSON.stringify({ title, kind, outcomeId: o.outcomeId, teacherUserId: teacher || null, ...planBody(plan), studentIds: picked }) });
      setNotice(`${KIND_LABEL[kind]} grubu kuruldu: ${picked.length} öğrenci.`); setOpen(''); await load();
    } catch (e: any) { setError(e.message); } finally { setBusy(false); }
  };
  const saveSchedule = async (id: string) => { setBusy(true); setError(''); try { await api(`/api/v2/support/groups/${encodeURIComponent(id)}/schedule`, { method: 'POST', body: JSON.stringify(planBody(plan)) }); setPlanFor(''); setNotice('Grubun günü ve saati kaydedildi; öğretmenin ve öğrencilerin takviminde görünür.'); await load(); } catch (e: any) { setError(e.message); } finally { setBusy(false); } };
  const closeGroup = async (id: string) => { setBusy(true); try { await api(`/api/v2/support/groups/${encodeURIComponent(id)}/close`, { method: 'POST', body: '{}' }); await load(); } catch (e: any) { setError(e.message); } finally { setBusy(false); } };
  const outcomes: any[] = needs?.outcomes || [];
  const active = groups.filter((g) => g.status === 'ACTIVE');
  return <section className="sup" aria-labelledby="sup-title">
    <div className="sup-head"><div><span className="eyebrow">Destek</span><h2 id="sup-title">Destek gereken öğrenciler</h2>
      <p>Son {needs?.windowDays || 120} günün sınavlarında bir kazanımda %50'nin altında kalan öğrenciler. Bir kazanımı seçip etüt, kurs ya da ek ders grubu kurun.</p></div></div>
    {error && <div className="alert error" role="alert">{error}</div>}
    {notice && <div className="alert success" role="status"><CheckCircle2 size={16} aria-hidden="true" /> {notice}</div>}
    {active.length > 0 && <div className="sup-groups" aria-label="Kurulan gruplar">{active.map((g) => <article key={g.id} className="sup-group">
      <span className="sup-kind">{KIND_LABEL[g.kind] || g.kind}</span>
      <div><strong>{g.title}</strong><small>{[g.outcome?.code, g.teacherName || 'öğretmen seçilmedi', g.schedule, `${g.studentCount} öğrenci`].filter(Boolean).join(' · ')}</small>
        {g.report && <small className="sup-report">{g.next ? `Sıradaki: ${new Date(`${g.next}T12:00:00`).toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' })}` : g.weekday ? 'Planlı etüt günü kalmadı' : 'Gün ve saat verilmedi'}{g.report.sessions ? ` · ${g.report.sessions} etüt yapıldı, katılım %${g.report.attendanceRate}` : ''}{g.report.outcomeBefore != null ? ` · kazanım %${g.report.outcomeBefore}${g.report.outcomeAfter != null ? ` → %${g.report.outcomeAfter}` : ' (sonraki sınav bekleniyor)'}` : ''}</small>}
        {planFor === g.id && <div className="sup-plan"><PlanFields plan={plan} setPlan={setPlan} /><div className="sup-actions"><button type="button" className="sup-primary" disabled={busy || !plan.weekday || !plan.startTime} onClick={() => void saveSchedule(g.id)}>Kaydet</button><button type="button" className="sup-ghost" onClick={() => setPlanFor('')}>Vazgeç</button></div></div>}</div>
      {planFor !== g.id && <button type="button" className="sup-ghost" disabled={busy} onClick={() => { setPlanFor(g.id); setPlan(g.weekday ? { weekday: String(g.weekday), startTime: g.startTime || '', duration: String(g.duration || 40), place: g.place || '', endsOn: g.endsOn || '' } : EMPTY_PLAN); }}>{g.weekday ? 'Gün/saat' : 'Gün/saat ver'}</button>}
      <button type="button" className="sup-ghost" disabled={busy} onClick={() => void closeGroup(g.id)}>Bitti</button>
    </article>)}</div>}
    {needs === null ? <p className="muted">Yükleniyor…</p> : !outcomes.length ? <p className="sup-empty"><LifeBuoy size={16} aria-hidden="true" /> Son sınavlarda belirgin desteğe ihtiyaç gösteren kazanım yok.</p> :
      <div className="sup-list">{outcomes.map((o) => <article key={o.outcomeId} className={`sup-item ${open === o.outcomeId ? 'open' : ''}`}>
        <div className="sup-item-row">
          <div className="sup-item-text"><strong>{o.code ? `${o.code} · ` : ''}{o.title}</strong><small>{[o.subject, o.gradeLevel ? `${o.gradeLevel}. sınıf` : null, [...new Set(o.students.map((s: any) => s.className).filter(Boolean))].join(', ')].filter(Boolean).join(' · ')}</small></div>
          <span className="sup-count"><Users size={15} aria-hidden="true" /> {o.students.length}</span>
          {open !== o.outcomeId && <button type="button" className="sup-primary" onClick={() => start(o)}>Grup kur</button>}
        </div>
        {open === o.outcomeId && <div className="sup-form">
          <div className="sup-kinds" role="radiogroup" aria-label="Tür">{Object.entries(KIND_LABEL).map(([k, l]) => <button key={k} type="button" role="radio" aria-checked={kind === k} className={kind === k ? 'on' : ''} onClick={() => setKind(k)}>{l}</button>)}</div>
          <div className="sup-fields">
            <label>Grup adı<input value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} /></label>
            <label>Öğretmen<select value={teacher} onChange={(e) => setTeacher(e.target.value)}><option value="">Sonra seçerim</option>{(needs.teachers || []).map((t: any) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
          </div>
          <PlanFields plan={plan} setPlan={setPlan} />
          <fieldset className="sup-students"><legend>Öğrenciler ({picked.length})</legend>{o.students.map((s: any) => <label key={s.id} className="check"><input type="checkbox" checked={picked.includes(s.id)} onChange={(e) => setPicked(e.target.checked ? [...picked, s.id] : picked.filter((x) => x !== s.id))} /> {s.name} <small>{s.className || ''} · %{s.rate}</small></label>)}</fieldset>
          <div className="sup-actions"><button type="button" className="sup-primary" disabled={busy || !picked.length || title.trim().length < 3} onClick={() => void create(o)}>{busy ? 'Kuruluyor…' : `${KIND_LABEL[kind]} grubunu kur`}</button><button type="button" className="sup-ghost" onClick={() => setOpen('')}>Vazgeç</button></div>
        </div>}
      </article>)}</div>}
  </section>;
}

/** Etüt takvimi (owner, 1 Dec 2026): a weekly day and time; the group then shows in the calendars. */
type Plan = { weekday: string; startTime: string; duration: string; place: string; endsOn: string };
const EMPTY_PLAN: Plan = { weekday: '', startTime: '', duration: '40', place: '', endsOn: '' };
const DAYS = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
export const planBody = (p: Plan) => (p.weekday && p.startTime ? { weekday: Number(p.weekday), startTime: p.startTime, duration: Number(p.duration) || 40, place: p.place || undefined, endsOn: p.endsOn || undefined } : {});
function PlanFields({ plan, setPlan }: { plan: Plan; setPlan: (p: Plan) => void }) {
  return <div className="sup-fields sup-plan-fields">
    <label>Gün<select value={plan.weekday} onChange={(e) => setPlan({ ...plan, weekday: e.target.value })}><option value="">Seçin</option>{DAYS.map((d, i) => <option key={d} value={i + 1}>{d}</option>)}</select></label>
    <label>Saat<input type="time" min="07:00" max="22:59" value={plan.startTime} onChange={(e) => setPlan({ ...plan, startTime: e.target.value })} /></label>
    <label>Süre (dk)<input type="number" min={15} max={240} step={5} value={plan.duration} onChange={(e) => setPlan({ ...plan, duration: e.target.value })} /></label>
    <label>Yer<input value={plan.place} maxLength={60} placeholder="Örn. 2. kat etüt sınıfı" onChange={(e) => setPlan({ ...plan, place: e.target.value })} /></label>
    <label>Bitiş (isteğe bağlı)<input type="date" value={plan.endsOn} onChange={(e) => setPlan({ ...plan, endsOn: e.target.value })} /></label>
  </div>;
}
