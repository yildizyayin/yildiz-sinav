import { useEffect, useMemo, useState } from 'react';
import { CalendarClock, CheckCircle2, MessageCircle, RefreshCw, Send, ShieldCheck } from 'lucide-react';
import { api } from '../api';
import { useAuth } from '../auth';
import './announcements.css';

/**
 * Duyuru merkezi (owner, 30 Nov 2026: "duyuru merkezi çok kötü, bu tasarım güzel değil"). Write → choose who →
 * see it as the reader will → send now or later. The same announcement API: a draft is created, then sent once;
 * a scheduled one goes out by itself. Teachers keep their own scope (only their classes).
 */
export const TYPES: Array<[string, string]> = [['GENERAL', 'Genel'], ['MEETING', 'Toplantı'], ['EXAM', 'Sınav'], ['RESULT', 'Sonuç'], ['WORKSHEET', 'Föy'], ['URGENT', 'Acil']];
const TYPE_LABEL = Object.fromEntries(TYPES);
/** What the sender is told after sending: panel for everyone, phone for those who turned notifications on. */
export function sentNotice(r: any, fallback?: number) {
  const n = r?.recipients ?? fallback ?? 0;
  const phone = Number(r?.phones || 0) ? ` ${r.phones} kişinin telefonuna bildirim ${Number(r.queued || 0) && !Number(r.pushed || 0) ? 'sabah 08.00’de gidecek' : Number(r.queued || 0) ? `gitti (${r.queued} kişiye birazdan)` : 'gitti'}.` : ' Telefon bildirimini açmış alıcı yok; duyuru panellerinde görünür.';
  return `Duyuru gönderildi: ${n} kişi.${phone}`;
}
const STATUS: Record<string, [string, string]> = { DRAFT: ['Taslak', 'draft'], SCHEDULED: ['Planlandı', 'scheduled'], SENT: ['Gönderildi', 'sent'], CANCELLED: ['İptal edildi', 'cancelled'], FAILED: ['Gönderilemedi', 'failed'] };
type Target = 'ALL' | 'GRADE' | 'CLASS' | 'TEACHERS' | 'PARENTS' | 'STUDENTS';
const TARGETS: Array<[Target, string]> = [['ALL', 'Tüm okul'], ['GRADE', 'Sınıf düzeyi'], ['CLASS', 'Şube'], ['TEACHERS', 'Öğretmenler'], ['PARENTS', 'Veliler'], ['STUDENTS', 'Öğrenciler']];

/** The request body the announcement API expects for a target choice. */
export function audienceFor(target: Target, grades: number[], classIds: string[]): { audienceType: string; audience: any } {
  if (target === 'ALL') return { audienceType: 'ALL', audience: {} };
  if (target === 'GRADE') return { audienceType: 'GRADE', audience: { grades } };
  if (target === 'CLASS') return { audienceType: 'CLASS', audience: { classIds } };
  const roles = target === 'TEACHERS' ? ['TEACHER', 'GUIDANCE_TEACHER'] : target === 'PARENTS' ? ['PARENT'] : ['STUDENT'];
  return { audienceType: 'ROLE', audience: { roles } };
}

