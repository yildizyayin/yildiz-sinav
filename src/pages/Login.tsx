import { useCallback, useEffect, useRef, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { api, ApiError, post } from '../api';
import { Turnstile } from '../components/Turnstile';
import { SmsLogin } from '../components/SmsLogin';
import { useAuth } from '../auth';
import { AnunexCosmos } from '../components/AnunexCosmos';
import { AnunexBrand } from '../components/AnunexBrand';
import { NibiruMark } from '../components/NibiruMark';

export function Login() {
  const navigate = useNavigate();
  const { user, refresh } = useAuth();
  const [config, setConfig] = useState<{ productName:string; turnstileSiteKey:string; superAdminMfaEnabled?:boolean; smsLoginEnabled?:boolean; emailResetEnabled?:boolean } | null>(null);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [mfaCode, setMfaCode] = useState('');
  const [mfaAsked, setMfaAsked] = useState(false);
  const [mode, setMode] = useState<'password'|'LOGIN'|'RESET'>('password');
  const [remember, setRemember] = useState(true);
  const [show, setShow] = useState(false);
  const [token, setToken] = useState('');
  const [challengeRevision, setChallengeRevision] = useState(0);
  const submitting = useRef(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const isDemoHost = typeof window !== 'undefined' && (
    window.location.hostname.toLowerCase() === 'demo.anunex.com'
    || new URLSearchParams(window.location.search).get('demo') === '1'
  );
  // Demo roles mirror scripts/generate-demo-seed.mjs. SUPER_ADMIN stays on app.anunex.com.
  const demoAccounts = [
    ['Kurum', 'manager', 'Demo123!'],
    ['Öğretmen', 'math', 'Demo123!'],
    ['Rehberlik', 'guidance', 'Demo123!'],
    ['Öğrenci', 'student1', 'Demo123!'],
    ['Veli', 'parent1', 'Demo123!'],
  ] as const;
  useEffect(()=>{ void api<any>('/api/config').then(setConfig).catch(()=>setConfig({productName:'Anunex — Nibiru AI Destekli Ölçme ve Analiz Platformu',turnstileSiteKey:''})); },[]);
  useEffect(()=>{ if(user) navigate('/'); },[user,navigate]);
  const onToken = useCallback((value:string)=>setToken(value),[]);
  const submit = async (e:React.FormEvent) => {
    e.preventDefault();
    if(submitting.current)return;
    if(!token){setError('Güvenlik doğrulamasının tamamlanmasını bekleyin.');return;}
    const challengeToken=token;
    submitting.current=true;setToken('');setError('');setLoading(true);
    try {
      await post('/api/auth/login',{identifier,password,remember,turnstileToken:challengeToken,mfaCode:mfaCode.trim()||undefined});
      await refresh(); navigate('/');
    } catch(e){
      if(e instanceof ApiError&&(e.code==='MFA_REQUIRED'||e.code==='MFA_INVALID'))setMfaAsked(true);
      setError(e instanceof ApiError ? e.message : 'Giriş yapılamadı.');
      setToken('');setChallengeRevision(value=>value+1);
    }
    finally{ submitting.current=false;setLoading(false); }
  };
  const mfaValid = !mfaCode || /^\d{6}$/.test(mfaCode);
  const brand = <div className="login-brand-header"><AnunexBrand tagline/><span className="login-brand-rule"/><div className="login-nibiru-note"><NibiruMark size={24} state="active"/><span><strong>Nibiru AI</strong><small>Öğrenmenin yaşayan zekâsı</small></span></div></div>;
  if (mode !== 'password' && config?.smsLoginEnabled) return <div className="login-page">
    <div className="login-art"><AnunexCosmos/></div>
    <div className="login-panel"><div className="login-card">{brand}
      <SmsLogin purpose={mode} siteKey={config?.turnstileSiteKey || ''} onCancel={()=>setMode('password')} onDone={async(must)=>{await refresh();navigate(must?'/change-password':'/')}}/>
    </div></div>
  </div>;
  return <div className="login-page">
    <div className="login-art"><AnunexCosmos/></div>
    <div className="login-panel"><form className="login-card" onSubmit={submit}>
      <div className="login-brand-header"><AnunexBrand tagline/><span className="login-brand-rule"/><div className="login-nibiru-note"><NibiruMark size={24} state="active"/><span><strong>Nibiru AI</strong><small>Öğrenmenin yaşayan zekâsı</small></span></div></div>
      <div><span className="eyebrow">Anunex · Tek giriş · Rol otomatik tanınır</span><h2>{config?.productName || 'Anunex — Nibiru AI Destekli Ölçme ve Analiz Platformu'}</h2><p className="muted">Kullanıcı adı, e-posta veya telefon numaranızla giriş yapın.</p></div>
      {isDemoHost && <div className="demo-role-picker"><div><strong>Demo Koleji</strong><span>İncelemek istediğiniz paneli seçin; demo hesabı güvenli biçimde doldurulur.</span></div><div>{demoAccounts.map(([label,user,pass])=><button type="button" key={user} onClick={()=>{setIdentifier(user);setPassword(pass);setError('')}}>{label}</button>)}</div></div>}
      <label>Kullanıcı adı / e-posta / telefon<input value={identifier} onChange={e=>setIdentifier(e.target.value)} autoComplete="username" required/></label>
      <label>Şifre<div className="password-input"><input type={show?'text':'password'} value={password} onChange={e=>setPassword(e.target.value)} autoComplete="current-password" required/><button type="button" aria-label={show?'Şifreyi gizle':'Şifreyi göster'} onClick={()=>setShow(v=>!v)}>{show?<EyeOff size={18}/>:<Eye size={18}/>}</button></div></label>
      {(config?.superAdminMfaEnabled||mfaAsked) && <label>Süper Admin doğrulama kodu <span className="muted">(yalnız yönetici hesabı)</span><input value={mfaCode} onChange={e=>setMfaCode(e.target.value.replace(/\D/g,'').slice(0,6))} inputMode="numeric" autoComplete="one-time-code" placeholder="6 haneli kod" maxLength={6}/></label>}
      <div className="form-row"><label className="check"><input type="checkbox" checked={remember} onChange={e=>setRemember(e.target.checked)}/> Beni hatırla</label>{config?.smsLoginEnabled?<button type="button" className="link-button" onClick={()=>{setError('');setMode('RESET')}}>Şifremi unuttum</button>:config?.emailResetEnabled?<button type="button" className="link-button" onClick={()=>navigate('/sifremi-unuttum')}>E-postayla şifre yenile</button>:<span className="muted">Şifre yardımı için kurum yöneticinizle iletişime geçin.</span>}</div>
      <Turnstile key={challengeRevision} siteKey={config?.turnstileSiteKey || ''} onToken={onToken}/>
      {config?.turnstileSiteKey&&!token&&!loading&&<p className="muted" role="status">Güvenlik doğrulaması bekleniyor.</p>}
      {error && <div className="alert error">{error}</div>}
      <button className="primary large" disabled={loading||!token||!identifier.trim()||!password||!mfaValid}>{loading?'Giriş yapılıyor…':'Giriş Yap'}</button>
      {config?.smsLoginEnabled&&<button type="button" className="secondary large" onClick={()=>{setError('');setMode('LOGIN')}}>Kayıtlı telefona SMS kodu ile giriş</button>}
    </form></div>
  </div>;
}
