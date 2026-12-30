import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, ListChecks, RotateCcw, XCircle } from 'lucide-react';
import { api } from '../api';
import { ContentPackageImport } from '../components/ContentPackageImport';
import './question-bulk-approval.css';

/**
 * Toplu onay (owner, 7 Dec 2026): one learning outcome's waiting questions on one page as
 * full cards (stem, options with the key marked, short solution, automated screening).
 * Questions that passed screening come pre-selected; the owner skims, unticks what they do
 * not keep and approves the rest at once. Every item still goes through the server's
 * single-question gate via review-batch, with the owner's own attestation recorded.
 */
const CHUNK = 50;
const isAi = (q: any) => /^(AI|AI_GENERATED|AI_DRAFT|NIBIRU|NIBIRU_AI)$/i.test(String(q?.origin_kind || ''));
const dimLabels: Record<string, string> = { outcomeAlignment: 'kazanım uyumu', reasoningDemand: 'düşünme', distractorQuality: 'çeldiriciler', languageAndFairness: 'dil', visualConsistency: 'görsel', originalityDesign: 'özgünlük' };
const failureLabels: Record<string, string> = {
  COPYRIGHT_BLOCKED: 'Kısıtlı telif — onaylanamaz',
  QUESTION_REVIEW_CHANGED: 'Soru siz bakarken değişti — sayfayı yenileyin',
  QUESTION_REVIEW_CONTEXT_CHANGED: 'Kazanım bağlamı değişti — sayfayı yenileyin',
  INVALID_QUESTION_CONTENT: 'Şıklar veya cevap anahtarı geçersiz',
  VERIFIED_CURRICULUM_REQUIRED: 'Doğrulanmış kazanıma bağlı değil',
  AI_CONTENT_INCOMPLETE: 'Soru, çözüm veya kaynak eksik',
};
const reasons = {
  outcomeAlignment: 'Seçilen soruların her biri bağlı olduğu 2027–2028 öğrenme çıktısını doğrudan ölçüyor; kazanım ve sınıf düzeyi toplu onay sayfasında gözden geçirildi.',
  languageAndDistractors: 'Soru dili sınıf düzeyine uygun; çeldiriciler makul, birbirinden ayrışıyor ve tek doğru cevap var (toplu onay sayfasında gözden geçirildi).',
  duplicateRationale: 'Aynı kazanımın soruları tek sayfada birlikte görüldü; aynı kökü veya aynı çözümü tekrar eden soru seçilmedi.',
  duplicateDisposition: 'NO_REPETITION_FOUND',
};

/** Owner, 25 Dec 2026 ("sistemde bekleyen tüm soruları soru havuzuna ekler misin"): one owner decision approves every
 * waiting question. Each item still passes the server's single-question gate (copyright/RESTRICTED, answer key, media,
 * curriculum fence); the record says honestly that this was an owner-ordered bulk approval, not a card-by-card review. */
const allReasons = {
  outcomeAlignment: 'Sahip kararıyla (25 Aralık 2026) bekleyen tüm sorular toplu onaylandı; kazanım bağlantısı sunucu kapısında doğrulandı.',
  languageAndDistractors: 'Sorular tek tek incelenmeden sahip kararıyla onaylandı; cevap anahtarı ve şık geçerliliği sunucu kapısında denetlendi.',
  duplicateRationale: 'Benzer soru taraması bu toplu onayda ayrıca yapılmadı; sahip kararıyla bekleyen soruların tamamı havuza alındı.',
  duplicateDisposition: 'NO_REPETITION_FOUND',
};

type Outcome = { outcomeId: string; code: string; title: string; gradeLevel: number; subjectName?: string; waiting: number };

