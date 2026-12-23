import { useRef, useState } from 'react';
import { api } from '../api';

/**
 * Paket düzeltmesi (owner, 30 Nov 2026). Pick the corrections file → see every change word for word → apply.
 * Only questions still waiting for review change; the old text stays in each question's history and the editorial
 * team still approves every question.
 */
type Row = { externalId: string; before: { stem: string; options: Array<{ label: string; text: string }>; solution: string; hint: string | null }; after: Row['before'] };

function Diff({ a, b }: { a: string; b: string }) {
  if (a === b) return <span>{a}</span>;
  let s = 0; while (s < a.length && s < b.length && a[s] === b[s]) s++;
  let e = 0; while (e < a.length - s && e < b.length - s && a[a.length - 1 - e] === b[b.length - 1 - e]) e++;
  return <span>{a.slice(0, s)}<del>{a.slice(s, a.length - e)}</del><ins>{b.slice(s, b.length - e)}</ins>{a.slice(a.length - e)}</span>;
}

export function PackageCorrections({ onDone }: { onDone: (m: string) => void }) {
  const input = useRef<HTMLInputElement | null>(null);
  const [payload, setPayload] = useState<any>(null);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pick = async (file?: File) => {
    if (!file) return;
    setError(''); setRows(null); setErrors([]);
    try {
      const body = JSON.parse(await file.text());
      setPayload(body); setBusy(true);
      const r = await api<any>('/api/admin/content-package/corrections', { method: 'POST', body: JSON.stringify({ ...body, confirm: false }) });
      setRows(r.preview || []); setErrors(r.errors || []);
    } catch (e: any) { setError(e?.message || 'Dosya okunamadı.'); }
    finally { setBusy(false); if (input.current) input.current.value = ''; }
  };
  const apply = async () => {
    setBusy(true); setError('');
    try { const r = await api<any>('/api/admin/content-package/corrections', { method: 'POST', body: JSON.stringify({ ...payload, confirm: true }) }); onDone(`${r.corrected} soru düzeltildi; hepsi yayın ekibi onayında bekliyor.`); setRows(null); setPayload(null); }
    catch (e: any) { setError(e?.message || 'Düzeltme uygulanamadı.'); }
    finally { setBusy(false); }
  };
  return <div className="module-card pkg-fix">
    <div className="module-heading"><div><span className="eyebrow">Paket düzeltmesi</span><h2>Onay bekleyen sorularda yazım düzeltmesi</h2>
      <p>Düzeltme dosyasını seç; her değişikliği kelime kelime gösteririm, sonra “Uygula”. Yalnız onay bekleyen sorular değişir, eski metin sorunun geçmişinde kalır, telif beyanı ve cevaplar değişmez.</p></div></div>
    <input ref={input} type="file" accept="application/json,.json" hidden onChange={(e) => void pick(e.target.files?.[0])} />
    <button type="button" className="secondary" disabled={busy} onClick={() => input.current?.click()}>{busy && !rows ? 'Okunuyor…' : 'Düzeltme dosyası seç'}</button>
    {error && <div className="alert error" role="alert">{error}</div>}
    {errors.length > 0 && <div className="alert error" role="alert"><b>Önce bunlar düzelmeli:</b><ul>{errors.map((e) => <li key={e}>{e}</li>)}</ul></div>}
    {rows && <>
      <p className="pkg-fix-note">{payload?.note ? `Gerekçe: ${payload.note}` : ''} · {rows.length} soru</p>
      <ol className="pkg-fix-list">{rows.map((r) => <li key={r.externalId}>
        <b>{r.externalId}</b>
        {r.before.stem !== r.after.stem && <p><small>Soru</small><Diff a={r.before.stem} b={r.after.stem} /></p>}
        {r.before.options.map((o, i) => o.text !== r.after.options[i].text && <p key={o.label}><small>{o.label} şıkkı</small><Diff a={o.text} b={r.after.options[i].text} /></p>)}
        {r.before.solution !== r.after.solution && <p><small>Çözüm</small><Diff a={r.before.solution} b={r.after.solution} /></p>}
        {r.before.hint !== r.after.hint && <p><small>İpucu</small><Diff a={r.before.hint || ''} b={r.after.hint || ''} /></p>}
      </li>)}</ol>
      <button type="button" className="primary" disabled={busy || errors.length > 0 || !rows.length} onClick={() => void apply()}>{busy ? 'Uygulanıyor…' : `${rows.length} düzeltmeyi uygula`}</button>
    </>}
  </div>;
}
