import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

// owner (30 Dec 2026): the package upload sits on the approval page, a picked outcome can be removed before upload,
// and the approval page reads as three plain steps; the review gate and the rejection note stay.
it('the approval page carries the package upload and plain steps', () => {
  const page = read('src/pages/QuestionBulkApproval.tsx');
  expect(page).toMatch(/<ContentPackageImport open /);
  expect(page).toMatch(/className="bulk-steps"/);
  expect(page).toMatch(/Seçilenleri sil \(reddet\)/);
  expect(page).toMatch(/note\.trim\(\)\.length < 5/);
  expect(page).toMatch(/\/api\/question-bank-standard\/review-batch/);
});
it('a picked outcome can be removed and the list cleared; upload still needs the rights choice', () => {
  const c = read('src/components/ContentPackageImport.tsx');
  expect(c).toMatch(/const drop = \(k: number\)/);
  expect(c).toMatch(/Listeyi temizle/);
  expect(c).toMatch(/disabled=\{busy \|\| !rights\} onClick=\{\(\) => void run\(\)\}/);
  expect(read('worker/lib/content-package.ts')).toMatch(/'REVIEW',\?,'AI_GENERATED'/);
});
