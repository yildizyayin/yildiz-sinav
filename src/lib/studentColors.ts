/**
 * Öğrenci renk seçimi (owner, 16 Dec 2026): "mavi, siyah, pembe … karma" — only colours, no football/car/doll themes.
 * A colour sits on a base theme: GECE on the dark one, the rest on the light standard one. One account on one device,
 * like the panel theme (A076).
 */
export const STUDENT_COLORS: Array<{ key: string; name: string; colors: string[]; dark?: boolean }> = [
  { key: 'MAVI', name: 'Mavi', colors: ['#e8f1ff', '#1d4ed8', '#60a5fa'] },
  { key: 'GECE', name: 'Gece Siyahı', colors: ['#050505', '#c4b5fd', '#6366f1'], dark: true },
  { key: 'PEMBE', name: 'Pembe', colors: ['#fff0f6', '#db2777', '#f472b6'] },
  { key: 'MOR', name: 'Mor', colors: ['#f5f0ff', '#7c3aed', '#a78bfa'] },
  { key: 'YESIL', name: 'Yeşil', colors: ['#ecfdf3', '#15803d', '#4ade80'] },
  { key: 'TURUNCU', name: 'Turuncu', colors: ['#fff5eb', '#ea580c', '#fb923c'] },
  { key: 'TURKUAZ', name: 'Turkuaz', colors: ['#e9fbfb', '#0d9488', '#2dd4bf'] },
  { key: 'KIRMIZI', name: 'Kırmızı', colors: ['#fff1f1', '#dc2626', '#f87171'] },
  { key: 'KARMA', name: 'Gökkuşağı (karma)', colors: ['#f43f5e', '#f59e0b', '#22c55e', '#3b82f6', '#8b5cf6'] },
];
export const colorStorageKey = (userId: string) => `anunex-student-color:${userId}`;
export function readStudentColor(userId: string | undefined | null): string | null {
  if (!userId || typeof window === 'undefined') return null;
  try { const v = window.localStorage.getItem(colorStorageKey(userId)); return STUDENT_COLORS.some((c) => c.key === v) ? v : null; } catch { return null; }
}
export function writeStudentColor(userId: string, key: string | null) {
  try { if (key) window.localStorage.setItem(colorStorageKey(userId), key); else window.localStorage.removeItem(colorStorageKey(userId)); } catch { /* storage unavailable */ }
}
/** The base theme under a colour; a special day still wins. */
export function colorBaseTheme(color: string | null, theme: string, specialDay: string | null | undefined): string {
  if (!color || specialDay) return theme;
  return STUDENT_COLORS.find((c) => c.key === color)?.dark ? 'ANUNEX_COSMIC' : 'ANUNEX_STANDARD';
}
