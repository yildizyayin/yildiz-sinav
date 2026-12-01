import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';

/**
 * Videolu Hikâyeler, for staff (owner, 1 Dec 2026). The stories of each grade, a preview, and how the teacher's own
 * students chose and answered — percentages only, never names. The platform editor sees stories in review too.
 */
const KIND: Record<string, string> = { CHOICE: 'Seçmeli', CLOZE: 'Boşluk doldurma', LETTERS: 'Harflerden kelime', NUMBER: 'Sonucu yaz', SEQUENCE: 'Cümle tamamlama', STEPS: 'İşlem' };
export function VideoStories() {
  const [stories, setStories] = useState<any[] | null>(null);
  const [open, setOpen] = useState('');
  const [error, setError] = useState('');
  useEffect(() => { api<any>('/api/video-stories').then((r) => setStories(r.stories || [])).catch((e) => setError(e?.message || 'Yüklenemedi.')); }, []);
  return <div className="page" style={{ display: 'grid', gap: 16 }}>
    <div className="page-head"><div><span className="eyebrow">Öğrenme Evreni</span><h1>Videolu Hikâyeler</h1>
      <p className="muted" style={{ margin: 0 }}>Kazanım videosu durur, öğrenciye soru sorar; öğrencinin seçimleri hikâyeyi değiştirir. Öğrenciler kendi sınıf düzeyindeki onaylı hikâyeleri Öğrenme Evreni’nde görür.</p></div></div>
    {error && <div className="alert error" role="alert">{error}</div>}
    {!stories ? <p className="muted">Yükleniyor…</p> : !stories.length ? <p className="muted">Henüz hikâye yok.</p>
      : <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'repeat(auto-fill,minmax(300px,1fr))' }}>{stories.map((s) => <article key={s.id} className="panel" style={{ display: 'grid', gap: 10, padding: 0, overflow: 'hidden' }}>
        {s.poster && <img src={s.poster} alt="" style={{ width: '100%', aspectRatio: '16/9', objectFit: 'cover', display: 'block' }} />}
        <div style={{ display: 'grid', gap: 8, padding: '0 16px 16px' }}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}><strong style={{ fontSize: 18 }}>{s.title}</strong>{s.status !== 'APPROVED' && <span className="status warn">İnceleme bekliyor</span>}</div>
          <span className="muted">{s.gradeLevel}. sınıf · {s.outcome.code} · {s.minutes} dk · {s.questions} soru</span>
          <span style={{ fontSize: 14 }}>{s.outcome.title}</span>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}><Link className="primary" to={`/hikaye/${encodeURIComponent(s.id)}`}>{s.status === 'APPROVED' ? 'İzle' : 'İzle ve onayla'}</Link>
            {s.status === 'APPROVED' && <button type="button" className="secondary" onClick={() => setOpen(open === s.id ? '' : s.id)}>{open === s.id ? 'Raporu kapat' : 'Sınıf raporu'}</button>}</div>
        </div>
      </article>)}</div>}
    {open && stories?.some((s) => s.id === open) && <section className="panel" aria-labelledby="vs-report" style={{ display: 'grid', gap: 12 }}>
      <h2 id="vs-report" style={{ margin: 0 }}>Sınıf raporu · {stories.find((s) => s.id === open)!.title}</h2>
      <p className="muted" style={{ margin: 0 }}>Öğrencilerin ilk izleyişindeki seçimleri ve ilk denemede doğru cevap oranı. İsim gösterilmez.</p>
      <Report id={open} /></section>}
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
