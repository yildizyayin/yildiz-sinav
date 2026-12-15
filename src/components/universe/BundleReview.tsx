import { useEffect, useState } from 'react';
import { api } from '../../api';
import { useLibraryFilter } from '../LibraryFilter';

/**
 * Kazanım paketi onayı (owner, 3 Dec 2026: "kazanım bazında önizle, tek tıkla onayla"). One outcome's waiting game
 * activities shown together, each with its answer key, and the games they would open. The ticked ones are approved,
 * the others rejected, in one step. Every activity is still checked on the server; nothing is approved unseen.
 */
const KIND: Record<string, string> = { PAIRS: 'Eşleştirme', SEQUENCE: 'Sıralama', CLOZE: 'Boşluk doldurma', STEPS: 'İşlem adımları', AUDIO_QUESTION: 'Dinle ve seç', HOTSPOT: 'Görselde bul' };
const rule = (r: any) => (r?.accept?.length ? r.accept.join(' / ') : r?.numeric ? String(r.numeric.value) : '?');

function Preview({ item }: { item: any }) {
  const c = item.content || {}, a = item.answer || {};
  if (item.kind === 'PAIRS') return <ul className="bundle-key">{(a.pairs || []).map((p: string[]) => <li key={p[0]}><b>{c.left?.find((x: any) => x.id === p[0])?.text}</b> → {c.right?.find((x: any) => x.id === p[1])?.text}</li>)}</ul>;
  if (item.kind === 'SEQUENCE') return <>{c.prompt && <p className="muted" style={{ margin: 0 }}>{c.prompt}</p>}<ol className="bundle-key">{(a.order || []).map((id: string) => <li key={id}>{c.items?.find((x: any) => x.id === id)?.text}</li>)}</ol></>;
  if (item.kind === 'CLOZE') return <p style={{ margin: 0 }}>{String(c.text || '').split(/(\[[A-Za-z0-9_-]+\])/).map((p, k) => { const m = p.match(/^\[([A-Za-z0-9_-]+)\]$/); return m ? <mark key={k} style={{ padding: '0 4px', borderRadius: 4 }}>{rule(a.blanks?.[m[1]])}</mark> : <span key={k}>{p}</span>; })}</p>;
  if (item.kind === 'STEPS') return <>{c.problem && <p style={{ margin: 0 }}>{c.problem}</p>}<ol className="bundle-key">{(c.steps || []).map((s: any) => <li key={s.id}>{s.prompt} → <b>{rule(a.steps?.[s.id])}</b></li>)}</ol></>;
  return <pre style={{ whiteSpace: 'pre-wrap', margin: 0 }}>{JSON.stringify(c, null, 1)}</pre>;
}

