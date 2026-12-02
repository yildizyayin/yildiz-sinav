import { useEffect, useState } from 'react';
import { LifeBuoy } from 'lucide-react';
import { api } from '../api';
import { useAuth } from '../auth';
import { SupportCenter } from '../components/SupportCenter';

/**
 * Nibiru kazanım döngüsü, staff side: students the loop handed to a teacher. Only the class's subject and guidance
 * teachers (and managers) see a row; closing it records what was done as a Birleşik Karne intervention.
 */
const KINDS: Record<string, string> = { ONE_TO_ONE: 'Birebir çalışma', EXTRA_PRACTICE: 'Ek çalışma verildi', CLASS_REVIEW: 'Sınıfta tekrar', PARENT_CONTACT: 'Veliyle görüşme', GUIDANCE_REFERRAL: 'Rehberliğe yönlendirme', OTHER: 'Diğer' };
const REASONS: Record<string, string> = {
  GAME_NOT_ENOUGH: 'Video, mini test ve mini oyundan sonra yeterli değil',
  NOT_ENOUGH_QUESTIONS: 'Mini test için yeterli onaylı soru yok',
  NO_GAME_QUESTIONS: 'Mini test geçilemedi; mini oyun için soru yok',
  TEST_NOT_ENOUGH: 'Hikâye ve mini oyundan sonra mini test geçilemedi',
  REPEAT_STRUGGLE: 'Son 14 günde çalışmayı geçmişti; yeni sonuçlarda yine zorlanıyor',
};
const SRC: Record<string, string> = { EXAM: 'Deneme', FOY: 'Föy', WRITTEN: 'Yazılı' };
/** Staff only: what opened the study. */
const triggerText = (r: any) => r.trigger?.missedLesson ? `Nibiru açtı: dersi kaçırdı (${new Date(`${r.trigger.missedLesson}T12:00:00`).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })})`
  : r.trigger?.bySource ? `Nibiru açtı: ${Object.entries(r.trigger.bySource).map(([k, v]: any) => `${SRC[k] || k} ${v.correct}/${v.questions}`).join(' · ')}` : '';
const title = (v: string) => String(v || '').toLocaleLowerCase('tr-TR').replace(/(^|\s)\S/g, (c) => c.toLocaleUpperCase('tr-TR'));
const date = (v: string | null) => v ? new Date(v.replace(' ', 'T') + (v.includes('Z') ? '' : 'Z')).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' }) : '';

