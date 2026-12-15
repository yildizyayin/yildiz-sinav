import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useLibraryFilter } from '../components/LibraryFilter';

/**
 * Canlı Kitaplar (owner, 9 Dec 2026): staff see the books; the editor also those in review. A book opens to preview,
 * approve or give as homework. Keşif Lab has its own page (owner, 15 Dec 2026: "canlı kitaplar ile keşif lab aynı sekme
 * içerisinde olmamalı"); both filter by grade and subject.
 */
function Library({ lab }: { lab: boolean }) {
  const [books, setBooks] = useState<any[] | null>(null);
  const [error, setError] = useState('');
  useEffect(() => { api<any>('/api/live-books').then((r) => setBooks((r.books || []).filter((b: any) => Boolean(b.lab) === lab))).catch((e) => setError(e?.message || 'Yüklenemedi.')); }, [lab]);
  const lib = useLibraryFilter(books, (b: any) => ({ grade: b.gradeLevel, subject: b.subject, text: `${b.title} ${b.outcome?.code} ${b.outcome?.title}` }), lab ? 'kesif-lab' : 'canli-kitap');
  return <div className="page" style={{ display: 'grid', gap: 14 }}>
    <div className="page-head"><div><span className="eyebrow">Öğrenme Evreni</span><h1>{lab ? 'Keşif Lab' : 'Canlı Kitaplar'}</h1>
      <p className="muted" style={{ margin: 0 }}>{lab
        ? 'Döndürülüp içine bakılan 3D modeller: öğrenci modeli inceler, görevlerde doğru parçayı bulur. Bir laboratuvarı açıp önizleyin; sınıfınıza ödev olarak verin.'
        : 'Sayfası gerçek kitap gibi çevrilen, resmine dokunularak keşfedilen kazanım kitapları. Bir kitabı açıp önizleyin; sınıfınıza ödev olarak verin.'}</p></div></div>
    {error && <div className="alert error" role="alert">{error}</div>}
    {books && books.length > 0 && lib.bar}
    {books && !books.length && <div className="card">{lab ? 'Henüz laboratuvar yok.' : 'Henüz kitap yok.'}</div>}
    {books && books.length > 0 && !lib.shown.length && <div className="card">Bu sınıf ve derste {lab ? 'laboratuvar' : 'kitap'} yok.</div>}
    <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'repeat(auto-fill,minmax(240px,1fr))' }}>
      {lib.shown.map((b: any) => <Link key={b.id} to={`/canli-kitap/${b.id}`} className="card" style={{ display: 'grid', gap: 8, textDecoration: 'none', color: 'inherit' }}>
        {b.cover && <img src={b.cover} alt="" style={{ width: '100%', aspectRatio: '460/360', objectFit: 'cover', borderRadius: 12, background: lab ? '#0b1030' : '#fff8ea' }} />}
        <span className="eyebrow">{b.outcome.code} · {b.gradeLevel}. sınıf{b.subject ? ` · ${b.subject}` : ''}{b.status !== 'APPROVED' ? ' · incelemede' : ''}</span>
        <strong>{b.title}</strong>
        <span className="muted">{lab ? `3D laboratuvar · ${b.tasks} görev` : `${b.pages} sayfa · ${b.tasks} görev`}</span>
      </Link>)}
    </div>
  </div>;
}
export function LiveBooks() { return <Library lab={false} />; }
export function KesifLabs() { return <Library lab />; }
