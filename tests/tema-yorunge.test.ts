import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { ORBIT_ROLES, ORBIT_THEMES, isDarkOrbit, resolveOrbit } from '../src/components/OrbitTheme';

/**
 * ANUNEX evreni temaları (owner, 30 Nov 2026: ana tema Yörünge, gece modu Nibiru Gecesi; "öğrenci ve veli panelleri
 * sabit, değişmeyecek").
 */
it('uses Yörünge by day and Nibiru Gecesi at night, and offers four universe themes', () => {
  expect(resolveOrbit('auto', false)).toBe('yorunge');
  expect(resolveOrbit('auto', true)).toBe('nibiru');
  expect(resolveOrbit('atmosfer', true)).toBe('atmosfer');
  expect(ORBIT_THEMES.map((t) => t.label)).toEqual(['Otomatik', 'Yörünge', 'Nibiru Gecesi', 'Nebula', 'Atmosfer']);
  expect([isDarkOrbit('nibiru'), isDarkOrbit('nebula'), isDarkOrbit('yorunge'), isDarkOrbit('atmosfer')]).toEqual([true, true, false, false]);
});

it('never touches the student, parent or super admin panels', () => {
  expect(ORBIT_ROLES).toEqual(['INSTITUTION_MANAGER', 'TEACHER', 'GUIDANCE_TEACHER']);
  const css = readFileSync('src/orbit-theme.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  // every rule is scoped to the themed shell (or the picker that only it renders)
  const selectors = css.split('}').map((r) => r.split('{')[0].trim()).filter((s) => s && !s.startsWith('@') && !/^(from|to|\d+%)$/.test(s));
  for (const s of selectors) for (const part of s.split(/,(?![^(]*\))/)) expect(part.trim(), part).toMatch(/^(\.app-shell\.orbit|\.orbit-picker)/);
  const layout = readFileSync('src/components/Layout.tsx', 'utf8');
  expect(layout).toContain('const orbitOn=ORBIT_ROLES.includes(user.role)');
  expect(layout).toContain('data-orbit={orbitOn?orbitTheme:undefined}');
  expect(css).toContain('prefers-reduced-motion');
});
