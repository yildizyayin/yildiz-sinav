import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { api } from '../api';

/** Opens (or continues) the Nibiru outcome loop for a wrong/blank deneme question. */
export function StudyOutcomeButton({ examQuestionId, outcomeId, className = 'primary subtle' }: { examQuestionId: string; outcomeId?: string | null; className?: string }) {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [busyLoop, setBusyLoop] = useState<{ loopId: string; code?: string } | null>(null);
  const start = async () => {
    setBusy(true); setError(''); setBusyLoop(null);
    try {
      const r = await api<any>('/api/nibiru/coach/loops', { method: 'POST', body: JSON.stringify({ examQuestionId, outcomeId: outcomeId || undefined }) });
      navigate(`/kazanim-calismasi/${encodeURIComponent(r.loop.id)}`);
    } catch (e: any) {
      // fen: one study at a time (owner, 2 Dec 2026) — the running one is a click away
      if (e?.code === 'FEN_LOOP_BUSY' && e.details?.loopId) setBusyLoop({ loopId: String(e.details.loopId), code: e.details.code });
      setError(e.message); setBusy(false);
    }
  };
  return <span style={{ display: 'inline-grid', gap: 4 }}>
    <button type="button" className={className} disabled={busy} onClick={() => void start()}><Sparkles size={14} aria-hidden="true" /> {busy ? 'Hazırlanıyor…' : 'Bu kazanımı çalış'}</button>
    {error && <small className="muted" role="alert" style={{ maxWidth: 260 }}>{error}</small>}
    {busyLoop && <Link className="secondary" to={`/kazanim-calismasi/${encodeURIComponent(busyLoop.loopId)}`}>Devam eden çalışmaya git{busyLoop.code ? ` (${busyLoop.code})` : ''}</Link>}
  </span>;
}
