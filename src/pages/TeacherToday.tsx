import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpenCheck, ClipboardList, Megaphone, MessageCircle, Scissors, Sparkles, UserCheck } from 'lucide-react';
import { api } from '../api';
import { useAuth } from '../auth';
import { PeekLink } from '../components/PeekCard';
import { lessonSentence } from '../components/LessonFlow';
import { MakeupSuggestions } from '../components/MakeupSuggestions';
import { BranchCorner } from '../components/BranchCorner';
import { WhileAway } from '../components/WhileAway';
import './teacher-bugun.css';

/**
 * Öğretmenin "Bugün" ekranı (owner, 1 Dec 2026: "bugün ekranında öğretmenin işini kolaylaştıracak işler olsun; 5/C'ye
 * tekrar geldiğinde sistem önceki dersinizde A'yı işlediniz, B'ye mi geçelim diye geçmiş bilgiyi anında versin").
 * Today's lessons are learned from the teacher's lesson attendance of past weeks (there is no timetable); each shows
 * what was taught last time in that class and opens the lesson attendance with one tap. Then: my classes (summary on
 * a tap), the quick ways to give work, and Nibiru's suggestions from the teacher's own summary.
 */
const todayIso = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
const hello = () => { const h = new Date().getHours(); return h < 11 ? 'Günaydın' : h < 18 ? 'İyi günler' : 'İyi akşamlar'; };
export const attendanceLink = (l: { classId: string; periodNo: number; subjectId?: string | null }, date: string) =>
  `/attendance?${new URLSearchParams({ classId: l.classId, date, sessionType: 'PERIOD', periodNo: String(l.periodNo), ...(l.subjectId ? { subjectId: l.subjectId } : {}) })}`;

function LessonCard({ l, date }: { l: any; date: string }) {
  const [ctx, setCtx] = useState<any>(null);
  useEffect(() => { let live = true; api<any>(`/api/school/lesson/context?${new URLSearchParams({ classId: l.classId, date, periodNo: String(l.periodNo), ...(l.subjectId ? { subjectId: l.subjectId } : {}) })}`).then((r) => live && setCtx(r)).catch(() => live && setCtx(null)); return () => { live = false; }; }, [l.classId, l.periodNo, date]);
  const next = ctx?.suggestion?.next;
  return <article className={`tt-lesson${l.taken ? ' done' : ''}`}>
    <div className="tt-lesson-top"><span className="tt-period">{l.periodNo}. ders</span><PeekLink kind="class" id={l.classId}>{l.className}</PeekLink><span className="tt-subject">{l.subject || ''}</span>{l.taken && <span className="tt-badge">Yoklama alındı</span>}</div>
    <p>{ctx?.last ? lessonSentence(ctx.last) : ctx ? 'Bu şubede bu dersin kazanımlı ilk yoklaması olacak.' : 'Geçen ders bilgisi yükleniyor…'}</p>
    {ctx?.last && <small>{ctx.last.absent.length ? `${ctx.last.absent.length} öğrenci o derste yoktu.` : 'O derste herkes vardı.'}{ctx.last.success != null ? ` Şube başarısı %${ctx.last.success}.` : ''}{next ? ` Sıradaki kazanım: ${next.code}.` : ''}</small>}
    <Link className="tt-go" to={attendanceLink(l, date)}><UserCheck size={16} /> {l.taken ? 'Yoklamayı aç' : 'Yoklamaya ve kazanıma geç'} <ArrowRight size={15} /></Link>
  </article>;
}

