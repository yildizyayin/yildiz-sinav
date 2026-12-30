import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth';
import { AssignStory, StoryAssignmentList, StoryRequests } from '../components/nibiru/StoryAssignments';
import { StyleReport } from '../components/videostory/StyleReport';
import { useLibraryFilter } from '../components/LibraryFilter';

/**
 * Videolu Hikâyeler, for staff (owner, 1 Dec 2026). The stories of each grade, a preview, and how the teacher's own
 * students chose and answered — percentages only, never names. The platform editor sees stories in review too.
 */
const KIND: Record<string, string> = { CHOICE: 'Seçmeli', CLOZE: 'Boşluk doldurma', LETTERS: 'Harflerden kelime', NUMBER: 'Sonucu yaz', SEQUENCE: 'Cümle tamamlama', STEPS: 'İşlem' };
export function VideoStories() {
  const [stories, setStories] = useState<any[] | null>(null);
  const [open, setOpen] = useState('');
  const [links, setLinks] = useState('');
  const { user } = useAuth();
  const editor = user?.role === 'SUPER_ADMIN';
  // owner, 2 Dec 2026: the teacher gives a story's study as homework; students reach stories only that way or through Nibiru
  const teacher = user?.role === 'TEACHER' || user?.role === 'INSTITUTION_MANAGER';
  const [params] = useSearchParams();
  const [assign, setAssign] = useState('');
  const [refresh, setRefresh] = useState(0);
  useEffect(() => { const code = params.get('outcome'); if (code && stories) { const hit = stories.find((x) => x.status === 'APPROVED' && x.outcome?.code === code); if (hit) setAssign(hit.id); } }, [params, stories]);
  const [error, setError] = useState('');
  const [styles, setStyles] = useState(false);
  const [early, setEarly] = useState('');   // akademik takvim: the story whose early-open panel is open
  useEffect(() => { api<any>('/api/video-stories').then((r) => setStories(r.stories || [])).catch((e) => setError(e?.message || 'Yüklenemedi.')); }, []);
  const lib = useLibraryFilter(stories, (x: any) => ({ grade: x.gradeLevel, subject: x.subject, text: `${x.title} ${x.outcome?.code} ${x.outcome?.title} ${x.styleLabel || ''}` }), 'video-hikayeler');
  return <div className="page" style={{ display: 'grid', gap: 16 }}>
    <div className="page-head"><div><span className="eyebrow">Öğrenme Evreni</span><h1>Videolu Hikâyeler</h1>
      <p className="muted" style={{ margin: 0 }}>Kazanım videosu durur, öğrenciye soru sorar; öğrencinin seçimleri hikâyeyi değiştirir. Fen hikâyelerini öğrenci tek başına açamaz: Nibiru zorlandığı ya da kaçırdığı konuda çalışma açar, öğretmen ödev olarak verir ya da öğrenci ister ve öğretmen onaylar.</p></div></div>
    {error && <div className="alert error" role="alert">{error}</div>}
    {editor && <div><button type="button" className="secondary" onClick={() => setStyles(!styles)}>{styles ? 'Tarz raporunu kapat' : 'Tarz raporu'}</button></div>}
    {editor && styles && <StyleReport />}
    {teacher && <StoryRequests onChange={() => setRefresh((n) => n + 1)} />}
    {teacher && assign && stories?.some((s) => s.id === assign) && <AssignStory story={stories.find((s) => s.id === assign)!} onDone={() => setRefresh((n) => n + 1)} onClose={() => setAssign('')} />}
    {teacher && <StoryAssignmentList refresh={refresh} openId={params.get('odev')} />}
    {params.get('outcome') && stories && !stories.some((x) => x.status === 'APPROVED' && x.outcome?.code === params.get('outcome')) && <div className="alert" role="status">{params.get('outcome')} kazanımının henüz onaylı hikâyesi yok.</div>}
    {stories && stories.length > 0 && lib.bar}
    {!stories ? <p className="muted">Yükleniyor…</p> : !stories.length ? <p className="muted">Henüz hikâye yok.</p> : !lib.shown.length ? <p className="muted">Bu sınıf ve derste hikâye yok.</p>
      : <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'repeat(auto-fill,minmax(300px,1fr))' }}>{lib.shown.map((s: any) => <article key={s.id} className="panel" style={{ display: 'grid', gap: 10, padding: 0, overflow: 'hidden' }}>
        {s.poster && <img src={s.poster} alt="" style={{ width: '100%', aspectRatio: '16/9', objectFit: 'cover', display: 'block' }} />}
        <div style={{ display: 'grid', gap: 8, padding: '0 16px 16px' }}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}><strong style={{ fontSize: 18 }}>{s.title}</strong>{s.status !== 'APPROVED' && <span className="status warn">İnceleme bekliyor</span>}{s.calendar?.locked && <span className="status warn" title="Akademik takvim: öğrenciler bu tarihte görür">🔒 {trDate(s.calendar.startsOn)} tarihinde açılır</span>}</div>
          <span className="muted">{s.gradeLevel}. sınıf{s.subject ? ` · ${s.subject}` : ''} · {s.outcome.code} · {s.styleLabel} · {s.minutes} dk · {s.questions} soru</span>
          <span style={{ fontSize: 14 }}>{s.outcome.title}</span>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}><Link className="primary" to={`/hikaye/${encodeURIComponent(s.id)}`}>{s.status === 'APPROVED' ? 'İzle' : 'İzle ve onayla'}</Link>
            {teacher && s.status === 'APPROVED' && <button type="button" className="primary" onClick={() => setAssign(s.id)}>Ödev ver</button>}
            {teacher && s.status === 'APPROVED' && s.calendar?.locked && <button type="button" className="secondary" onClick={() => setEarly(early === s.id ? '' : s.id)}>{early === s.id ? 'Kapat' : 'Erken aç'}</button>}
            {s.status === 'APPROVED' && <button type="button" className="secondary" onClick={() => setOpen(open === s.id ? '' : s.id)}>{open === s.id ? 'Raporu kapat' : 'Sınıf raporu'}</button>}
            {editor && <button type="button" className="secondary" onClick={() => setLinks(links === s.id ? '' : s.id)}>{links === s.id ? 'Bağlantıları kapat' : 'Kazanım bağlantıları'}</button>}</div>
          {early === s.id && <EarlyOpen id={s.id} onDone={(c) => setStories((all) => (all || []).map((x) => x.id === s.id ? { ...x, calendar: c } : x))} />}
        </div>
      </article>)}</div>}
    {links && stories?.some((s) => s.id === links) && <section className="panel" aria-labelledby="vs-links" style={{ display: 'grid', gap: 12 }}>
      <h2 id="vs-links" style={{ margin: 0 }}>Kazanım bağlantıları · {stories.find((s) => s.id === links)!.title}</h2>
      <p className="muted" style={{ margin: 0 }}>Video kazanım koduna bağlı değildir. Program değişince hikâyeyi yeni programın kazanımına bağlayın; öğrenciler onu o yılın programında kazanımın sınıfında görür, karne de o kazanıma işlenir. Eski yılların bağlantıları değişmez.</p>
      <Links id={links} /></section>}
    {open && stories?.some((s) => s.id === open) && <section className="panel" aria-labelledby="vs-report" style={{ display: 'grid', gap: 12 }}>
      <h2 id="vs-report" style={{ margin: 0 }}>Sınıf raporu · {stories.find((s) => s.id === open)!.title}</h2>
      <p className="muted" style={{ margin: 0 }}>Öğrencilerin ilk izleyişindeki seçimleri ve ilk denemede doğru cevap oranı. İsim gösterilmez.</p>
      <Report id={open} /></section>}
  </div>;
}

