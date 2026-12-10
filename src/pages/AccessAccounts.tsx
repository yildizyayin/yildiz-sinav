import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { KeyRound, Power, Search } from 'lucide-react';
import { api, qs } from '../api';
import { useAuth } from '../auth';
import { printAccessCard } from '../lib/printAccessCard';

/**
 * Öğrenci & Veli Erişimi (owner, 10 Dec 2026: "burada biraz keşmekeş kargaşa olacak; yaptığımız işin basit olması gerekiyor").
 * New students and parents come in one way only: the one list on the Students page. This page is for the accounts that
 * exist: who has one, a forgotten password (a new temporary one and a card), and closing or reopening an account.
 * The old technical forms (user name, e-mail and password typed by hand; raw CSV boxes) are gone from here.
 */
type Student = { id: string; first_name: string; last_name: string; student_number?: string | null; grade_level?: number | null; section?: string | null; student_user_id?: string | null; student_username?: string | null; student_email?: string | null; student_user_active?: number | null; parent_count?: number };
type Parent = { id: string; display_name: string; phone?: string | null; email?: string | null; username?: string | null; active: number; linked_student_count?: number; children?: string | null };
const pretty = (p?: string | null) => String(p || '').replace(/^(\d{4})(\d{3})(\d{2})(\d{2})$/, '$1 $2 $3 $4');
const fold = (s: string) => s.toLocaleLowerCase('tr-TR');

