import { useRef, useState } from 'react';
import { Download, FileUp, Printer, UsersRound } from 'lucide-react';
import { api } from '../api';
import { SPREADSHEET_ACCEPT, downloadTemplate, spreadsheetText } from '../lib/spreadsheetFile';
import { printAccessCards } from '../lib/printAccessCard';

/**
 * Veli yükleme (owner, 30 Nov 2026). The school's parent list → preview → parent accounts linked to their children →
 * printable cards. Siblings with the same parent get one account. Sending the same file again skips who is already linked.
 */
export const PARENT_TEMPLATE = ['numara;veli_ad_soyad;telefon;yakinlik', '214;AYŞE ARSLAN;05xx xxx xx xx;Anne', '215;AYŞE ARSLAN;05xx xxx xx xx;Anne', '101;MEHMET YILMAZ;;Baba'];
const TR: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' };
const norm = (s: string) => s.toLocaleLowerCase('tr-TR').replace(/[çğıöşü]/g, (c) => TR[c]).replace(/[^a-z0-9]/g, '');
const COLS: Record<string, string[]> = { studentNumber: ['numara', 'ogrencinumarasi', 'öğrencinumarası', 'no', 'okulno'], parentName: ['veliadsoyad', 'veliadisoyadi', 'veli', 'veliadı', 'veliadi', 'adsoyad'], phone: ['velitelefonu', 'velitelefon', 'velicep', 'veligsm', 'telefon', 'gsm', 'cep', 'ceptelefonu'], relationship: ['yakinlik', 'yakınlık', 'yakinlikderecesi', 'yakınlıkderecesi'] };

