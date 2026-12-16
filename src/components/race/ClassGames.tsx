import { Mission } from '../../pages/ClassRaceBoard';

/**
 * Sınıf oyunları (owner, 16 Dec 2026: "bunun gibi 2-3 oyun daha" → "oyun fikirlerini sevdim"). One live engine for all:
 * the same code join, verified outcome, approved questions, team rule (no names, no ranking on the board) and karne
 * evidence. Only the class picture changes.
 */
export type Team = { progress: number; goal: number; reached: boolean; hits: number; possible: number };
export const GAMES: Record<string, { name: string; icon: string; pitch: string; lobby: string; right: string; done: [string, string] }> = {
  SPACE: { name: 'Sınıf Uzay Yarışı', icon: '🚀', pitch: 'Her doğru cevap sınıfın tek roketine yakıt olur.', lobby: 'her doğru cevap ortak rokete yakıt olur', right: 'Sınıfın roketine yakıt kattın.', done: ['Görev tamam! Sınıfça hedefe ulaştınız 🎉', 'Yarış bitti! Hedefe az kaldı.'] },
  TOWER: { name: 'Kazanım Kulesi', icon: '🏰', pitch: 'Her soru kuleye bir kat ekler; doğru cevaplar katı tuğlayla doldurur.', lobby: 'her doğru cevap kuleye bir tuğla koyar', right: 'Kuleye bir tuğla koydun.', done: ['Kule tamam! Bayrak dikildi 🎉', 'Kule bitti! Bayrağa az kaldı.'] },
  TREASURE: { name: 'Hazine Haritası', icon: '🗺️', pitch: 'Her soru bir ada; sınıfın yarısı doğru yaparsa ada açılır, sonda sandık bekler.', lobby: 'sınıfın yarısı doğru yaparsa ada açılır', right: 'Adayı açmaya yardım ettin.', done: ['Hazine bulundu! Sandık açıldı 🎉', 'Yolculuk bitti! Sandığa az kaldı.'] },
  MATCH: { name: 'Hızlı Eşleştir', icon: '⚡', pitch: 'Kısa süreli sorular: soruyu doğru cevabıyla eşleştir, her doğru bir kart çiftini açar.', lobby: 'her doğru eşleştirme bir kart çiftini açar', right: 'Bir kart çiftini açtın.', done: ['Bütün kartlar eşleşti! 🎉', 'Oyun bitti! Birkaç kart kaldı.'] },
};
export const gameOf = (mode?: string | null) => GAMES[mode || 'SPACE'] || GAMES.SPACE;

export function TeamScene({ mode, team, steps, total }: { mode?: string; team: Team; steps?: number[]; total: number }) {
  if (mode === 'TOWER') return <Tower team={team} steps={steps || []} total={total} />;
  if (mode === 'TREASURE') return <TreasureMap team={team} steps={steps || []} total={total} />;
  if (mode === 'MATCH') return <MatchCards team={team} />;
  return <Mission team={team} />;
}

function Footer({ label, team }: { label: string; team: Team }) {
  return <div className="cr-row" style={{ justifyContent: 'space-between' }}><b>{label} · %{team.progress}</b><span className="cr-muted">{team.reached ? 'Hedefe ulaşıldı!' : `Hedefe %${Math.max(0, team.goal - team.progress)} kaldı`}</span></div>;
}

