import { useRef, useState } from 'react';
import { CheckCircle2, Download, FileUp, KeyRound } from 'lucide-react';
import { api } from '../api';
import { ImportReviewRows } from './ImportReviewRows';
import { SPREADSHEET_ACCEPT, downloadXlsxTemplate, spreadsheetText } from '../lib/spreadsheetFile';
import { parentCards, parseParentRows } from './ParentBulkAccounts';
import { printAccessCards } from '../lib/printAccessCard';

/**
 * Öğrenci toplu kayıt (owner, 30 Nov 2026: "öğrenci ve öğretmen toplu kayıt girişi yok, csv gözükmüyor").
 * Template → choose the school's Excel/CSV list → preview (duplicates and impossible classes are held for a
 * person) → save. Uses the A045 import, so nothing crosses into another institution and no number is created twice.
 */
export const STUDENT_TEMPLATE = ['numara;ad_soyad;sınıf', '101;ÖRNEK ÖĞRENCİ;5/A', '102;DENEME ÖĞRENCİ;5/B'];
/** Owner (10 Dec 2026): one list for students and their parents; the parent columns may be left empty. */
export const STUDENT_PARENT_TEMPLATE = ['numara;ad_soyad;sınıf;veli_ad_soyad;veli_telefonu;yakınlık', '101;ÖRNEK ÖĞRENCİ;5/A;ÖRNEK VELİ;0532 000 00 01;Anne', '102;DENEME ÖĞRENCİ;5/B;DENEME VELİ;0532 000 00 02;Baba', '103;KARDEŞ ÖĞRENCİ;7/A;ÖRNEK VELİ;0532 000 00 01;Anne'];

/** Owner (15 Dec 2026): "3 tane yan yana veli seçeneği olsun … yakınlık derecesi dendiğinde anne baba ya da diğeri". */
export const STUDENT_PARENTS3_TEMPLATE = [
  'numara;ad_soyad;sınıf;veli1_ad_soyad;veli1_telefon;veli1_yakınlık;veli2_ad_soyad;veli2_telefon;veli2_yakınlık;veli3_ad_soyad;veli3_telefon;veli3_yakınlık',
  '101;ÖRNEK ÖĞRENCİ;5/A;ÖRNEK ANNE;05320000001;Anne;ÖRNEK BABA;05320000002;Baba;ÖRNEK ABLA;05320000003;Abla',
  '102;DENEME ÖĞRENCİ;5/B;DENEME VELİ;05320000004;Baba;;;;;;',
];