export function BundleReview({ onError, onNotice }: { onError: (m: string) => void; onNotice: (m: string) => void }) {
  const [grade, setGrade] = useState('');
  const [bundles, setBundles] = useState<any[] | null>(null);
  const [open, setOpen] = useState('');
  const [keep, setKeep] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState(false);
  const [problems, setProblems] = useState<Record<string, string>>({});
  const load = async () => { try { const r = await api<any>(`/api/reporting/universe/bundles${grade ? `?gradeLevel=${grade}` : ''}`); setBundles(r.bundles || []); } catch (e: any) { onError(e.message); setBundles([]); } };
  useEffect(() => { void load(); }, [grade]);
  // owner, 15 Dec 2026: the approval place filters by subject too (the grade is asked of the server above)
  const lib = useLibraryFilter(bundles, (b: any) => ({ grade: b.outcome.gradeLevel, subject: b.outcome.subjectName || null, text: `${b.outcome.code} ${b.outcome.title}` }), 'oyun-onay');
  const openBundle = (b: any) => { setOpen(open === b.outcome.id ? '' : b.outcome.id); setKeep(Object.fromEntries(b.items.map((i: any) => [i.id, true]))); setProblems({}); };
  const decide = async (b: any) => {
    setBusy(true); onError(''); setProblems({});
    try {
      const r = await api<any>(`/api/reporting/universe/bundles/${encodeURIComponent(b.outcome.id)}/decide`, { method: 'POST', body: JSON.stringify({ approve: b.items.filter((i: any) => keep[i.id]).map((i: any) => i.id) }) });
      onNotice(`${r.outcomeCode}: ${r.approved} etkinlik onaylandı${r.rejected ? `, ${r.rejected} etkinlik reddedildi` : ''}.`); setOpen(''); await load();
    } catch (e: any) { onError(e.message); if (Array.isArray(e?.details?.problems)) setProblems(Object.fromEntries(e.details.problems.map((p: any) => [p.id, p.message]))); }
    setBusy(false);
  };
  return <section className="panel" style={{ display: 'grid', gap: 12 }}>
    <div style={{ display: 'flex', gap: 12, alignItems: 'end', flexWrap: 'wrap', justifyContent: 'space-between' }}>
      <div><h2 style={{ margin: 0 }}>Kazanım paketleri</h2><p className="muted" style={{ margin: '4px 0 0' }}>Bir kazanımın onay bekleyen bütün oyun etkinlikleri cevaplarıyla birlikte. İşaretli olanlar onaylanır, işareti kaldırılanlar reddedilir.</p></div>
      <label>Sınıf<select value={grade} onChange={(e) => setGrade(e.target.value)}><option value="">Hepsi</option>{[4, 5, 6, 7, 8, 9, 10, 11, 12].map((g) => <option key={g} value={g}>{g}. sınıf</option>)}</select></label>
    </div>
    {bundles && bundles.length > 0 && lib.bar}
    {!bundles ? <p className="muted">Yükleniyor…</p> : !bundles.length ? <p className="muted">Onay bekleyen kazanım paketi yok.</p> : lib.shown.map((b: any) => <div key={b.outcome.id} style={{ display: 'grid', gap: 8, paddingTop: 10, borderTop: '1px solid var(--border,#e5e7eb)' }}>
      <div style={{ display: 'flex', gap: 8, justifyContent: 'space-between', flexWrap: 'wrap', alignItems: 'center' }}>
        <span><strong>{b.outcome.code}</strong> · {b.outcome.title} <span className="muted">· {b.outcome.gradeLevel}. sınıf {b.outcome.subjectName}</span></span>
        <button type="button" className={open === b.outcome.id ? 'ghost' : 'secondary'} onClick={() => openBundle(b)}>{open === b.outcome.id ? 'Kapat' : `${b.items.length} etkinliği incele`}</button>
      </div>
      <small className="muted">Onaylanırsa açılacak oyunlar: {b.gamesAfter.join(', ') || '—'}{b.gamesNow.length ? ` (şu an açık: ${b.gamesNow.join(', ')})` : ''} · onaylı soru: {b.approvedQuestions}</small>
      {open === b.outcome.id && <div style={{ display: 'grid', gap: 10 }}>
        {b.items.map((i: any) => <div key={i.id} style={{ display: 'grid', gap: 6, padding: 12, borderRadius: 12, border: `1px solid ${problems[i.id] ? '#dc2626' : 'var(--border,#e5e7eb)'}`, opacity: keep[i.id] ? 1 : 0.55 }}>
          <label style={{ display: 'flex', flexDirection: 'row', gap: 8, alignItems: 'center', margin: 0 }}><input type="checkbox" style={{ width: 18, height: 18, flex: 'none', margin: 0 }} checked={!!keep[i.id]} onChange={(e) => setKeep({ ...keep, [i.id]: e.target.checked })} />
            <strong>{KIND[i.kind] || i.kind}{i.title ? ` · ${i.title}` : ''}</strong>{i.rights !== 'OWNED' && <small className="muted">hak: {i.rights}</small>}</label>
          <Preview item={i} />
          {problems[i.id] && <small role="alert" style={{ color: '#b91c1c' }}>{problems[i.id]}</small>}
        </div>)}
        <div><button type="button" className="primary" disabled={busy} onClick={() => void decide(b)}>{busy ? 'Kaydediliyor…' : `${b.items.filter((i: any) => keep[i.id]).length} etkinliği onayla${b.items.some((i: any) => !keep[i.id]) ? `, ${b.items.filter((i: any) => !keep[i.id]).length} etkinliği reddet` : ''}`}</button></div>
      </div>}
    </div>)}
  </section>;
}