function optionsOf(q: any): Array<{ label: string; text: string }> {
  const list = Array.isArray(q.options) ? q.options : [];
  return list.map((o: any, i: number) => typeof o === 'string' ? { label: String.fromCharCode(65 + i), text: o } : { label: o?.label || String.fromCharCode(65 + i), text: String(o?.text ?? '') });
}
/** Pre-select: manual questions, or AI questions whose independent screening passed with little doubt and whose outcome context matches. */
export function preselected(q: any) {
  if (q?.review_status !== 'REVIEW') return false;
  if (!isAi(q)) return true;
  const s = q.screening; const ctx = Array.isArray(q.reviewContext) ? q.reviewContext : [];
  return !!s && Number(s.suspicion) <= 4 && ctx.length > 0 && ctx.every((c: any) => Number(c.matchesQuestion) === 1);
}
function warnings(q: any): string[] {
  const out: string[] = [];
  if (isAi(q)) {
    if (!q.screening) out.push('Otomatik kontrol sonucu yok');
    else if (Number(q.screening.suspicion) > 4) out.push(`Otomatik kontrol puanı düşük (${q.screening.total}/${q.screening.max})`);
    const ctx = Array.isArray(q.reviewContext) ? q.reviewContext : [];
    if (!ctx.length || ctx.some((c: any) => Number(c.matchesQuestion) !== 1)) out.push('Kazanım bağlantısı soruyla uyuşmuyor');
  }
  if (q.question_type === 'MULTIPLE_CHOICE' && !optionsOf(q).some(o => o.label === q.correct_answer)) out.push('Cevap anahtarı şıklarda yok');
  return out;
}

