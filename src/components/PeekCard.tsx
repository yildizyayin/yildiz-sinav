import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDownRight, ArrowLeft, ArrowRight, ArrowUpRight, Minus, Printer, Sparkles, X } from 'lucide-react';
import { api } from '../api';
import { printAccessCard } from '../lib/printAccessCard';
import './peek-card.css';

/**
 * Özet kartları (owner, 30 Nov 2026): clicking a student, a class (şube), a grade level or a teacher opens a short
 * summary on the right with Nibiru's suggestions. What is shown follows the viewer: the manager sees the school, a
 * branch teacher only the own subject, the guidance teacher also the guidance file. One host in the layout; any
 * <PeekLink> anywhere opens it. Inside the card, names open the next card and "Geri" goes back.
 */
export type PeekKind = 'student' | 'class' | 'grade' | 'teacher';
export type PeekTarget = { kind: PeekKind; id: string; label?: string };

let stack: PeekTarget[] = [];
const listeners = new Set<(s: PeekTarget[]) => void>();
const emit = () => listeners.forEach((l) => l([...stack]));
export function openPeek(t: PeekTarget, keep = false) { stack = keep ? [...stack, t] : [t]; emit(); }
export function closePeek() { stack = []; emit(); }
function back() { stack = stack.slice(0, -1); emit(); }

export function PeekLink({ kind, id, children, className, keep }: { kind: PeekKind; id: string; children: ReactNode; className?: string; keep?: boolean }) {
  return <button type="button" className={`peek-link${className ? ' ' + className : ''}`} onClick={(e) => { e.stopPropagation(); openPeek({ kind, id }, keep); }}>{children}</button>;
}

export const pct = (v: number | null | undefined) => (v == null ? '—' : `%${Number(v).toLocaleString('tr-TR', { maximumFractionDigits: 1 })}`);
const signed = (v: number) => `${v > 0 ? '+' : ''}${v.toLocaleString('tr-TR', { maximumFractionDigits: 1 })}`;
export function tone(v: number | null | undefined) { return v == null ? 'none' : v >= 70 ? 'good' : v >= 50 ? 'mid' : 'low'; }
const shortDate = (d?: string | null) => { if (!d) return ''; const t = new Date(String(d).slice(0, 10) + 'T12:00:00'); return Number.isNaN(t.getTime()) ? '' : t.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }); };
const TREND: Record<string, [string, ReactNode]> = { up: ['Yükselişte', <ArrowUpRight size={14} key="u" />], down: ['Düşüşte', <ArrowDownRight size={14} key="d" />], flat: ['Dengeli', <Minus size={14} key="f" />] };
const KIND_TITLE: Record<PeekKind, string> = { student: 'Öğrenci özeti', class: 'Şube özeti', grade: 'Sınıf düzeyi özeti', teacher: 'Öğretmen özeti' };

function Bar({ value, avg }: { value: number | null; avg?: number | null }) {
  return <span className="pk-bar" aria-hidden="true"><i className={tone(value)} style={{ width: `${Math.max(3, Math.min(100, value || 0))}%` }} />{avg != null && <b style={{ left: `${Math.min(100, avg)}%` }} title={`Ortalama ${pct(avg)}`} />}</span>;
}
function Suggestions({ items }: { items: any[] }) {
  if (!items?.length) return null;
  return <section className="pk-nibiru" aria-label="Nibiru'nun önerileri">
    <h3><Sparkles size={16} /> Nibiru’nun önerileri</h3>
    <ol>{items.map((s, i) => <li key={i} className={s.tone}><span>{s.text}</span>{s.to && <Link to={s.to} onClick={closePeek}>{s.label || 'Aç'} <ArrowRight size={13} /></Link>}</li>)}</ol>
    <small>Kartta görünen verilerden hesaplanır.</small>
  </section>;
}
function Spark({ points }: { points: Array<{ success: number | null; title?: string; date?: string }> }) {
  if (!points.length) return null;
  return <div className="pk-spark" aria-label="Son sınavlar">{points.map((p, i) => <span key={i} title={`${p.title || ''} ${pct(p.success)}`}><i className={tone(p.success)} style={{ height: `${Math.max(8, Math.min(100, ((p.success || 0) - 20) / 80 * 100))}%` }} /><small>{shortDate(p.date)}</small></span>)}</div>;
}

