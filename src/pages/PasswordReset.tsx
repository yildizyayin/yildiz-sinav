import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { Turnstile } from '../components/Turnstile';
import { AnunexCosmos } from '../components/AnunexCosmos';
import { AnunexBrand } from '../components/AnunexBrand';

/**
 * Şifremi unuttum, e-posta ile (owner, 10 Dec 2026). Step 1: the person writes their e-mail and gets a one-time link.
 * Step 2: the link opens here and the person sets the new password. Students: the school gives a new temporary one.
 */
function Shell({ children }: { children: React.ReactNode }) {
  return <div className="login-page"><div className="login-art"><AnunexCosmos /></div>
    <div className="login-panel"><div className="login-card"><div className="login-brand-header"><AnunexBrand tagline /></div>{children}</div></div></div>;
}

export function ForgotPassword() {
  const [config, setConfig] = useState<{ turnstileSiteKey?: string } | null>(null);
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  useEffect(() => { api<any>('/api/config').then(setConfig).catch(() => setConfig({})); }, []);
  const onToken = useCallback((t: string) => setToken(t), []);
  const send = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setError(''); setMsg('');
    try { const r = await api<any>('/api/auth/forgot', { method: 'POST', body: JSON.stringify({ email, turnstileToken: token }) }); setMsg(r.message); }
    catch (x: any) { setError(x?.message || 'İstek gönderilemedi.'); }
    setBusy(false);
  };
  const needToken = Boolean(config?.turnstileSiteKey);
  return <Shell><form onSubmit={send} style={{ display: 'grid', gap: 12 }}>
    <div><span className="eyebrow">Şifremi unuttum</span><h2>Şifrenizi yenileyin</h2>
      <p className="muted">Hesabınıza kayıtlı e-posta adresini yazın; şifre yenileme bağlantısı gönderelim. E-postanız kayıtlı değilse ya da öğrenciyseniz okul yönetiminden yeni şifre isteyin.</p></div>
    {msg ? <div className="alert success" role="status">{msg}</div> : <>
      <label>E-posta<input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
      <Turnstile siteKey={config?.turnstileSiteKey || ''} onToken={onToken} />
      {error && <div className="alert error" role="alert">{error}</div>}
      <button className="primary large" disabled={busy || !email.trim() || (needToken && !token)}>{busy ? 'Gönderiliyor…' : 'Bağlantı gönder'}</button></>}
    <Link to="/login">Girişe dön</Link>
  </form></Shell>;
}

export function ResetPassword() {
  const [token] = useState(() => (typeof window !== 'undefined' ? window.location.hash.replace(/^#/, '') : ''));
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState('');
  const [error, setError] = useState('');
  useEffect(() => { if (token) try { window.history.replaceState(null, '', window.location.pathname); } catch { /* keep */ } }, [token]);
  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setError('');
    if (pw !== pw2) { setError('İki şifre aynı değil.'); return; }
    setBusy(true);
    try { const r = await api<any>('/api/auth/reset', { method: 'POST', body: JSON.stringify({ token, newPassword: pw }) }); setDone(r.message); }
    catch (x: any) { setError(x?.message || 'Şifre yenilenemedi.'); }
    setBusy(false);
  };
  return <Shell><form onSubmit={save} style={{ display: 'grid', gap: 12 }}>
    <div><span className="eyebrow">Şifre yenileme</span><h2>Yeni şifrenizi belirleyin</h2></div>
    {done ? <><div className="alert success" role="status">{done}</div><Link className="primary large" to="/login">Girişe git</Link></>
      : !token ? <><div className="alert error">Bağlantı eksik. E-postadaki bağlantıyı yeniden açın ya da yeni bağlantı isteyin.</div><Link to="/sifremi-unuttum">Yeni bağlantı iste</Link></>
      : <>
        <label>Yeni şifre (en az 8 karakter)<input type="password" autoComplete="new-password" minLength={8} value={pw} onChange={(e) => setPw(e.target.value)} required /></label>
        <label>Yeni şifre tekrar<input type="password" autoComplete="new-password" minLength={8} value={pw2} onChange={(e) => setPw2(e.target.value)} required /></label>
        {error && <div className="alert error" role="alert">{error}</div>}
        <button className="primary large" disabled={busy || pw.length < 8}>{busy ? 'Kaydediliyor…' : 'Şifremi kaydet'}</button>
        <Link to="/sifremi-unuttum">Yeni bağlantı iste</Link></>}
  </form></Shell>;
}
