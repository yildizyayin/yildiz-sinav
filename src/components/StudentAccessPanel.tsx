import { useEffect, useState } from 'react';
import { KeyRound } from 'lucide-react';
import { api, qs } from '../api';
import { StudentAccessCards } from './StudentAccessCards';

/**
 * Giriş hesapları (owner, 30 Nov 2026: "bu öğrencilere şifre vesaire nasıl atayacağız?"). On the Students page itself:
 * how many students have no sign-in account yet, and opening them class by class with printable cards (the existing
 * A0xx flow: username = school code + number, temporary password, changed at the first sign-in). Opens by itself right
 * after a bulk import. A forgotten password is reset from the student's summary card.
 */
export function StudentAccessPanel({ institutionId, superAdmin, refresh, openNow }: { institutionId: string | null; superAdmin: boolean; refresh: number; openNow: boolean }) {
  const [students, setStudents] = useState<any[] | null>(null);
  const [open, setOpen] = useState(false);
  const load = () => api<any>(`/api/access-accounts${qs({ institutionId: superAdmin ? institutionId : null })}`).then((r) => setStudents(Array.isArray(r?.students) ? r.students : [])).catch(() => setStudents([]));
  useEffect(() => { void load(); }, [institutionId, refresh]);
  useEffect(() => { if (openNow) setOpen(true); }, [openNow, refresh]);
  if (!students || !students.length) return null;
  const waiting = students.filter((s) => !s.student_user_id).length;
  return <details className="card access-panel" open={open} onToggle={(e) => setOpen((e.target as HTMLDetailsElement).open)} style={{ marginBottom: 16, padding: '4px 18px' }}>
    <summary style={{ cursor: 'pointer', padding: '14px 0', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
      <KeyRound size={18} /> Öğrenci ve veli giriş hesapları
      <span className="muted" style={{ fontWeight: 500 }}>{waiting ? `· ${waiting} öğrencinin hesabı yok` : '· bütün öğrencilerin hesabı açık'}</span>
    </summary>
    <p className="muted" style={{ marginTop: 0 }}>Kullanıcı adı kurum kodu ile öğrenci numarasından oluşur; geçici şifre ilk girişte değiştirilir. Şifresini unutan öğrenci ya da veli için öğrencinin adına basın → <strong>Şifreyi sıfırla</strong>.</p>
    <StudentAccessCards institutionId={institutionId || ''} students={students} sendInstitution={superAdmin} onDone={() => void load()} />
    <p className="muted" style={{ marginBottom: 14 }}>Velileri eklemek için yukarıdaki toplu kayıtta aynı listeyi veli sütunlarıyla yükleyin; kayıtlı öğrenciler atlanır, yalnız yeni veliler eklenir.</p>
  </details>;
}