/** Giriş bilgileri: the manager resets a password or opens the account; the new temporary password is shown once. */
function AccessBox({ d }: { d: any }) {
  const [shown, setShown] = useState<any>(null); const [busy, setBusy] = useState(''); const [err, setErr] = useState('');
  const [acc, setAcc] = useState(d.access);
  const reset = async (userId: string, name: string, role: string) => {
    if (!window.confirm(`${name} için yeni geçici şifre verilsin mi? Eski şifre artık çalışmaz.`)) return;
    setBusy(userId); setErr('');
    try { const r = await api<any>(`/api/access-users/${encodeURIComponent(userId)}/reset-password`, { method: 'POST', body: '{}' }); setShown({ name: r.name || name, role, username: r.username, password: r.password, institution: r.institution }); }
    catch (e: any) { setErr(e?.message || 'Şifre yenilenemedi.'); } finally { setBusy(''); }
  };
  const open = async () => {
    setBusy('new'); setErr('');
    try { const r = await api<any>('/api/students/access-accounts/auto', { method: 'POST', body: JSON.stringify({ studentIds: [d.student.id] }) });
      const c = r.created?.[0]; if (!c) { setErr(r.skipped?.[0]?.reason || 'Hesap açılamadı.'); return; }
      setShown({ name: c.name, role: 'STUDENT', username: c.username, password: c.password, institution: r.institution?.name }); setAcc({ ...acc, student: { userId: 'new', username: c.username, active: true } }); }
    catch (e: any) { setErr(e?.message || 'Hesap açılamadı.'); } finally { setBusy(''); }
  };
  return <section className="pk-sec pk-access"><h3>Giriş bilgileri</h3>
    <ul className="pk-acc">
      <li><span><strong>Öğrenci</strong><small>{acc.student ? acc.student.username || '—' : 'Hesap yok'}</small></span>
        {acc.student ? (acc.student.userId !== 'new' && <button type="button" className="pk-btn ghost" disabled={!!busy} onClick={() => void reset(acc.student.userId, d.student.name, 'STUDENT')}>{busy === acc.student.userId ? '…' : 'Şifreyi sıfırla'}</button>)
          : <button type="button" className="pk-btn" disabled={!!busy} onClick={() => void open()}>{busy === 'new' ? 'Açılıyor…' : 'Hesap aç'}</button>}</li>
      {acc.parents.map((p: any) => <li key={p.userId}><span><strong>{p.name}</strong><small>veli · {p.username || '—'}</small></span>
        <button type="button" className="pk-btn ghost" disabled={!!busy} onClick={() => void reset(p.userId, p.name, 'PARENT')}>{busy === p.userId ? '…' : 'Şifreyi sıfırla'}</button></li>)}
      {!acc.parents.length && <li><span><strong>Veli</strong><small>Bağlı veli hesabı yok</small></span><Link className="pk-btn ghost" to="/access-accounts" onClick={closePeek}>Veli ekle</Link></li>}
    </ul>
    {err && <div className="alert error" role="alert">{err}</div>}
    {shown && <div className="pk-newpass" role="status"><p><strong>{shown.name}</strong> için yeni bilgiler. Şifre yalnız şimdi görünür; ilk girişte değiştirilecek.</p>
      <dl><dt>Kullanıcı adı</dt><dd>{shown.username}</dd><dt>Geçici şifre</dt><dd>{shown.password}</dd></dl>
      <button type="button" className="pk-btn" onClick={() => printAccessCard(shown)}><Printer size={15} /> Kartı yazdır</button></div>}
  </section>;
}

