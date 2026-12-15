import { useRef, useState } from 'react';
import { Download, FileUp, Printer, UserPlus } from 'lucide-react';
import { api } from '../api';
import { SPREADSHEET_ACCEPT, downloadTemplate, spreadsheetText } from '../lib/spreadsheetFile';
import { printAccessCards } from '../lib/printAccessCard';

/**
 * Öğretmen hesapları (owner, 10 Dec 2026): name, mobile phone (required), e-mail (optional), role. The system makes the
 * user name and a temporary password; the cards are printed once. Teachers sign in with their phone.
 */
export const STAFF_PHONE_TEMPLATE = ['ad soyad;telefon;e-posta;rol', 'AYŞE KAYA;0532 000 00 00;;Öğretmen', 'MEHMET DEMİR;0533 000 00 00;mehmet@ornek.com;Rehber öğretmen'];
type Row = { displayName: string; phone: string; email: string; role: string };
type Created = { id: string; displayName: string; role: string; phone: string; email: string | null; username: string; password: string | null; invite?: boolean };
const TR: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' };
const norm = (s: string) => s.toLocaleLowerCase('tr-TR').replace(/[çğıöşü]/g, (c) => TR[c]).replace(/[^a-z0-9]/g, '');
const COLS: Record<keyof Row, string[]> = { displayName: ['adsoyad', 'adisoyadi', 'ogretmen', 'isim'], phone: ['telefon', 'ceptelefonu', 'cep', 'gsm', 'tel'], email: ['eposta', 'email', 'mail'], role: ['rol', 'gorev', 'unvan'] };
/** owner (15 Dec 2026): "telefon kutusu harfte sınırsız rakamda yazılıyor bu olmamalı" — digits only, at most 11. */
export const phoneDigits = (v: string) => v.replace(/\D/g, '').slice(0, 11);
export const prettyPhone = (p: string) => p.replace(/^(\d{4})(\d{3})(\d{2})(\d{2})$/, '$1 $2 $3 $4');

export function parseStaffRows(text: string): Row[] {
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  if (lines.length < 2) return [];
  const d = lines[0].includes(';') ? ';' : lines[0].includes('\t') ? '\t' : ',';
  const head = lines[0].split(d).map((h) => norm(h));
  const at = (k: keyof Row) => head.findIndex((h) => COLS[k].includes(h));
  const ix = { displayName: at('displayName'), phone: at('phone'), email: at('email'), role: at('role') };
  if (ix.displayName < 0) return [];
  return lines.slice(1).map((l) => { const c = l.split(d).map((x) => x.trim().replace(/^"|"$/g, '')); const g = (i: number) => (i >= 0 ? c[i] || '' : ''); return { displayName: g(ix.displayName), phone: g(ix.phone), email: g(ix.email), role: g(ix.role) }; })
    .filter((r) => r.displayName || r.phone);
}

export function staffCards(institution: string, list: Created[]) {
  return list.filter((c) => c.password).map((c) => (c.phone
    ? { institution, name: c.displayName, role: c.role, username: prettyPhone(c.phone), password: c.password!, note: `Telefonunuzla girin${c.email ? ` (ya da ${c.email})` : ''}. Yedek kullanıcı adı: ${c.username}` }
    : { institution, name: c.displayName, role: c.role, username: c.username || c.email || '', password: c.password! }));
}

