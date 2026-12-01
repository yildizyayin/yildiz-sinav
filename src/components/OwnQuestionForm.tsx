import { useEffect, useState } from 'react';
import { PenLine, Plus } from 'lucide-react';
import { api } from '../api';

/**
 * Kendim yazayım (owner, 1 Dec 2026, karma sınav 2): the teacher writes a multiple-choice or true/false question into
 * the test. It stays the teacher's own (never in the common pool) and comes back under "Benim sorularım".
 */
const L = ['A', 'B', 'C', 'D', 'E'];
export function OwnQuestionForm({ testId, optionCount, onAdded }: { testId: string; optionCount: number; onAdded: (m: string) => void }) {
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<'MULTIPLE_CHOICE' | 'TRUE_FALSE'>('MULTIPLE_CHOICE');
  const [stem, setStem] = useState(''); const [opts, setOpts] = useState<string[]>(() => Array(optionCount).fill(''));
  const [answer, setAnswer] = useState(''); const [subjects, setSubjects] = useState<any[]>([]); const [subjectId, setSubjectId] = useState('');
  const [rights, setRights] = useState(false); const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  useEffect(() => { if (!open || subjects.length) return; api<any>('/api/quick-tests/my-subjects').then((r) => { setSubjects(r.subjects || []); if ((r.subjects || []).length === 1) setSubjectId(r.subjects[0].id); }).catch(() => {}); }, [open]);
  const choices = type === 'TRUE_FALSE' ? ['Doğru', 'Yanlış'] : opts;
  const ready = stem.trim().length >= 5 && answer && rights && (type === 'TRUE_FALSE' || opts.every((o) => o.trim()));
  const save = async () => {
    setBusy(true); setError('');
    try { await api(`/api/quick-tests/${encodeURIComponent(testId)}/own-questions`, { method: 'POST', body: JSON.stringify({ type, stem, options: type === 'TRUE_FALSE' ? undefined : opts, correctAnswer: answer, subjectId: subjectId || undefined, rightsDeclared: true }) });
      onAdded('Sorunuz testin sonuna eklendi; “Benim sorularım”dan başka testlerde de kullanabilirsiniz.'); setStem(''); setOpts(Array(optionCount).fill('')); setAnswer(''); }
    catch (e: any) { setError(e?.message || 'Soru eklenemedi.'); } finally { setBusy(false); }
  };
  if (!open) return <button type="button" className="secondary pp-open" onClick={() => setOpen(true)}><PenLine size={17} /> Kendim yazayım</button>;
  return <section className="pp own-q" aria-label="Kendi sorunu yaz">
    <header><PenLine size={18} /><div><h3>Kendim yazayım</h3><p>Yazdığınız soru yalnız sizin; ortak havuza girmez, editoryal onaydan geçmez.</p></div><button type="button" className="link-button" onClick={() => setOpen(false)}>Kapat</button></header>
    <div className="own-type" role="radiogroup" aria-label="Soru türü">{([['MULTIPLE_CHOICE', 'Çoktan seçmeli'], ['TRUE_FALSE', 'Doğru / Yanlış']] as const).map(([k, l]) => <button key={k} type="button" role="radio" aria-checked={type === k} className={type === k ? 'on' : ''} onClick={() => { setType(k); setAnswer(''); }}>{l}</button>)}</div>
    {subjects.length > 1 && <label>Ders<select value={subjectId} onChange={(e) => setSubjectId(e.target.value)}><option value="">Seçin</option>{subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>}
    <label>Soru<textarea rows={4} value={stem} onChange={(e) => setStem(e.target.value)} placeholder={type === 'TRUE_FALSE' ? 'Örn. Su 100 °C’de kaynar.' : 'Soru kökünü yazın'} /></label>
    <fieldset className="own-opts"><legend>{type === 'TRUE_FALSE' ? 'Doğru cevap' : 'Şıklar ve doğru cevap'}</legend>
      {choices.map((o, i) => <div key={i} className={answer === L[i] ? 'on' : ''}>
        <button type="button" aria-pressed={answer === L[i]} title="Doğru cevap" onClick={() => setAnswer(L[i])}>{L[i]}</button>
        {type === 'TRUE_FALSE' ? <span>{o}</span> : <input value={o} onChange={(e) => setOpts((x) => x.map((v, j) => (j === i ? e.target.value : v)))} placeholder={`${L[i]} şıkkı`} />}
      </div>)}
    </fieldset>
    <label className="own-rights"><input type="checkbox" checked={rights} onChange={(e) => setRights(e.target.checked)} /> Bu soruyu ben yazdım ya da kullanma hakkım var.</label>
    {error && <div className="alert error" role="alert">{error}</div>}
    <div className="pp-foot"><span>{answer ? `Doğru cevap: ${type === 'TRUE_FALSE' ? choices[L.indexOf(answer)] : answer}` : 'Doğru cevaba dokunun'}</span><button type="button" className="primary" disabled={busy || !ready} onClick={() => void save()}><Plus size={16} /> Teste ekle</button></div>
  </section>;
}
