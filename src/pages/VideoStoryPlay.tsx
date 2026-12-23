import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth';
import { VideoStoryPlayer, type Story } from '../components/videostory/VideoStoryPlayer';

/**
 * Videolu Hikâye, one story (owner, 1 Dec 2026). A student watches and answers; their finished viewing becomes
 * evidence of the outcome. Staff watch the same story (nothing goes to a karne for them); the platform editor
 * previews a story still in review and approves it from here.
 */
export function VideoStoryPlay() {
  const { id = '' } = useParams();
  const { user } = useAuth();
  const [story, setStory] = useState<(Story & { status?: string; canApprove?: boolean; outcome?: any }) | null>(null);
  const [runId, setRunId] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let live = true;
    api<any>(`/api/video-stories/${encodeURIComponent(id)}`).then(async (r) => {
      if (!live) return; setStory(r.story);
      const run = await api<any>(`/api/video-stories/${encodeURIComponent(id)}/runs`, { method: 'POST', body: '{}' });
      if (live) setRunId(run.runId);
    }).catch((e) => setError(e?.message || 'Hikâye açılamadı.'));
    return () => { live = false; };
  }, [id]);
  const approve = async () => {
    setBusy(true); setError('');
    try { await api(`/api/video-stories/${encodeURIComponent(id)}/approve`, { method: 'POST', body: '{}' }); setStory((s) => s && { ...s, status: 'APPROVED', canApprove: false }); }
    catch (e: any) { setError(e?.message || 'Onaylanamadı.'); }
    setBusy(false);
  };
  const back = user?.role === 'STUDENT' ? '/evren' : '/video-hikayeler';
  return <div className="page" style={{ display: 'grid', gap: 14, maxWidth: 1100, margin: '0 auto' }}>
    <div className="page-head"><div><span className="eyebrow">Videolu Hikâye{story?.outcome ? ` · ${story.outcome.code}` : ''}</span><h1>{story?.title || 'Hikâye'}</h1>
      {story?.outcome && <p className="muted" style={{ margin: 0 }}>{story.outcome.title}</p>}</div>
      <Link to={back} className="secondary">{user?.role === 'STUDENT' ? 'Öğrenme Evreni’ne dön' : 'Videolu Hikâyeler'}</Link></div>
    {error && <div className="alert error" role="alert">{error}</div>}
    {story?.canApprove && <div className="alert" role="status" style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
      <span style={{ flex: 1, minWidth: 240 }}><b>İnceleme bekliyor.</b> Öğrenciler bu hikâyeyi onaydan sonra görür. İzleyip içerik, doğruluk ve görsel açısından uygunsa onaylayın.</span>
      <button type="button" className="primary" disabled={busy} onClick={() => void approve()}>{busy ? 'Onaylanıyor…' : 'Onayla ve öğrencilere aç'}</button></div>}
    {story && runId ? <VideoStoryPlayer story={story} runId={runId} onFinish={() => undefined} /> : !error && <p className="muted">Hikâye yükleniyor…</p>}
    {story?.note && <p className="muted" style={{ fontSize: 13, margin: 0 }}>{story.note}</p>}
  </div>;
}