function StudentBody({ d }: { d: any }) {
  const last = d.exams[d.exams.length - 1];
  const t = d.trend ? TREND[d.trend] : null;
  return <>
    <header className="pk-title"><h2>{d.student.name}</h2><p>{d.student.className || ''}{d.student.number ? ` · No ${d.student.number}` : ''}</p>
      <div className="pk-tags">{d.flags.supportGroups.map((g: string) => <span key={g} className="pk-tag info">Destek: {g}</span>)}
        {d.guidance?.following && <span className="pk-tag info">Rehberlikte takipte</span>}
        {d.flags.parentAccount === false && <span className="pk-tag warn">Veli hesabı yok</span>}
        {d.flags.studentAccount === false && <span className="pk-tag warn">Öğrenci hesabı yok</span>}</div>
      {d.view.restricted && <p className="pk-scope">Yalnız sizin dersiniz: {(d.view.subjects || []).join(', ')}</p>}
    </header>
    <div className="pk-stats">
      <div><small>Son sınav</small><strong>{pct(last?.success)}</strong><em>{last?.classAvg != null && last?.success != null ? `Şube ortalamasının ${Math.abs(Math.round(last.success - last.classAvg))} puan ${last.success >= last.classAvg ? 'üstünde' : 'altında'}` : last ? last.title : 'Sınav yok'}</em></div>
      <div><small>Gidişat</small><strong className={`pk-trend ${d.trend || ''}`}>{t ? <>{t[1]} {t[0]}</> : '—'}</strong><em>{d.exams.length} sınav</em></div>
      <div><small>Devamsızlık</small><strong>{d.attendance.absent30} gün</strong><em>son 30 gün{d.attendance.late30 ? ` · ${d.attendance.late30} geç` : ''}</em></div>
    </div>
    <Spark points={d.exams} />
    <Suggestions items={d.suggestions} />
    {d.subjects.length > 0 && <section className="pk-sec"><h3>Dersler <small>son sınav · çizgi okul ortalaması</small></h3>
      <ul className="pk-rows">{d.subjects.map((s: any) => <li key={s.name}><span>{s.name}</span><Bar value={s.success} avg={s.schoolAvg} /><strong>{pct(s.success)}</strong>{s.previous != null && s.success != null ? <em className={s.success >= s.previous ? 'up' : 'down'}>{signed(Math.round((s.success - s.previous) * 10) / 10)}</em> : <em />}</li>)}</ul></section>}
    {d.outcomes.length > 0 && <section className="pk-sec"><h3>Destek gereken kazanımlar</h3>
      <ul className="pk-list">{d.outcomes.map((o: any) => <li key={o.id}><strong>{o.code}</strong> {o.title}<small>{o.subject} · {pct(o.success)}</small></li>)}</ul></section>}
    {d.missedOutcomes?.length > 0 && <section className="pk-sec"><h3>Gelmediği derslerde işlenen kazanımlar</h3>
      <ul className="pk-list">{d.missedOutcomes.map((o: any) => <li key={o.id}><strong>{o.code}</strong> {o.title}<small>{o.subject ? `${o.subject} · ` : ''}{shortDate(o.date)} dersi{o.success != null ? ` · sonra %${Math.round(o.success)}` : ' · henüz ölçülmedi'}</small></li>)}</ul></section>}
    {d.access && <AccessBox key={d.student.id} d={d} />}
    {d.guidance?.to && <section className="pk-sec pk-guid"><h3>Rehberlik</h3>
      <p>{d.guidance.meetings} görüşme{d.guidance.nextMeeting ? ` · sıradaki ${shortDate(d.guidance.nextMeeting)}` : ''}{d.guidance.followUp ? ` · takip ${shortDate(d.guidance.followUp)}` : ''}</p>
      <Link className="pk-btn" to={d.guidance.to} onClick={closePeek}>Rehberlik dosyasını aç</Link></section>}
    <div className="pk-actions">{d.student.classId && <PeekLink kind="class" id={d.student.classId} keep className="pk-btn ghost">{d.student.className} şubesine bak</PeekLink>}
      <Link className="pk-btn ghost" to={`/reports?tab=ogrenci&studentId=${encodeURIComponent(d.student.id)}`} onClick={closePeek}><Printer size={15} /> Karne</Link>
      {d.view?.canRefer && <Link className="pk-btn ghost" to={`/rehberime-yaz?ogrenci=${encodeURIComponent(d.student.id)}`} onClick={closePeek}>Rehbere bildir</Link>}</div>
  </>;
}

