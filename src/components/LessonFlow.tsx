import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, BookOpenCheck, RotateCcw, Search, X } from 'lucide-react';
import { api } from '../api';
import './lesson-flow.css';

/**
 * Ders akışı (owner, 1 Dec 2026): in a lesson attendance the teacher marks the outcome taught. The card recalls the
 * previous lesson of this class — what was taught, who missed it, how the class did — and offers "aynı kazanıma devam"
 * or "sıradakine geç" with one tap, or any outcome of the class's programme.
 */
export type LessonPick = { subjectId: string | null; outcomeIds: string[] };
const fmt = (d: string) => { const t = new Date(d + 'T12:00:00'); return Number.isNaN(t.getTime()) ? d : t.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' }); };

export function lessonSentence(last: any) {
  if (!last) return null;
  const o = last.outcomes || [];
  const what = o.length === 1 ? `${o[0].code} “${o[0].title}” kazanımını` : `${o.map((x: any) => x.code).join(', ')} kazanımlarını`;
  return `Geçen dersinizde (${fmt(last.date)}, ${last.periodNo}. ders) ${what} işlediniz.`;
}

export function LessonFlow({ classId, date, periodNo, value, onChange }: { classId: string; date: string; periodNo: number; value: LessonPick; onChange: (v: LessonPick) => void }) {
  const [ctx, setCtx] = useState<any>(null); const [error, setError] = useState(''); const [open, setOpen] = useState(false); const [q, setQ] = useState('');
  useEffect(() => {
    if (!classId || !date) return; let live = true; setError('');
    const p = new URLSearchParams({ classId, date, periodNo: String(periodNo) }); if (value.subjectId) p.set('subjectId', value.subjectId);
    api<any>(`/api/school/lesson/context?${p}`).then((r) => { if (!live) return; setCtx(r); if (r.subjectId !== value.subjectId || (r.selected?.length && !value.outcomeIds.length)) onChange({ subjectId: r.subjectId, outcomeIds: value.outcomeIds.length ? value.outcomeIds : r.selected || [] }); })
      .catch((e: any) => { if (live) setError(e?.message || 'Ders bilgisi alınamadı.'); });
    return () => { live = false; };
  }, [classId, date, periodNo, value.subjectId]);
  const byId = useMemo(() => new Map((ctx?.candidates || []).map((o: any) => [o.id, o])), [ctx]);
  const list = useMemo(() => { const s = q.trim().toLocaleLowerCase('tr-TR'); return (ctx?.candidates || []).filter((o: any) => !s || `${o.code} ${o.title} ${o.unit || ''}`.toLocaleLowerCase('tr-TR').includes(s)).slice(0, 60); }, [ctx, q]);
  if (error) return <div className="alert error">{error}</div>;
  if (!ctx) return null;
  const set = (ids: string[]) => onChange({ subjectId: ctx.subjectId, outcomeIds: [...new Set(ids)].slice(0, 5) });
  const toggle = (id: string) => set(value.outcomeIds.includes(id) ? value.outcomeIds.filter((x) => x !== id) : [...value.outcomeIds, id]);
  const last = ctx.last; const next = ctx.suggestion?.next;
  return <section className="panel lesson-flow" aria-label="Bu derste işlenen kazanım">
    <header><BookOpenCheck size={20} /><div><h2>Bu derste işlenen kazanım</h2><p>İsteğe bağlı. Seçerseniz hangi öğrencinin bu dersi kaçırdığı görünür ve bir sonraki derste hatırlatılır.</p></div></header>
    {ctx.subjects.length > 1 && <label className="lf-subject">Ders<select value={ctx.subjectId || ''} onChange={(e) => onChange({ subjectId: e.target.value || null, outcomeIds: [] })}><option value="">Ders seçin</option>{ctx.subjects.map((s: any) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>}
    {!ctx.subjectId && ctx.subjects.length === 0 && <p className="muted">Bu şubeye ders ataması yok; kazanım seçmek için önce ders ataması gerekir.</p>}
    {ctx.subjectId && <>
      {last ? <div className="lf-last">
        <p>{lessonSentence(last)}</p>
        <small>{last.absent.length ? `O derste ${last.absent.length} öğrenci yoktu: ${last.absent.slice(0, 4).map((s: any) => s.name).join(', ')}${last.absent.length > 4 ? '…' : ''}.` : 'O derste bütün öğrenciler vardı.'}{last.success != null ? ` Şubenin bu kazanımdaki başarısı %${last.success}.` : ''}</small>
        <div className="lf-actions">
          <button type="button" className={sameSet(value.outcomeIds, ctx.suggestion.continue) ? 'on' : ''} onClick={() => set(ctx.suggestion.continue)}><RotateCcw size={16} /> Aynı kazanıma devam</button>
          {next && <button type="button" className={sameSet(value.outcomeIds, [next.id]) ? 'on' : ''} onClick={() => set([next.id])}><ArrowRight size={16} /> Sıradakine geç: {next.code}</button>}
          <button type="button" className="ghost" onClick={() => setOpen((v) => !v)}><Search size={16} /> Başka kazanım seç</button>
        </div>
      </div> : <div className="lf-last"><p>Bu şubede bu dersin ilk kazanımlı yoklaması.{next ? ` Programdaki ilk kazanım: ${next.code}.` : ''}</p>
        <div className="lf-actions">{next && <button type="button" className={sameSet(value.outcomeIds, [next.id]) ? 'on' : ''} onClick={() => set([next.id])}><ArrowRight size={16} /> {next.code} ile başla</button>}<button type="button" className="ghost" onClick={() => setOpen((v) => !v)}><Search size={16} /> Kazanım seç</button></div></div>}
      {value.outcomeIds.length > 0 && <ul className="lf-chips" aria-label="Seçilen kazanımlar">{value.outcomeIds.map((id) => { const o: any = byId.get(id); return <li key={id}><strong>{o?.code || id}</strong> {o?.title || ''}<button type="button" aria-label="Kaldır" onClick={() => toggle(id)}><X size={14} /></button></li>; })}</ul>}
      {open && <div className="lf-pick"><input placeholder="Kazanım kodu ya da konu ara" value={q} onChange={(e) => setQ(e.target.value)} />
        <ul>{list.map((o: any) => <li key={o.id}><label><input type="checkbox" checked={value.outcomeIds.includes(o.id)} onChange={() => toggle(o.id)} /> <strong>{o.code}</strong> {o.title}{o.unit ? <small> · {o.unit}</small> : null}</label></li>)}</ul></div>}
      {ctx.coverage && <p className="lf-cover">Bu şubede programın <strong>{ctx.coverage.taught} / {ctx.coverage.total}</strong> kazanımı yoklamada işaretlendi.</p>}
    </>}
  </section>;
}
const sameSet = (a: string[], b: string[]) => a.length > 0 && a.length === b.length && a.every((x) => b.includes(x));
