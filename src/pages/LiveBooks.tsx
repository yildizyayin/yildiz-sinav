import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';

/** Canlı Kitaplar (owner, 9 Dec 2026): staff see the books; the editor also those in review. A book opens to preview, approve or give as homework. */
export function LiveBooks() {
  const [books, setBooks] = useState<any[] | null>(null);
  const [error, setError] = useState('');
  useEffect(() => { api<any>('/api/live-books').then((r) => setBooks(r.books || [])).catch((e) => setError(e?.message || 'Kitaplar yüklenemedi.')); }, []);
  return <div className="page" style={{ display: 'grid', gap: 14 }}>
    <div className="page-head"><div><span className="eyebrow">Öğrenme Evreni</span><h1>Canlı Kitaplar</h1>
      <p className="muted" style={{ margin: 0 }}>Sayfası gerçek kitap gibi çevrilen, resmine dokunularak keşfedilen kazanım kitapları. Bir kitabı açıp önizleyin; sınıfınıza ödev olarak verin.</p></div></div>
    {error && <div className="alert error" role="alert">{error}</div>}
    {books && !books.length && <div className="card">Henüz kitap yok.</div>}
    <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'repeat(auto-fill,minmax(240px,1fr))' }}>
      {(books || []).map((b) => <Link key={b.id} to={`/canli-kitap/${b.id}`} className="card" style={{ display: 'grid', gap: 8, textDecoration: 'none', color: 'inherit' }}>
        {b.cover && <img src={b.cover} alt="" style={{ width: '100%', aspectRatio: '460/360', objectFit: 'cover', borderRadius: 12, background: '#fff8ea' }} />}
        <span className="eyebrow">{b.outcome.code} · {b.gradeLevel}. sınıf{b.status !== 'APPROVED' ? ' · incelemede' : ''}</span>
        <strong>{b.title}</strong>
        <span className="muted">{b.lab ? `3D laboratuvar · ${b.tasks} görev` : `${b.pages} sayfa · ${b.tasks} görev`}</span>
      </Link>)}
    </div>
  </div>;
}