function ClassBody({ d }: { d: any }) {
  const change = d.success != null && d.previous != null ? Math.round((d.success - d.previous) * 10) / 10 : null;
  const sorted = [...d.students].sort((a: any, b: any) => (a.success ?? 999) - (b.success ?? 999));
  return <>
    <header className="pk-title"><h2>{d.class.name}</h2><p>{d.class.studentCount} öğrenci{d.class.guidanceTeacher ? ` · Rehber: ${d.class.guidanceTeacher}` : ''}{d.exam ? ` · ${d.exam.title}` : ''}</p>
      {d.view.restricted && <p className="pk-scope">Yalnız sizin dersiniz: {(d.view.subjects || []).join(', ')}</p>}</header>
    <div className="pk-stats">
      <div><small>Şube başarısı</small><strong>{pct(d.success)}</strong><em>{change == null ? 'önceki sınav yok' : `öncekine göre ${signed(change)}`}</em></div>
      <div><small>{d.class.gradeLevel}. sınıflar ort.</small><strong>{pct(d.gradeAvg)}</strong><em>{d.success != null && d.gradeAvg != null ? (d.success >= d.gradeAvg ? 'ortalamanın üstünde' : 'ortalamanın altında') : ''}</em></div>
      <div><small>Dikkat</small><strong>{d.attention.dropping.length + d.attention.missedLast.length}</strong><em>düşen / girmeyen</em></div>
    </div>
    <Suggestions items={d.suggestions} />
    {d.subjects.length > 0 && <section className="pk-sec"><h3>Dersler <small>çizgi {d.class.gradeLevel}. sınıflar ortalaması</small></h3>
      <ul className="pk-rows">{d.subjects.map((s: any) => <li key={s.name}><span>{s.name}</span><Bar value={s.success} avg={s.gradeAvg} /><strong>{pct(s.success)}</strong><em /></li>)}</ul></section>}
    {d.outcomes.length > 0 && <section className="pk-sec"><h3>Destek gereken kazanımlar</h3>
      <ul className="pk-list">{d.outcomes.map((o: any) => <li key={o.id}><strong>{o.code}</strong> {o.title}<small>{o.needing} öğrenci · {pct(o.success)}</small></li>)}</ul></section>}
    <section className="pk-sec"><h3>Öğrenciler <small>en çok destek isteyen üstte</small></h3>
      <ul className="pk-people">{sorted.map((s: any) => <li key={s.id}><PeekLink kind="student" id={s.id} keep>{s.name}</PeekLink>
        <span className={`pk-chip ${tone(s.success)}`}>{s.tookLast === false ? 'girmedi' : pct(s.success)}</span>
        {s.change != null ? <em className={s.change >= 0 ? 'up' : 'down'}>{signed(s.change)}</em> : <em />}
        {s.absent30 > 0 ? <small>{s.absent30} gün yok</small> : <small />}</li>)}</ul></section>
  </>;
}

function GradeBody({ d }: { d: any }) {
  return <>
    <header className="pk-title"><h2>{d.gradeLevel}. sınıflar</h2><p>{d.classes.length} şube · {d.studentCount} öğrenci{d.exam ? ` · ${d.exam.title}` : ''}</p></header>
    <div className="pk-stats"><div><small>Düzey başarısı</small><strong>{pct(d.success)}</strong><em>son sınav</em></div></div>
    <Suggestions items={d.suggestions} />
    <section className="pk-sec"><h3>Şubeler <small>çizgi düzey ortalaması</small></h3>
      <ul className="pk-rows">{d.classes.map((c: any) => <li key={c.id}><PeekLink kind="class" id={c.id} keep>{c.name}</PeekLink><Bar value={c.success} avg={d.success} /><strong>{pct(c.success)}</strong>{c.change != null ? <em className={c.change >= 0 ? 'up' : 'down'}>{signed(c.change)}</em> : <em />}</li>)}</ul></section>
    {d.outcomes.length > 0 && <section className="pk-sec"><h3>Destek gereken kazanımlar</h3>
      <ul className="pk-list">{d.outcomes.map((o: any) => <li key={o.id}><strong>{o.code}</strong> {o.title}<small>{o.needing} öğrenci · {pct(o.success)}</small></li>)}</ul></section>}
  </>;
}

