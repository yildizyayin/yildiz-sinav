import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

/**
 * Tam ekran oynatıcı (owner, 15 Dec 2026: "keşif lab. ve canlı kitap mobilde de pcde de problem hissiyatı veriyor tam
 * ekran olamıyor ekranı aşağı çekince webin bir parçası olarak gözüküyor birde mobilde webde ki gibi özellikler yokmuş
 * gibi duruyor"). The book and the lab open over the whole screen; on a phone the lab keeps every control in reach.
 */
const src = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

it('the book and the lab open over the whole screen, and the page behind cannot scroll or be pulled', () => {
  const imm = src('src/components/livebook/Immersive.tsx'), css = src('src/components/livebook/immersive.css');
  expect(imm).toContain('createPortal(');
  expect(imm).toMatch(/overscrollBehavior = 'none'/);
  expect(imm).toMatch(/overflow = 'hidden'/);
  expect(imm).toContain('requestFullscreen');
  expect(imm).toContain('webkitRequestFullscreen');
  expect(imm).toMatch(/restore|before\.ho/); // the page's own scrolling comes back on leaving
  expect(css).toMatch(/\.imm\{position:fixed;inset:0;z-index:2000/);
  expect(css).toContain('100dvh');
  expect(css).toContain('safe-area-inset-top');
  const play = src('src/pages/LiveBookPlay.tsx');
  expect(play).toContain('<Immersive');
  expect(play).toContain('<LabFrame fill');
  expect(play).toMatch(/Laboratuvarı bitir/);
  expect(play).toMatch(/Kitabı bitir/);
  expect(play).toMatch(/tam ekranda aç/); // staff can reopen it after looking at the boxes under it
});

it('on a phone the lab keeps its tabs on one sliding row and its card as a panel that opens and closes', () => {
  const lab = src('public/kesif-lab/kalp.html');
  expect(lab).toMatch(/\.tabs\{flex-wrap:nowrap;overflow-x:auto/);
  expect(lab).toContain('#card.min');
  expect(lab).toContain('Bilgiyi aç');
  expect(lab).toContain("classList.add('embedded')");
  expect(lab).toMatch(/orientation:landscape/);
  expect(lab).toContain('grid-template-columns:minmax(0,1fr)');
  // the answers still never live in the page
  expect(lab).not.toMatch(/"correct"|correctPart/);
});