const trDate = (d: string) => { const [y, m, g] = d.split('-').map(Number); return new Date(y, m - 1, g).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }); };

/** Akademik takvim (owner, 30 Dec 2026): a video opens to students in its outcome's week; the class's teacher or the school may open it earlier. */
function EarlyOpen({ id, onDone }: { id: string; onDone: (calendar: any) => void }) {
  const [d, setD] = useState<any>(null); const [cls, setCls] = useState(''); const [busy, setBusy] = useState(false); const [msg, setMsg] = useState(''); const [error, setError] = useState('');
  const { user } = useAuth(); const manager = user?.role === 'INSTITUTION_MANAGER';
  useEffect(() => { api<any>(`/api/video-stories/${encodeURIComponent(id)}/takvim`).then((r) => { setD(r); setCls(r.classes?.[0]?.id || (manager ? 'ALL' : '')); }).catch((e) => setError(e?.message || 'Yüklenemedi.')); }, [id, manager]);
  const go = async () => { setBusy(true); setError(''); setMsg(''); try { const r = await api<any>(`/api/video-stories/${encodeURIComponent(id)}/takvim`, { method: 'POST', body: JSON.stringify({ classId: cls === 'ALL' ? null : cls }) }); onDone(r.calendar); setD((x: any) => ({ ...x, calendar: r.calendar })); setMsg('Açıldı. Öğrenciler videoyu şimdi görebilir.'); } catch (e: any) { setError(e?.message || 'Açılamadı.'); } finally { setBusy(false); } };
  if (error) return <div className="alert error" role="alert">{error}</div>;
  if (!d) return <p className="muted">Yükleniyor…</p>;
  const opened = d.calendar?.openedFor || [];
  return <div style={{ display: 'grid', gap: 8, borderTop: '1px solid var(--line, #e5e7eb)', paddingTop: 10 }}>
    <span style={{ fontSize: 14 }}>Öğrenciler bu videoyu takvime göre <strong>{d.calendar ? trDate(d.calendar.startsOn) : '-'}</strong> tarihinde görür. Daha önce açmak için sınıf seçin.</span>
    {opened.length > 0 && <span className="muted" style={{ fontSize: 14 }}>Erken açılanlar: {opened.map((o: any) => o.name).join(', ')}</span>}
    {!(d.classes || []).length && !manager ? <span className="muted" style={{ fontSize: 14 }}>Bu sınıf düzeyinde size atanmış sınıf yok.</span>
      : <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        <label style={{ display: 'flex', gap: 6, alignItems: 'center' }}>Sınıf <select value={cls} onChange={(e) => setCls(e.target.value)}>{manager && <option value="ALL">Bütün okul</option>}{(d.classes || []).map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        <button type="button" className="primary" disabled={busy || !cls} onClick={go}>{busy ? 'Açılıyor…' : 'Şimdi aç'}</button></div>}
    {msg && <div className="alert" role="status">{msg}</div>}
  </div>;
}

function Report({ id }: { id: string }) {
  const [r, setR] = useState<any>(null); const [error, setError] = useState('');
  useEffect(() => { api<any>(`/api/video-stories/${encodeURIComponent(id)}/report`).then((x) => setR(x.report)).catch((e) => setError(e?.message || 'Rapor alınamadı.')); }, [id]);
  if (error) return <div className="alert error">{error}</div>;
  if (!r) return <p className="muted">Rapor yükleniyor…</p>;
  if (!r.students) return <p className="muted">Öğrencileriniz bu hikâyeyi henüz bitirmedi.</p>;
  return <div style={{ display: 'grid', gap: 12 }}>
    <span className="muted">{r.students} öğrencinin ilk izleyişi</span>
    {r.decisions.map((d: any) => <div key={d.id} style={{ display: 'grid', gap: 6 }}><strong>{d.prompt}</strong>
      {d.options.map((o: any) => <div key={o.id} style={{ display: 'grid', gridTemplateColumns: '1fr 48px', gap: 8, alignItems: 'center', fontSize: 14 }}>
        <span>{o.text}{o.fit === 'MISCONCEPTION' ? <span className="status warn" style={{ marginLeft: 6 }}>yanlış kavram</span> : null}
          <i style={{ display: 'block', height: 8, marginTop: 4, borderRadius: 99, width: `${Math.max(2, o.pct)}%`, background: o.fit === 'MISCONCEPTION' ? '#e5484d' : '#16a34a' }} /></span><b>%{o.pct}</b></div>)}</div>)}
    <div style={{ overflowX: 'auto' }}><table><thead><tr><th>Soru</th><th>Tür</th><th>İlk denemede doğru</th></tr></thead><tbody>{r.cues.map((c: any) => <tr key={c.id}><td>{c.prompt}</td><td>{KIND[c.kind] || c.kind}</td><td>{c.answered ? `%${c.firstTry}` : '—'}</td></tr>)}</tbody></table></div>
  </div>;
}

const REL: Record<string, string> = { SAME: 'Aynı', EQUIVALENT: 'Eşdeğer', PARTIAL: 'Kısmen' };
function Links({ id }: { id: string }) {
  const [d, setD] = useState<any>(null); const [year, setYear] = useState(''); const [error, setError] = useState(''); const [busy, setBusy] = useState('');
  const load = (y = year) => api<any>(`/api/video-stories/${encodeURIComponent(id)}/outcomes${y ? `?academicYear=${encodeURIComponent(y)}` : ''}`).then((r) => { setD(r); setYear(r.academicYear || ''); }).catch((e) => setError(e?.message || 'Yüklenemedi.'));
  useEffect(() => { void load(''); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  const decide = async (o: any, relation: string, reject = false) => {
    setBusy(o.id + relation); setError('');
    try { await api(`/api/video-stories/${encodeURIComponent(id)}/outcomes`, { method: 'POST', body: JSON.stringify({ academicYear: year, outcomeId: o.id, relation, reject, score: o.score }) }); await load(year); }
    catch (e: any) { setError(e?.message || 'Kaydedilemedi.'); }
    setBusy('');
  };
  if (error && !d) return <div className="alert error">{error}</div>;
  if (!d) return <p className="muted">Yükleniyor…</p>;
  const decided = new Set((d.links || []).filter((l: any) => l.academic_year === year).map((l: any) => l.outcome_id));
  return <div style={{ display: 'grid', gap: 12 }}>
    {error && <div className="alert error" role="alert">{error}</div>}
    <div style={{ overflowX: 'auto' }}><table><thead><tr><th>Eğitim yılı</th><th>Kazanım</th><th>Sınıf</th><th>İlişki</th><th>Durum</th></tr></thead><tbody>
      {(d.links || []).length ? d.links.map((l: any) => <tr key={l.academic_year + l.outcome_id}><td>{l.academic_year}</td><td><b>{l.code}</b> {l.title}</td><td>{l.grade_level}</td><td>{REL[l.relation]}</td>
        <td>{l.status === 'CONFIRMED' ? <span className="status ok">Bağlı</span> : l.status === 'REJECTED' ? <span className="status">Reddedildi</span> : <span className="status warn">Öneri</span>}</td></tr>)
        : <tr><td colSpan={5} className="muted">Henüz bağlantı yok; hikâye yapıldığı kazanımda ve sınıfta görünür.</td></tr>}
    </tbody></table></div>
    <label style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}><strong>Yeni programa bağla:</strong>
      <select value={year} onChange={(e) => void load(e.target.value)}>{(d.years || []).map((y: string) => <option key={y} value={y}>{y}</option>)}</select></label>
    {!d.suggestions?.length ? <p className="muted">Bu yılın programında benzer kazanım bulunamadı.</p>
      : <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 8 }}>{d.suggestions.map((o: any) => <li key={o.id} className="panel" style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', padding: 12 }}>
        <span style={{ flex: 1, minWidth: 220 }}><b>{o.code}</b> · {o.grade_level}. sınıf · {o.title}<br /><small className="muted">Benzerlik %{Math.round(o.score * 100)}{decided.has(o.id) ? ' · karar verildi' : ''}</small></span>
        <button type="button" className="primary" disabled={!!busy} onClick={() => void decide(o, o.score >= 1 ? 'SAME' : 'EQUIVALENT')}>Bağla</button>
        <button type="button" className="secondary" disabled={!!busy} onClick={() => void decide(o, 'PARTIAL')}>Kısmen bağla</button>
        <button type="button" className="link-button" disabled={!!busy} onClick={() => void decide(o, 'SAME', true)}>Reddet</button></li>)}</ul>}
  </div>;
}
