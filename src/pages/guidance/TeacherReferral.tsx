import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, Circle, Search, Send } from 'lucide-react';
import { api } from '../../api';
import { useAuth } from '../../auth';
import { dateTr, properCase } from './labels';
import { WriteToCounselor } from './WriteToCounselor';
import './teacher-referral.css';

/**
 * Rehbere Bildir, öğretmen sürümü (owner, 1 Dec 2026): "daha öğretmenmiş gibi olmalı". Pick the student, tap the
 * topic, how pressing it is and what you ask for, write what you saw, send; then follow the stage. Students and
 * parents keep their own "Rehber öğretmenime yaz" page unchanged.
 */
export const TOPIC: Record<string, string> = { ATTENDANCE: 'Devamsızlık', ACADEMIC: 'Ders başarısı', BEHAVIOR: 'Davranış', PEER: 'Arkadaş ilişkisi / zorbalık', FAMILY: 'Aile', HEALTH: 'Sağlık', OTHER: 'Diğer' };
export const PRIORITY: Record<string, string> = { NORMAL: 'Normal', HIGH: 'Önemli', URGENT: 'Acil' };
export const REQUEST: Record<string, string> = { MEET_STUDENT: 'Öğrenciyle görüşülsün', MEET_PARENT: 'Veliyle görüşülsün', CLASS_ACTIVITY: 'Sınıfa etkinlik yapılsın', ADVICE: 'Bana öneri verilsin', INFO: 'Bilginiz olsun' };
const STAGES: [string, string][] = [['SENT', 'Gönderildi'], ['RECEIVED', 'Rehber aldı'], ['MET', 'Görüşüldü'], ['CLOSED', 'Kapandı']];
export const stageIndex = (s: string) => Math.max(0, STAGES.findIndex(([k]) => k === s));

export function RehberimeYaz() {
  const { user } = useAuth();
  return user?.role === 'TEACHER' ? <TeacherReferral /> : <WriteToCounselor />;
}

