import { useEffect, useState } from 'react';
import { PenLine, Plus, Trash2 } from 'lucide-react';
import { api } from '../api';

/**
 * Kendim yazayım (owner, 1 Dec 2026, karma sınav 2 and 2b): the teacher writes a question into the test — multiple
 * choice, true/false, open-ended, fill-in-the-blank or matching. It stays the teacher's own (never in the common pool)
 * and comes back under "Benim sorularım".
 */
const L = ['A', 'B', 'C', 'D', 'E'];
type Kind = 'MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'OPEN' | 'FILL' | 'MATCH';
const KINDS: [Kind, string][] = [['MULTIPLE_CHOICE', 'Çoktan seçmeli'], ['TRUE_FALSE', 'Doğru / Yanlış'], ['OPEN', 'Açık uçlu'], ['FILL', 'Boşluk doldurma'], ['MATCH', 'Eşleştirme']];
export const blanksOf = (stem: string) => (stem.match(/_{3,}/g) || []).length;

export function OwnQuestionForm({ testId, optionCount, onAdded }: { testId: string; optionCount: number; onAdded: (m: string) => void }) {
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<Kind>('MULTIPLE_CHOICE');
  const [stem, setStem] = useState(''); const [opts, setOpts] = useState<string[]>(() => Array(optionCount).fill(''));
  const [answer, setAnswer] = useState(''); const [subjects, setSubjects] = useState<any[]>([]); const [subjectId, setSubjectId] = useState('');
  const [points, setPoints] = useState(''); const [lines, setLines] = useState(4); const [rubric, setRubric] = useState('');
  const [blanks, setBlanks] = useState<string[]>([]); const [pairs, setPairs] = useState<{ left: string; right: string }[]>([{ left: '', right: '' }, { left: '', right: '' }, { left: '', right: '' }]);
  const [rights, setRights] = useState(false); const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  useEffect(() => { if (!open || subjects.length) return; api<any>('/api/quick-tests/my-subjects').then((r) => { setSubjects(r.subjects || []); if ((r.subjects || []).length === 1) setSubjectId(r.subjects[0].id); }).catch(() => {}); }, [open]);
  const nBlanks = blanksOf(stem);
  useEffect(() => { setBlanks((b) => Array.from({ length: nBlanks }, (_, i) => b[i] || '')); }, [nBlanks]);
  const choices = type === 'TRUE_FALSE' ? ['Doğru', 'Yanlış'] : opts;
  const other = type === 'OPEN' || type === 'FILL' || type === 'MATCH';
  const ready = stem.trim().length >= 5 && rights && (
    type === 'OPEN' ? true
      : type === 'FILL' ? nBlanks > 0 && blanks.every((b) => b.trim())
        : type === 'MATCH' ? pairs.filter((p) => p.left.trim() && p.right.trim()).length >= 2 && pairs.every((p) => (!p.left.trim() && !p.right.trim()) || (p.left.trim() && p.right.trim()))
          : !!answer && (type === 'TRUE_FALSE' || opts.every((o) => o.trim())));
  const reset = () => { setStem(''); setOpts(Array(optionCount).fill('')); setAnswer(''); setRubric(''); setBlanks([]); setPairs([{ left: '', right: '' }, { left: '', right: '' }, { left: '', right: '' }]); };
  const save = async () => {
    setBusy(true); setError('');
    const body: any = { type, stem, subjectId: subjectId || undefined, rightsDeclared: true };
    if (other) { if (points) body.points = Number(points.replace(',', '.')); }
    if (type === 'OPEN') Object.assign(body, { answerLines: lines, rubric });
    else if (type === 'FILL') body.blanks = blanks;
    else if (type === 'MATCH') body.pairs = pairs.filter((p) => p.left.trim() || p.right.trim());
    else Object.assign(body, { options: type === 'TRUE_FALSE' ? undefined : opts, correctAnswer: answer });
    try { await api(`/api/quick-tests/${encodeURIComponent(testId)}/own-questions`, { method: 'POST', body: JSON.stringify(body) });
      onAdded('Sorunuz testin sonuna eklendi; “Benim sorularım”dan başka testlerde de kullanabilirsiniz.'); reset(); }
    catch (e: any) { setError(e?.message || 'Soru eklenemedi.'); } finally { setBusy(false); }
  };
  if (!open) return <button type="button" className="secondary pp-open" onClick={() => setOpen(true)}><PenLine size={17} /> Kendim yazayım</button>;
  return <section className="pp own-q" aria-label="Kendi sorunu yaz">
    <header><PenLine size={18} /><div><h3>Kendim yazayım</h3><p>Yazdığınız soru yalnız sizin; ortak havuza girmez, editoryal onaydan geçmez.</p></div><button type="button" className="link-button" onClick={() => setOpen(false)}>Kapat</button></header>
    <div className="own-type" role="radiogroup" aria-label="Soru türü">{KINDS.map(([k, l]) => <button key={k} type="button" role="radio" aria-checked={type === k} className={type === k ? 'on' : ''} onClick={() => { setType(k); setAnswer(''); setError(''); }}>{l}</button>)}</div>
    {subjects.length > 1 && <label>Ders<select value={subjectId} onChange={(e) => setSubjectId(e.target.value)}><option value="">Seçin</option>{subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>}
    <label>Soru<textarea rows={4} value={stem} onChange={(e) => setStem(e.target.value)} placeholder={type === 'TRUE_FALSE' ? 'Örn. Su 100 °C’de kaynar.' : type === 'FILL' ? 'Boşlukları ___ ile gösterin. Örn. Türkiye’nin başkenti ___ şehridir.' : type === 'MATCH' ? 'Örn. Organları görevleriyle eşleştiriniz.' : type === 'OPEN' ? 'Örn. Fotosentez nedir? Açıklayınız.' : 'Soru kökünü yazın'} /></label>
    {type === 'FILL' && <div className="own-blanks">{nBlanks === 0 ? <small className="own-hint">Soruya en az bir boşluk ekleyin: üç alt çizgi ___</small>
      : blanks.map((b, i) => <label key={i}>{i + 1}. boşluğun cevabı<input value={b} onChange={(e) => setBlanks((x) => x.map((v, j) => (j === i ? e.target.value : v)))} placeholder="Birden çok doğru varsa / ile ayırın" /></label>)}
      <button type="button" className="link-button" onClick={() => setStem((s) => `${s}${s && !s.endsWith(' ') ? ' ' : ''}___ `)}>+ Boşluk ekle</button></div>}
    {type === 'MATCH' && <fieldset className="own-pairs"><legend>Eşleşen çiftler (öğrenciye sağ taraf karışık gösterilir)</legend>
      {pairs.map((p, i) => <div key={i}><span>{i + 1}</span><input aria-label={`${i + 1}. sol`} value={p.left} onChange={(e) => setPairs((x) => x.map((v, j) => (j === i ? { ...v, left: e.target.value } : v)))} placeholder="Sol" /><span aria-hidden="true">↔</span><input aria-label={`${i + 1}. sağ`} value={p.right} onChange={(e) => setPairs((x) => x.map((v, j) => (j === i ? { ...v, right: e.target.value } : v)))} placeholder="Sağ" />
        {pairs.length > 2 && <button type="button" aria-label="Satırı sil" onClick={() => setPairs((x) => x.filter((_, j) => j !== i))}><Trash2 size={14} /></button>}</div>)}
      {pairs.length < 8 && <button type="button" className="link-button" onClick={() => setPairs((x) => [...x, { left: '', right: '' }])}>+ Satır ekle</button>}</fieldset>}
    {type === 'OPEN' && <><label>Puanlama notu (yalnız siz görürsünüz)<textarea rows={2} value={rubric} onChange={(e) => setRubric(e.target.value)} placeholder="Örn. Işık, su ve karbondioksit: 2'şer puan; besin üretimi: 4 puan" /></label>
      <label className="own-small">Kâğıtta cevap satırı<input type="number" min={1} max={20} value={lines} onChange={(e) => setLines(Math.max(1, Math.min(20, Number(e.target.value) || 1)))} /></label></>}
    {other && <label className="own-small">Puan<input inputMode="decimal" value={points} onChange={(e) => setPoints(e.target.value.replace(/[^0-9.,]/g, ''))} placeholder={type === 'OPEN' ? '5' : '2'} /></label>}
    {!other && <fieldset className="own-opts"><legend>{type === 'TRUE_FALSE' ? 'Doğru cevap' : 'Şıklar ve doğru cevap'}</legend>
      {choices.map((o, i) => <div key={i} className={answer === L[i] ? 'on' : ''}>
        <button type="button" aria-pressed={answer === L[i]} title="Doğru cevap" onClick={() => setAnswer(L[i])}>{L[i]}</button>
        {type === 'TRUE_FALSE' ? <span>{o}</span> : <input value={o} onChange={(e) => setOpts((x) => x.map((v, j) => (j === i ? e.target.value : v)))} placeholder={`${L[i]} şıkkı`} />}
      </div>)}
    </fieldset>}
    <label className="own-rights"><input type="checkbox" checked={rights} onChange={(e) => setRights(e.target.checked)} /> Bu soruyu ben yazdım ya da kullanma hakkım var.</label>
    {error && <div className="alert error" role="alert">{error}</div>}
    <div className="pp-foot"><span>{type === 'OPEN' ? 'Öğrencinin cevabını siz puanlarsınız.' : type === 'FILL' ? 'Sistem puanlar, siz değiştirebilirsiniz.' : type === 'MATCH' ? 'Sistem puanlar, siz değiştirebilirsiniz.' : answer ? `Doğru cevap: ${type === 'TRUE_FALSE' ? choices[L.indexOf(answer)] : answer}` : 'Doğru cevaba dokunun'}</span><button type="button" className="primary" disabled={busy || !ready} onClick={() => void save()}><Plus size={16} /> Teste ekle</button></div>
  </section>;
}