export function AccessAccounts() {
  const { user } = useAuth();
  const superAdmin = user?.role === 'SUPER_ADMIN';
  const [institutions, setInstitutions] = useState<any[]>([]);
  const [institutionId, setInstitutionId] = useState(user?.institution_id || '');
  const [students, setStudents] = useState<Student[]>([]);
  const [parents, setParents] = useState<Parent[]>([]);
  const [tab, setTab] = useState<'STUDENTS' | 'PARENTS'>('STUDENTS');
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => { if (superAdmin) void api<any>('/api/institutions').then((r) => { setInstitutions(r.institutions || []); if (!institutionId && r.institutions?.[0]) setInstitutionId(r.institutions[0].id); }).catch((e) => setError(e.message)); }, [superAdmin]);
  const load = async () => {
    if (superAdmin && !institutionId) return;
    try { const r = await api<any>(`/api/access-accounts${qs({ institutionId: superAdmin ? institutionId : null })}`); setStudents(r.students || []); setParents(r.parents || []); }
    catch (e: any) { setError(e.message || 'Hesaplar yüklenemedi.'); }
  };
  useEffect(() => { void load(); }, [institutionId]);

  const shownStudents = useMemo(() => students.filter((s) => !q || fold(`${s.first_name} ${s.last_name} ${s.student_number || ''} ${s.student_username || ''}`).includes(fold(q))), [students, q]);
  const shownParents = useMemo(() => parents.filter((p) => !q || fold(`${p.display_name} ${p.phone || ''} ${p.username || ''} ${p.children || ''}`).includes(fold(q))), [parents, q]);
  const withoutAccount = students.filter((s) => !s.student_user_id).length;

  const reset = async (userId: string, name: string, phone?: string | null) => {
    if (!window.confirm(`${name} için yeni geçici şifre oluşturulacak; eski şifre çalışmayacak. Devam edilsin mi?`)) return;
    setBusy(true); setError(''); setNotice('');
    try {
      const r = await api<any>(`/api/access-users/${userId}/reset-password`, { method: 'POST', body: '{}' });
      printAccessCard({ institution: r.institution, name: r.name, role: r.role, username: phone ? pretty(phone) : r.username, password: r.password });
      setNotice(`${r.name} için yeni geçici şifre oluşturuldu. Kart yazdırılmadıysa şifreyi bir daha sıfırlayın.`);
    } catch (e: any) { setError(e.message || 'Şifre sıfırlanamadı.'); }
    finally { setBusy(false); }
  };
  const toggle = async (userId: string, active: boolean) => {
    setBusy(true); setError(''); setNotice('');
    try { await api(`/api/access-users/${userId}/status`, { method: 'PATCH', body: JSON.stringify({ active }) }); setNotice(active ? 'Hesap yeniden açıldı.' : 'Hesap kapatıldı; açık oturumlar sonlandı.'); await load(); }
    catch (e: any) { setError(e.message || 'Durum değiştirilemedi.'); }
    finally { setBusy(false); }
  };

  return <>
    <div className="page-head"><div><span className="eyebrow">Giriş hesapları</span><h1>Öğrenci & Veli Erişimi</h1>
      <p>Kimin giriş hesabı var, unutulan şifre ve hesabı kapatma burada. Yeni öğrenci ve veli kaydı <Link to="/students">Sınıflar ve Öğrenciler</Link> ekranındaki tek listeyle yapılır.</p></div></div>
    {superAdmin && <div className="card"><label>Kurum<select value={institutionId} onChange={(e) => setInstitutionId(e.target.value)}><option value="">Kurum seçin</option>{institutions.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}</select></label></div>}
    {error && <div className="alert error" role="alert">{error}</div>}
    {notice && <div className="alert success" role="status">{notice}</div>}
    {withoutAccount > 0 && <div className="alert" role="status">{withoutAccount} öğrencinin giriş hesabı yok. Hesapları <Link to="/students">Sınıflar ve Öğrenciler</Link> ekranından açıp kartları yazdırın.</div>}
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', margin: '12px 0' }}>
      <div className="tabs" style={{ margin: 0 }}>
        <button className={tab === 'STUDENTS' ? 'active' : ''} onClick={() => setTab('STUDENTS')}>Öğrenciler ({students.length})</button>
        <button className={tab === 'PARENTS' ? 'active' : ''} onClick={() => setTab('PARENTS')}>Veliler ({parents.length})</button>
      </div>
      <label style={{ display: 'flex', alignItems: 'center', gap: 6, flex: '1 1 220px' }}><Search size={16} /><input placeholder="Ad, numara ya da telefon ara" value={q} onChange={(e) => setQ(e.target.value)} /></label>
    </div>
    {tab === 'STUDENTS' ? <div className="table-card" style={{ overflowX: 'auto' }}><table><thead><tr><th>Öğrenci</th><th>No / Sınıf</th><th>Giriş</th><th>Veli</th><th>Durum</th><th></th></tr></thead><tbody>
      {shownStudents.map((s) => { const name = `${s.first_name} ${s.last_name}`; return <tr key={s.id}>
        <td><strong>{name}</strong></td><td>{s.student_number || '—'} · {s.grade_level ?? '—'}{s.section ? `/${s.section}` : ''}</td>
        <td>{s.student_user_id ? <code>{s.student_username || s.student_email}</code> : <span className="muted">Hesap yok</span>}</td>
        <td>{s.parent_count || 0}</td><td>{!s.student_user_id ? '—' : s.student_user_active ? 'Açık' : 'Kapalı'}</td>
        <td style={{ whiteSpace: 'nowrap' }}>{s.student_user_id && <><button className="ghost" disabled={busy} onClick={() => void reset(s.student_user_id!, name)}><KeyRound size={15} /> Şifreyi sıfırla</button> <button className="ghost" disabled={busy} onClick={() => void toggle(s.student_user_id!, !s.student_user_active)}><Power size={15} /> {s.student_user_active ? 'Kapat' : 'Aç'}</button></>}</td>
      </tr>; })}
    </tbody></table>{!shownStudents.length && <div className="empty">{q ? 'Aramaya uyan öğrenci yok.' : 'Aktif öğrenci bulunamadı.'}</div>}</div>
    : <div className="table-card" style={{ overflowX: 'auto' }}><table><thead><tr><th>Veli</th><th>Giriş</th><th>Çocukları</th><th>Durum</th><th></th></tr></thead><tbody>
      {shownParents.map((p) => <tr key={p.id}>
        <td><strong>{p.display_name}</strong></td>
        <td>{p.phone ? <code>{pretty(p.phone)}</code> : <code>{p.username || p.email || '—'}</code>}</td>
        <td>{p.children || <span className="muted">Bağlı öğrenci yok</span>}</td><td>{p.active ? 'Açık' : 'Kapalı'}</td>
        <td style={{ whiteSpace: 'nowrap' }}><button className="ghost" disabled={busy} onClick={() => void reset(p.id, p.display_name, p.phone)}><KeyRound size={15} /> Şifreyi sıfırla</button> <button className="ghost" disabled={busy} onClick={() => void toggle(p.id, !p.active)}><Power size={15} /> {p.active ? 'Kapat' : 'Aç'}</button></td>
      </tr>)}
    </tbody></table>{!shownParents.length && <div className="empty">{q ? 'Aramaya uyan veli yok.' : 'Veli hesabı bulunamadı. Velileri Sınıflar ve Öğrenciler ekranındaki listeyle ekleyin.'}</div>}</div>}
  </>;
}
