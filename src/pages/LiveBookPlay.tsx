import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth';
import { Immersive } from '../components/livebook/Immersive';
import { LabFrame } from '../components/livebook/LabFrame';
import { LiveBookReader, type PublicBook, type ReaderHandle, type TapResult } from '../components/livebook/LiveBookReader';
import { setSound, soundOn, unlockAudio } from '../components/livebook/sounds';

/**
 * Canlı Kitap, one book (owner, 9 Dec 2026). A student opens a book their class was given as homework (from the
 * notification's link); their finished book becomes evidence of the outcome. Staff read the same book (nothing goes to a
 * karne for them); the platform editor approves a book in review here; a teacher or manager gives it to a class.
 */
type Card = { id: string; title: string; summary?: string; status: string; gradeLevel: number; outcome: { code: string; title: string }; due?: string | null; book: PublicBook; canApprove?: boolean; canAssign?: boolean };

export function LiveBookPlay() {
  const { id = '' } = useParams();
  const { user } = useAuth();
  const [book, setBook] = useState<Card | null>(null);
  const [runId, setRunId] = useState('');
  const [error, setError] = useState('');
  const [page, setPage] = useState<[number, number]>([0, 0]);
  const [summary, setSummary] = useState<any>(null);
  const [sound, setSoundState] = useState(soundOn);
  const reader = useRef<ReaderHandle>(null);
  const firstName = user?.role === 'STUDENT' ? String(user?.display_name || '').trim().split(/\s+/)[0] : 'Öğrenci';

  useEffect(() => {
    let live = true;
    api<any>(`/api/live-books/${encodeURIComponent(id)}`).then(async (r) => {
      if (!live) return; setBook(r.book);
      const run = await api<any>(`/api/live-books/${encodeURIComponent(id)}/runs`, { method: 'POST', body: '{}' });
      if (live) setRunId(run.runId);
    }).catch((e) => setError(e?.message || 'Kitap açılamadı.'));
    return () => { live = false; };
  }, [id]);

  const onTap = useCallback(async (taskId: string, choiceId: string): Promise<TapResult> => {
    if (!runId) throw new Error('Okuma başlamadı.');
    return api<TapResult>(`/api/live-books/runs/${runId}/tap`, { method: 'POST', body: JSON.stringify({ taskId, choiceId }) });
  }, [runId]);
  const finish = async () => { try { const r = await api<any>(`/api/live-books/runs/${runId}/finish`, { method: 'POST', body: '{}' }); setSummary(r.summary); } catch (e: any) { setError(e?.message || 'Kaydedilemedi.'); } };
  const approve = async () => { try { await api(`/api/live-books/${encodeURIComponent(id)}/approve`, { method: 'POST', body: '{}' }); setBook((b) => b && { ...b, status: 'APPROVED', canApprove: false }); } catch (e: any) { setError(e?.message || 'Onaylanamadı.'); } };
  const back = user?.role === 'STUDENT' ? '/notifications' : book?.book.lab ? '/kesif-lablar' : '/canli-kitaplar';
  const [labDone, setLabDone] = useState(false);
  const atEnd = book?.book.lab ? labDone : page[1] > 0 && page[0] >= page[1] - 2;
  // owner, 15 Dec 2026: the book and the lab open over the whole screen. A student leaves to where they came from;
  // staff close the cover and find the approve / assign / report boxes on the page under it.
  const navigate = useNavigate();
  const [cover, setCover] = useState(true);
  const leave = () => { if (user?.role === 'STUDENT') navigate(back); else setCover(false); };
  const kind = book?.book.lab ? 'Keşif Lab' : 'Canlı Kitap';
  const soundBtn = <button type="button" className="imm-btn" onClick={() => { const v = !sound; setSound(v); setSoundState(v); if (v) unlockAudio(); }} aria-pressed={sound}>{sound ? '🔊' : '🔇'}<span> Ses</span></button>;
  const done = summary && <div className="imm-note" role="status">{book?.book.lab ? 'Laboratuvar bitti!' : 'Kitap bitti!'} {summary.done}/{summary.tasks} görevi tamamladın{user?.role === 'STUDENT' ? `, ${summary.firstTry} tanesini ilk denemede buldun. +${summary.xp} XP` : ' (önizleme: karneye yazılmaz)'}.
    <div style={{ marginTop: 8 }}><button type="button" className="imm-btn primary" onClick={leave}>Tamam</button></div></div>;
  if (book && cover) return <Immersive theme={book.book.lab ? 'lab' : 'book'} eyebrow={`${kind} · ${book.outcome.code}${book.due ? ` · teslim ${book.due.split('-').reverse().join('.')}` : ''}`} title={book.title}
    onClose={leave} closeLabel={user?.role === 'STUDENT' ? 'Çık' : 'Kapat'} tools={book.book.lab ? undefined : soundBtn}>
    {error && <div className="imm-note" role="alert">{error}</div>}
    {book.book.lab ? <>
      <LabFrame fill book={book.book} onTap={onTap} onAllDone={() => setLabDone(true)} />
      {atEnd && !summary && <div className="imm-dock"><button type="button" className="imm-btn primary" onClick={finish}>Laboratuvarı bitir ✓</button></div>}
    </> : <>
      <LiveBookReader ref={reader} book={book.book} name={firstName} onTap={onTap} onPage={(i, n) => setPage([i, n])} />
      <div className="lb-hint">Sayfayı köşesinden tutup çek · resimlere dokun</div>
      <div className="lb-nav">
        <button onClick={() => reader.current?.prev()} aria-label="Önceki sayfa">←<span className="lb-wide"> Önceki</span></button>
        <span>{page[1] ? `${page[0] + 1} / ${page[1]}` : ''}</span>
        <button onClick={() => reader.current?.next()} aria-label="Sonraki sayfa"><span className="lb-wide">Sonraki </span>→</button>
        {atEnd && !summary && <button className="primary" onClick={finish}>Kitabı bitir ✓</button>}
      </div>
    </>}
    {done}
  </Immersive>;

  return <div className="page" style={{ display: 'grid', gap: 14, maxWidth: 1180, margin: '0 auto' }}>
    <div className="page-head"><div><span className="eyebrow">{book?.book.lab ? 'Keşif Lab' : 'Canlı Kitap'}{book ? ` · ${book.outcome.code}` : ''}{book?.due ? ` · teslim ${book.due.split('-').reverse().join('.')}` : ''}</span><h1>{book?.title || 'Kitap'}</h1>
      {book && <p className="muted" style={{ margin: 0 }}>{book.outcome.title}</p>}</div>
      <Link to={back} className="secondary">{user?.role === 'STUDENT' ? 'Bildirimlere dön' : book?.book.lab ? 'Keşif Lab' : 'Canlı Kitaplar'}</Link></div>
    {error && <div className="alert error" role="alert">{error}</div>}
    {book?.canApprove && <div className="alert" role="status" style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
      <span>Bu kitap incelemede. Önizleyip uygunsa onaylayın; onaydan sonra öğretmenler sınıflarına ödev olarak verebilir.</span>
      <button className="primary" onClick={approve}>Onayla</button></div>}
    {book && <div><button type="button" className="primary" onClick={() => setCover(true)}>{book.book.lab ? 'Laboratuvarı tam ekranda aç' : 'Kitabı tam ekranda aç'}</button></div>}
    {book?.canAssign && <AssignBox bookId={book.id} />}
    {book && user?.role !== 'STUDENT' && book.status === 'APPROVED' && <ReportBox bookId={book.id} />}
    {book?.book.lab && <div style={{ display: 'grid', gap: 10 }}>
      <LabFrame book={book.book} onTap={onTap} onAllDone={() => setLabDone(true)} />
      {atEnd && !summary && <div className="lb-nav"><button className="primary" onClick={finish}>Laboratuvarı bitir ✓</button></div>}
    </div>}
    {book && !book.book.lab && <div className="lb-wrap">
      <LiveBookReader ref={reader} book={book.book} name={firstName} onTap={onTap} onPage={(i, n) => setPage([i, n])} />
      <div className="lb-hint">Sayfayı köşesinden tutup çek · resimlere dokun</div>
      <div className="lb-nav">
        <button onClick={() => reader.current?.prev()}>← Önceki</button>
        <span>{page[1] ? `${page[0] + 1} / ${page[1]}` : ''}</span>
        <button onClick={() => reader.current?.next()}>Sonraki →</button>
        <button onClick={() => { const v = !sound; setSound(v); setSoundState(v); if (v) unlockAudio(); }}>{sound ? '🔊 Ses açık' : '🔇 Ses kapalı'}</button>
        {atEnd && !summary && <button className="primary" onClick={finish}>Kitabı bitir ✓</button>}
      </div>
    </div>}
    {summary && <div className="alert" role="status">{book?.book.lab ? 'Laboratuvar bitti!' : 'Kitap bitti!'} {summary.done}/{summary.tasks} görevi tamamladın{user?.role === 'STUDENT' ? `, ${summary.firstTry} tanesini ilk denemede buldun. +${summary.xp} XP` : ' (önizleme: karneye yazılmaz)'}.</div>}
  </div>;
}

