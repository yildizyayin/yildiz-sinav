import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api';

/** Öğrenme Evreni: the approved video stories the student may open (shown only when there is one). Fen stories come
 * through a Nibiru study first (owner, 2 Dec 2026); once watched they stay here to watch again. */
export function VideoStoryShelf() {
  const [stories, setStories] = useState<any[]>([]);
  useEffect(() => { let live = true; api<any>('/api/video-stories').then((r) => { if (live) setStories(Array.isArray(r?.stories) ? r.stories : []); }).catch(() => undefined); return () => { live = false; }; }, []);
  if (!stories.length) return null;
  return <section className="panel" aria-labelledby="vs-shelf" style={{ display: 'grid', gap: 12 }}>
    <div><h2 id="vs-shelf" className="um-h2" style={{ margin: 0 }}>Videolu Hikâyeler</h2><p className="muted" style={{ margin: '4px 0 0' }}>İzlerken video durur, sana soru sorar. Seçimlerin hikâyeyi değiştirir!</p></div>
    <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fill,minmax(240px,1fr))' }}>{stories.map((s) => <Link key={s.id} to={`/hikaye/${encodeURIComponent(s.id)}`} style={{ display: 'grid', borderRadius: 18, overflow: 'hidden', border: '1px solid var(--line, #dfe5f2)', textDecoration: 'none', color: 'inherit' }}>
      {s.poster && <img src={s.poster} alt="" style={{ width: '100%', aspectRatio: '16/9', objectFit: 'cover', display: 'block' }} />}
      <span style={{ display: 'grid', gap: 2, padding: '10px 12px' }}><strong>▶ {s.title}</strong><small className="muted">{s.outcome?.code} · {s.minutes} dk · {s.questions} soru</small></span>
    </Link>)}</div>
  </section>;
}
