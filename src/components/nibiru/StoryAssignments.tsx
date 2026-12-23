import { useEffect, useMemo, useState } from 'react';
import { api } from '../../api';

/**
 * Hikâyeli çalışma ödevi (owner, 2 Dec 2026: "yetersiz olduklarını düşünürse öğretmen ödev diye verebilir"). The
 * teacher gives a story's full study (hikâye → mini oyun → 5 soruluk test) to students of their fen class with a due
 * date — those who struggle with the outcome come pre-selected — follows each student, and answers students' requests.
 */
const STEP: Record<string, { label: string; tone: string }> = {
  NOT_STARTED: { label: 'Başlamadı', tone: '#8a5a00' }, STORY: { label: 'Hikâyede', tone: '#1f4e99' }, GAME: { label: 'Oyunda', tone: '#1f4e99' },
  TEST: { label: 'Testte', tone: '#1f4e99' }, DONE: { label: 'Tamam', tone: '#166534' }, TEACHER: { label: 'Sizinle çalışacak', tone: '#9b1c1c' },
  LATE: { label: 'Gecikti', tone: '#9b1c1c' }, CLOSED: { label: 'Kapandı', tone: '#555' }, NONE: { label: '—', tone: '#555' },
};
const plus7 = () => new Date(Date.now() + 7 * 86400000 + 3 * 3600000).toISOString().slice(0, 10);
const pill = (tone: string) => ({ display: 'inline-block', whiteSpace: 'nowrap' as const, padding: '2px 10px', borderRadius: 999, fontSize: 12, fontWeight: 700, color: tone, background: `${tone}14`, border: `1px solid ${tone}33` });

export function AssignStory({ story, onDone, onClose }: { story: { id: string; title: string }; onDone: () => void; onClose: () => void }) {
  const [classes, setClasses] = useState<any[] | null>(null);
  const [classId, setClassId] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const [due, setDue] = useState(plus7());
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  useEffect(() => { api<any>(`/api/nibiru/assignments/options?storyId=${encodeURIComponent(story.id)}`).then((r) => { const c = r.classes || []; setClasses(c); if (c[0]) setClassId(c[0].id); }).catch((e) => setError(e?.message || 'Yüklenemedi.')); }, [story.id]);
  const cls = useMemo(() => classes?.find((c) => c.id === classId), [classes, classId]);
  useEffect(() => { if (cls) setPicked(cls.students.filter((s: any) => s.struggling).map((s: any) => s.id)); }, [cls]);
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const send = async () => {
    setBusy(true); setError(''); setMsg('');
    try { const r = await api<any>('/api/nibiru/assignments', { method: 'POST', body: JSON.stringify({ storyId: story.id, classId, studentIds: picked, dueDate: due }) }); setMsg(`${r.students} öğrenciye verildi.`); onDone(); }
    catch (e: any) { setError(e?.message || 'Verilemedi.'); }
    setBusy(false);
  };
  return <section className="panel" aria-labelledby="as-h" style={{ display: 'grid', gap: 12 }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}><h2 id="as-h" style={{ margin: 0 }}>Hikâyeli çalışma ver · {story.title}</h2><button type="button" className="ghost" onClick={onClose}>Kapat</button></div>
    <p className="muted" style={{ margin: 0 }}>Öğrenci hikâyeyi izler, mini oyunu oynar ve 5 soruluk testi çözer. Ödev, Nibiru’nun açtığı çalışmaların önüne geçer. Sonuçları aşağıdaki listede izlersiniz; teslim gününden sonra size tek bir özet gelir.</p>
    {error && <div className="alert error" role="alert">{error}</div>}
    {msg && <div className="alert" role="status">{msg}</div>}
    {!classes ? <p className="muted">Yükleniyor…</p> : !classes.length ? <p className="muted">Bu hikâyeyi verebileceğiniz sınıf yok: sınıfın o dersteki öğretmeni olmalısınız ve hikâye o sınıfın düzeyindeki kazanıma bağlı olmalı.</p> : <>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <label>Sınıf<select value={classId} onChange={(e) => setClassId(e.target.value)}>{classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        <label>Son gün<input type="date" value={due} min={new Date().toISOString().slice(0, 10)} onChange={(e) => setDue(e.target.value)} /></label>
      </div>
      {cls && <>
        <span className="muted">{cls.outcome.code} · {cls.outcome.title}</span>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="secondary" onClick={() => setPicked(cls.students.filter((s: any) => s.struggling).map((s: any) => s.id))}>Zorlananları seç ({cls.students.filter((s: any) => s.struggling).length})</button>
          <button type="button" className="ghost" onClick={() => setPicked(cls.students.map((s: any) => s.id))}>Tüm sınıf</button>
          <button type="button" className="ghost" onClick={() => setPicked([])}>Temizle</button>
        </div>
        <ul className="as-students" style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 4, gridTemplateColumns: 'repeat(auto-fill,minmax(220px,1fr))' }}>{cls.students.map((s: any) => <li key={s.id}>
          <label style={{ display: 'flex', flexDirection: 'row', gap: 8, alignItems: 'center', margin: 0 }}><input type="checkbox" style={{ width: 18, height: 18, minWidth: 18, flex: 'none', margin: 0 }} checked={picked.includes(s.id)} onChange={() => toggle(s.id)} />
            <span style={{ whiteSpace: 'nowrap' }}>{s.name}</span>{s.struggling && <span style={pill('#9b1c1c')}>zorlanıyor</span>}{s.passed && <span style={pill('#166534')}>geçti</span>}</label></li>)}</ul>
        <div><button type="button" className="primary" disabled={busy || !picked.length} onClick={() => void send()}>{busy ? 'Veriliyor…' : `${picked.length} öğrenciye ver`}</button></div>
      </>}
    </>}
  </section>;
}