/** Semicolon or comma CSV (Turkish Excel writes ";"), header names in any common spelling. */
export function parseParentRows(text: string) {
  const lines = text.replace(/^﻿/, '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length < 2) return [];
  const sep = lines[0].includes(';') ? ';' : ',';
  const head = lines[0].split(sep).map((h) => norm(h.replace(/^"|"$/g, '')));
  // names in priority order: in the one-file list (owner, 10 Dec 2026) "veli_ad_soyad" wins over the student's "ad_soyad"
  const idx = Object.fromEntries(Object.entries(COLS).map(([k, names]) => [k, names.map(norm).map((n) => head.indexOf(n)).find((i) => i >= 0) ?? -1]));
  // owner (15 Dec 2026): up to three parents side by side — veli1_…, veli2_…, veli3_… — each becomes its own row.
  const slots = [1, 2, 3].map((k) => ({ name: head.indexOf(`veli${k}adsoyad`), phone: head.indexOf(`veli${k}telefon`), rel: head.indexOf(`veli${k}yakinlik`) })).filter((x) => x.name >= 0);
  if (slots.length && idx.studentNumber >= 0) {
    return lines.slice(1).flatMap((l) => { const c = l.split(sep).map((x) => x.replace(/^"|"$/g, '').trim()); const no = c[idx.studentNumber] || '';
      return slots.map((x) => ({ studentNumber: no, parentName: c[x.name] || '', phone: x.phone >= 0 ? c[x.phone] || '' : '', relationship: x.rel >= 0 ? c[x.rel] || '' : '' })).filter((r) => r.parentName); });
  }
  if (idx.studentNumber < 0 || idx.parentName < 0) return [];
  return lines.slice(1).map((l) => { const c = l.split(sep).map((x) => x.replace(/^"|"$/g, '').trim()); const v = (k: string) => (idx[k] >= 0 ? c[idx[k]] || '' : '');
    return { studentNumber: v('studentNumber'), parentName: v('parentName'), phone: v('phone'), relationship: v('relationship') }; }).filter((r) => r.studentNumber || r.parentName);
}

/** Owner (10 Dec 2026): a parent with a phone signs in with it; the user name stays on the card as a fallback. */
export function parentCards(institution: string | undefined, created: any[]) {
  const pretty = (p: string) => p.replace(/^(\d{4})(\d{3})(\d{2})(\d{2})$/, '$1 $2 $3 $4');
  return created.filter((c: any) => c.password).map((c: any) => ({ institution, name: c.name, role: 'PARENT', username: c.phone ? pretty(c.phone) : c.username, password: c.password,
    note: `${c.relationship} · ${c.students.join(', ')}${c.phone ? ` · Telefonunuzla girin (yedek kullanıcı adı: ${c.username})` : ''}` }));
}

export function ParentBulkAccounts({ institutionId, superAdmin }: { institutionId: string | null; superAdmin: boolean }) {
  const input = useRef<HTMLInputElement | null>(null);
  const [rows, setRows] = useState<any[] | null>(null); const [plan, setPlan] = useState<any>(null); const [done, setDone] = useState<any>(null);
  const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const call = (preview: boolean, list: any[]) => api<any>('/api/parent-access/auto', { method: 'POST', body: JSON.stringify({ rows: list, preview, ...(superAdmin && institutionId ? { institutionId } : {}) }) });
  const pick = async (file?: File) => {
    if (!file) return; setBusy(true); setError(''); setPlan(null); setDone(null);
    try { const list = parseParentRows(await spreadsheetText(file)); if (!list.length) { setError('Dosyada veli satırı bulunamadı. İlk satırda numara;veli_ad_soyad;telefon;yakinlik başlıkları olmalı.'); return; }
      setRows(list); setPlan(await call(true, list)); }
    catch (e: any) { setError(e?.message || 'Dosya okunamadı.'); } finally { setBusy(false); if (input.current) input.current.value = ''; }
  };
  const create = async () => { if (!rows) return; setBusy(true); setError(''); try { setDone(await call(false, rows)); setPlan(null); } catch (e: any) { setError(e?.message || 'Hesaplar açılamadı.'); } finally { setBusy(false); } };
  const print = () => done && printAccessCards(parentCards(done.institution?.name, done.created));
  return <section className="parent-bulk" aria-label="Veli hesapları">
    <h3 style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '18px 0 6px' }}><UsersRound size={18} /> Veli hesapları</h3>
    <p className="muted" style={{ marginTop: 0 }}>Okulunuzun veli listesinden hesapları tek seferde açın. Aynı veli birden fazla çocukta yazılıysa (aynı ad ve telefon) tek hesap açılır ve bütün çocuklarına bağlanır.</p>
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
      <button type="button" className="secondary" onClick={() => downloadTemplate('veli-sablonu.csv', PARENT_TEMPLATE)}><Download size={16} /> Veli şablonunu indir</button>
      <button type="button" className="primary" disabled={busy} onClick={() => input.current?.click()}><FileUp size={16} /> {busy && !plan ? 'Okunuyor…' : 'Veli listesini seç (Excel veya CSV)'}</button>
      <input ref={input} type="file" accept={SPREADSHEET_ACCEPT} hidden onChange={(e) => void pick(e.target.files?.[0])} />
    </div>
    {error && <div className="alert error" role="alert">{error}</div>}
    {plan && <div className="panel" style={{ marginTop: 12 }}>
      <p style={{ margin: '0 0 8px' }}><strong>{plan.toCreate}</strong> veli hesabı açılacak{plan.plan.length - plan.toCreate ? `, ${plan.plan.length - plan.toCreate} veli zaten bağlı` : ''}{plan.problems.length ? `, ${plan.problems.length} satır atlanacak` : ''}.</p>
      <ul className="parent-plan" style={{ margin: 0, paddingLeft: 18, fontSize: 14 }}>{plan.plan.filter((p: any) => p.action === 'CREATE').slice(0, 8).map((p: any) => <li key={p.username}><strong>{p.name}</strong> · {p.relationship} · {p.students.map((s: any) => s.name).join(', ')} <small className="muted">({p.username})</small></li>)}</ul>
      {plan.toCreate > 8 && <p className="muted">ve {plan.toCreate - 8} veli daha…</p>}
      {plan.problems.length > 0 && <details style={{ marginTop: 8 }}><summary>Atlanacak satırlar ({plan.problems.length})</summary><ul style={{ fontSize: 13 }}>{plan.problems.map((p: any) => <li key={p.row}>{p.row}. satır: {p.message}</li>)}</ul></details>}
      <button type="button" className="primary" style={{ marginTop: 10 }} disabled={busy || !plan.toCreate} onClick={() => void create()}>{busy ? 'Açılıyor…' : `${plan.toCreate} veli hesabını aç`}</button>
    </div>}
    {done && <div className="alert success" role="status" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
      <span><strong>{done.created.length}</strong> veli hesabı açıldı. Şifreler yalnız şimdi görünür; kartları hemen yazdırın.</span>
      {done.created.length > 0 && <button type="button" className="primary" onClick={print}><Printer size={16} /> Veli kartlarını yazdır</button>}
    </div>}
  </section>;
}
