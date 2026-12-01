import { useEffect, useState } from 'react';
import { Library, Plus, Search } from 'lucide-react';
import { api } from '../api';
import './pool-picker.css';

/**
 * Havuzdan soru ekle (owner, 1 Dec 2026: kendi kırptığı sorularla havuzdan çektiği soruları karma bir sınavda
 * birleştirmek). Pick a subject and an outcome, read the questions, tick and add them to the end of the test.
 * Only questions that may go into a test are listed (approved, rights cleared, this school's or ANUNEX's, text only).
 */
export function PoolPicker({ testId, gradeLevel, onAdded }: { testId: string; gradeLevel: number | null; onAdded: (message: string) => void }) {
  const [open, setOpen] = useState(false);
  const [subjects, setSubjects] = useState<any[] | null>(null); const [subjectId, setSubjectId] = useState('');
  const [outcomes, setOutcomes] = useState<any[]>([]); const [outcomeId, setOutcomeId] = useState('');
  const [q, setQ] = useState(''); const [list, setList] = useState<any[] | null>(null); const [more, setMore] = useState(false);
  const [tab, setTab] = useState<'POOL' | 'MINE'>('POOL');
  const [pick, setPick] = useState<Set<string>>(new Set()); const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  useEffect(() => { if (!open || !gradeLevel || subjects) return; api<any>(`/api/quick-tests/pool-subjects?gradeLevel=${gradeLevel}`).then((r) => { setSubjects(r.subjects || []); if ((r.subjects || []).length === 1) setSubjectId(r.subjects[0].id); }).catch((e: any) => setError(e?.message || 'Dersler alınamadı.')); }, [open, gradeLevel]);
  useEffect(() => { setOutcomes([]); setOutcomeId(''); setList(null); if (!subjectId || !gradeLevel) return; api<any>(`/api/quick-tests/pool-outcomes?gradeLevel=${gradeLevel}&subjectId=${encodeURIComponent(subjectId)}`).then((r) => setOutcomes(r.outcomes || [])).catch((e: any) => setError(e?.message || 'Kazanımlar alınamadı.')); }, [subjectId, gradeLevel]);
  const find = async (offset = 0) => {
    if (!subjectId || !gradeLevel) return; setBusy(true); setError('');
    const p = new URLSearchParams({ gradeLevel: String(gradeLevel), subjectId, offset: String(offset) }); if (outcomeId) p.set('outcomeId', outcomeId); if (q.trim()) p.set('q', q.trim());
    try { const r = await api<any>(`/api/quick-tests/pool-search?${p}`); setList((l) => (offset ? [...(l || []), ...r.questions] : r.questions)); setMore(Boolean(r.more)); }
    catch (e: any) { setError(e?.message || 'Sorular alınamadı.'); } finally { setBusy(false); }
  };
  const findMine = async () => { setBusy(true); setError(''); try { const r = await api<any>(`/api/quick-tests/my-questions${gradeLevel ? `?gradeLevel=${gradeLevel}` : ''}`); setList(r.questions || []); setMore(false); } catch (e: any) { setError(e?.message || 'Sorularınız alınamadı.'); } finally { setBusy(false); } };
  useEffect(() => { if (tab === 'MINE') void findMine(); else if (subjectId) void find(0); else setList(null); }, [tab]);
  useEffect(() => { if (subjectId && tab === 'POOL') void find(0); }, [subjectId, outcomeId]);
  const add = async () => {
    setBusy(true); setError('');
    try { const r = await api<any>(`/api/quick-tests/${encodeURIComponent(testId)}/bank-questions`, { method: 'POST', body: JSON.stringify({ questionIds: [...pick] }) });
      onAdded(`${r.added} havuz sorusu testin sonuna eklendi${r.skipped ? ` (${r.skipped} soru zaten testteydi)` : ''}.`); setPick(new Set()); }
    catch (e: any) { setError(e?.message || 'Sorular eklenemedi.'); } finally { setBusy(false); }
  };
  if (!gradeLevel) return <p className="qt-muted pp-note">Havuzdan soru eklemek için testin sınıf düzeyi seçili olmalı.</p>;
  if (!open) return <button type="button" className="secondary pp-open" onClick={() => setOpen(true)}><Library size={17} /> Havuzdan soru ekle</button>;
  return <section className="pp" aria-label="Havuzdan soru ekle">
    <header><Library size={18} /><div><h3>Havuzdan soru ekle</h3><p>Onaylı sorular; seçtikleriniz testin sonuna eklenir, sırasını sağdan değiştirirsiniz.</p></div><button type="button" className="link-button" onClick={() => setOpen(false)}>Kapat</button></header>
    <div className="pp-tabs" role="tablist" aria-label="Kaynak"><button type="button" role="tab" aria-selected={tab === 'POOL'} className={tab === 'POOL' ? 'on' : ''} onClick={() => { setTab('POOL'); setPick(new Set()); }}>Soru havuzu</button><button type="button" role="tab" aria-selected={tab === 'MINE'} className={tab === 'MINE' ? 'on' : ''} onClick={() => { setTab('MINE'); setPick(new Set()); }}>Benim sorularım</button></div>
    {tab === 'POOL' && <div className="pp-filters">
      <label>Ders<select value={subjectId} onChange={(e) => setSubjectId(e.target.value)}><option value="">Seçin</option>{(subjects || []).map((s) => <option key={s.id} value={s.id}>{s.name} ({s.count})</option>)}</select></label>
      <label>Kazanım<select value={outcomeId} onChange={(e) => setOutcomeId(e.target.value)} disabled={!outcomes.length}><option value="">Hepsi</option>{outcomes.map((o) => <option key={o.id} value={o.id}>{o.code} · {o.title.slice(0, 60)} ({o.count})</option>)}</select></label>
      <label className="pp-q">Ara<span><input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') void find(0); }} placeholder="Soru metninde ara" /><button type="button" className="secondary" onClick={() => void find(0)} aria-label="Ara"><Search size={16} /></button></span></label>
    </div>}
    {tab === 'MINE' && list && !list.length && <p className="qt-muted">Henüz yazdığınız soru yok. “Kendim yazayım” ile ekledikleriniz burada birikir.</p>}
    {tab === 'POOL' && subjects && !subjects.length && <p className="qt-muted">Bu sınıf düzeyinde teste eklenebilecek onaylı soru yok.</p>}
    {error && <div className="alert error" role="alert">{error}</div>}
    {list && <ul className="pp-list">{list.map((x) => <li key={x.id} className={pick.has(x.id) ? 'on' : ''}>
      <label><input type="checkbox" checked={pick.has(x.id)} onChange={() => setPick((s) => { const n = new Set(s); n.has(x.id) ? n.delete(x.id) : n.add(x.id); return n; })} />
        <div><p>{x.stem}</p><ol type="A">{x.options.map((o: string, i: number) => <li key={i} className={x.correctAnswer === 'ABCDE'[i] ? 'ok' : ''}>{o}</li>)}</ol><small>{x.own ? `Benim sorum${x.subject ? ` · ${x.subject}` : ''}` : `${x.codes || ''}${x.difficulty ? ` · zorluk ${x.difficulty}/5` : ''}`}</small></div></label></li>)}
      {!list.length && <li className="qt-muted">Bu seçimde soru yok.</li>}</ul>}
    {more && <button type="button" className="link-button" disabled={busy} onClick={() => void find(list?.length || 0)}>Daha fazla göster</button>}
    <div className="pp-foot"><span>{pick.size} soru seçildi</span><button type="button" className="primary" disabled={busy || !pick.size} onClick={() => void add()}><Plus size={16} /> Teste ekle</button></div>
  </section>;
}
