import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth';
import { useLibraryFilter } from '../components/LibraryFilter';

/**
 * Oyunlar (owner, 15 Dec 2026: "oyunların göründüğü bir yer yok sadece onay yeri var … filtreleme sınıf ve ders bazlı
 * olmalı en azından rehber veya öğretmen ona uygun iş yapabilmeli"). Every outcome that has approved Evren games, with
 * the kinds of game it opens. Staff filter by grade and subject and give the outcome to a class as an Evren task.
 */
const KIND: Record<string, string> = { PAIRS: 'Eşleştirme', SEQUENCE: 'Sıralama', CLOZE: 'Boşluk doldurma', STEPS: 'İşlem adımları', AUDIO_QUESTION: 'Dinle ve seç', HOTSPOT: 'Görselde bul' };

export function GameLibrary() {
  const { user } = useAuth();
  const [rows, setRows] = useState<any[] | null>(null);
  const [error, setError] = useState('');
  useEffect(() => { api<any>('/api/reporting/universe/library').then((r) => setRows(r.library || [])).catch((e) => { setError(e?.message || 'Yüklenemedi.'); setRows([]); }); }, []);
  const lib = useLibraryFilter(rows, (r: any) => ({ grade: r.outcome.gradeLevel, subject: r.outcome.subject, text: `${r.outcome.code} ${r.outcome.title}` }), 'oyunlar');
  const canGive = user?.role !== 'SUPER_ADMIN';
  return <div className="page" style={{ display: 'grid', gap: 14 }}>
    <div className="page-head"><div><span className="eyebrow">Öğrenme Evreni</span><h1>Oyunlar</h1>
      <p className="muted" style={{ margin: 0 }}>Onaylı Evren oyunları kazanım kazanım. Sınıfınıza uygun olanı bulun, görev olarak verin; öğrenciler öğrenme haritasında ilk sırada görür, bitirdikleri oyunlar kazanım kanıtı olur.</p></div>
      {user?.role === 'SUPER_ADMIN' && <Link className="secondary" to="/evren-merkezi">Onay bekleyenler</Link>}</div>
    {error && <div className="alert error" role="alert">{error}</div>}
    {rows && rows.length > 0 && lib.bar}
    {!rows ? <p className="muted">Yükleniyor…</p> : !rows.length ? <div className="card">Henüz onaylı oyun yok.</div> : !lib.shown.length ? <div className="card">Bu sınıf ve derste oyun yok.</div>
      : <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fill,minmax(280px,1fr))' }}>{lib.shown.map((r: any) => <article key={r.outcome.id} className="card" style={{ display: 'grid', gap: 8 }}>
        <span className="eyebrow">{r.outcome.code} · {r.outcome.gradeLevel}. sınıf{r.outcome.subject ? ` · ${r.outcome.subject}` : ''}</span>
        <strong>{r.outcome.title}</strong>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>{Object.entries(r.kinds).map(([k, n]) => <span key={k} className="status">{KIND[k] || k} · {String(n)}</span>)}</div>
        <span className="muted">{r.games} etkinlik</span>
        {canGive && <div><Link className="primary" to={`/evren-gorevleri?kazanim=${encodeURIComponent(r.outcome.id)}`}>Sınıfa görev ver</Link></div>}
      </article>)}</div>}
  </div>;
}
