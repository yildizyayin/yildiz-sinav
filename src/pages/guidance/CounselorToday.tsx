import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertTriangle, CalendarClock, CalendarPlus, ClipboardList, MessageCircle, TrendingDown, UserX, Users } from 'lucide-react';
import { api } from '../../api';
import { useAuth } from '../../auth';
import { KIND, MESSAGE_CATEGORY, SENDER, TOPIC, dateTr, properCase, timeTr } from './labels';
import { MeetingForm } from './GuidanceCenter';
import './counselor-today.css';

/**
 * Rehber öğretmenin Bugün ekranı (owner, 1 Dec 2026, teacher and guidance panel): the same calm layout as the teacher's
 * Bugün — what is on today, what teachers reported, what students and parents wrote, and who needs attention (rising
 * absence, falling exam results). Every line says why; the guidance teacher decides. Nothing here labels a student.
 */
const REF_TOPIC: Record<string, string> = { ATTENDANCE: 'Devamsızlık', ACADEMIC: 'Ders başarısı', BEHAVIOR: 'Davranış', PEER: 'Arkadaş ilişkisi / zorbalık', FAMILY: 'Aile', HEALTH: 'Sağlık', OTHER: 'Diğer' };
const REF_REQUEST: Record<string, string> = { MEET_STUDENT: 'Öğrenciyle görüşülsün', MEET_PARENT: 'Veliyle görüşülsün', CLASS_ACTIVITY: 'Sınıfa etkinlik yapılsın', ADVICE: 'Öğretmene öneri', INFO: 'Bilgi için' };
const hello = () => { const h = new Date().getHours(); return h < 11 ? 'Günaydın' : h < 18 ? 'İyi günler' : 'İyi akşamlar'; };
const topicFor = (m: any) => m.category === 'PEER_BULLYING' ? 'PEER_BULLYING' : m.category === 'STUDY' ? 'STUDY' : m.category === 'FAMILY' ? 'FAMILY' : 'OTHER';