export function StaffAccounts({ institutionId, roles, onDone }: { institutionId: string; roles: string[]; onDone: () => void }) {
  const [form, setForm] = useState<Row>({ displayName: '', phone: '', email: '', role: 'Öğretmen' });
  const [rows, setRows] = useState<Row[] | null>(null);
  const [plan, setPlan] = useState<any>(null);
  const [done, setDone] = useState<{ institution: string; created: Created[]; problems: any[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const input = useRef<HTMLInputElement | null>(null);
  const roleNames = [roles.includes('TEACHER') && 'Öğretmen', roles.includes('GUIDANCE_TEACHER') && 'Rehber öğretmen', roles.includes('INSTITUTION_MANAGER') && 'Kurum yöneticisi'].filter(Boolean) as string[];
  const call = (list: Row[], preview: boolean) => api<any>('/api/staff-accounts', { method: 'POST', body: JSON.stringify({ institutionId, rows: list, preview, invite: true }) });
  const run = async (list: Row[]) => {
    setBusy(true); setError('');
    try { const r = await call(list, false); setDone({ institution: r.institution, created: r.created || [], problems: r.problems || [] }); setRows(null); setPlan(null); setForm({ displayName: '', phone: '', email: '', role: form.role }); onDone(); }
    catch (e: any) { setError(e?.message || 'Hesaplar açılamadı.'); }
    setBusy(false);
  };
  const pick = async (file?: File) => {
    if (!file) return; setError(''); setDone(null);
    try { const list = parseStaffRows(await spreadsheetText(file)); if (!list.length) { setError('Dosyada öğretmen satırı bulunamadı. İlk satırda "ad soyad" ve "telefon" başlıkları olmalı.'); return; } setRows(list); setBusy(true); setPlan(await call(list, true)); }
    catch (e: any) { setError(e?.message || 'Dosya okunamadı.'); }
    setBusy(false);
  };
  const print = () => done && printAccessCards(staffCards(done.institution, done.created));

  return <div className="card" style={{ display: 'grid', gap: 14 }}>
    <div className="section-head"><div><span className="eyebrow">Öğretmen hesapları</span><h2>Öğretmen ekle</h2></div></div>
    <p className="muted" style={{ margin: 0 }}>Ad soyad ve cep telefonu yeter. Öğretmen telefonuyla giriş yapar; geçici şifreyi sistem üretir, ilk girişte öğretmen kendi şifresini belirler.</p>
    {error && <div className="alert error">{error}</div>}
    <form style={{ display: 'grid', gap: 10, gridTemplateColumns: 'repeat(auto-fit,minmax(170px,1fr))', alignItems: 'end' }} onSubmit={(e) => { e.preventDefault(); void run([form]); }}>
      <label>Ad soyad<input value={form.displayName} onChange={(e) => setForm({ ...form, displayName: e.target.value })} required /></label>
      <label>Cep telefonu<input type="tel" inputMode="numeric" maxLength={11} pattern="0?5[0-9]{9}" title="05 ile başlayan 11 haneli cep telefonu" placeholder="05xxxxxxxxx" value={form.phone} onChange={(e) => setForm({ ...form, phone: phoneDigits(e.target.value) })} required /></label>
      <label>E-posta (isteğe bağlı)<input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
      <label>Rol<select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>{roleNames.map((r) => <option key={r}>{r}</option>)}</select></label>
      <button className="primary" disabled={busy || !form.displayName.trim() || !form.phone.trim()}><UserPlus size={16} /> Ekle</button>
    </form>
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
      <button type="button" className="secondary" onClick={() => downloadTemplate('ogretmen-sablonu.csv', STAFF_PHONE_TEMPLATE)}><Download size={16} /> Öğretmen şablonunu indir</button>
      <button type="button" className="secondary" disabled={busy} onClick={() => input.current?.click()}><FileUp size={16} /> Excel listesini seç</button>
      <input ref={input} type="file" accept={SPREADSHEET_ACCEPT} hidden onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ''; }} />
    </div>
    {plan && rows && <div style={{ display: 'grid', gap: 8 }}>
      <strong>{plan.toCreate} öğretmenin hesabı açılacak{plan.problems?.length ? ` · ${plan.problems.length} satır açılmayacak` : ''}.</strong>
      {plan.rows?.some((r: any) => r.invite) && <span className="muted">{plan.rows.filter((r: any) => r.invite).length} kişinin telefonu başka bir kurumda kayıtlı: onlara davet gider; kabul edince kendi telefon ve şifreleriyle girerler.</span>}
      {plan.problems?.length > 0 && <ul className="muted" style={{ margin: 0 }}>{plan.problems.map((p: any) => <li key={p.row}>Satır {p.row + 1}{p.name ? ` (${p.name})` : ''}: {p.message}</li>)}</ul>}
      <button type="button" className="primary" disabled={busy || !plan.toCreate} onClick={() => void run(rows)}>Hesapları aç</button>
    </div>}
    {done && <div className="alert success" style={{ display: 'grid', gap: 8 }}>
      <span>{done.created.length} öğretmenin hesabı açıldı.{done.problems.length ? ` ${done.problems.length} satır açılmadı: ${done.problems.map((p) => `${p.name || 'satır ' + (p.row + 1)} (${p.message})`).join('; ')}` : ''}</span>
      {done.created.some((c) => c.invite) && <span>{done.created.filter((c) => c.invite).map((c) => c.displayName).join(', ')}: telefonu başka bir kurumda kayıtlı olduğu için davet gönderildi. Kabul edince mevcut şifresiyle girer; kart gerekmez.</span>}
      {done.created.some((c) => c.password) && <>
        {/* owner (15 Dec 2026): "öğretmene otomatik şifre vermiyor" — the temporary password is shown here, not only on the card. */}
        <span>Geçici şifreler yalnızca şimdi görünür. Öğretmene iletin ya da kartları yazdırın; ilk girişte öğretmen kendi şifresini belirler.</span>
        <table className="staff-passwords" style={{ width: '100%', background: '#fff', borderRadius: 8 }}><thead><tr><th>Öğretmen</th><th>Giriş</th><th>Geçici şifre</th></tr></thead><tbody>
          {done.created.filter((c) => c.password).map((c) => <tr key={c.id}><td>{c.displayName}</td><td>{c.phone ? prettyPhone(c.phone) : c.username}</td><td><code>{c.password}</code></td></tr>)}
        </tbody></table>
        <button type="button" className="primary" onClick={print}><Printer size={16} /> Kartları yazdır</button></>}
    </div>}
  </div>;
}