export function TeacherReferral() {
  const [params] = useSearchParams();
  const [data, setData] = useState<any>(null); const [error, setError] = useState(''); const [sent, setSent] = useState<any>(null); const [busy, setBusy] = useState(false);
  const [find, setFind] = useState(''); const [studentId, setStudentId] = useState(params.get('ogrenci') || '');
  const [topic, setTopic] = useState(''); const [priority, setPriority] = useState('NORMAL'); const [request, setRequest] = useState(''); const [observation, setObservation] = useState('');
  const load = () => api<any>('/api/guidance-center/referrals').then(setData).catch((e) => setError(e.message));
  useEffect(() => { void load(); }, []);
  const students: any[] = data?.students || [];
  const picked = students.find((s) => s.id === studentId);
  const shown = useMemo(() => { const f = find.toLocaleLowerCase('tr'); return f ? students.filter((s) => `${s.name} ${s.class_name} ${s.number || ''}`.toLocaleLowerCase('tr').includes(f)).slice(0, 40) : []; }, [find, students]);
  const ready = picked && topic && request && observation.trim().length >= 10;
  const send = async () => {
    setBusy(true); setError(''); setSent(null);
    try { const r = await api<any>('/api/guidance-center/referrals', { method: 'POST', body: JSON.stringify({ studentId, topic, priority, request, observation }) }); setSent(r); setObservation(''); setTopic(''); setRequest(''); setPriority('NORMAL'); setStudentId(''); await load(); }
    catch (e: any) { setError(e.message); } finally { setBusy(false); }
  };
  const open = (data?.referrals || []).filter((r: any) => r.stage !== 'CLOSED');
  const closed = (data?.referrals || []).filter((r: any) => r.stage === 'CLOSED');
  return <div className="page tr-page">
    <div className="page-head"><div><span className="eyebrow">Rehberlik</span><h1>Rehbere Bildir</h1><p className="muted">Bir öğrenciyle ilgili gözleminizi rehber öğretmene iletin. Bildirimi yalnız rehber öğretmen ve okul yöneticisi görür; veliye gitmez.</p></div></div>
    {error && <div className="alert error" role="alert">{error}</div>}
    {sent && <div className={`alert ${sent.urgent ? 'error' : 'success'}`} role="status">{sent.urgent ? 'Bildiriminiz rehber öğretmene acil olarak iletildi. Öğrenci şu an tehlikedeyse okul idaresine hemen haber verin; gerekirse 112’yi arayın.' : 'Bildiriminiz rehber öğretmene iletildi. Durumunu aşağıdan izleyebilirsiniz.'}{sent.counselors === 0 ? ' (Bu şube için atanmış rehber öğretmen yok; okul yöneticisi bildirimi görüyor.)' : ''}</div>}

    <section className="tr-card tr-form" aria-label="Yeni bildirim">
      <div className="tr-step"><span>1</span><h2>Öğrenci</h2></div>
      {picked ? <div className="tr-picked"><div><strong>{properCase(picked.name)}</strong><small>{picked.class_name}{picked.number ? ` · No ${picked.number}` : ''}</small></div><button type="button" className="link-button" onClick={() => { setStudentId(''); setFind(''); }}>Değiştir</button></div>
        : <><label className="tr-find"><Search size={16} /><input placeholder="Öğrenci adı, şube ya da numara yazın" value={find} onChange={(e) => setFind(e.target.value)} autoFocus /></label>
          {find && <ul className="tr-results">{shown.map((s) => <li key={s.id}><button type="button" onClick={() => { setStudentId(s.id); setFind(''); }}><strong>{properCase(s.name)}</strong><small>{s.class_name}{s.number ? ` · No ${s.number}` : ''}</small></button></li>)}{!shown.length && <li className="muted">Derse girdiğiniz şubelerde bu adla öğrenci yok.</li>}</ul>}
          {!find && data && !students.length && <p className="muted">Size atanmış şube görünmüyor; okul yöneticinizden ders ataması isteyin.</p>}</>}

      <div className="tr-step"><span>2</span><h2>Konu</h2></div>
      <div className="tr-chips" role="radiogroup" aria-label="Konu">{Object.entries(TOPIC).map(([k, v]) => <button key={k} type="button" role="radio" aria-checked={topic === k} className={topic === k ? 'on' : ''} onClick={() => setTopic(k)}>{v}</button>)}</div>

      <div className="tr-step"><span>3</span><h2>Ne kadar önemli?</h2></div>
      <div className="tr-seg" role="radiogroup" aria-label="Öncelik">{Object.entries(PRIORITY).map(([k, v]) => <button key={k} type="button" role="radio" aria-checked={priority === k} className={`${priority === k ? 'on' : ''} p-${k.toLowerCase()}`} onClick={() => setPriority(k)}>{v}</button>)}</div>
      {priority === 'URGENT' && <p className="tr-urgent">Öğrenci şu an tehlikedeyse bildirimle yetinmeyin: okul idaresine hemen haber verin, gerekirse <a href="tel:112">112</a>’yi arayın.</p>}

      <div className="tr-step"><span>4</span><h2>Ne gözlemlediniz?</h2></div>
      <textarea rows={5} maxLength={2000} value={observation} onChange={(e) => setObservation(e.target.value)} placeholder="Örn. Son iki haftadır derste başını kaldırmıyor, ödevlerini getirmiyor. Arkadaşlarıyla teneffüse çıkmıyor." />
      <small className="muted">Gördüğünüzü yazın; tanı ya da etiket koymayın. {observation.length}/2000</small>

      <div className="tr-step"><span>5</span><h2>Rehberden ne istiyorsunuz?</h2></div>
      <div className="tr-chips" role="radiogroup" aria-label="İstek">{Object.entries(REQUEST).map(([k, v]) => <button key={k} type="button" role="radio" aria-checked={request === k} className={request === k ? 'on' : ''} onClick={() => setRequest(k)}>{v}</button>)}</div>

      <div className="tr-foot"><span className="muted">{!picked ? 'Önce öğrenciyi seçin.' : !topic ? 'Konuyu seçin.' : observation.trim().length < 10 ? 'Gözleminizi yazın.' : !request ? 'İsteğinizi seçin.' : 'Hazır.'}</span>
        <button type="button" className="primary" disabled={busy || !ready} onClick={() => void send()}><Send size={16} /> Rehbere gönder</button></div>
    </section>

    <section className="tr-card" aria-label="Bildirimlerim"><h2>Bildirimlerim {open.length ? <small>{open.length} açık</small> : null}</h2>
      {!open.length && !closed.length && <p className="muted">Henüz bildirim göndermediniz.</p>}
      <ul className="tr-list">{[...open, ...closed].map((r: any) => <ReferralItem key={r.id} r={r} />)}</ul></section>
  </div>;
}

export function ReferralItem({ r, showTeacher }: { r: any; showTeacher?: boolean }) {
  const at = stageIndex(r.stage);
  return <li className={`tr-item${r.priority === 'URGENT' ? ' urgent' : ''}`}>
    <div className="tr-item-head"><strong>{properCase(r.student)}</strong><span className="muted">{r.className}</span>
      <span className="tr-tag">{TOPIC[r.topic] || 'Bildirim'}</span>{r.priority !== 'NORMAL' && <span className={`tr-tag p-${String(r.priority).toLowerCase()}`}>{PRIORITY[r.priority]}</span>}
      <small className="muted">{dateTr(r.createdAt)}{showTeacher && r.teacher ? ` · ${r.teacher}` : ''}</small></div>
    <ol className="tr-stages" aria-label="Durum">{STAGES.map(([k, l], i) => <li key={k} className={i <= at ? 'done' : ''} aria-current={i === at ? 'step' : undefined}>{i <= at ? <CheckCircle2 size={15} /> : <Circle size={15} />}{l}</li>)}</ol>
    <p>{r.observation}</p>
    <small className="muted">İstek: {REQUEST[r.request] || '—'}{r.plannedAt ? ` · Görüşme planlandı: ${dateTr(r.plannedAt)}` : ''}</small>
    {r.feedback && <div className="tr-feedback"><b>Rehberden dönüş</b><p>{r.feedback}</p></div>}
  </li>;
}