export function CounselorToday() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState<any>(null); const [students, setStudents] = useState<any[]>([]);
  const [error, setError] = useState(''); const [planFor, setPlanFor] = useState<any>(null);
  const load = useCallback(() => api<any>('/api/guidance-center/today').then(setData).catch((e) => setError(e.message)), []);
  useEffect(() => { void load(); void api<any>('/api/guidance-center/students').then((r) => setStudents(r.students || [])).catch(() => {}); }, [load]);
  const setStatus = async (id: string, status: string) => { try { await api(`/api/guidance-center/messages/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify({ status }) }); void load(); } catch (e: any) { setError(e.message); } };
  if (error && !data) return <div className="page"><div className="alert error">{error}</div></div>;
  if (!data) return <div className="page"><p className="muted">Yükleniyor…</p></div>;
  const fromTeachers = data.messages.filter((m: any) => m.sender_role === 'TEACHER');
  const others = data.messages.filter((m: any) => m.sender_role !== 'TEACHER');
  const urgent = data.messages.filter((m: any) => m.urgent).length;
  const att = data.attention?.attendance || [], drops = data.attention?.drops || [];
  const first = String(user?.display_name || '').split(/\s+/)[0];
  const parts = [data.meetings.length ? `${data.meetings.length} görüşmeniz var` : 'bugün planlı görüşmeniz yok', fromTeachers.length ? `${fromTeachers.length} öğretmen bildirimi bekliyor` : '', others.length ? `${others.length} mesaj var` : ''].filter(Boolean);
  const plan = (m: any) => setPlanFor({ studentIds: [m.student_id], topic: topicFor(m), kind: m.sender_role === 'PARENT' || m.request_kind === 'MEET_PARENT' ? 'PARENT' : 'INDIVIDUAL', sourceMessageId: m.id });
  return <div className="ct">
    <header className="ct-head">
      <div><small>{new Date().toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' })}</small><h1>{hello()}{first ? `, ${first}` : ''}</h1>
        <p>{parts.join(', ')}.{urgent ? <b className="ct-urgent"> {urgent} acil mesaj önce.</b> : null}</p></div>
      <div className="ct-quick">
        <button type="button" onClick={() => setPlanFor({})}><CalendarPlus size={17} /> Görüşme planla</button>
        <Link to="/rehberlik/ogrenciler"><Users size={17} /> Öğrenciler ({data.studentCount})</Link>
        <Link to="/rehberlik/erken-uyari"><AlertTriangle size={17} /> Erken uyarı ({data.warningCount})</Link>
      </div>
    </header>
    {error && <div className="alert error">{error}</div>}
    {planFor && <section className="ct-sec"><h2><CalendarPlus size={18} /> Görüşme planla <button type="button" className="link-button" onClick={() => setPlanFor(null)}>Kapat</button></h2>
      <MeetingForm students={students} preset={planFor} onDone={() => { setPlanFor(null); void load(); }} /></section>}

    <div className="ct-two">
      <section className="ct-sec" aria-labelledby="ct-meet"><h2 id="ct-meet"><CalendarClock size={18} /> Bugünkü görüşmelerim <Link to="/rehberlik/gorusmeler">Tümü</Link></h2>
        {!data.meetings.length ? <p className="muted">Bugün planlı görüşme yok.</p>
          : <ol className="ct-time">{data.meetings.map((m: any) => <li key={m.id}><b>{timeTr(m.scheduled_at)}</b><div><strong>{m.students.map(properCase).join(', ')}</strong><small>{m.title || TOPIC[m.topic] || ''} · {KIND[m.kind]}</small></div></li>)}</ol>}
        {data.followUps.length > 0 && <><h3>İzleme zamanı gelenler</h3><ul className="ct-list">{data.followUps.map((m: any) => <li key={m.id}><strong>{m.students.map(properCase).join(', ')}</strong><small>{dateTr(m.follow_up_date)}{m.next_step ? ` · ${m.next_step}` : ''}</small></li>)}</ul></>}
      </section>
      <section className="ct-sec" aria-labelledby="ct-ref"><h2 id="ct-ref"><ClipboardList size={18} /> Öğretmenlerden gelen bildirimler</h2>
        {!fromTeachers.length ? <p className="muted">Bekleyen öğretmen bildirimi yok.</p>
          : <ul className="ct-cards">{fromTeachers.map((m: any) => <li key={m.id} className={m.urgent ? 'urgent' : ''}>
            <div className="ct-row"><strong>{properCase(m.student) || '—'}</strong><span className="muted">{m.class_name}</span>{m.urgent ? <span className="ct-tag bad">Acil</span> : m.priority === 'HIGH' ? <span className="ct-tag warn">Önemli</span> : null}</div>
            <small>{m.sender || 'Öğretmen'} · {REF_TOPIC[m.referral_topic] || MESSAGE_CATEGORY[m.category]}{m.request_kind ? ` · ${REF_REQUEST[m.request_kind]}` : ''} · {dateTr(m.created_at)}</small>
            <p>{m.body}</p>
            <div className="ct-actions">{m.student_id && <button type="button" className="primary" onClick={() => plan(m)}>Görüşme planla</button>}{m.status === 'NEW' && <button type="button" onClick={() => void setStatus(m.id, 'SEEN')}>Aldım</button>}<button type="button" onClick={() => void setStatus(m.id, 'CLOSED')}>Kapat</button></div>
            <Reply m={m} onDone={() => void load()} onError={setError} />
          </li>)}</ul>}
      </section>
    </div>

    <section className="ct-sec" aria-labelledby="ct-msg"><h2 id="ct-msg"><MessageCircle size={18} /> Öğrenci ve velilerden mesajlar</h2>
      {!others.length ? <p className="muted">Açık mesaj yok.</p>
        : <ul className="ct-cards">{others.map((m: any) => <li key={m.id} className={m.urgent ? 'urgent' : ''}>
          <div className="ct-row"><strong>{m.anonymous ? `İsimsiz öğrenci · ${m.class_name || 'sınıf yok'}` : properCase(m.student) || m.sender}</strong>{!m.anonymous && m.class_name ? <span className="muted">{m.class_name}</span> : null}<span className="ct-tag">{SENDER[m.sender_role]} · {MESSAGE_CATEGORY[m.category]}</span>{m.urgent ? <span className="ct-tag bad">Acil</span> : null}</div>
          <p>{m.body}</p><small>{dateTr(m.created_at)}</small>
          <div className="ct-actions">{!m.anonymous && m.student_id && <button type="button" className="primary" onClick={() => plan(m)}>Görüşme planla</button>}{m.status === 'NEW' && <button type="button" onClick={() => void setStatus(m.id, 'SEEN')}>Görüldü</button>}<button type="button" onClick={() => void setStatus(m.id, 'CLOSED')}>Kapat</button></div>
          {m.anonymous ? <small>İsimsiz mesaj: sınıfa yönelik önleyici bir çalışma düşünebilirsiniz.</small> : null}
        </li>)}</ul>}
    </section>

    <div className="ct-two">
      <Attention title="Devamsızlığı artanlar" icon={<UserX size={18} />} rows={att} empty="Son 30 günde dikkat çeken devamsızlık yok." onOpen={(id) => navigate(`/rehberlik/ogrenciler/${encodeURIComponent(id)}`)} />
      <Attention title="Sınavda düşüş" icon={<TrendingDown size={18} />} rows={drops} empty="Son sınavlarda belirgin düşüş yok." onOpen={(id) => navigate(`/rehberlik/ogrenciler/${encodeURIComponent(id)}`)} />
    </div>
  </div>;
}

function Attention({ title, icon, rows, empty, onOpen }: { title: string; icon: React.ReactNode; rows: any[]; empty: string; onOpen: (id: string) => void }) {
  return <section className="ct-sec"><h2>{icon} {title}{rows.length ? <span className="ct-count">{rows.length}</span> : null}</h2>
    {!rows.length ? <p className="muted">{empty}</p> : <ul className="ct-list">{rows.map((w) => <li key={w.studentId}><button type="button" onClick={() => onOpen(w.studentId)}><strong>{properCase(w.name)} <span className="muted">{w.className}</span></strong><small>{w.reason}</small>{w.level === 'HIGH' ? <span className="ct-tag bad">Yüksek</span> : null}</button></li>)}</ul>}
  </section>;
}

/** A short reply the teacher will see, and "görüşüldü"; the counsellor's own notes never go to the teacher. */
function Reply({ m, onDone, onError }: { m: any; onDone: () => void; onError: (e: string) => void }) {
  const [text, setText] = useState(''); const [busy, setBusy] = useState(false);
  const send = async (met: boolean) => { setBusy(true); try { await api(`/api/guidance-center/referrals/${encodeURIComponent(m.id)}/reply`, { method: 'POST', body: JSON.stringify({ feedback: text.trim() || undefined, met }) }); setText(''); onDone(); } catch (e: any) { onError(e.message); } finally { setBusy(false); } };
  return <div className="ct-reply">{m.feedback && <small>Öğretmene dönüşünüz: {m.feedback}</small>}
    <div><input value={text} maxLength={600} onChange={(e) => setText(e.target.value)} placeholder="Öğretmene kısa dönüş (öğretmen görür; görüşme notunuzu yazmayın)" />
      <button type="button" disabled={busy || !text.trim()} onClick={() => void send(false)}>Gönder</button>{!m.met_at && <button type="button" disabled={busy} onClick={() => void send(true)}>Görüşüldü</button>}</div></div>;
}
