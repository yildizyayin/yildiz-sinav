import { useEffect, useState } from 'react';
import { api } from '../../api';
import { ReferralItem } from './TeacherReferral';
import './teacher-referral.css';

/** Öğretmen bildirimleri, yönetici görünümü (owner, 1 Dec 2026: "yalnız rehber ve yönetici görsün"). Read only. */
export function TeacherReferralsAdmin() {
  const [rows, setRows] = useState<any[] | null>(null); const [error, setError] = useState(''); const [filter, setFilter] = useState<'OPEN' | 'ALL'>('OPEN');
  useEffect(() => { void api<any>('/api/guidance-center/referrals').then((r) => setRows(r.referrals || [])).catch((e) => setError(e.message)); }, []);
  const shown = (rows || []).filter((r) => filter === 'ALL' || r.stage !== 'CLOSED');
  return <div className="page tr-page">
    <div className="page-head"><div><span className="eyebrow">Rehberlik</span><h1>Öğretmen Bildirimleri</h1><p className="muted">Öğretmenlerin rehber öğretmene bildirdiği öğrenciler ve durumları. Rehber öğretmenin görüşme notları burada görünmez.</p></div></div>
    {error && <div className="alert error">{error}</div>}
    <div className="tr-seg" role="radiogroup" aria-label="Filtre">{([['OPEN', 'Açık olanlar'], ['ALL', 'Hepsi']] as const).map(([k, l]) => <button key={k} type="button" role="radio" aria-checked={filter === k} className={filter === k ? 'on' : ''} onClick={() => setFilter(k)}>{l}</button>)}</div>
    <section className="tr-card">{rows && !shown.length && <p className="muted">Gösterilecek bildirim yok.</p>}<ul className="tr-list">{shown.map((r) => <ReferralItem key={r.id} r={r} showTeacher />)}</ul></section>
  </div>;
}
