import { useRef, useState } from 'react';
import { ListChecks } from 'lucide-react';
import { api } from '../api';

/**
 * Onay önerisi listesi (owner, 30 Nov 2026). Pick the reviewer's recommendation file → its questions come into the
 * review list 50 at a time, already ticked. Nothing is approved here: the owner looks at the group and presses the
 * usual "Seçilen … soruyu onayla", so every question still passes the single-question gate in the owner's name.
 */
export const APPROVAL_GROUP = 50;
type Resolved = { name: string; questionIds: string[]; requested: number; approved: number; missingCount: number; notInReviewCount: number };

export function ApprovalListLoader({ onGroup, onClear }: { onGroup: (ids: string[]) => Promise<void> | void; onClear: () => Promise<void> | void }) {
  const input = useRef<HTMLInputElement | null>(null);
  const [list, setList] = useState<Resolved | null>(null);
  const [group, setGroup] = useState(-1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const groups = list ? Math.ceil(list.questionIds.length / APPROVAL_GROUP) : 0;
  const open = async (index: number, from: Resolved | null = list) => {
    if (!from) return;
    setGroup(index);
    await onGroup(from.questionIds.slice(index * APPROVAL_GROUP, index * APPROVAL_GROUP + APPROVAL_GROUP));
  };
  const pick = async (file?: File) => {
    if (!file) return;
    setError(''); setBusy(true);
    try {
      const body = JSON.parse(await file.text());
      if (!Array.isArray(body?.externalIds)) throw new Error('Bu dosya bir onay önerisi listesi değil.');
      const r = await api<any>('/api/question-bank-standard/approval-list', { method: 'POST', body: JSON.stringify({ externalIds: body.externalIds }) });
      const next: Resolved = { name: String(body.name || file.name), questionIds: r.questionIds || [], requested: r.requested, approved: r.approved, missingCount: r.missingCount, notInReviewCount: r.notInReviewCount };
      setList(next);
      if (next.questionIds.length) await open(0, next); else setGroup(-1);
    } catch (e: any) { setError(e?.message || 'Liste okunamadı.'); }
    finally { setBusy(false); if (input.current) input.current.value = ''; }
  };
  const close = async () => { setList(null); setGroup(-1); await onClear(); };
  return <div className="approval-list">
    <input ref={input} type="file" accept="application/json,.json" hidden onChange={(e) => void pick(e.target.files?.[0])} />
    {!list && <button type="button" disabled={busy} onClick={() => input.current?.click()}><ListChecks size={15} /> {busy ? 'Okunuyor…' : 'Onay önerisi listesi seç'}</button>}
    {list && <div className="approval-list-bar">
      <div><strong>{list.name}</strong><small>{list.questionIds.length} soru onay bekliyor{list.approved ? ` · ${list.approved} zaten onaylı` : ''}{list.notInReviewCount - list.approved > 0 ? ` · ${list.notInReviewCount - list.approved} başka durumda` : ''}{list.missingCount ? ` · ${list.missingCount} kod bulunamadı` : ''}</small></div>
      {groups > 0 ? <div className="approval-list-nav">
        <button type="button" disabled={group <= 0} onClick={() => void open(group - 1)}>Önceki grup</button>
        <span>Grup {group + 1} / {groups}</span>
        <button type="button" className="primary" disabled={group >= groups - 1} onClick={() => void open(group + 1)}>Sonraki grup</button>
      </div> : <span>Bu listede onay bekleyen soru kalmadı.</span>}
      <button type="button" className="link-button" onClick={() => void close()}>Listeden çık</button>
    </div>}
    {error && <div className="alert error" role="alert">{error}</div>}
  </div>;
}
