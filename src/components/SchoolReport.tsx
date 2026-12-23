import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowDownRight, ArrowUpRight, Printer, Target, TrendingUp, Users } from 'lucide-react';
import { api } from '../api';
import { LevelFilter, useLevelChoice, matchesLevel } from './LevelFilter';
import './school-report.css';
import { PeekLink } from './PeekCard';

/**
 * Okulun geneli (owner, 30 Nov 2026: "rapor ekranı kötü … anlayacağımız şekilde hazırla"). Opens ready with each grade's
 * last published exam: four summary cards, classes side by side, the outcomes that need support (one tap to an etüt),
 * the trend and what needs attention. No "yükle / hazırla" buttons; changing a filter refreshes the page.
 */
export type Scope = 'last' | 'last3' | 'season';
export const SCOPE_LABELS: Array<[Scope, string]> = [['last', 'Son sınav'], ['last3', 'Son 3 sınav'], ['season', 'Dönem geneli']];

/** Colour band of a success percent: shown with words too, never colour alone. */
export function band(v: number | null | undefined): { cls: string; word: string } {
  if (v == null) return { cls: 'none', word: '—' };
  if (v >= 70) return { cls: 'good', word: 'İyi' };
  if (v >= 50) return { cls: 'mid', word: 'Orta' };
  return { cls: 'low', word: 'Destek' };
}
export const pct = (v: number | null | undefined) => (v == null ? '—' : `%${Number(v).toLocaleString('tr-TR', { maximumFractionDigits: 1 })}`);
/** Trend bar height: 30% success is the floor so that small changes stay visible. */
export const barHeight = (v: number | null | undefined) => Math.max(6, Math.min(100, ((Number(v) || 0) - 30) / 70 * 100));
const shortDate = (d?: string | null) => { if (!d) return ''; const t = new Date(String(d).slice(0, 10) + 'T12:00:00'); return Number.isNaN(t.getTime()) ? '' : t.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }); };

