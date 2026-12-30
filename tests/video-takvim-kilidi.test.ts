import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { notYet, startsOn, todayTR } from '../worker/lib/video-calendar';

/** Akademik takvim kilidi (owner, 30 Dec 2026): videolar kazanımın haftası gelmeden öğrenciye açılmaz; sorular kilitlenmez. */
describe('video takvim kilidi', () => {
  const cal = JSON.parse(readFileSync(new URL('../data/akademik-takvim/2026-2027.json', import.meta.url), 'utf8'));
  const catalog = JSON.parse(readFileSync(new URL('../data/question-branch-catalog-2028.json', import.meta.url), 'utf8'));
  const math = JSON.parse(readFileSync(new URL('../data/question-full-math-target-2028.json', import.meta.url), 'utf8'));
  const known = new Set<string>([...catalog.programs.flatMap((p: any) => p[4].flatMap((u: any) => u[2].map((o: any) => `${p[1]}|${o[0]}`))),
    ...math.grades.flatMap((g: any) => g.themes.flatMap((t: any) => t.codes.map((c: string) => `${g.grade}|${c}`)))]);

  it('every dated outcome is a real outcome of that grade, once, with a valid date', () => {
    const seen = new Set<string>();
    for (const e of cal.entries) {
      const k = `${e.grade}|${e.code}`;
      expect(known.has(k), k).toBe(true);
      expect(seen.has(k), k).toBe(false); seen.add(k);
      expect(e.startsOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(Number.isNaN(Date.parse(e.startsOn))).toBe(false);
    }
  });

  it('covers 5. and 6. sınıf matematik, fen and Türkçe', () => {
    for (const [g, pre] of [[5, 'MAT.5.'], [6, 'MAT.6.'], [5, 'FB.5.'], [6, 'FB.6.'], [5, 'T.'], [6, 'T.']] as const)
      expect(cal.entries.filter((e: any) => e.grade === g && e.code.startsWith(pre)).length, `${g} ${pre}`).toBeGreaterThan(10);
  });

  it('uses the Türkiye date', () => {
    expect(todayTR(Date.parse('2027-02-07T21:30:00Z'))).toBe('2027-02-08');
    expect(todayTR(Date.parse('2027-02-07T20:59:00Z'))).toBe('2027-02-07');
  });

  it('locks a video until its week and opens it on the first day', () => {
    expect(startsOn('MAT.6.3.1', 6)).toBe('2027-02-08');
    expect(notYet('MAT.6.3.1', 6, Date.parse('2027-02-07T12:00:00Z'))).toBe('2027-02-08');
    expect(notYet('MAT.6.3.1', 6, Date.parse('2027-02-08T06:00:00Z'))).toBeNull();
  });

  it('never locks an outcome without a date, or another grade', () => {
    expect(notYet('MAT.9.9.9', 5, Date.parse('2026-09-01T00:00:00Z'))).toBeNull();
    expect(notYet('MAT.6.3.1', 7, Date.parse('2026-09-01T00:00:00Z'))).toBeNull();
  });
});