export function TeacherToday() {
  const { user } = useAuth();
  const date = todayIso();
  const [day, setDay] = useState<any>(null); const [card, setCard] = useState<any>(null); const [error, setError] = useState('');
  useEffect(() => { api<any>(`/api/school/lesson/my-day?date=${date}`).then(setDay).catch((e: any) => setError(e?.message || 'Gün bilgisi alınamadı.')); }, [date]);
  useEffect(() => { if (user?.id) api<any>(`/api/v2/cards/teacher/${encodeURIComponent(user.id)}`).then(setCard).catch(() => setCard(null)); }, [user?.id]);
  const lessons: any[] = day?.lessons || []; const classes: any[] = day?.classes || [];
  const waiting = lessons.filter((l) => !l.taken).length;
  const first = String(user?.display_name || '').split(/\s+/)[0];
  return <div className="tt">
    <header className="tt-head">
      <div><small>{new Date().toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' })}</small><h1>{hello()}{first ? `, ${first}` : ''}</h1>
        <p>{lessons.length ? `Bugün ${lessons.length} dersiniz görünüyor${waiting ? `, ${waiting} dersin yoklaması bekliyor` : ', hepsinin yoklaması alınmış'}.` : 'Bugünkü işleriniz ve şubeleriniz burada.'}</p></div>
      <div className="tt-quick">
        <Link to="/soru-havuzu/hazirla"><ClipboardList size={17} /> Ödev / sınav hazırla</Link>
        <Link to="/quick-tests"><Scissors size={17} /> PDF'ten hızlı test</Link>
        <Link to="/announcements"><Megaphone size={17} /> Duyuru</Link>
        <Link to="/rehberime-yaz"><MessageCircle size={17} /> Rehbere bildir</Link>
      </div>
    </header>
    {error && <div className="alert error">{error}</div>}
    <WhileAway />

    <section className="tt-sec" aria-labelledby="tt-lessons">
      <h2 id="tt-lessons"><BookOpenCheck size={19} /> Bugünkü derslerim</h2>
      {day && !lessons.length && <div className="tt-empty"><p>Ders programınızı henüz tanımıyorum. <strong>Ders yoklaması</strong> aldıkça hangi gün, hangi saatte, hangi şubeye girdiğinizi öğrenir ve o derste önceki konuyu size hatırlatırım.</p>
        {classes.length > 0 && <div className="tt-start">{classes.map((c) => <Link key={c.classId + c.subjectId} to={attendanceLink({ classId: c.classId, periodNo: 1, subjectId: c.subjectId }, date)}>{c.className} · {c.subject}</Link>)}</div>}</div>}
      <div className="tt-lessons">{lessons.map((l) => <LessonCard key={`${l.periodNo}-${l.classId}`} l={l} date={date} />)}</div>
    </section>

    <MakeupSuggestions />
    <BranchCorner />

    <div className="tt-two">
      <section className="tt-sec" aria-labelledby="tt-classes">
        <h2 id="tt-classes">Şubelerim</h2>
        {!classes.length && day && <p className="muted">Size atanmış şube görünmüyor. Kurum yöneticinizden ders ataması isteyin.</p>}
        <ul className="tt-classes">{(card?.lessons?.length ? card.lessons : classes.map((c) => ({ classId: c.classId, className: c.className, subject: c.subject, points: [], trend: null }))).map((l: any) => <li key={l.classId + l.subject}>
          <PeekLink kind="class" id={l.classId}>{l.className}</PeekLink><span>{l.subject}</span>
          <span className="tt-pts">{(l.points || []).map((p: any, i: number) => <b key={i} className={p.success == null ? '' : p.success >= 70 ? 'good' : p.success >= 50 ? 'mid' : 'low'}>{p.success == null ? '—' : `%${p.success}`}</b>)}</span>
          <em className={l.trend || ''}>{l.trend === 'up' ? 'Yükseliyor' : l.trend === 'down' ? 'Düşüyor' : l.trend === 'flat' ? 'Dengeli' : ''}</em></li>)}</ul>
        <PeekLink kind="teacher" id={user?.id || ''}>Benim özetim</PeekLink>
      </section>
      <section className="tt-sec tt-nibiru" aria-labelledby="tt-nibiru">
        <h2 id="tt-nibiru"><Sparkles size={18} /> Nibiru’nun önerileri</h2>
        <ol>{(card?.suggestions || []).map((s: any, i: number) => <li key={i} className={s.tone}>{s.text}{s.to && <Link to={s.to}>{s.label || 'Aç'}</Link>}</li>)}</ol>
        {!card && <p className="muted">Öneriler hazırlanıyor…</p>}
        <small>Şubelerinizdeki sınav ve yoklama verilerinden hesaplanır.</small>
      </section>
    </div>
  </div>;
}
