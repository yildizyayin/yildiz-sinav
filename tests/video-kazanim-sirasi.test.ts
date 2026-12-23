import { expect, it } from 'vitest';
import { byOutcomeOrder } from '../worker/lib/video-stories';

/** Videolar müfredat sırasıyla listelenir (owner, 23 Dec 2026): metin sırası T.D.5.16'yı T.D.5.6'nın önüne koyuyordu. */
it('lists videos in curriculum order, not text order', () => {
  const v = (code: string, title: string, gradeLevel = 5) => ({ gradeLevel, title, outcome: { code } });
  const list = [v('T.D.5.16', 'Nasreddin'), v('T.D.5.6', 'Radyo'), v('T.D.5.11', 'Kütüphane'), v('T.D.5.7', 'Kantin'), v('MAT.5.1.10', 'On'), v('MAT.5.1.2', 'İki'), v('T.D.5.1', 'Materyal', 4)];
  expect(list.sort(byOutcomeOrder).map((x) => x.outcome.code)).toEqual(['T.D.5.1', 'MAT.5.1.2', 'MAT.5.1.10', 'T.D.5.6', 'T.D.5.7', 'T.D.5.11', 'T.D.5.16']);
});

it('keeps two videos of one outcome in title order', () => {
  const a = { gradeLevel: 5, title: 'Rekor Sayacı', outcome: { code: 'MAT.5.1.1' } }, b = { gradeLevel: 5, title: 'Dev Final', outcome: { code: 'MAT.5.1.1' } };
  expect([a, b].sort(byOutcomeOrder)[0].title).toBe('Dev Final');
});
