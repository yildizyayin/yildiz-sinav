import { expect, it } from 'vitest';
import { checkQuestion } from '../worker/lib/content-package';
import { outcomeFromJson } from '../src/lib/contentPackage';

/**
 * Soru paketi, videosuz (owner, 1 Dec 2026: "video çözümlerin hepsini iptal edeceğiz … her kazanım için 50 soru,
 * şimdilik ChatGPT yapacak"). A package question needs a written solution, not a solution video; ids follow every
 * official code (Turkish letters, two-digit grades, letter-numbered English outcomes).
 */
const q = (o: Record<string, unknown> = {}) => ({ id: 'FB511-01', outcome: 'FB.5.1.1', stem: 'Güneş için hangisi doğrudur?', options: { A: 'Gezegendir', B: 'Yıldızdır', C: 'Uydudur', D: 'Kuyrukluyıldızdır' }, answer: 'B', solution: '1. adım: Işığını kendisi üretir. Sonuç: yıldızdır.', hint: 'Işığını nereden alır?', difficulty: 2, ...o });

it('takes a question without a solution video; still wants the written solution', () => {
  expect(checkQuestion(q(), 'FB.5.1.1').errors).toEqual([]);
  expect(checkQuestion(q({ solution: '' }), 'FB.5.1.1').errors.join(' ')).toContain('Yazılı çözüm gerekli');
});

it('accepts ids of every official code shape and refuses a malformed one', () => {
  for (const [id, code] of [['MAT812-07', 'MAT.8.1.2'], ['FİZ1012-03', 'FİZ.10.1.2'], ['BİY921-50', 'BİY.9.2.1'], ['TD51-12', 'T.D.5.1'], ['ENG51G1-04', 'ENG.5.1.G1']])
    expect(checkQuestion(q({ id, outcome: code }), code).errors, id).toEqual([]);
  for (const id of ['FB511', 'fb511-01', '511-01', 'FB511-1', 'FB 511-01']) expect(checkQuestion(q({ id }), 'FB.5.1.1').errors.join(' '), id).toContain('Soru kimliği');
});

it('reads a ChatGPT package without cozum_videosu', () => {
  const o = outcomeFromJson(JSON.stringify({ kazanim: { kod: 'FİZ.10.1.2' }, sorular: [{ id: 'FİZ1012-01', kazanim: 'FİZ.10.1.2', soru: 'S', secenekler: { A: 'a', B: 'b', C: 'c', D: 'd' }, dogru_cevap: 'A', yazili_cozum: 'Ç', zorluk: 3, kaynak_etiketi: 'ANUNEX · 10. Sınıf Fizik · FİZ1012-01' }] }));
  expect(o).toMatchObject({ code: 'FİZ.10.1.2', grade: 10, sourceLabel: 'ANUNEX · 10. Sınıf Fizik' });
  expect(o.questions[0].video).toBeNull();
  expect(outcomeFromJson(JSON.stringify({ kazanim: { kod: 'T.D.5.1' }, sorular: [] })).grade).toBe(5);
  expect(outcomeFromJson(JSON.stringify({ kazanim: { kod: 'TDE1.1', sinif: 9 }, sorular: [] })).grade).toBe(9);
});
