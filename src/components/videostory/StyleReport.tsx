import { useEffect, useState } from 'react';
import { api } from '../../api';

/**
 * Tarz raporu (owner, 14 Dec 2026: "öğrenciler izledikleri videoların en çok hangisinde gerçek kazanıma ulaşmış
 * bulabiliriz"). Platform editor only; counts and percentages, never names.
 */
type Line = { style: string; label: string; reached: number; notYet: number; noData: number; measuring: number; reachedRate: number | null };
type Style = Line & { pieces: number; startedStudents: number; finishedStudents: number; finishRate: number | null };
type Report = { rule: { days: number; minQuestions: number; minRate: number }; judged: number; capped: boolean; styles: Style[]; sameOutcome: { code: string; title: string; gradeLevel: number; styles: Line[] }[] };

const rate = (v: number | null) => (v === null ? '—' : `%${v}`);
const Bar = ({ v }: { v: number | null }) => <i aria-hidden="true" style={{ display: 'block', height: 8, marginTop: 4, borderRadius: 99, width: `${Math.max(2, v ?? 0)}%`, background: v === null ? '#d4d4d8' : '#16a34a' }} />;

export function StyleReport() {
  const [grade, setGrade] = useState('');
  const [r, setR] = useState<Report | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    setR(null); setError('');
    api<any>(`/api/video-stories/tarz-raporu${grade ? `?grade=${grade}` : ''}`).then((x) => setR(x.report)).catch((e) => setError(e?.message || 'Rapor alınamadı.'));
  }, [grade]);
  return <section className="panel" aria-labelledby="style-report" style={{ display: 'grid', gap: 12 }}>
    <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'end', justifyContent: 'space-between' }}>
      <h2 id="style-report" style={{ margin: 0 }}>Tarz raporu</h2>
      <label style={{ display: 'grid', gap: 4 }}>Sınıf
        <select value={grade} onChange={(e) => setGrade(e.target.value)}><option value="">Tümü</option>{Array.from({ length: 12 }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}. sınıf</option>)}</select></label>
    </div>
    <p className="muted" style={{ margin: 0 }}>Hangi tarzdaki hikâye ve kitaplardan sonra öğrenciler kazanıma gerçekten ulaşıyor? Öğrenci içeriği bitirdikten sonraki {r?.rule.days ?? 30} gün içinde, içeriğin kendi soruları dışında en az {r?.rule.minQuestions ?? 8} farklı soruyu %{Math.round((r?.rule.minRate ?? 0.8) * 100)} ve üzeri doğruyla çözdüyse "ulaştı" sayılır. Süresi dolmamış olanlar "ölçülüyor"dur. İsim gösterilmez.</p>
    {error && <div className="alert error" role="alert">{error}</div>}
    {!r && !error && <p className="muted">Rapor yükleniyor…</p>}
    {r && !r.styles.length && <p className="muted">Henüz izlenen içerik yok.</p>}
    {r && r.styles.length > 0 && <div style={{ overflowX: 'auto' }}><table>
      <thead><tr><th>Tarz</th><th>Onaylı içerik</th><th>Başlayan</th><th>Bitiren</th><th>Kazanıma ulaştı</th><th>Henüz ulaşmadı</th><th>Soru çözmedi</th><th>Ölçülüyor</th></tr></thead>
      <tbody>{r.styles.map((s) => <tr key={s.style}>
        <td><strong>{s.label}</strong></td><td>{s.pieces}</td><td>{s.startedStudents}</td><td>{s.finishedStudents} <span className="muted">({rate(s.finishRate)})</span></td>
        <td style={{ minWidth: 120 }}><b>{rate(s.reachedRate)}</b> <span className="muted">({s.reached})</span><Bar v={s.reachedRate} /></td>
        <td>{s.notYet}</td><td>{s.noData}</td><td>{s.measuring}</td></tr>)}</tbody></table></div>}
    {r && r.sameOutcome.length > 0 && <div style={{ display: 'grid', gap: 10 }}>
      <h3 style={{ margin: 0 }}>Aynı kazanım, farklı tarz</h3>
      <p className="muted" style={{ margin: 0 }}>En adil karşılaştırma budur: aynı konu, farklı anlatım.</p>
      {r.sameOutcome.map((o) => <div key={o.code} style={{ display: 'grid', gap: 6 }}><strong>{o.gradeLevel}. sınıf · {o.code} · {o.title}</strong>
        {o.styles.map((s) => <div key={s.style} style={{ display: 'grid', gridTemplateColumns: 'minmax(120px,1fr) 2fr', gap: 8, alignItems: 'center', fontSize: 14 }}>
          <span>{s.label}</span><span><b>{rate(s.reachedRate)}</b> <span className="muted">ulaştı {s.reached} · henüz {s.notYet} · soru yok {s.noData} · ölçülüyor {s.measuring}</span><Bar v={s.reachedRate} /></span></div>)}</div>)}
    </div>}
    {r?.capped && <p className="muted" style={{ margin: 0 }}>Çok sayıda izleme var; rapor en son {r.judged} izlemeye bakıyor.</p>}
    <p className="muted" style={{ margin: 0 }}>Not: Farklı tarzlar farklı konu ve sınıflarda kullanılmış olabilir. Az izleme varken oranlar yanıltıcıdır.</p>
  </section>;
}
