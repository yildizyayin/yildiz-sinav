import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { STUDENT_COLORS, colorBaseTheme } from '../src/lib/studentColors';

/** Owner, 16 Dec 2026: student colour themes — mavi, siyah, pembe … karma; colours only. */
it('offers the colour set, sits each colour on the right base theme, and lets a special day win', () => {
  const keys = STUDENT_COLORS.map((c) => c.key);
  expect(keys).toEqual(expect.arrayContaining(['MAVI', 'GECE', 'PEMBE', 'KARMA']));
  expect(keys.length).toBeGreaterThanOrEqual(8);
  expect(colorBaseTheme('GECE', 'ANUNEX_NEON', null)).toBe('ANUNEX_COSMIC');
  expect(colorBaseTheme('PEMBE', 'ANUNEX_COSMIC', null)).toBe('ANUNEX_STANDARD');
  expect(colorBaseTheme(null, 'ANUNEX_NEON', null)).toBe('ANUNEX_NEON');
  expect(colorBaseTheme('PEMBE', 'SPECIAL', 'SPECIAL')).toBe('SPECIAL');
  const css = readFileSync(new URL('../src/student-colors.css', import.meta.url), 'utf8');
  for (const k of keys) expect(css).toContain(`[data-student-color="${k}"]`);
  const layout = readFileSync(new URL('../src/components/Layout.tsx', import.meta.url), 'utf8');
  expect(layout).toContain("user.role==='STUDENT'&&!panelExperience?.specialDay?.theme_key?readStudentColor(user.id):null");
});