export function OutcomeSupportQueue() {
  const { user } = useAuth();
  const manager = user?.role === 'INSTITUTION_MANAGER';
  const [status, setStatus] = useState<'TEACHER_REVIEW' | 'NOT_STARTED' | 'GAPS' | 'CLOSED'>('TEACHER_REVIEW');
  const [gaps, setGaps] = useState<any[]>([]);
  const [rows, setRows] = useState<any[] | null>(null);
  const [error, setError] = useState('');
  const [open, setOpen] = useState('');
  const [kind, setKind] = useState('ONE_TO_ONE');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const load = async (s = status) => { setError(''); try { const r = await api<any>(`/api/reporting/outcome-loops?status=${s}`); setGaps(r.gaps || []); setRows(s === 'GAPS' ? (r.gaps || []) : (r.loops || [])); } catch (e: any) { setError(e.message); setRows([]); } };
  useEffect(() => { void load(status); }, [status]);
  const close = async (id: string) => {
    setBusy(true); setError('');
    try { await api(`/api/reporting/outcome-loops/${encodeURIComponent(id)}/close`, { method: 'POST', body: JSON.stringify({ kind, note }) }); setOpen(''); await load(); }
    catch (e: any) { setError(e.message); } finally { setBusy(false); }
  };
  return <>
    {manager && <SupportCenter />}
    <div className="page-head"><div><span className="eyebrow">Nibiru kazanım döngüsü</span><h1>Kazanım desteği bekleyen öğrenciler</h1>
      <p>Nibiru’nun çalışmasından (fen: hikâye → mini oyun → mini test; diğer dersler: video → mini test → mini oyun) sonra hâlâ zorlanan ya da ölçülecek sorusu olmayan öğrenciler. Yalnız size atanmış sınıf ve dersler.</p></div></div>
    <div className="segmented" role="tablist" aria-label="Liste" style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
      <button type="button" role="tab" aria-selected={status === 'TEACHER_REVIEW'} className={status === 'TEACHER_REVIEW' ? 'primary' : 'ghost'} onClick={() => setStatus('TEACHER_REVIEW')}>Bekleyenler</button>
      <button type="button" role="tab" aria-selected={status === 'NOT_STARTED'} className={status === 'NOT_STARTED' ? 'primary' : 'ghost'} onClick={() => setStatus('NOT_STARTED')}>Başlamadı</button>
      <button type="button" role="tab" aria-selected={status === 'GAPS'} className={status === 'GAPS' ? 'primary' : 'ghost'} onClick={() => setStatus('GAPS')}>İçerik bekleyen</button>
      <button type="button" role="tab" aria-selected={status === 'CLOSED'} className={status === 'CLOSED' ? 'primary' : 'ghost'} onClick={() => setStatus('CLOSED')}>Kapatılanlar</button>
    </div>
    {error && <div className="alert error" role="alert">{error}</div>}
    {status === 'GAPS' && rows !== null ? (!gaps.length ? <div className="panel"><p className="muted" style={{ margin: 0 }}>Zorlanan öğrencisi olup çalışma içeriği eksik kazanım yok.</p></div> :
      <div className="panel" style={{ display: 'grid', gap: 0, padding: 0 }}>
        <p className="muted" style={{ margin: 0, padding: '12px 16px', borderBottom: '1px solid var(--border,#e5e7eb)' }}>Bu kazanımlarda zorlanan öğrenciler var, ama henüz hikâye, oyun ya da 5 onaylı soru yok. Nibiru boş çalışma açmaz; içerik gelince açar.</p>
        {gaps.map((g) => <div key={`${g.class_id}-${g.outcome_id}`} style={{ display: 'flex', gap: 12, justifyContent: 'space-between', flexWrap: 'wrap', padding: '12px 16px', borderBottom: '1px solid var(--border,#e5e7eb)' }}>
          <span><strong>{g.class_name || 'Sınıf'}</strong> · {g.subject_name} · {g.outcome_code} {g.outcome_title}</span><span className="muted">{g.students} öğrenci</span></div>)}
      </div>)
    : rows === null ? <div className="panel">Yükleniyor…</div> : !rows.length ? <div className="panel"><p className="muted" style={{ margin: 0 }}><LifeBuoy size={16} aria-hidden="true" /> {status === 'CLOSED' ? 'Kapatılmış kayıt yok.' : status === 'NOT_STARTED' ? 'Nibiru çalışmasına 7 gündür başlamayan öğrenci yok.' : 'Şu an desteğinizi bekleyen öğrenci yok.'}</p></div> :
      <div className="panel" style={{ display: 'grid', gap: 0, padding: 0 }}>{rows.map((r) => <div key={r.id} style={{ display: 'grid', gap: 6, padding: '14px 16px', borderBottom: '1px solid var(--border,#e5e7eb)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'baseline' }}>
          <strong>{title(`${r.first_name || ''} ${r.last_name || ''}`)}{r.class_name ? <span className="muted" style={{ fontWeight: 500 }}> · {r.class_name}</span> : null}</strong>
          <small className="muted">{status === 'CLOSED' ? `Kapatıldı: ${date(r.closed_at)}` : status === 'NOT_STARTED' ? `Açıldı: ${date(r.activated_at)}${r.reminded_at ? ' · hatırlatıldı' : ''}` : `Bildirim: ${date(r.notified_at || r.created_at)}`}</small>
        </div>
        <span>{r.subject_name} · {r.outcome_code ? `${r.outcome_code} ` : ''}{r.outcome_title}</span>
        {r.lesson && <span><span className={`badge ${r.lesson === 'MISSED' ? 'warn' : ''}`} style={{ display: 'inline-block', padding: '2px 10px', borderRadius: 999, fontSize: 12, fontWeight: 700, background: r.lesson === 'MISSED' ? '#fdf1d8' : '#e7eef9', color: r.lesson === 'MISSED' ? '#8a5a00' : '#1f4e99' }}>{r.lesson === 'MISSED' ? `Dersi kaçırdı${r.lesson_date ? ` (${new Date(`${r.lesson_date}T12:00:00`).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })})` : ''}` : 'Derste vardı, zorlandı'}</span></span>}
        {r.trigger && <small className="muted">{triggerText(r)}</small>}
        {status !== 'NOT_STARTED' && <><small className="muted">{REASONS[r.teacher_reason] || 'Öğretmen desteği gerekiyor'}
          {r.mini_total ? ` · Mini test ${r.mini_correct}/${r.mini_total}` : ''}{r.game_total ? ` · Mini oyun ${r.game_correct}/${r.game_total}` : r.game_best_percent != null ? ` · Mini oyun %${Math.round(Number(r.game_best_percent))}` : ''}</small>
        {r.flow === 'FEN' && (r.misconceptions?.length ? <span className="oq-mis" style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center', fontSize: 13 }}>Hikâyede seçtiği yanılgı: {r.misconceptions.map((m: any, k: number) => <span key={k} className="oq-mis-tag" title={m.prompt} style={{ padding: '2px 10px', borderRadius: 999, fontWeight: 700, background: '#fde8e8', color: '#9b1c1c' }}>“{m.text}”</span>)}</span>
          : r.story_done_at ? <small className="muted">Hikâyede yanılgı seçmedi.</small> : null)}</>}
        {status === 'TEACHER_REVIEW' && (open === r.id ? <div style={{ display: 'grid', gap: 8, maxWidth: 520 }}>
          <label>Ne yaptınız?<select value={kind} onChange={(e) => setKind(e.target.value)}>{Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
          <label>Not (isteğe bağlı, yalnız personel görür)<textarea maxLength={500} rows={2} value={note} onChange={(e) => setNote(e.target.value)} /></label>
          <div style={{ display: 'flex', gap: 8 }}><button type="button" className="primary" disabled={busy} onClick={() => void close(r.id)}>Kaydet ve kapat</button><button type="button" className="ghost" disabled={busy} onClick={() => setOpen('')}>Vazgeç</button></div>
        </div> : <div><button type="button" className="secondary" onClick={() => { setOpen(r.id); setKind('ONE_TO_ONE'); setNote(''); }}>Çalıştım, kapat</button></div>)}
      </div>)}</div>}
  </>;
}
