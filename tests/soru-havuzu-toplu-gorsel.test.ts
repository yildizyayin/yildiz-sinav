import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

/** Sahip, 25 Ara 2026: bekleyen sorular havuza, çözüm videoları silinsin, görseller Test Hazırla'da görünsün. */
it('removes solution videos but keeps question images', () => {
  const sql = read('migrations/0219_cozum_videolari_kaldir.sql');
  expect(sql).toMatch(/DELETE FROM question_assets WHERE asset_type = 'SOLUTION_VIDEO'/);
  expect(sql).not.toMatch(/asset_type = 'IMAGE'/);
});

it('shows stem images in the Test Hazırla preview', () => {
  expect(read('worker/lib/platform-expansion.ts')).toMatch(/images:imagesOf\(r\.id\)/);
  expect(read('src/pages/TestReady.tsx')).toMatch(/className="tr-img"/);
});

it('approve-all goes through the review gate and records an honest owner decision', () => {
  const page = read('src/pages/QuestionBulkApproval.tsx');
  expect(page).toMatch(/approveAll/);
  expect(page).toMatch(/\/api\/question-bank-standard\/review-batch/);
  expect(page).toMatch(/tek tek incelemeden/);
});