/** Kazanım Kulesi: one floor per question, filled as far as the class got it right; the flag goes up at the class goal. */
export function Tower({ team, steps, total }: { team: Team; steps: number[]; total: number }) {
  const floors = Math.max(1, total), W = 360, fh = Math.min(34, 220 / floors), H = floors * fh + 70, x0 = (W - 200) / 2;
  return <div className={`cr-mission cr-scene${team.reached ? ' won' : ''}`} role="img" aria-label={`Sınıfın kulesi yüzde ${team.progress}, hedef yüzde ${team.goal}`}>
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', maxHeight: 320 }}>
      <rect x="0" y={H - 14} width={W} height="14" rx="4" fill="#3f6212" opacity=".55" />
      {Array.from({ length: floors }, (_, k) => {
        const y = H - 14 - (k + 1) * fh, rate = steps[k];
        return <g key={k}>
          <rect x={x0} y={y + 2} width="200" height={fh - 4} rx="4" fill="none" stroke="rgba(255,255,255,.35)" strokeDasharray={rate == null ? '5 4' : undefined} />
          {rate != null && <rect x={x0} y={y + 2} width={2 * rate} height={fh - 4} rx="4" fill={rate >= 50 ? '#f59e0b' : '#b45309'} />}
          {rate != null && <text x={x0 + 206} y={y + fh / 2 + 4} fontSize="11" fill="currentColor">%{rate}</text>}
        </g>;
      })}
      <line x1={W / 2} y1={H - 14 - floors * fh - 2} x2={W / 2} y2={H - 14 - floors * fh - 44} stroke="currentColor" strokeWidth="2" />
      <path d={`M${W / 2} ${H - 14 - floors * fh - 44} l26 8 l-26 8 z`} fill={team.reached ? '#3ee08f' : 'rgba(255,255,255,.25)'} />
    </svg>
    <Footer label="Sınıfın kulesi" team={team} />
  </div>;
}

/** Hazine Haritası: one island per question; an island opens when at least half the class got it right. */
export function TreasureMap({ team, steps, total }: { team: Team; steps: number[]; total: number }) {
  const n = Math.max(1, total), W = 640, H = 200, pts = Array.from({ length: n + 1 }, (_, k) => ({ x: 40 + (k * (W - 80)) / n, y: 100 + (k % 2 ? -42 : 42) * (k === n ? 0 : 1) }));
  const at = Math.min(steps.length, n);
  return <div className={`cr-mission cr-scene${team.reached ? ' won' : ''}`} role="img" aria-label={`${steps.filter((r) => r >= 50).length} ada açıldı, sınıf yüzde ${team.progress}`}>
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%' }}>
      <polyline points={pts.map((p) => `${p.x},${p.y}`).join(' ')} fill="none" stroke="rgba(255,255,255,.45)" strokeWidth="3" strokeDasharray="8 7" />
      {pts.slice(0, n).map((p, k) => { const r = steps[k]; const open = r != null && r >= 50; return <g key={k}>
        <ellipse cx={p.x} cy={p.y} rx="26" ry="17" fill={r == null ? '#155e75' : open ? '#ca8a04' : '#475569'} stroke="rgba(255,255,255,.5)" />
        <text x={p.x} y={p.y + 4} textAnchor="middle" fontSize="13" fontWeight="700" fill="#fff">{r == null ? k + 1 : open ? '✓' : `%${r}`}</text>
      </g>; })}
      <text x={pts[n].x} y={pts[n].y + 12} textAnchor="middle" fontSize="34">{team.reached && steps.length >= n ? '💰' : '🧰'}</text>
      <text x={pts[at].x} y={pts[at].y - 26} textAnchor="middle" fontSize="26">⛵</text>
    </svg>
    <Footer label="Sınıfın gemisi" team={team} />
  </div>;
}

const PAIRS = ['🍎', '🌙', '⭐', '🐢', '🎈', '🌵', '🦋', '🎲', '🍀', '🔔', '🐙', '🚲'];
/** Hızlı Eşleştir: twelve card pairs; the class's correct answers turn them face up, pair by pair. */
export function MatchCards({ team }: { team: Team }) {
  const open = Math.round((team.progress / 100) * PAIRS.length), goalAt = Math.ceil((team.goal / 100) * PAIRS.length);
  return <div className={`cr-mission cr-scene${team.reached ? ' won' : ''}`} role="img" aria-label={`${open} kart çifti açıldı, hedef ${goalAt}`}>
    <div className="cr-cards">{PAIRS.map((e, k) => <div key={k} className={`cr-pair${k < open ? ' up' : ''}${k === goalAt - 1 ? ' goal' : ''}`}><i>{k < open ? e : '?'}</i><i>{k < open ? e : '?'}</i></div>)}</div>
    <Footer label={`${open}/${PAIRS.length} çift`} team={team} />
  </div>;
}