export function StudentBulkImport({ institutionId, onDone }: { institutionId?: string | null; onDone: (message: string) => void }) {
  const input = useRef<HTMLInputElement | null>(null);
  const [job, setJob] = useState<any>(null);
  const [remaining, setRemaining] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [text, setText] = useState('');
  const [saved, setSaved] = useState(false);
  const [cards, setCards] = useState<{ students: number; parents: number; list: any[]; skipped: string[] } | null>(null);
  // owner 15 Dec 2026: the licence ceiling is shown with the preview — "500 kayıtlı 485 gibi".
  const [quota, setQuota] = useState<{ limit: number; used: number; left: number | null } | null>(null);
  const loadQuota = () => api<any>(`/api/institution/student-quota${institutionId ? `?institutionId=${encodeURIComponent(institutionId)}` : ''}`).then((r) => setQuota(r.quota || null)).catch(() => setQuota(null));
  const pick = async (file?: File) => {
    if (!file) return;
    setBusy(true); setError(''); setJob(null);
    try {
      const csv = await spreadsheetText(file);
      setText(csv); setSaved(false); setCards(null);
      const fd = new FormData();
      fd.append('file', new File([csv], file.name.replace(/\.(xlsx|xls)$/i, '.csv'), { type: 'text/csv' }));
      fd.append('sourceSystem', 'EXCEL_CSV');
      if (institutionId) fd.append('institutionId', institutionId);
      const r = await api<any>('/api/imports/preview', { method: 'POST', body: fd });
      if (!r.summary?.total) setError('Dosyada öğrenci satırı bulunamadı. İlk satırda numara;ad_soyad;sınıf başlıkları olmalı.');
      else { setJob({ ...r, fileName: file.name }); void loadQuota(); }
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
      setSaved(true);
      void loadQuota();
    } catch (e: any) { setError(e?.message || 'Kayıt tamamlanamadı.'); }
    finally { setBusy(false); }
  };
  // Step 4 (owner, 10 Dec 2026): from the same list, the students' and parents' accounts and one set of cards.
  const openAccounts = async () => {
    if (!window.confirm('Öğrencilerin ve velilerin giriş hesapları açılacak. Şifreler yalnız bir kez gösterilir; kartları hemen yazdırın. Devam edilsin mi?')) return;
    setBusy(true); setError('');
    try {
      const inst = institutionId ? { institutionId } : {};
      const list = await api<any>(`/api/access-accounts${institutionId ? `?institutionId=${encodeURIComponent(institutionId)}` : ''}`);
      const waiting: string[] = (list.students || []).filter((x: any) => !x.student_user_id).map((x: any) => x.id);
      const studentCards: any[] = [], skipped: string[] = [];
      let institution = '';
      for (let i = 0; i < waiting.length; i += 500) {
        const r = await api<any>('/api/students/access-accounts/auto', { method: 'POST', body: JSON.stringify({ ...inst, studentIds: waiting.slice(i, i + 500) }) });
        institution = r.institution?.name || institution;
        for (const c of r.created || []) studentCards.push({ institution, name: c.name, role: 'STUDENT', username: c.username, password: c.password, note: `${c.gradeLevel ?? ''}${c.section ? `/${c.section}` : ''} · No ${c.studentNumber}` });
        for (const k of r.skipped || []) if (!/zaten açık/.test(k.reason)) skipped.push(`${k.name}: ${k.reason}`);
      }
      const parents = parseParentRows(text).filter((p) => p.parentName.trim());
      let parentList: any[] = [];
      if (parents.length) {
        const r = await api<any>('/api/parent-access/auto', { method: 'POST', body: JSON.stringify({ ...inst, rows: parents, preview: false, invite: true }) });
        parentList = parentCards(r.institution?.name || institution, r.created || []);
        for (const p of r.problems || []) skipped.push(`Veli satırı ${p.row}: ${p.message}`);
        for (const c of r.created || []) if (c.invite) skipped.push(`${c.name}: telefonu başka bir hesapta kayıtlı; davet gönderildi, kabul edince kendi şifresiyle girer (kart gerekmez).`);
      }
      setCards({ students: studentCards.length, parents: parentList.length, list: [...studentCards, ...parentList], skipped });
    } catch (e: any) { setError(e?.message || 'Hesaplar açılamadı.'); }
    finally { setBusy(false); }
  };
  const s = job?.summary;
  return <section className="bulk-import card" aria-label="Öğrenci toplu kayıt">
    <div className="bulk-import-head">
      <div><span className="eyebrow">Toplu kayıt</span><h2>Öğrenci listesini Excel ya da CSV ile ekleyin</h2>
        <p className="muted">Öğrenci ve veli tek listede: numara, ad soyad, sınıf; yan yana en fazla 3 veli (ad soyad, telefon, yakınlık: Anne, Baba ya da başka bir yakınlık). Şubeler yoksa kendiliğinden açılır. TC, öğrenci telefonu ya da e-posta istenmez.</p></div>
    </div>
    <ol className="bulk-import-steps">
      <li><span>1</span><button type="button" className="secondary" onClick={() => downloadXlsxTemplate('ogrenci-veli-sablonu.xlsx', STUDENT_PARENTS3_TEMPLATE, [5, 8, 11], ['Anne', 'Baba', 'Diğer'])}><Download size={16} /> Şablonu indir</button></li>
      <li><span>2</span><button type="button" className="primary" disabled={busy} onClick={() => input.current?.click()}><FileUp size={16} /> {busy && !job ? 'Okunuyor…' : 'Dosya seç (Excel veya CSV)'}</button>
        <input ref={input} type="file" accept={SPREADSHEET_ACCEPT} hidden onChange={(e) => void pick(e.target.files?.[0])} /></li>
      <li><span>3</span><strong>Önizle ve kaydet</strong></li>
      <li><span>4</span><strong>Hesapları aç, kartları yazdır</strong></li>
    </ol>
    {quota && quota.limit > 0 && <p className={`quota-line${quota.left === 0 ? ' full' : ''}`}>Lisans: <strong>{quota.used} / {quota.limit}</strong> öğrenci kayıtlı · {quota.left ? `${quota.left} öğrenci daha eklenebilir` : 'kota dolu, yeni öğrenci için ek paket gerekir'}</p>}
    {s && quota && quota.limit > 0 && s.new > (quota.left ?? Infinity) && <div className="alert error" role="alert">Bu listede {s.new} yeni öğrenci var ama lisansta {quota.left} yer kaldı. Listeyi kısaltın ya da ek paket alın.</div>}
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
    {saved && !cards && <div className="bulk-import-preview">
      <p style={{ margin: 0 }}>Liste kaydedildi. Şimdi öğrencilerin{parseParentRows(text).some((p) => p.parentName.trim()) ? ' ve velilerin' : ''} giriş hesaplarını açıp kartları yazdırın.</p>
      <button type="button" className="primary" disabled={busy} onClick={() => void openAccounts()}><KeyRound size={16} /> {busy ? 'Açılıyor…' : 'Hesapları aç ve kartları hazırla'}</button>
    </div>}
    {cards && <div className="alert success" role="status" style={{ display: 'grid', gap: 8 }}>
      <span><strong>{cards.students}</strong> öğrenci ve <strong>{cards.parents}</strong> veli hesabı açıldı. Şifreler yalnız şimdi görünür; kartları hemen yazdırın.</span>
      {cards.skipped.length > 0 && <details><summary>{cards.skipped.length} kayıt için not</summary><ul style={{ fontSize: 13 }}>{cards.skipped.map((x, i) => <li key={i}>{x}</li>)}</ul></details>}
      {cards.list.length > 0 && <button type="button" className="primary" onClick={() => printAccessCards(cards.list)}>Kartları yazdır ({cards.list.length})</button>}
    </div>}
  </section>;
}
