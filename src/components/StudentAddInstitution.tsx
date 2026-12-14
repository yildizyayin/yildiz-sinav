import { useEffect, useState } from 'react';
import { Building2 } from 'lucide-react';
import { api } from '../api';

/**
 * Kurum ekle (owner, 14 Dec 2026). A student who also studies in another institution adds it with that institution's
 * card; afterwards one password opens both and the top bar switches between them. Each institution sees only its own data.
 */
export function StudentAddInstitution() {
  const [accounts, setAccounts] = useState<any[]>([]);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  useEffect(() => { api<any>('/api/person/accounts').then((r) => setAccounts(r.accounts || [])).catch(() => {}); }, []);
  const add = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setError(''); setMsg('');
    try {
      const r = await api<any>('/api/person/link-student', { method: 'POST', body: JSON.stringify({ identifier, password }) });
      setAccounts(r.accounts || []); setIdentifier(''); setPassword('');
      setMsg('Kurum eklendi. Artık iki kuruma da şu anki şifrenle girersin; üstteki seçiciden kurum değiştirebilirsin.');
    } catch (x: any) { setError(x?.message || 'Kurum eklenemedi.'); }
    setBusy(false);
  };
  return <div className="panel"><div className="panel-head"><div><h2><Building2 size={18} aria-hidden /> Başka bir kurum</h2>
    <p>Başka bir okulda ya da dershanede de ANUNEX kullanıyorsan, oranın kartındaki kullanıcı adı ve şifreyle buraya ekle. Kurumlar birbirinin bilgisini görmez.</p></div></div>
    {accounts.length > 1 && <ul style={{ margin: '0 0 10px' }}>{accounts.map((a) => <li key={a.userId}>{a.institution}{a.current ? ' (şu an açık)' : ''}</li>)}</ul>}
    <form onSubmit={add} style={{ display: 'grid', gap: 10, gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', alignItems: 'end' }}>
      <label>Diğer kurumun kullanıcı adı<input autoComplete="off" value={identifier} onChange={(e) => setIdentifier(e.target.value)} required /></label>
      <label>Karttaki şifre<input type="password" autoComplete="off" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
      <button className="primary" disabled={busy || !identifier.trim() || !password}>Kurumu ekle</button>
    </form>
    {msg && <div className="alert success" role="status" style={{ marginTop: 10 }}>{msg}</div>}
    {error && <div className="alert error" role="alert" style={{ marginTop: 10 }}>{error}</div>}
  </div>;
}