export function SchoolReport() {
  const [choice, setChoice] = useLevelChoice();
  const [classId, setClassId] = useState('');
  const [scope, setScope] = useState<Scope>('last');
  const [data, setData] = useState<any>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const [allClasses, setAllClasses] = useState<any[]>([]);

  useEffect(() => {
    let live = true;
    const q = new URLSearchParams({ scope });
    if (choice.level) q.set('level', choice.level);
    if (choice.grade) q.set('grade', String(choice.grade));
    if (classId) q.set('classId', classId);
    setBusy(true); setError('');
    api<any>(`/api/v2/reports/school?${q}`).then((r) => { if (!live) return; setData(r); if (Array.isArray(r?.filters?.classes)) setAllClasses(r.filters.classes); })
      .catch((e: any) => { if (live) setError(e?.message || 'Rapor açılamadı.'); }).finally(() => { if (live) setBusy(false); });
    return () => { live = false; };
  }, [choice.level, choice.grade, classId, scope]);

  const classOptions = useMemo(() => allClasses.filter((c) => matchesLevel(c.gradeLevel, choice)), [allClasses, choice]);
  useEffect(() => { if (classId && !classOptions.some((c) => c.id === classId)) setClassId(''); }, [classOptions, classId]);

  const exams: any[] = Array.isArray(data?.exams) ? data.exams : [];
  const s = data?.summary || {};
  const classes: any[] = Array.isArray(data?.classes) ? data.classes : [];
  const subjectNames: string[] = Array.isArray(data?.subjectNames) ? data.subjectNames : [];
  const outcomes: any[] = Array.isArray(data?.outcomes) ? data.outcomes : [];
  const trend: any[] = Array.isArray(data?.trend) ? data.trend : [];
  const absent = data?.attention?.absent || { count: 0, students: [] };
  const dropped: any[] = Array.isArray(data?.attention?.dropped) ? data.attention.dropped : [];
  const grades = [...new Set(classes.map((c) => c.gradeLevel))].sort((a, b) => (a ?? 0) - (b ?? 0));
  const change = s.success != null && s.previousSuccess != null ? Math.round((s.success - s.previousSuccess) * 10) / 10 : null;

  return <div className="sr" aria-busy={busy}>
    <div className="sr-filters sr-noprint" aria-label="Rapor filtreleri">
      <LevelFilter value={choice} onChange={setChoice} grades={allClasses.length ? allClasses.map((c) => c.gradeLevel) : undefined} />
      <div className="sr-filter-row">
        <label className="sr-select"><span>Şube</span>
          <select value={classId} onChange={(e) => setClassId(e.target.value)}><option value="">Tüm şubeler</option>{classOptions.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        </label>
        <div className="sr-seg" role="radiogroup" aria-label="Hangi sınavlar">
          {SCOPE_LABELS.map(([k, label]) => <button key={k} type="button" role="radio" aria-checked={scope === k} className={scope === k ? 'on' : ''} onClick={() => setScope(k)}>{label}</button>)}
        </div>
        <button type="button" className="sr-print" onClick={() => window.print()}><Printer size={16} /> Yazdır / PDF</button>
      </div>
    </div>

    {error && <div className="alert error" role="alert">{error}</div>}
    {busy && !data && <div className="sr-card sr-loading">Rapor hazırlanıyor…</div>}

    {!busy && !error && !exams.length && <div className="sr-card sr-empty">
      <strong>Bu seçimde henüz sonucu açıklanmış sınav yok.</strong>
      <p>Sınav sonuçları yayınlanınca bu sayfa kendiliğinden dolar. Başka bir kademe ya da “Dönem geneli” seçmeyi deneyebilirsiniz.</p>
      <Link className="sr-link" to="/exam-center">Sınav merkezine git</Link>
    </div>}

    {exams.length > 0 && <>
      <p className="sr-source">Gösterilen: {exams.map((e) => `${e.gradeLevel}. sınıf · ${e.title}${e.date ? ` (${shortDate(e.date)})` : ''}`).join(' — ')}</p>

      <section className="sr-cards" aria-label="Özet">
        <article className="sr-stat"><span><Users size={18} /> Katılım</span><strong>{s.expected ? pct(Math.round((s.participants / s.expected) * 1000) / 10) : '—'}</strong><small>{s.participants ?? 0} / {s.expected ?? 0} öğrenci{absent.count ? ` · ${absent.count} girmedi` : ''}</small></article>
        <article className="sr-stat"><span><TrendingUp size={18} /> Okul başarısı</span><strong>{pct(s.success)}</strong>
          <small>{change == null ? 'Karşılaştırılacak önceki sınav yok' : <span className={change >= 0 ? 'up' : 'down'}>{change >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />} öncekine göre {change > 0 ? '+' : ''}{change.toLocaleString('tr-TR')} puan</span>}</small></article>
        <article className="sr-stat good"><span>En güçlü ders</span><strong>{s.strongest?.name || '—'}</strong><small>{s.strongest ? pct(s.strongest.success) : ''}</small></article>
        <article className="sr-stat low"><span>En çok destek isteyen ders</span><strong>{s.weakest?.name || '—'}</strong><small>{s.weakest ? pct(s.weakest.success) : ''}</small></article>
      </section>

      <section className="sr-card" aria-labelledby="sr-classes">
        <header className="sr-head"><div><h2 id="sr-classes">Şubeler yan yana</h2><p>Aynı sınıf düzeyindeki şubelerin ders başarıları. Şubeler sıralanmaz, karşılaştırılır.</p></div>
          <div className="sr-legend" aria-label="Renk anlamı"><i className="good" />%70 ve üstü iyi <i className="mid" />%50–70 orta <i className="low" />%50 altı destek</div></header>
        {grades.map((g) => { const rows = classes.filter((c) => c.gradeLevel === g); return <div className="sr-table-wrap" key={String(g)}>
          <table className="sr-table"><caption>{g ? <PeekLink kind="grade" id={String(g)}>{g}. sınıflar</PeekLink> : 'Sınıf düzeyi belirsiz'}</caption>
            <thead><tr><th scope="col">Şube</th><th scope="col">Katılan</th><th scope="col">Genel</th>{subjectNames.map((n) => <th scope="col" key={n}>{n}</th>)}<th scope="col">Değişim</th></tr></thead>
            <tbody>{rows.map((c) => <tr key={c.id}><th scope="row"><PeekLink kind="class" id={c.id}>{c.name}</PeekLink></th><td>{c.participants}</td>
              <td className={`cell ${band(c.success).cls}`} title={band(c.success).word}>{pct(c.success)}</td>
              {subjectNames.map((n) => { const v = c.subjects?.[n] ?? null; return <td key={n} className={`cell ${band(v).cls}`} title={band(v).word}>{pct(v)}</td>; })}
              <td>{c.change == null ? '—' : <span className={c.change >= 0 ? 'up' : 'down'}>{c.change > 0 ? '+' : ''}{Number(c.change).toLocaleString('tr-TR')}</span>}</td></tr>)}</tbody>
          </table></div>; })}
      </section>

      <div className="sr-two">
        <section className="sr-card" aria-labelledby="sr-outcomes">
          <header className="sr-head"><div><h2 id="sr-outcomes"><Target size={18} /> Destek gereken kazanımlar</h2><p>Okulda başarının en düşük olduğu 10 kazanım ve etkilenen öğrenci sayısı.</p></div></header>
          {!outcomes.length && <p className="muted">Bu seçimde destek gerektiren kazanım görünmüyor.</p>}
          <ol className="sr-outcomes">{outcomes.map((o) => <li key={o.id}>
            <div className="sr-o-text"><strong>{o.code}</strong> <span>{o.title}</span><small>{o.subject || ''}{o.subject ? ' · ' : ''}{o.needing} öğrenci destek istiyor</small></div>
            <div className="sr-bar" aria-label={`Başarı ${pct(o.success)}`}><i className={band(o.success).cls} style={{ width: `${Math.max(4, Math.min(100, o.success || 0))}%` }} /><span>{pct(o.success)}</span></div>
            <Link className="sr-link sr-noprint" to="/kazanim-destek">Destek grubu aç</Link>
          </li>)}</ol>
        </section>

        <section className="sr-card" aria-labelledby="sr-attention">
          <header className="sr-head"><div><h2 id="sr-attention"><AlertTriangle size={18} /> Dikkat</h2><p>Son sınavda düşen şubeler ve sınava girmeyen öğrenciler.</p></div></header>
          {!dropped.length && !absent.count && <p className="muted">Şu an dikkat gerektiren bir durum yok.</p>}
          {dropped.length > 0 && <ul className="sr-attn">{dropped.map((c) => <li key={c.id} className="down"><PeekLink kind="class" id={c.id}>{c.name}</PeekLink> öncekine göre {Number(c.change).toLocaleString('tr-TR')} puan düştü</li>)}</ul>}
          {absent.count > 0 && <details className="sr-absent"><summary><strong>{absent.count} öğrenci</strong> son sınava girmedi</summary>
            <ul>{(absent.students || []).map((x: any) => <li key={x.id}><PeekLink kind="student" id={x.id}>{x.name}</PeekLink> <small>{x.className}</small></li>)}</ul>
            {absent.count > (absent.students || []).length && <p className="muted">İlk {(absent.students || []).length} öğrenci gösteriliyor.</p>}
          </details>}
        </section>
      </div>

      {trend.some((t) => t.points?.length > 1) && <section className="sr-card" aria-labelledby="sr-trend">
        <header className="sr-head"><div><h2 id="sr-trend"><TrendingUp size={18} /> Gelişim</h2><p>Her sınıf düzeyinin son 5 sınavdaki okul başarısı.</p></div></header>
        <div className="sr-trends">{trend.filter((t) => t.points?.length).map((t) => <figure key={t.gradeLevel} className="sr-trend">
          <figcaption>{t.gradeLevel}. sınıf</figcaption>
          <div className="sr-trend-bars">{t.points.map((p: any) => <div key={p.examId} className="sr-tb" title={`${p.title}: ${pct(p.success)}`}>
            <span className="v">{pct(p.success)}</span><i className={band(p.success).cls} style={{ height: `${barHeight(p.success)}%` }} /><small>{shortDate(p.date) || p.title}</small></div>)}</div>
        </figure>)}</div>
      </section>}
    </>}
  </div>;
}