function TeacherBody({ d }: { d: any }) {
  return <>
    <header className="pk-title"><h2>{d.teacher.name}</h2><p>{d.teacher.role === 'GUIDANCE_TEACHER' ? 'Rehber öğretmen' : 'Öğretmen'}{d.self ? ' · sizin kartınız' : ''}</p></header>
    <div className="pk-stats">
      <div><small>Ders · şube</small><strong>{d.lessons.length}</strong><em>{[...new Set(d.lessons.map((l: any) => l.subject))].join(', ') || '—'}</em></div>
      <div><small>Destek grubu</small><strong>{d.supportGroups.length}</strong><em>{d.supportGroups.reduce((s: number, g: any) => s + g.studentCount, 0)} öğrenci</em></div>
      <div><small>Yoklama</small><strong>{d.attendance.taken30}</strong><em>son 30 gün</em></div>
    </div>
    <Suggestions items={d.suggestions} />
    {d.lessons.length > 0 && <section className="pk-sec"><h3>Şubelerindeki gidişat <small>kendi dersi, son 3 sınav</small></h3>
      <ul className="pk-lessons">{d.lessons.map((l: any) => <li key={l.classId + l.subject}><PeekLink kind="class" id={l.classId} keep>{l.className}</PeekLink><span>{l.subject}</span>
        <span className="pk-mini">{l.points.length ? l.points.map((p: any, i: number) => <b key={i} className={tone(p.success)} title={`${p.title}: ${pct(p.success)}`}>{pct(p.success)}</b>) : <small>sonuç yok</small>}</span>
        <em className={`pk-trend ${l.trend || ''}`}>{l.trend ? TREND[l.trend][1] : null}</em></li>)}</ul></section>}
    {d.guidanceClasses.length > 0 && <section className="pk-sec"><h3>Rehberlik şubeleri</h3><p className="pk-inline">{d.guidanceClasses.map((c: any) => <PeekLink key={c.id} kind="class" id={c.id} keep>{c.name}</PeekLink>)}</p></section>}
    {d.supportGroups.length > 0 && <section className="pk-sec"><h3>Yürüttüğü destek grupları</h3><ul className="pk-list">{d.supportGroups.map((g: any) => <li key={g.title}><strong>{g.title}</strong><small>{g.studentCount} öğrenci</small></li>)}</ul></section>}
  </>;
}

/** The one panel, mounted once in the layout. */
export function PeekHost() {
  const [s, setS] = useState<PeekTarget[]>(stack);
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState('');
  useEffect(() => { listeners.add(setS); return () => { listeners.delete(setS); }; }, []);
  const top = s[s.length - 1];
  useEffect(() => {
    if (!top) { setData(null); return; }
    let live = true; setData(null); setError('');
    api<any>(`/api/v2/cards/${top.kind}/${encodeURIComponent(top.id)}`).then((r) => { if (live) setData(r); }).catch((e: any) => { if (live) setError(e?.message || 'Özet açılamadı.'); });
    return () => { live = false; };
  }, [top?.kind, top?.id]);
  useEffect(() => { if (!top) return; const k = (e: KeyboardEvent) => { if (e.key === 'Escape') closePeek(); }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [Boolean(top)]);
  if (!top) return null;
  const ok = data && data.kind === top.kind;
  return <div className="pk-layer" onClick={closePeek}>
    <aside className="pk" role="dialog" aria-modal="true" aria-label={KIND_TITLE[top.kind]} onClick={(e) => e.stopPropagation()}>
      <div className="pk-bar-top">{s.length > 1 ? <button type="button" className="pk-icon" onClick={back} aria-label="Geri"><ArrowLeft size={18} /></button> : <span />}
        <span className="pk-kind">{KIND_TITLE[top.kind]}</span>
        <button type="button" className="pk-icon" onClick={closePeek} aria-label="Kapat"><X size={18} /></button></div>
      <div className="pk-body">
        {error && <div className="alert error" role="alert">{error}</div>}
        {!error && !ok && <p className="pk-wait">Özet hazırlanıyor…</p>}
        {ok && top.kind === 'student' && <StudentBody d={data} />}
        {ok && top.kind === 'class' && <ClassBody d={data} />}
        {ok && top.kind === 'grade' && <GradeBody d={data} />}
        {ok && top.kind === 'teacher' && <TeacherBody d={data} />}
      </div>
    </aside>
  </div>;
}

