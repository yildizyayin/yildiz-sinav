import { useEffect, useState } from 'react';
import { api, post, qs } from '../api';
import { useAuth, type Role } from '../auth';
import { StaffAccounts, phoneDigits, prettyPhone, staffCards } from '../components/StaffAccounts';
import { printAccessCards } from '../lib/printAccessCard';
import { PeekLink } from '../components/PeekCard';

const roleLabels: Record<string, string> = {
  INSTITUTION_MANAGER: 'Kurum Yöneticisi',
  TEACHER: 'Branş Öğretmeni',
  GUIDANCE_TEACHER: 'Rehber Öğretmeni',
};

const TEACHER_ROLES = ['TEACHER', 'GUIDANCE_TEACHER'];

export function UsersPage() {
  const { user } = useAuth();
  const [institutions, setInstitutions] = useState<any[]>([]);
  const [institutionId, setInstitutionId] = useState(user?.institution_id || '');
  const [rows, setRows] = useState<any[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [deliveries, setDeliveries] = useState<any[]>([]);

  useEffect(() => {
    if (user?.role !== 'SUPER_ADMIN') return;
    void api<any>('/api/institutions').then((r) => {
      const list = r.institutions || [];
      setInstitutions(list);
      if (!institutionId && list[0]?.id) setInstitutionId(list[0].id);
    }).catch((e) => setError(e.message));
  }, [user?.role]);

  const reload = async () => {
    if (!institutionId) return;
    setLoading(true); setError('');
    try {
      const [r, n] = await Promise.all([api<any>(`/api/users${qs({ institutionId })}`), api<any>(`/api/account-notifications${qs({ institutionId })}`)]);
      setRows(r.users || []);
      setRoles(r.manageableRoles || []);
      setDeliveries(n.deliveries || []);
    } catch (e: any) { setError(e.message || 'Kullanıcılar yüklenemedi.'); }
    finally { setLoading(false); }
  };

  useEffect(() => { void reload(); }, [institutionId]);

  const retry = async (batchId: string) => {
    setError('');
    try { await post(`/api/account-notifications/${batchId}/retry`, {}); setSuccess('Başarısız bildirimler yeniden denendi.'); await reload(); }
    catch (e: any) { setError(e.message || 'Bildirimler yeniden gönderilemedi.'); }
  };

  // Owner (10 Dec 2026): a teacher who forgot the password gets a new temporary one and a fresh card.
  const resetPassword = async (r: any) => {
    setError(''); setSuccess('');
    try {
      const x = await api<any>(`/api/staff-accounts/${r.id}/reset-password`, { method: 'POST', body: '{}' });
      const c = x.card;
      printAccessCards(staffCards(c.institution, [{ id: r.id, displayName: c.displayName, role: c.role, phone: c.phone || '', email: c.email, username: c.username, password: c.password }]));
      setSuccess(`${c.displayName} için yeni geçici şifre: ${c.password} — öğretmene iletin ya da kartı yazdırın. İlk girişte kendi şifresini belirler.`);
    } catch (e: any) { setError(e.message || 'Şifre sıfırlanamadı.'); }
  };

  // owner (15 Dec 2026): "yanlış kayıt etmiş olabilirler pasif sil aktif düzenle gibi olsun"
  const [editing, setEditing] = useState<any>(null);
  const saveEdit = async () => {
    if (!editing) return; setError(''); setSuccess('');
    try { await api(`/api/staff-accounts/${editing.id}`, { method: 'PATCH', body: JSON.stringify({ displayName: editing.display_name, phone: editing.phone || '', email: editing.email || '', role: editing.role === 'GUIDANCE_TEACHER' ? 'Rehber öğretmen' : editing.role === 'INSTITUTION_MANAGER' ? 'Kurum yöneticisi' : 'Öğretmen' }) }); setSuccess(`${editing.display_name} güncellendi.`); setEditing(null); await reload(); }
    catch (e: any) { setError(e.message || 'Kaydedilemedi.'); }
  };
  const removeUser = async (r: any) => {
    if (!window.confirm(`${r.display_name} silinsin mi? Hesap listeden ve girişten kalkar; yoklama, not ve ödev gibi geçmiş kayıtları korunur. Bu telefonla doğru kişiyi yeniden ekleyebilirsiniz.`)) return;
    setError(''); setSuccess('');
    try { await api(`/api/staff-accounts/${r.id}`, { method: 'DELETE' }); setSuccess(`${r.display_name} silindi; geçmiş kayıtları korundu.`); await reload(); }
    catch (e: any) { setError(e.message || 'Silinemedi.'); }
  };
  const changeStatus = async (id: string, active: boolean) => {
    setError(''); setSuccess('');
    try {
      await api(`/api/users/${id}/status`, { method: 'PATCH', body: JSON.stringify({ active }) });
      setSuccess(active ? 'Kullanıcı yeniden aktif edildi.' : 'Kullanıcı pasife alındı.');
      await reload();
    } catch (e: any) { setError(e.message || 'Durum değiştirilemedi.'); }
  };

  return <>
    <div className="page-head"><div><span className="eyebrow">Yetki ve erişim</span><h1>Kadro</h1><p>Öğretmenleri ad soyad ve cep telefonuyla ekleyin; öğretmen telefonuyla giriş yapar.</p></div></div>
    {user?.role === 'SUPER_ADMIN' && <div className="card"><label>Kurum<select value={institutionId} onChange={(e) => setInstitutionId(e.target.value)}><option value="">Kurum seçin</option>{institutions.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}</select></label></div>}
    {error && <div className="alert error">{error}</div>}{success && <div className="alert success">{success}</div>}
    {institutionId && <StaffAccounts institutionId={institutionId} roles={roles} onDone={() => void reload()} />}
    {/* owner (15 Dec 2026): "kadroda öğretmen listesi ayrı bir şekilde olmalı" — teachers in their own list, managers apart. */}
    {[{ key: 'teachers', eyebrow: 'Kadro', title: `Öğretmenler (${rows.filter((r) => TEACHER_ROLES.includes(r.role)).length})`, list: rows.filter((r) => TEACHER_ROLES.includes(r.role)), empty: 'Henüz öğretmen yok. Yukarıdan ekleyin ya da Excel listesi yükleyin.' },
      { key: 'others', eyebrow: 'Yönetim', title: 'Kurum yöneticileri', list: rows.filter((r) => !TEACHER_ROLES.includes(r.role)), empty: 'Yönetici hesabı yok.' }].map((g) =>
      <div className="table-card" key={g.key} aria-label={g.title}>
        <div className="section-head"><div><span className="eyebrow">{g.eyebrow}</span><h2>{g.title}</h2></div></div>
        <table><thead><tr><th>Ad soyad</th><th>Görev</th><th>Giriş (telefon)</th><th>Durum</th><th></th></tr></thead><tbody>
          {g.list.map((r) => <tr key={r.id}><td><strong>{TEACHER_ROLES.includes(r.role) ? <PeekLink kind="teacher" id={r.id}>{r.display_name}</PeekLink> : r.display_name}</strong></td><td>{roleLabels[r.role] || r.role}</td><td>{r.phone ? prettyPhone(String(r.phone)) : r.email || r.username || '—'}</td><td>{r.active ? 'Aktif' : 'Pasif'}</td><td>{r.id !== user?.id && <><button className="ghost" onClick={() => setEditing({ ...r, phone: String(r.phone || '').replace(/\D/g, '') })}>Düzenle</button> <button className="ghost" onClick={() => void resetPassword(r)}>Şifreyi sıfırla</button> <button className="ghost" onClick={() => void changeStatus(r.id, !r.active)}>{r.active ? 'Pasife Al' : 'Aktif Et'}</button> <button className="ghost danger" onClick={() => void removeUser(r)}>Sil</button></>}</td></tr>)}
        </tbody></table>{!g.list.length && <div className="empty">{loading ? 'Yükleniyor…' : g.empty}</div>}
      </div>)}
    {editing && <div className="exam-review-overlay"><section className="exam-review-dialog" role="dialog" aria-modal="true" aria-label="Hesabı düzenle">
      <div className="section-head"><h2>Hesabı düzenle</h2><button className="icon-button" onClick={() => setEditing(null)} aria-label="Kapat">✕</button></div>
      <div className="form-grid">
        <label>Ad soyad<input value={editing.display_name || ''} onChange={(e) => setEditing({ ...editing, display_name: e.target.value })} /></label>
        <label>Cep telefonu<input type="tel" inputMode="numeric" maxLength={11} placeholder="05xxxxxxxxx" value={editing.phone || ''} onChange={(e) => setEditing({ ...editing, phone: phoneDigits(e.target.value) })} /></label>
        <label>E-posta (isteğe bağlı)<input type="email" value={editing.email || ''} onChange={(e) => setEditing({ ...editing, email: e.target.value })} /></label>
        {TEACHER_ROLES.includes(editing.role) && <label>Görev<select value={editing.role} onChange={(e) => setEditing({ ...editing, role: e.target.value })}><option value="TEACHER">Öğretmen</option><option value="GUIDANCE_TEACHER">Rehber öğretmen</option></select></label>}
      </div>
      <div className="form-actions"><button className="ghost" onClick={() => setEditing(null)}>Vazgeç</button><button className="primary" disabled={!String(editing.display_name || '').trim() || String(editing.phone || '').length < 10} onClick={() => void saveEdit()}>Kaydet</button></div>
    </section></div>}
    <NotificationDeliveryTable deliveries={deliveries} onRetry={retry} />
  </>;
}

function NotificationDeliveryTable({ deliveries, onRetry }: { deliveries: any[]; onRetry: (batchId: string) => void }) {
  return <div className="table-card notification-delivery-card"><div className="section-head"><div><span className="eyebrow">Giriş bildirimi geçmişi</span><h2>SMS ve e-posta gönderimleri</h2></div></div><table><thead><tr><th>Kullanıcı</th><th>Kanal</th><th>Adres</th><th>Durum</th><th>Tarih</th><th></th></tr></thead><tbody>{deliveries.map((row) => <tr key={row.id}><td><strong>{row.display_name}</strong><small>{row.role}</small></td><td>{row.channel}</td><td>{row.destination || '—'}</td><td><span className={`status ${row.status === 'SENT' ? 'ok' : row.status === 'FAILED' ? 'off' : 'neutral'}`}>{row.status === 'SENT' ? 'Gönderildi' : row.status === 'FAILED' ? `Başarısız · ${row.failure_code || ''}` : row.status === 'SKIPPED' ? 'Atlandı' : 'Bekliyor'}</span></td><td>{row.created_at ? new Date(row.created_at).toLocaleString('tr-TR') : '—'}</td><td>{row.status === 'FAILED' && <button className="ghost" onClick={() => onRetry(row.batch_id)}>Yeniden gönder</button>}</td></tr>)}</tbody></table>{!deliveries.length && <div className="empty">Henüz giriş bildirimi gönderilmedi.</div>}</div>;
}

