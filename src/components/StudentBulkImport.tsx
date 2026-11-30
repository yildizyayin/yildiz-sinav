import { useRef, useState } from 'react';
import { CheckCircle2, Download, FileUp } from 'lucide-react';
import { api } from '../api';
import { ImportReviewRows } from './ImportReviewRows';
import { SPREADSHEET_ACCEPT, downloadTemplate, spreadsheetAsCsvFile } from '../lib/spreadsheetFile';

/**
 * Öğrenci toplu kayıt (owner, 30 Nov 2026: "öğrenci ve öğretmen toplu kayıt girişi yok, csv gözükmüyor").
 * Template → choose the school's Excel/CSV list → preview (duplicates and impossible classes are held for a
 * person) → save. Uses the A045 import, so nothing crosses into another institution and no number is created twice.
 */
export const STUDENT_TEMPLATE = ['numara;ad_soyad;sınıf', '101;ÖRNEK ÖĞRENCİ;5/A', '102;DENEME ÖĞRENCİ;5/B'];

export function StudentBulkImport({ institutionId, onDone }: { institutionId?: string | null; onDone: (message: string) => void }) {
  const input = useRef<HTMLInputElement | null>(null);
  const [job, setJob] = useState<any>(null);
  const [remaining, setRemaining] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pick = async (file?: File) => {
    if (!file) return;
    setBusy(true); setError(''); setJob(null);
    try {
      const fd = new FormData();
      fd.append('file', await spreadsheetAsCsvFile(file));
      fd.append('sourceSystem', 'EXCEL_CSV');
      if (institutionId) fd.append('institutionId', institutionId);
      const r = await api<any>('/api/imports/preview', { method: 'POST', body: fd });
      if (!r.summary?.total) setError('Dosyada öğrenci satırı bulunamadı. İlk satırda numara;ad_soyad;sınıf başlıkları olmalı.');
      else setJob({ ...r, fileName: file.name });
    } catch (e: any) { setError(e?.message || 'Dosya okunamadı.'); }
    finally { setBusy(false); if (input.current) input.current.value = ''; }
  };
  const commit = async () => {
    if (!job) return;
    setBusy(true); setError('');
    try {
      const r = await api<any>(`/api/imports/${job.importJobId}/commit`, { method: 'POST' });
      onDone(`${r.created || 0} öğrenci eklendi${r.reused ? `, ${r.reused} öğrenci zaten kayıtlıydı` : ''}${r.skipped ? `, ${r.skipped} satır atlandı` : ''}.`);
      setJob(null);
    } catch (e: any) { setError(e?.message || 'Kayıt tamamlanamadı.'); }
    finally { setBusy(false); }
  };
  const s = job?.summary;
  return <section className="bulk-import card" aria-label="Öğrenci toplu kayıt">
    <div className="bulk-import-head">
      <div><span className="eyebrow">Toplu kayıt</span><h2>Öğrenci listesini Excel ya da CSV ile ekleyin</h2>
        <p className="muted">Şablonu indirin, okulunuzun listesini yapıştırıp kaydedin ve dosyayı seçin. Şubeler yoksa kendiliğinden açılır.</p></div>
    </div>
    <ol className="bulk-import-steps">
      <li><span>1</span><button type="button" className="secondary" onClick={() => downloadTemplate('ogrenci-sablonu.csv', STUDENT_TEMPLATE)}><Download size={16} /> Şablonu indir</button></li>
      <li><span>2</span><button type="button" className="primary" disabled={busy} onClick={() => input.current?.click()}><FileUp size={16} /> {busy && !job ? 'Okunuyor…' : 'Dosya seç (Excel veya CSV)'}</button>
        <input ref={input} type="file" accept={SPREADSHEET_ACCEPT} hidden onChange={(e) => void pick(e.target.files?.[0])} /></li>
      <li><span>3</span><strong>Önizle ve kaydet</strong></li>
    </ol>
    {error && <div className="alert error" role="alert">{error}</div>}
    {s && <div className="bulk-import-preview">
      <p><strong>{job.fileName}</strong> · {s.total} satır</p>
      <div className="bulk-import-summary">
        <div><small>Yeni öğrenci</small><strong>{s.new}</strong></div>
        <div><small>Zaten kayıtlı</small><strong>{s.matched}</strong></div>
        <div className={remaining ? 'warn' : ''}><small>Kontrol gereken</small><strong>{remaining}</strong></div>
      </div>
      <ImportReviewRows jobId={job.importJobId} onRemaining={setRemaining} />
      <button type="button" className="primary" disabled={busy || remaining > 0} onClick={() => void commit()}><CheckCircle2 size={16} /> {remaining > 0 ? `Önce ${remaining} satırı kontrol edin` : busy ? 'Kaydediliyor…' : `${s.total} satırı kaydet`}</button>
    </div>}
  </section>;
}
