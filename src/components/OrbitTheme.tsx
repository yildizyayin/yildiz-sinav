import { useEffect, useRef, useState } from 'react';
import { api } from '../api';
import { Check } from 'lucide-react';

/**
 * ANUNEX evreni temaları (owner, 30 Nov 2026: "tasarım bizim en önemli işimiz … anunex evrenine uygun, hareketli,
 * Nibiru gibi"; ana tema Yörünge, gece modu Nibiru Gecesi). Only the institution, teacher and guidance panels use them;
 * the student and parent panels stay as designed ("onlar sabit değişmeyecek"). The choice is kept per person on this
 * device; "Otomatik" follows the device: light → Yörünge, dark → Nibiru Gecesi.
 */
export const ORBIT_ROLES = ['INSTITUTION_MANAGER', 'TEACHER', 'GUIDANCE_TEACHER'];
export type OrbitId = 'yorunge' | 'nibiru' | 'nebula' | 'atmosfer';
export type OrbitChoice = OrbitId | 'auto';
export const ORBIT_THEMES: Array<{ id: OrbitChoice; label: string; hint: string; swatch: string }> = [
  { id: 'auto', label: 'Otomatik', hint: 'Gündüz Yörünge, gece Nibiru Gecesi', swatch: 'conic-gradient(#6f80ff 0 50%,#0b1638 50% 100%)' },
  { id: 'yorunge', label: 'Yörünge', hint: 'Açık ve sakin', swatch: 'radial-gradient(circle at 30% 30%,#fff,#6f80ff 45%,#1b2580)' },
  { id: 'nibiru', label: 'Nibiru Gecesi', hint: 'Koyu uzay, yıldızlar', swatch: 'radial-gradient(circle at 30% 30%,#b9f4ff,#1978df 55%,#061947)' },
  { id: 'nebula', label: 'Nebula', hint: 'Mor bulutsu', swatch: 'radial-gradient(circle at 30% 30%,#ffc2ef,#ff5fd2 40%,#2a0a4d)' },
  { id: 'atmosfer', label: 'Atmosfer', hint: 'Sıcak gün doğumu', swatch: 'radial-gradient(circle at 30% 30%,#ffd8a8,#ff922b 45%,#7a2a07)' },
];
const key = (userId: string) => `anunex.orbit.v1.${userId}`;
export function readOrbit(userId: string): OrbitChoice {
  try { const v = localStorage.getItem(key(userId)) as OrbitChoice | null; return ORBIT_THEMES.some((t) => t.id === v) ? v! : 'auto'; } catch { return 'auto'; }
}
export function resolveOrbit(choice: OrbitChoice, prefersDark: boolean): OrbitId { return choice === 'auto' ? (prefersDark ? 'nibiru' : 'yorunge') : choice; }
export const isDarkOrbit = (id: OrbitId) => id === 'nibiru' || id === 'nebula';

export function useOrbitTheme(userId: string | undefined): [OrbitChoice, OrbitId, (c: OrbitChoice) => void] {
  const [choice, setChoice] = useState<OrbitChoice>(() => (userId ? readOrbit(userId) : 'auto'));
  const mq = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  const [dark, setDark] = useState(Boolean(mq?.matches));
  useEffect(() => { if (userId) setChoice(readOrbit(userId)); }, [userId]);
  useEffect(() => { if (!mq) return; const f = (e: MediaQueryListEvent) => setDark(e.matches); mq.addEventListener?.('change', f); return () => mq.removeEventListener?.('change', f); }, []);
  const set = (c: OrbitChoice) => { setChoice(c); try { if (userId) localStorage.setItem(key(userId), c); } catch { /* private mode */ } };
  return [choice, resolveOrbit(choice, dark), set];
}

/**
 * Branş rengi (owner, 1 Dec 2026: "matematik, fen, sosyal öğretmenleri için farklı bir yapı olabilir mi"). Same layout
 * for everyone; a teacher's branch only changes the accent colours and the moving motif in the background. Found from
 * the teacher's subject assignments (cached for a day on this device); the teacher can turn it off.
 */
export const BRANCHES: Record<string, string> = { mat: 'Matematik', fen: 'Fen', sos: 'Sosyal', tur: 'Türkçe', dil: 'Yabancı dil' };
const bkey = (userId: string) => `anunex.orbit.branch.v1.${userId}`;
export function useBranchTheme(userId: string | undefined, role: string | undefined): [string | null, boolean, (on: boolean) => void] {
  const read = () => { try { return JSON.parse(localStorage.getItem(bkey(userId || '')) || 'null'); } catch { return null; } };
  const [state, setState] = useState<{ branch: string | null; off: boolean; at: number } | null>(() => (userId ? read() : null));
  useEffect(() => {
    if (!userId || role !== 'TEACHER') return;
    const cached = read(); setState(cached);
    if (cached && Date.now() - cached.at < 86400000) return;
    api<any>('/api/school/lesson/my-branch').then((r) => { const next = { branch: r?.branch || null, off: Boolean(cached?.off), at: Date.now() }; setState(next); try { localStorage.setItem(bkey(userId), JSON.stringify(next)); } catch { /* private mode */ } }).catch(() => {});
  }, [userId, role]);
  const setOn = (on: boolean) => { const next = { branch: state?.branch || null, off: !on, at: state?.at || Date.now() }; setState(next); try { if (userId) localStorage.setItem(bkey(userId), JSON.stringify(next)); } catch { /* private mode */ } };
  return [role === 'TEACHER' ? state?.branch || null : null, !state?.off, setOn];
}

export function OrbitThemePicker({ choice, onChange, branch, branchOn, onBranch }: { choice: OrbitChoice; onChange: (c: OrbitChoice) => void; branch?: string | null; branchOn?: boolean; onBranch?: (on: boolean) => void }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement | null>(null);
  useEffect(() => { if (!open) return; const f = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); }; document.addEventListener('mousedown', f); return () => document.removeEventListener('mousedown', f); }, [open]);
  const current = ORBIT_THEMES.find((t) => t.id === choice) || ORBIT_THEMES[0];
  return <div className="orbit-picker" ref={box}>
    <button type="button" className="orbit-picker-btn" aria-haspopup="true" aria-expanded={open} onClick={() => setOpen((v) => !v)} title="Tema">
      <i style={{ background: current.swatch }} aria-hidden="true" /><span>{current.label}</span>
    </button>
    {open && <div className="orbit-picker-pop" role="radiogroup" aria-label="Tema">
      {ORBIT_THEMES.map((t) => <button key={t.id} type="button" role="radio" aria-checked={choice === t.id} className={choice === t.id ? 'on' : ''} onClick={() => { onChange(t.id); setOpen(false); }}>
        <i style={{ background: t.swatch }} aria-hidden="true" /><span><strong>{t.label}</strong><small>{t.hint}</small></span>{choice === t.id && <Check size={16} />}
      </button>)}
      {branch && onBranch && <label className="orbit-branch-toggle"><input type="checkbox" checked={Boolean(branchOn)} onChange={(e) => onBranch(e.target.checked)} /><span><strong>Branş rengi</strong><small>{BRANCHES[branch] || branch} rengi ve hareketli motifi</small></span></label>}
    </div>}
  </div>;
}