function targetLabel(x: any, classes: any[]) {
  const a = x.audience || {};
  if (x.audience_type === 'ALL') return 'Tüm okul';
  if (x.audience_type === 'GRADE') return (a.grades || []).map((g: number) => `${g}. sınıflar`).join(', ') || 'Sınıf düzeyi';
  if (x.audience_type === 'CLASS') return (a.classIds || []).map((id: string) => classes.find((c) => c.id === id)?.name || 'Şube').join(', ') || 'Şube';
  if (x.audience_type === 'ROLE') return (a.roles || []).map((r: string) => ({ PARENT: 'Veliler', STUDENT: 'Öğrenciler', TEACHER: 'Öğretmenler', GUIDANCE_TEACHER: 'Rehber öğretmenler', INSTITUTION_MANAGER: 'Yöneticiler' } as any)[r] || r).filter((v: string, i: number, all: string[]) => all.indexOf(v) === i).join(', ');
  return 'Seçili kişiler';
}
const when = (v?: string | null) => { if (!v) return ''; const d = new Date(v.includes('T') ? v : v.replace(' ', 'T') + 'Z'); return isNaN(+d) ? v : d.toLocaleString('tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }); };

export function Announcements() {
  const { user } = useAuth();
  const teacher = user?.role === 'TEACHER' || user?.role === 'GUIDANCE_TEACHER';
  const [items, setItems] = useState<any[]>([]); const [classes, setClasses] = useState<any[]>([]);
  const [type, setType] = useState('GENERAL'); const [target, setTarget] = useState<Target>(teacher ? 'CLASS' : 'ALL');
  const [grades, setGrades] = useState<number[]>([]); const [classIds, setClassIds] = useState<string[]>([]);
  const [title, setTitle] = useState(''); const [body, setBody] = useState('');
  const [later, setLater] = useState(false); const [scheduledAt, setScheduledAt] = useState('');
  const [whatsapp, setWhatsapp] = useState(false); const [smsFallback, setSmsFallback] = useState(true); const [template, setTemplate] = useState('');
  const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [notice, setNotice] = useState('');
  const load = async () => {
    setError('');
    try {
      const [a, c] = await Promise.all([api<any>('/api/announcements'), teacher ? api<any>('/api/classes') : api<any>('/api/v2/bulk/options')]);
      setItems(a.announcements || []); setClasses(c.classes || []);
    } catch (e: any) { setError(e.message); }
  };
  useEffect(() => { void load(); }, [teacher]);
  const gradeList = useMemo(() => [...new Set(classes.map((c) => Number(c.grade_level)).filter((g) => g >= 1 && g <= 12))].sort((a, b) => a - b), [classes]);
  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const targetReady = target === 'GRADE' ? grades.length > 0 : target === 'CLASS' ? classIds.length > 0 : true;
  const ready = !!title.trim() && !!body.trim() && targetReady && (!later || !!scheduledAt) && !busy;
  const submit = async (draftOnly: boolean) => {
    if (!ready) return;
    setBusy(true); setError(''); setNotice('');
    try {
      const { audienceType, audience } = audienceFor(target, grades, classIds);
      const r = await api<any>('/api/announcements', { method: 'POST', body: JSON.stringify({ announcementType: type, title, body, audienceType, audience, channels: ['PANEL', ...(whatsapp ? ['WHATSAPP'] : [])], smsFallback, whatsappTemplateName: template || null, scheduledAt: later && scheduledAt ? new Date(scheduledAt).toISOString() : null }) });
      if (later) setNotice(`Duyuru planlandı: ${r.recipientCount} kişiye ${when(new Date(scheduledAt).toISOString())} tarihinde gidecek.`);
      else if (draftOnly) setNotice(`Taslak kaydedildi (${r.recipientCount} alıcı). Aşağıdan gönderebilirsiniz.`);
      else { const s = await api<any>(`/api/announcements/${r.id}/send`, { method: 'POST', body: '{}' }); setNotice(sentNotice(s, r.recipientCount)); }
      setTitle(''); setBody(''); setScheduledAt(''); setLater(false); await load();
    } catch (e: any) { setError(e.message); }
    finally { setBusy(false); }
  };
  const send = async (id: string) => { setBusy(true); setError(''); try { const r = await api<any>(`/api/announcements/${id}/send`, { method: 'POST', body: '{}' }); setNotice(sentNotice(r)); await load(); } catch (e: any) { setError(e.message); } finally { setBusy(false); } };
  const targets = TARGETS.filter(([k]) => !teacher || k === 'CLASS');
  return <div className="ann">
    <header className="ann-head">
      <div><span className="eyebrow">İletişim</span><h1>Duyurular</h1><p>Veliler, öğrenciler ve öğretmenler duyuruyu ANUNEX'te görür; isterseniz WhatsApp ile de gider.</p></div>
      <button type="button" className="ann-ghost" onClick={() => void load()}><RefreshCw size={16} aria-hidden="true" /> Yenile</button>
    </header>
    {error && <div className="alert error" role="alert">{error}</div>}
    {notice && <div className="alert success" role="status"><CheckCircle2 size={16} aria-hidden="true" /> {notice}</div>}
    <div className="ann-grid">
      <section className="ann-card ann-compose" aria-labelledby="ann-new">
        <h2 id="ann-new">Yeni duyuru</h2>
        <fieldset className="ann-field"><legend>Türü</legend>
          <div className="ann-chips">{TYPES.map(([k, l]) => <button key={k} type="button" aria-pressed={type === k} className={`ann-chip type-${k.toLowerCase()} ${type === k ? 'on' : ''}`} onClick={() => setType(k)}>{l}</button>)}</div>
        </fieldset>
        <fieldset className="ann-field"><legend>Kime</legend>
          <div className="ann-chips">{targets.map(([k, l]) => <button key={k} type="button" aria-pressed={target === k} className={`ann-chip ${target === k ? 'on' : ''}`} onClick={() => setTarget(k)}>{l}</button>)}</div>
          {target === 'GRADE' && <div className="ann-sub">{gradeList.length ? gradeList.map((g) => <button key={g} type="button" aria-pressed={grades.includes(g)} className={`ann-pick ${grades.includes(g) ? 'on' : ''}`} onClick={() => setGrades(toggle(grades, g))}>{g}. sınıflar</button>) : <span className="muted">Aktif dönemde şube yok.</span>}</div>}
          {target === 'CLASS' && <div className="ann-sub">{classes.length ? classes.map((c) => <button key={c.id} type="button" aria-pressed={classIds.includes(c.id)} className={`ann-pick ${classIds.includes(c.id) ? 'on' : ''}`} onClick={() => setClassIds(toggle(classIds, c.id))}>{c.name}</button>) : <span className="muted">Seçilebilecek şube yok.</span>}</div>}
          {(target === 'GRADE' || target === 'CLASS') && <small className="ann-hint">Seçilen şubelerin öğrencilerine ve velilerine gider.</small>}
        </fieldset>
        <label className="ann-label">Başlık<input value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} placeholder="Veli toplantısı" /></label>
        <label className="ann-label">Mesaj<textarea value={body} rows={5} maxLength={1000} onChange={(e) => setBody(e.target.value)} placeholder="Cuma günü 17.00'de okul salonunda veli toplantımız var." /><small className="ann-count">{body.length} / 1000</small></label>
        <fieldset className="ann-field"><legend>Ne zaman</legend>
          <div className="ann-chips"><button type="button" aria-pressed={!later} className={`ann-chip ${!later ? 'on' : ''}`} onClick={() => setLater(false)}>Şimdi</button><button type="button" aria-pressed={later} className={`ann-chip ${later ? 'on' : ''}`} onClick={() => setLater(true)}>İleri tarihte</button></div>
          {later && <label className="ann-label ann-inline">Gönderim zamanı<input type="datetime-local" value={scheduledAt} onChange={(e) => setScheduledAt(e.target.value)} /></label>}
        </fieldset>
        <p className="ann-hint">Duyuru herkesin paneline düşer. Telefon bildirimini açmış olanlara bildirim de gider; gece 22.00–08.00 arası bildirimler sabah gider, <strong>Acil</strong> duyurular hemen gider.</p>
        <details className="ann-more"><summary>Kanallar: panel{whatsapp ? ' + WhatsApp' : ''}{smsFallback ? ' · SMS yedek' : ''}</summary>
          <label className="check"><input type="checkbox" checked={whatsapp} onChange={(e) => setWhatsapp(e.target.checked)} /> WhatsApp ile de gönder</label>
          {whatsapp && <label className="ann-label">Meta şablon adı<input value={template} onChange={(e) => setTemplate(e.target.value)} placeholder="school_announcement_tr" /></label>}
          <label className="check"><input type="checkbox" checked={smsFallback} onChange={(e) => setSmsFallback(e.target.checked)} /> Ulaşmazsa SMS ile dene (sağlayıcı bağlıysa)</label>
        </details>
        <p className="ann-safe"><ShieldCheck size={15} aria-hidden="true" /> Not, puan ya da öğrenci sonucu duyuru metnine yazılmaz; gerekirse paneldeki güvenli sayfaya yönlendirin.</p>
        <div className="ann-actions">
          <button type="button" className="ann-primary" disabled={!ready} onClick={() => void submit(false)}>{later ? <CalendarClock size={16} aria-hidden="true" /> : <Send size={16} aria-hidden="true" />} {busy ? 'İşleniyor…' : later ? 'Planla' : 'Gönder'}</button>
          {!later && <button type="button" className="ann-ghost" disabled={!ready} onClick={() => void submit(true)}>Taslak olarak kaydet</button>}
        </div>
      </section>
      <aside className="ann-card ann-preview" aria-label="Önizleme">
        <span className="ann-preview-label">Velinin göreceği</span>
        <div className="ann-phone">
          <div className={`ann-note type-${type.toLowerCase()}`}>
            <span className="ann-badge">{TYPE_LABEL[type]}</span>
            <strong>{title || 'Duyuru başlığı'}</strong>
            <p>{body || 'Mesajınız burada görünür.'}</p>
            <small>{later && scheduledAt ? when(new Date(scheduledAt).toISOString()) : 'Şimdi'} · {target === 'GRADE' && grades.length ? grades.map((g) => `${g}. sınıflar`).join(', ') : target === 'CLASS' && classIds.length ? classIds.map((id) => classes.find((c) => c.id === id)?.name).filter(Boolean).join(', ') : TARGETS.find(([k]) => k === target)?.[1]}</small>
          </div>
        </div>
      </aside>
    </div>
    <section className="ann-history" aria-labelledby="ann-hist">
      <div className="ann-history-head"><h2 id="ann-hist">Gönderilenler</h2><MessageCircle size={18} aria-hidden="true" /></div>
      {!items.length && <p className="ann-empty">Henüz duyuru yok. İlk duyurunuzu yukarıdan yazın.</p>}
      <div className="ann-list">{items.map((x) => { const [label, tone] = STATUS[x.status] || [x.status, 'draft']; return <article key={x.id} className="ann-item">
        <span className={`ann-badge type-${String(x.announcement_type || 'GENERAL').toLowerCase()}`}>{TYPE_LABEL[x.announcement_type] || x.announcement_type}</span>
        <div className="ann-item-text"><strong>{x.title}</strong><small>{targetLabel(x, classes)} · {x.status === 'SCHEDULED' ? `${when(x.scheduled_at)} için planlı` : when(x.created_at)}</small></div>
        {Number(x.delivery_count) > 0 && <span className="ann-delivery">{x.sent_count || 0} / {x.delivery_count} ulaştı</span>}
        <span className={`ann-status ${tone}`}>{label}</span>
        {x.status === 'DRAFT' && <button type="button" className="ann-ghost" disabled={busy} onClick={() => void send(x.id)}><Send size={14} aria-hidden="true" /> Gönder</button>}
      </article>; })}</div>
    </section>
  </div>;
}
