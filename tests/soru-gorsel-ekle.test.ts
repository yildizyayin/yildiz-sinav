import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

/** Sahip, 25 Ara 2026: eksik soru görselleri çizilip yalnız onay bekleyen sorulara eklenir. */
it('attaches images only to waiting questions, sealed and audited', () => {
  const src = read('worker/lib/question-image-attach.ts');
  expect(src).toMatch(/SUPER_ADMIN_ONLY/);
  expect(src).toMatch(/\['REVIEW', 'DRAFT'\]\.includes\(q\.review_status\)/);
  expect(src).toMatch(/mediaKey\(sha\)/);
  expect(src).toMatch(/review_revision=review_revision\+1/);
  expect(src).toMatch(/QUESTION_IMAGE_ATTACHED/);
  expect(read('worker/question-bank-standard-entry.ts')).toMatch(/attachQuestionImage/);
  expect(read('src/pages/QuestionBulkApproval.tsx')).toMatch(/gorsel-paketi\.json/);
});
