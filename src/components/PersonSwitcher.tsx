import { useEffect, useState } from 'react';
import { ArrowLeftRight, Building2 } from 'lucide-react';
import { api } from '../api';

/**
 * Tek kişi, çok kurum (owner, 10 Dec 2026). Shown only to a person with more than one account (or a waiting invitation):
 * pick "A Okulu · Öğretmen" / "B Kursu · Öğretmen" / "A Okulu · Veli". Everyone else sees nothing new.
 */
type Account = { userId: string; role: string; roleLabel: string; institution: string; current: boolean };
type Invite = { id: string; role: string; roleLabel: string; institution: string };

export function PersonSwitcher() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { api<any>('/api/person/accounts').then((r) => { setAccounts(r.accounts || []); setInvites(r.invites || []); }).catch(() => {}); }, []);

  const go = async (userId: string) => {
    setBusy(true); setError('');
    try { await api('/api/person/switch', { method: 'POST', body: JSON.stringify({ userId }) }); window.location.assign('/'); }
    catch (e: any) { setError(e?.message || 'Hesaba geçilemedi.'); setBusy(false); }
  };
  const answer = async (v: Invite, accept: boolean) => {
    setBusy(true); setError('');
    try { const r = await api<any>(`/api/person/invites/${v.id}`, { method: 'POST', body: JSON.stringify({ decision: accept ? 'ACCEPT' : 'DECLINE' }) }); setInvites((l) => l.filter((x) => x.id !== v.id)); if (r.accounts) setAccounts(r.accounts); }
    catch (e: any) { setError(e?.message || 'Yanıt kaydedilemedi.'); }
    setBusy(false);
  };

  const current = accounts.find((a) => a.current);
  return <>
    {accounts.length > 1 && <label className="person-switch" title="Kurum ve rol değiştir" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      <ArrowLeftRight size={16} aria-hidden />
      <span className="sr-only">Kurum ve rol</span>
      <select aria-label="Kurum ve rol" disabled={busy} value={current?.userId || ''} onChange={(e) => void go(e.target.value)} style={{ maxWidth: 220 }}>
        {accounts.map((a) => <option key={a.userId} value={a.userId}>{a.institution} · {a.roleLabel}</option>)}
      </select>
    </label>}
    {invites.length > 0 && <div role="dialog" aria-label="Kurum daveti" className="card" style={{ position: 'fixed', right: 16, bottom: 16, zIndex: 50, maxWidth: 360, display: 'grid', gap: 10, boxShadow: '0 12px 32px rgba(0,0,0,.18)' }}>
      {invites.map((v) => <div key={v.id} style={{ display: 'grid', gap: 8 }}>
        <strong style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Building2 size={18} /> {v.institution}</strong>
        <span><strong>{v.institution}</strong> sizi <strong>{v.roleLabel}</strong> olarak eklemek istiyor. Kabul ederseniz aynı telefon ve şifreyle bu kuruma da girersiniz; kurumlar birbirinin bilgisini görmez.</span>
        <span className="muted" style={{ fontSize: 13 }}>Bu kurumu tanımıyorsanız reddedin.</span>
        <div style={{ display: 'flex', gap: 8 }}><button className="primary" disabled={busy} onClick={() => void answer(v, true)}>Kabul et</button><button className="ghost" disabled={busy} onClick={() => void answer(v, false)}>Reddet</button></div>
      </div>)}
      {error && <div className="alert error">{error}</div>}
    </div>}
    {error && !invites.length && <span className="alert error">{error}</span>}
  </>;
}