function AssignBox({ bookId }: { bookId: string }) {
  const [classes, setClasses] = useState<{ id: string; name: string; due: string | null }[]>([]);
  const [cls, setCls] = useState(''); const [due, setDue] = useState(''); const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false);
  useEffect(() => { api<any>(`/api/live-books/${encodeURIComponent(bookId)}/classes`).then((r) => setClasses(r.classes || [])).catch(() => setClasses([])); }, [bookId]);
  if (!classes.length) return null;
  const give = async () => { setBusy(true); setMsg('');
    try { const r = await api<any>(`/api/live-books/${encodeURIComponent(bookId)}/assign`, { method: 'POST', body: JSON.stringify({ classId: cls, dueDate: due }) });
      setMsg(r.updated ? 'Teslim tarihi güncellendi.' : `Ödev verildi; ${r.notified} öğrenciye bildirim gitti.`); setClasses((c) => c.map((x) => (x.id === cls ? { ...x, due } : x))); }
    catch (e: any) { setMsg(e?.message || 'Ödev verilemedi.'); }
    setBusy(false); };
  return <div className="card" style={{ display: 'flex', gap: 10, alignItems: 'end', flexWrap: 'wrap' }}>
    <label style={{ display: 'grid', gap: 4 }}><span className="muted">Sınıf</span><select value={cls} onChange={(e) => setCls(e.target.value)}><option value="">Seçin</option>{classes.map((c) => <option key={c.id} value={c.id}>{c.name}{c.due ? ` (verildi: ${c.due})` : ''}</option>)}</select></label>
    <label style={{ display: 'grid', gap: 4 }}><span className="muted">Teslim tarihi</span><input type="date" value={due} onChange={(e) => setDue(e.target.value)} /></label>
    <button className="primary" disabled={!cls || !due || busy} onClick={give}>Ödev olarak ver</button>
    {msg && <span role="status">{msg}</span>}
  </div>;
}

function ReportBox({ bookId }: { bookId: string }) {
  const [r, setR] = useState<{ students: number; tasks: { id: string; prompt: string; answered: number; firstTry: number }[] } | null>(null);
  useEffect(() => { api<any>(`/api/live-books/${encodeURIComponent(bookId)}/report`).then((x) => setR(x.report)).catch(() => setR(null)); }, [bookId]);
  if (!r || !r.students) return null;
  return <details className="card"><summary><strong>Sınıf raporu</strong> · {r.students} öğrenci bitirdi</summary>
    <div style={{ overflowX: 'auto' }}><table className="table" style={{ marginTop: 10 }}><thead><tr><th>Görev</th><th>Bitiren</th><th>İlk denemede</th></tr></thead>
      <tbody>{r.tasks.map((t) => <tr key={t.id}><td>{t.prompt}</td><td>{t.answered}</td><td>%{t.firstTry}</td></tr>)}</tbody></table></div></details>;
}
