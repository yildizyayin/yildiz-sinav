import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

/** Sahip, 28 Ara 2026: toplu onay sayfası "Sunucu hatası" verdi. Kazanım eşlemesi 'ln_'||o.id ile yapılınca
 *  indeks kullanılamıyor, sorgu 10 milyon satır okuyup zaman aşımına düşüyordu; artık birincil anahtarla eşleniyor. */
it('joins outcomes through their primary key on the review path', () => {
  for (const f of ['worker/lib/question-review-queue.ts', 'worker/lib/question-review.ts', 'worker/lib/platform-expansion.ts']) {
    const src = readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
    expect(src).not.toMatch(/node_id='ln_'\|\|o\.id/);
  }
});