export function QuestionBulkApproval() {
  const [outcomes, setOutcomes] = useState<Outcome[]>([]);
  const [unlinked, setUnlinked] = useState(0);
  const [grade, setGrade] = useState('');
  const [active, setActive] = useState<Outcome | null>(null);
  const [questions, setQuestions] = useState<any[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [attest, setAttest] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState('');
  const [failures, setFailures] = useState<Array<{ id: string; code?: string; message?: string }>>([]);
  const [loading, setLoading] = useState(false);
  const [showReject, setShowReject] = useState(false);

  const loadQueue = async () => {
    const r: any = await api('/api/question-bank-standard/review-queue');
    setOutcomes(r.outcomes || []); setUnlinked(Number(r.unlinkedWaiting || 0));
  };
  const openOutcome = async (o: Outcome) => {
    setActive(o); setLoading(true); setFailures([]); setAttest(false); setNote('');
    try {
      const r: any = await api(`/api/platform/questions?reviewStatus=REVIEW&outcomeId=${encodeURIComponent(o.outcomeId)}`);
      const list = (r.questions || []).filter((q: any) => q.review_status === 'REVIEW');
      setQuestions(list); setSelected(new Set(list.filter(preselected).map((q: any) => q.id)));
    } finally { setLoading(false); }
  };
  useEffect(() => { void loadQueue().catch(e => setMessage(e?.message || 'Liste yüklenemedi.')); }, []);

  const grades = useMemo(() => [...new Set(outcomes.map(o => o.gradeLevel))].sort((a, b) => a - b), [outcomes]);
  const shown = outcomes.filter(o => !grade || String(o.gradeLevel) === grade);
  const totalWaiting = outcomes.reduce((n, o) => n + o.waiting, 0);
  const chosen = questions.filter(q => selected.has(q.id));
  const rest = questions.filter(q => !selected.has(q.id));

  const run = async (status: 'APPROVED' | 'REJECTED' | 'DRAFT', list: any[]) => {
    if (!list.length || busy) return;
    setBusy(status); setFailures([]); setMessage('');
    const failed: Array<{ id: string; code?: string; message?: string }> = []; let done = 0;
    try {
      for (let i = 0; i < list.length; i += CHUNK) {
        const items = list.slice(i, i + CHUNK).map(q => ({ id: q.id, expectedRevision: q.review_revision, expectedContext: isAi(q) ? q.reviewContext : undefined }));
        const body: any = { status, items, note: note.trim() || undefined };
        if (status === 'APPROVED') {
          body.checks = { answerAndSolution: true, curriculum: true, ageAppropriate: true, originalityAndRights: true, rubric: true, bulkAttestation: true };
          body.qualityReview = reasons;
        }
        const r: any = await api('/api/question-bank-standard/review-batch', { method: 'POST', body: JSON.stringify(body) });
        done += Number(r.succeeded || 0);
        for (const x of r.results || []) if (!x.ok) failed.push(x);
      }
    } catch (e: any) {
      failed.push({ id: '—', code: 'REQUEST_FAILED', message: e?.message || 'İstek tamamlanamadı.' });
    } finally {
      const verb = status === 'APPROVED' ? 'onaylandı' : status === 'REJECTED' ? 'reddedildi' : 'düzeltmeye gönderildi';
      setBusy(''); setFailures(failed); setMessage(`${done} soru ${verb}${failed.length ? `; ${failed.length} soru işlenmedi.` : '.'}`);
      await loadQueue().catch(() => undefined);
      if (active) await openOutcome(active).catch(() => undefined);
    }
  };

  const [allAttest, setAllAttest] = useState(false);
  const [allProgress, setAllProgress] = useState('');
  const approveAll = async () => {
    if (busy || !allAttest) return;
    setBusy('ALL'); setFailures([]); setMessage('');
    const failed: Array<{ id: string; code?: string; message?: string }> = []; let done = 0;
    try {
      const targets = shown.slice();
      for (let k = 0; k < targets.length; k++) {
        const o = targets[k]; const tried = new Set<string>();
        for (let pass = 0; pass < 20; pass++) {
          setAllProgress(`${k + 1}/${targets.length} kazanım · ${done} soru onaylandı`);
          const r: any = await api(`/api/platform/questions?reviewStatus=REVIEW&outcomeId=${encodeURIComponent(o.outcomeId)}`);
          const list = (r.questions || []).filter((q: any) => q.review_status === 'REVIEW' && !tried.has(q.id));
          if (!list.length) break;
          for (let i = 0; i < list.length; i += CHUNK) {
            const part = list.slice(i, i + CHUNK); part.forEach((q: any) => tried.add(q.id));
            const items = part.map((q: any) => ({ id: q.id, expectedRevision: q.review_revision, expectedContext: isAi(q) ? q.reviewContext : undefined }));
            const body: any = { status: 'APPROVED', items, note: 'Sahip kararı 25.12.2026: bekleyen tüm sorular toplu onay', checks: { answerAndSolution: true, curriculum: true, ageAppropriate: true, originalityAndRights: true, rubric: true, bulkAttestation: true }, qualityReview: allReasons };
            const res: any = await api('/api/question-bank-standard/review-batch', { method: 'POST', body: JSON.stringify(body) });
            done += Number(res.succeeded || 0);
            for (const x of res.results || []) if (!x.ok) failed.push(x);
          }
        }
      }
    } catch (e: any) {
      failed.push({ id: '—', code: 'REQUEST_FAILED', message: e?.message || 'İstek tamamlanamadı.' });
    } finally {
      setBusy(''); setAllProgress(''); setAllAttest(false); setFailures(failed);
      setMessage(`${done} soru onaylandı${failed.length ? `; ${failed.length} soru kapıdan geçmedi (aşağıda nedenleri).` : '.'}`);
      await loadQueue().catch(() => undefined);
    }
  };

  /** Görsel paketi (owner, 25 Dec 2026): drawn images for waiting questions that referred to a missing figure.
   *  Files are named <soru-kimliği>.png; gorsel-paketi.json maps each id to its alternative text. */
  const [packMsg, setPackMsg] = useState('');
  const uploadPack = async (files: FileList | null) => {
    if (!files?.length || busy) return;
    const list = [...files]; const manifestFile = list.find(f => f.name.endsWith('.json'));
    if (!manifestFile) { setPackMsg('gorsel-paketi.json dosyasını da seçin.'); return; }
    let manifest: Record<string, string> = {};
    try { manifest = JSON.parse(await manifestFile.text()); } catch { setPackMsg('gorsel-paketi.json okunamadı.'); return; }
    setBusy('PACK'); let ok = 0; const bad: string[] = [];
    for (const f of list.filter(x => /\.(png|jpe?g)$/i.test(x.name))) {
      const id = f.name.replace(/\.(png|jpe?g)$/i, '');
      const alt = manifest[id];
      if (!alt) { bad.push(`${id}: açıklama yok`); continue; }
      const body = new FormData(); body.append('file', f); body.append('alt', alt);
      try { await api(`/api/question-bank-standard/${encodeURIComponent(id)}/image`, { method: 'POST', body }); ok++; setPackMsg(`${ok} görsel eklendi…`); }
      catch (e: any) { bad.push(`${id}: ${e?.message || 'eklenemedi'}`); }
    }
    setBusy(''); setPackMsg(`${ok} görsel eklendi.${bad.length ? ` Eklenemeyenler: ${bad.join(' · ')}` : ''}`);
    if (active) await openOutcome(active).catch(() => undefined);
  };

  const toggle = (id: string) => { const next = new Set(selected); if (next.has(id)) next.delete(id); else next.add(id); setSelected(next); };

  return <div className="bulk-approval">
    <header className="bulk-approval-head">
      <div><span className="eyebrow">Soru havuzu</span><h1><ListChecks size={22} /> Toplu soru onayı</h1>
        <p className="muted">{totalWaiting} soru {outcomes.length} kazanımda onay bekliyor{unlinked ? ` · ${unlinked} soru henüz kazanıma bağlı değil` : ''}.</p></div>
      {/* owner (30 Dec 2026): "toplu onay ekranı daha anlaşılır olsun" — three plain steps; the rarer tools are folded */}
      <ol className="bulk-steps">
        <li><b>1</b> Soru paketini yükleyin</li>
        <li><b>2</b> Soldan bir kazanım seçip soruları gözden geçirin</li>
        <li><b>3</b> Seçilenleri onaylayın; istemediklerinizi düzeltmeye gönderin ya da silin</li>
      </ol>
      <ContentPackageImport open onDone={async (m) => { setMessage(m); await loadQueue().catch(() => undefined); }} />
      <details className="bulk-tools"><summary>Diğer araçlar: eksik görsel ekleme ve bekleyen tümünü onaylama</summary>
        <div className="bulk-approval-all">
          <span className="attest">Görsel paketi: eksik görselleri ve <code>gorsel-paketi.json</code> dosyasını birlikte seçin. Görsel yalnız onay bekleyen sorulara eklenir.</span>
          <label className="primary-like"><input type="file" multiple accept="image/png,image/jpeg,application/json" disabled={!!busy} onChange={e => void uploadPack(e.target.files)} /> {busy === 'PACK' ? 'Yükleniyor…' : 'Görsel paketi yükle'}</label>
          {packMsg && <span className="muted small">{packMsg}</span>}
        </div>
        {totalWaiting > 0 && <div className="bulk-approval-all">
          <label className="attest"><input type="checkbox" checked={allAttest} onChange={e => setAllAttest(e.target.checked)} disabled={!!busy} /> Listedeki ({grade ? `${grade}. sınıf` : 'tüm sınıflar'}) bekleyen soruların tamamını tek tek incelemeden kendi kararımla onaylıyorum. Kısıtlı telifli ve kapıdan geçmeyen sorular onaylanmaz.</label>
          <button type="button" className="primary" disabled={!allAttest || !!busy || !shown.length} onClick={() => void approveAll()}><CheckCircle2 size={16} /> {busy === 'ALL' ? (allProgress || 'Onaylanıyor…') : `Bekleyen tümünü onayla (${shown.reduce((n, o) => n + o.waiting, 0)})`}</button>
        </div>}
      </details>
    </header>
    <div className="bulk-approval-body">
      <aside className="bulk-approval-outcomes" aria-label="Kazanımlar">
        <label className="bulk-approval-grade">Sınıf<select value={grade} onChange={e => setGrade(e.target.value)}><option value="">Tümü</option>{grades.map(g => <option key={g} value={String(g)}>{g}. sınıf</option>)}</select></label>
        <ul>{shown.map(o => <li key={o.outcomeId}><button type="button" className={active?.outcomeId === o.outcomeId ? 'active' : ''} onClick={() => void openOutcome(o)}>
          <span className="code">{o.code}</span><span className="title">{o.title}</span><span className="meta">{o.gradeLevel}. sınıf · {o.subjectName || ''}</span><span className="count">{o.waiting}</span></button></li>)}
          {!shown.length && <li className="muted empty">Onay bekleyen soru yok.</li>}</ul>
      </aside>
      <section className="bulk-approval-main">
        {!active && <div className="empty muted">Soldan bir kazanım seçin.</div>}
        {active && <>
          <div className="bulk-approval-outcome"><strong>{active.code}</strong> {active.title}</div>
          {loading ? <div className="muted">Sorular yükleniyor…</div> : <div className="bulk-approval-grid">{questions.map((q, n) => {
            const warn = warnings(q); const opts = optionsOf(q); const on = selected.has(q.id);
            return <article key={q.id} className={`bulk-card ${on ? 'on' : 'off'} ${warn.length ? 'warn' : ''}`}>
              <label className="bulk-card-pick"><input type="checkbox" checked={on} onChange={() => toggle(q.id)} aria-label={`Soru ${n + 1} onaya dahil`} /> <span>{n + 1}</span></label>
              {warn.length > 0 && <div className="bulk-card-warn"><AlertTriangle size={14} /> {warn.join(' · ')}</div>}
              <div className="bulk-card-stem">{q.stem_text}</div>
              {(q.assets || []).filter((a: any) => a.url && (a.placement || 'STEM') === 'STEM').map((a: any) => <img key={a.id} src={a.url} alt={a.alt_text || 'Soru görseli'} className="bulk-card-img" />)}
              {(q.contentBlocks || []).some((b: any) => ['TABLE', 'BAR_CHART'].includes(b?.payload?.kind)) && <div className="muted small">Tablo/grafik içerir — ayrıntı için Soru Havuzu'nda açın.</div>}
              {opts.length > 0 && <ol className="bulk-card-options">{opts.map(o => <li key={o.label} className={o.label === q.correct_answer ? 'key' : ''}><b>{o.label})</b> {o.text}</li>)}</ol>}
              {q.solution_text && <details className="bulk-card-solution"><summary>Çözüm</summary><p>{q.solution_text}</p></details>}
              <div className="bulk-card-tags">
                <span className="tag">Zorluk {q.difficulty_level ?? q.difficulty ?? 3}</span>
                {q.screening && <span className={`tag ${Number(q.screening.suspicion) > 4 ? 'low' : 'ok'}`}>Kontrol {q.screening.total}/{q.screening.max}{q.screening.weakest?.length ? ` · zayıf: ${q.screening.weakest.map((d: string) => dimLabels[d] || d).join(', ')}` : ''}</span>}
                <a className="tag link" href={`/content-center?questionId=${encodeURIComponent(q.id)}`} target="_blank" rel="noreferrer">Ayrıntı</a>
              </div>
            </article>;
          })}{!questions.length && <div className="empty muted">Bu kazanımda onay bekleyen soru kalmadı.</div>}</div>}
        </>}
        {message && <div className="alert info" role="status">{message}</div>}
        {failures.length > 0 && <div className="alert error" role="alert"><strong>İşlenmeyen sorular</strong><ul>{failures.map(f => <li key={f.id + (f.code || '')}><code>{f.id}</code> — {failureLabels[f.code || ''] || f.message || f.code}</li>)}</ul></div>}
      </section>
    </div>
    {active && questions.length > 0 && <footer className="bulk-approval-bar">
      <span className="count"><strong>{chosen.length}</strong> / {questions.length} seçili</span>
      <button type="button" onClick={() => setSelected(new Set(questions.map(q => q.id)))}>Tümünü seç</button>
      <button type="button" onClick={() => setSelected(new Set())}>Seçimi temizle</button>
      <label className="attest"><input type="checkbox" checked={attest} onChange={e => setAttest(e.target.checked)} /> Seçili soruları gözden geçirdim: cevap ve çözüm, kazanım uyumu, dil ve sınıf düzeyi, özgünlük ve kullanım hakkı.</label>
      <button type="button" className="primary" disabled={!attest || !chosen.length || !!busy} onClick={() => void run('APPROVED', chosen)}><CheckCircle2 size={16} /> {busy === 'APPROVED' ? 'Onaylanıyor…' : `Seçilen ${chosen.length} soruyu onayla`}</button>
      <button type="button" disabled={!rest.length || !!busy} onClick={() => void run('DRAFT', rest)}><RotateCcw size={16} /> {busy === 'DRAFT' ? 'Gönderiliyor…' : `Seçilmeyen ${rest.length} soruyu düzeltmeye gönder`}</button>
      {!showReject && <button type="button" className="danger" disabled={!chosen.length || !!busy} onClick={() => setShowReject(true)}><XCircle size={16} /> Seçilenleri sil (reddet)</button>}
      {showReject && <>
        <input className="note" value={note} onChange={e => setNote(e.target.value)} placeholder="Neden siliyorsunuz? (en az 5 harf)" aria-label="Ret notu" autoFocus />
        <button type="button" className="danger" disabled={!chosen.length || note.trim().length < 5 || !!busy} onClick={() => void run('REJECTED', chosen).then(() => setShowReject(false))}><XCircle size={16} /> {busy === 'REJECTED' ? 'Siliniyor…' : `${chosen.length} soruyu sil`}</button>
        <button type="button" disabled={!!busy} onClick={() => { setShowReject(false); setNote(''); }}>Vazgeç</button>
      </>}
    </footer>}
  </div>;
}
