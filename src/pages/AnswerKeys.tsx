import { useEffect, useState } from 'react';
import { KeyRound } from 'lucide-react';
import { api } from '../api';
import { useAuth } from '../auth';

/**
 * Cevap Anahtarları (owner, 15 Dec 2026): "cevap anahtarı kısmında merkezin onayladığı cevap anahtarlarını görebilsin.
 * kurum yöneticisi rehber isterse öğretmende öğrencide görebilsin" — karar: sınav sınav kutucukla, başta kapalı.
 * The manager sees every published centre key and ticks who else may open it; the others see only what was opened to them.
 */
type Share = { guidance: boolean; teacher: boolean; student: boolean };
const GROUPS: [keyof Share, string][] = [['guidance', 'Rehber'], ['teacher', 'Öğretmen'], ['student', 'Öğrenci']];

export function AnswerKeys() {
  const { user } = useAuth();
  const [data, setData] = useState<{ canShare: boolean; exams: any[] } | null>(null);
  const [open, setOpen] = useState<any>(null);
  const [error, setError] = useState(''); const [notice, setNotice] = useState('');
  const load = () => api<any>('/api/answer-keys').then((r) => setData(r)).catch((e) => setError(e.message));
  useEffect(() => { void load(); }, []);
  const show = async (id: string) => {
    if (open?.exam?.id === id) { setOpen(null); return; }
    setError(''); try { setOpen(await api<any>(`/api/answer-keys/${encodeURIComponent(id)}`)); } catch (e: any) { setError(e.message); }
  };
  const toggle = async (exam: any, k: keyof Share) => {
    const share = { ...exam.share, [k]: !exam.share[k] }; setError(''); setNotice('');
    try {
      await api(`/api/answer-keys/${encodeURIComponent(exam.id)}/share`, { method: 'PUT', body: JSON.stringify(share) });
      setData((d) => d && { ...d, exams: d.exams.map((x) => (x.id === exam.id ? { ...x, share } : x)) });
      setNotice(`${exam.title}: ${GROUPS.filter(([g]) => share[g]).map(([, l]) => l).join(', ') || 'kimse'} görebilir.`);
    } catch (e: any) { setError(e.message); }
  };
  const manager = !!data?.canShare;
  return <>
    <div className="page-head"><div><span className="eyebrow">Sınavlar</span><h1>Cevap Anahtarları</h1>
      <p>{manager ? 'Merkezin yayımladığı sınavların cevap anahtarları. Her sınavda kimlerin görebileceğini kutucuklarla seçin; başta hepsi kapalıdır.' : 'Kurumunuzun sizinle paylaştığı cevap anahtarları.'}</p></div><KeyRound aria-hidden="true" /></div>
    {error && <div className="alert error" role="alert">{error}</div>}{notice && <div className="alert success">{notice}</div>}
    <div className="table-card"><table><thead><tr><th>Sınav</th><th>Tür / sınıf</th>{manager && <th>Kim görsün?</th>}<th></th></tr></thead><tbody>
      {(data?.exams || []).map((e) => <tr key={e.id}>
        <td><strong>{e.title}</strong><br /><small>{e.academicYear}{e.examDate ? ` · ${String(e.examDate).slice(0, 10).split('-').reverse().join('.')}` : ''}{manager && e.participants ? ` · ${e.participants} öğrencimiz girdi` : ''}</small></td>
        <td>{e.examType}{e.gradeLevel ? ` · ${e.gradeLevel}. sınıf` : ''}</td>
        {manager && <td><span style={{ display: 'inline-flex', gap: 12, flexWrap: 'wrap' }}>{GROUPS.map(([k, l]) => <label key={k} className="check" style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}><input type="checkbox" checked={!!e.share[k]} onChange={() => void toggle(e, k)} /> {l}</label>)}</span></td>}
        <td><button type="button" className="secondary" onClick={() => void show(e.id)}>{open?.exam?.id === e.id ? 'Kapat' : 'Anahtarı aç'}</button></td>
      </tr>)}
    </tbody></table>
      {data && !data.exams.length && <div className="empty">{manager ? 'Henüz yayımlanmış merkez sınavı yok.' : user?.role === 'STUDENT' ? 'Okulun henüz seninle paylaştığı cevap anahtarı yok.' : 'Kurumunuz henüz sizinle cevap anahtarı paylaşmadı.'}</div>}
    </div>
    {open && <section className="panel" aria-label={`${open.exam.title} cevap anahtarı`}>
      <div className="panel-head"><div><h2>{open.exam.title}</h2><p>Kitapçık ve ders sırasıyla doğru cevaplar.</p></div></div>
      {open.booklets.map((b: any) => <div key={b.booklet} style={{ marginBottom: 14 }}>
        <h3 style={{ margin: '6px 0' }}>{b.booklet} kitapçığı</h3>
        {b.subjects.map((s: any) => <div key={s.subject} style={{ overflowX: 'auto' }}>
          <strong>{s.subject}</strong>
          <table className="answer-key-grid"><tbody>
            <tr>{s.answers.map((_: string, i: number) => <th key={i} style={{ minWidth: 28, textAlign: 'center' }}>{i + 1}</th>)}</tr>
            <tr>{s.answers.map((a: string, i: number) => <td key={i} style={{ textAlign: 'center', fontWeight: 800 }}>{a || '—'}</td>)}</tr>
          </tbody></table>
        </div>)}
      </div>)}
    </section>}
  </>;
}