export function StoryAssignmentList({ refresh, openId }: { refresh: number; openId?: string | null }) {
  const [rows, setRows] = useState<any[] | null>(null);
  const [open, setOpen] = useState(openId || '');
  useEffect(() => { api<any>('/api/nibiru/assignments').then((r) => setRows(r.assignments || [])).catch(() => setRows([])); }, [refresh]);
  if (!rows || !rows.length) return null;
  return <section className="panel" aria-labelledby="al-h" style={{ display: 'grid', gap: 10 }}>
    <h2 id="al-h" style={{ margin: 0 }}>Verdiğim hikâyeli çalışmalar</h2>
    {rows.map((a) => <div key={a.id} style={{ display: 'grid', gap: 6, paddingTop: 10, borderTop: '1px solid var(--border,#e5e7eb)' }}>
      <div style={{ display: 'flex', gap: 8, justifyContent: 'space-between', flexWrap: 'wrap', alignItems: 'center' }}>
        <span><strong>{a.className}</strong> · {a.outcome.code} · {a.story}</span>
        <span className="muted">Son gün {new Date(`${a.dueDate}T12:00:00`).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })}</span>
      </div>
      <span className="muted" style={{ fontSize: 13 }}>{a.summary.students} öğrenci · {a.summary.done} tamam · {a.summary.teacher} sizinle çalışacak · {a.summary.notStarted} başlamadı{a.summary.late ? ` · ${a.summary.late} gecikti` : ''}</span>
      <div><button type="button" className="ghost" onClick={() => setOpen(open === a.id ? '' : a.id)}>{open === a.id ? 'Öğrencileri gizle' : 'Öğrencileri göster'}</button></div>
      {open === a.id && <table className="table"><thead><tr><th>Öğrenci</th><th>Durum</th><th>Mini oyun</th><th>Test</th><th>Hikâyede seçtiği yanılgı</th></tr></thead><tbody>
        {a.students.map((s: any) => <tr key={s.loopId}><td>{s.name}</td><td><span style={pill((STEP[s.step] || STEP.NONE).tone)}>{(STEP[s.step] || STEP.NONE).label}</span></td>
          <td>{s.gameBestPercent != null ? `%${Math.round(s.gameBestPercent)}` : '—'}</td><td>{s.test ? `${s.test.correct}/${s.test.total}` : '—'}</td><td>{s.misconceptions.length ? s.misconceptions.map((m: string) => `“${m}”`).join(', ') : '—'}</td></tr>)}
      </tbody></table>}
    </div>)}
  </section>;
}

export function StoryRequests({ onChange }: { onChange: () => void }) {
  const [rows, setRows] = useState<any[] | null>(null);
  const [busy, setBusy] = useState(false);
  const load = () => api<any>('/api/nibiru/requests').then((r) => setRows(r.requests || [])).catch(() => setRows([]));
  useEffect(() => { void load(); }, []);
  const decide = async (ids: string[], how: 'approve' | 'decline') => {
    setBusy(true);
    for (const id of ids) { try { await api(`/api/nibiru/requests/${encodeURIComponent(id)}/${how}`, { method: 'POST', body: '{}' }); } catch { /* answered elsewhere */ } }
    await load(); onChange(); setBusy(false);
  };
  if (!rows || !rows.length) return null;
  return <section className="panel" aria-labelledby="rq-h" style={{ display: 'grid', gap: 10 }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
      <h2 id="rq-h" style={{ margin: 0 }}>Öğrenci istekleri ({rows.length})</h2>
      <button type="button" className="primary" disabled={busy} onClick={() => void decide(rows.map((r) => r.id), 'approve')}>Hepsini onayla</button>
    </div>
    <p className="muted" style={{ margin: 0 }}>Öğrenci bu konunun hikâyeli çalışmasını istiyor. Onaylarsanız çalışma öğrencinin Nibiru planına eklenir.</p>
    {rows.map((r) => <div key={r.id} style={{ display: 'flex', gap: 8, justifyContent: 'space-between', flexWrap: 'wrap', alignItems: 'center', paddingTop: 8, borderTop: '1px solid var(--border,#e5e7eb)' }}>
      <span><strong>{r.student}</strong>{r.className ? ` · ${r.className}` : ''} · {r.outcome.code} · {r.story}</span>
      <span style={{ display: 'flex', gap: 6 }}><button type="button" className="secondary" disabled={busy} onClick={() => void decide([r.id], 'approve')}>Onayla</button><button type="button" className="ghost" disabled={busy} onClick={() => void decide([r.id], 'decline')}>Reddet</button></span>
    </div>)}
  </section>;
}
