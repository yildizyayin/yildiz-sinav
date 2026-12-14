import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Printer } from 'lucide-react';
import { api, qs } from '../api';
import { useAuth } from '../auth';
import './term-report.css';

/**
 * Dönem karnesi (owner, 14 Dec 2026): ortaokul ve lise; on screen and printable (the browser's "PDF olarak kaydet");
 * kazanım gelişimi, deneme özeti, ödev ve çalışmalar, öğretmen ve rehber notu. Students and parents see it after the
 * term ends (or when the school publishes it); the school any time. Everything shown comes from saved records.
 */
const ROLE: Record<string, string> = { GUIDANCE_TEACHER: 'Rehber öğretmen', INSTITUTION_MANAGER: 'Kurum yönetimi', TEACHER: 'Öğretmen' };
const STAFF = ['INSTITUTION_MANAGER', 'TEACHER', 'GUIDANCE_TEACHER', 'SUPER_ADMIN'];
const d = (s?: string | null) => (s ? String(s).slice(0, 10).split('-').reverse().join('.') : '');

export function TermReport() {
  const { user } = useAuth();
  const params = useParams();
  const staff = STAFF.includes(String(user?.role));
  const [people, setPeople] = useState<{ id: string; name: string; extra?: string }[]>([]);
  const [studentId, setStudentId] = useState<string>(params.studentId || (user?.role === 'STUDENT' ? String((user as any)?.student_id || '') : ''));
  const [term, setTerm] = useState<number | null>(null);
  const [r, setR] = useState<any>(null);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [saved, setSaved] = useState('');
  const [q, setQ] = useState('');

  useEffect(() => {
    if (user?.role === 'PARENT') api<any>('/api/dashboard').then((x) => { const c = (x.children || []).map((k: any) => ({ id: k.id, name: k.name, extra: k.class_name })); setPeople(c); if (!studentId && c[0]) setStudentId(c[0].id); }).catch(() => {});
    if (staff && user?.role !== 'SUPER_ADMIN') api<any>('/api/students').then((x) => setPeople((x.students || []).map((s: any) => ({ id: s.id, name: `${s.first_name} ${s.last_name}`, extra: `${s.grade_level ?? ''}${s.section ? '/' + s.section : ''}${s.student_number ? ' · ' + s.student_number : ''}` })))).catch(() => {});
  }, []);
  const load = async () => {
    if (!studentId) return; setError(''); setSaved('');
    try { const x = await api<any>(`/api/reporting/students/${encodeURIComponent(studentId)}/term-report${qs({ term })}`); setR(x); setTerm(x.term); setNote((x.notes || []).find((n: any) => n.mine)?.body || ''); }
    catch (e: any) { setR(null); setError(e?.message || 'Karne yüklenemedi.'); }
  };
  useEffect(() => { void load(); }, [studentId, term]);
  const shown = useMemo(() => people.filter((p) => !q || `${p.name} ${p.extra || ''}`.toLocaleLowerCase('tr').includes(q.toLocaleLowerCase('tr'))).slice(0, 60), [people, q]);

  const saveNote = async () => {
    setSaved(''); setError('');
    try { await api(`/api/reporting/students/${encodeURIComponent(studentId)}/term-report/notes`, { method: 'POST', body: JSON.stringify({ academicYear: r.academicYear, term: r.term, body: note }) }); setSaved('Not kaydedildi.'); await load(); }
    catch (e: any) { setError(e?.message || 'Not kaydedilemedi.'); }
  };
  const publish = async () => {
    if (!window.confirm(`${r.academicYear} ${r.term}. dönem karnesi öğrencilere ve velilere şimdi açılacak. Devam edilsin mi?`)) return;
    try { await api('/api/reporting/term-reports/publish', { method: 'POST', body: JSON.stringify({ academicYear: r.academicYear, term: r.term }) }); await load(); }
    catch (e: any) { setError(e?.message || 'Yayınlanamadı.'); }
  };

  return <div className="page karne-page">
    <div className="page-head no-print"><div><span className="eyebrow">Karne</span><h1>Dönem Karnesi</h1>
      <p className="muted" style={{ margin: 0 }}>Kazanım gelişimi, deneme sınavları, ödev ve çalışmalar ile öğretmen notları. Yazdır düğmesiyle PDF olarak da kaydedilir.</p></div></div>
    <div className="karne-tools no-print">
      {(staff || people.length > 1) && <>
        {staff && <input placeholder="Öğrenci ara (ad, sınıf, numara)" value={q} onChange={(e) => setQ(e.target.value)} />}
        <select value={studentId} onChange={(e) => setStudentId(e.target.value)}><option value="">Öğrenci seçin</option>{shown.map((p) => <option key={p.id} value={p.id}>{p.name}{p.extra ? ` (${p.extra})` : ''}</option>)}</select>
      </>}
      <select value={term ?? ''} onChange={(e) => setTerm(Number(e.target.value))}><option value="1">1. dönem</option><option value="2">2. dönem</option></select>
      {r?.ready && <button className="primary" onClick={() => window.print()}><Printer size={16} /> Yazdır / PDF</button>}
      {r?.canPublish && <button className="secondary" onClick={() => void publish()}>Bu dönemi öğrencilere aç</button>}
    </div>
    {error && <div className="alert error no-print" role="alert">{error}</div>}
    {!studentId && staff && <div className="card no-print">Karnesini görmek istediğiniz öğrenciyi seçin.</div>}
    {r && !r.ready && <div className="card">{r.message}</div>}
    {r?.ready && <article className="karne-sheet">
      <header className="karne-head">
        <div><div className="karne-inst">{r.student.institution}</div><h2>{r.student.name}</h2>
          <div className="muted">{r.student.className ? `${r.student.className} · ` : ''}{r.student.number ? `No ${r.student.number} · ` : ''}{r.academicYear} {r.term}. dönem ({d(r.window.from)} – {d(r.window.to)})</div></div>
        <div className="karne-badges"><span><b>{r.outcomes.learned}</b> öğrenilen kazanım</span><span><b>{r.outcomes.developing}</b> gelişen kazanım</span><span><b>{r.exams.count}</b> deneme</span></div>
      </header>
      {r.restrictedToSubjects && <p className="muted no-print">Yalnız girdiğiniz derslerin bilgileri gösteriliyor.</p>}

      <section><h3>Kazanım gelişimi</h3>
        {!r.outcomes.subjects.length ? <p className="muted">Bu dönem henüz kazanım verisi yok.</p> : <div className="karne-subjects">{r.outcomes.subjects.map((s: any) => <div key={s.subject} className="karne-subject">
          <div className="karne-subject-head"><strong>{s.subject}</strong><span>{s.learned} öğrenildi · {s.developing} gelişiyor</span></div>
          <div className="karne-bar" aria-hidden><i style={{ width: `${(s.learned / Math.max(1, s.learned + s.developing)) * 100}%` }} /></div>
          {s.strong.length > 0 && <p><b>Güçlü:</b> {s.strong.map((o: any) => o.title).join('; ')}</p>}
          {s.gaps.length > 0 && <p><b>Üzerinde çalışılacak:</b> {s.gaps.map((o: any) => o.title).join('; ')}{s.moreGaps ? ` ve ${s.moreGaps} kazanım daha` : ''}</p>}
        </div>)}</div>}
        <p className="karne-rule">Bir kazanım, son 30 günde en az 8 farklı soruda %80 ve üzeri doğruyla “öğrenildi” sayılır.</p>
      </section>

      <section><h3>Deneme sınavları</h3>
        {!r.exams.count ? <p className="muted">Bu dönem yayınlanmış deneme sonucu yok.</p> : <>
          {r.exams.firstNet != null && <p>İlk denemede <b>{r.exams.firstNet}</b> net, son denemede <b>{r.exams.lastNet}</b> net; dönem ortalaması <b>{r.exams.averageNet}</b> net.</p>}
          <div className="karne-table"><table><thead><tr><th>Tarih</th><th>Deneme</th>{!r.restrictedToSubjects && <><th>D</th><th>Y</th><th>B</th><th>Net</th><th>Puan</th></>}</tr></thead>
            <tbody>{r.exams.list.map((e: any) => <tr key={e.id}><td>{d(e.exam_date)}</td><td>{e.title}</td>{!r.restrictedToSubjects && <><td>{e.correct_count ?? '—'}</td><td>{e.wrong_count ?? '—'}</td><td>{e.blank_count ?? '—'}</td><td>{e.net ?? '—'}</td><td>{e.score ?? '—'}</td></>}</tr>)}</tbody></table></div>
        </>}
      </section>

      <section><h3>Ödev ve çalışmalar</h3>
        <div className="karne-work">
          <div><b>{r.work.homeworkDone}/{r.work.homeworkGiven}</b><span>ödev tamamlandı</span></div>
          <div><b>{r.work.stories}</b><span>videolu hikâye</span></div>
          <div><b>{r.work.books}</b><span>canlı kitap</span></div>
          <div><b>{r.work.labs}</b><span>Keşif Lab</span></div>
        </div>
      </section>

      <section><h3>Öğretmen ve rehber notları</h3>
        {!r.notes.length ? <p className="muted">Bu dönem için not yazılmadı.</p> : r.notes.map((n: any) => <blockquote key={n.id} className="karne-note">
          <p>{n.body}</p><footer>{n.author} · {n.subject || ROLE[n.role] || ''}</footer></blockquote>)}
        {r.canNote && <div className="karne-note-edit no-print">
          <label>Sizin notunuz{user?.role === 'TEACHER' ? ' (dersiniz için)' : ''}<textarea maxLength={600} rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Kısa, öğrenciyi yüreklendiren bir değerlendirme (en çok 600 karakter)" /></label>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}><button className="secondary" onClick={() => void saveNote()}>Notu kaydet</button>{saved && <span role="status">{saved}</span>}</div>
        </div>}
      </section>
      <footer className="karne-foot">ANUNEX · {r.student.institution} · {d(new Date().toISOString())}</footer>
    </article>}
  </div>;
}
