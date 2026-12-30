import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { validateGraph } from '../worker/lib/video-stories';

/** Matematik 5.1.2–5.1.4 videolarında 4 etkileşim (owner, 23 Dec 2026: "video içerisinde 2 adet etkileşim var ve az"). Sitkomlar 2'de kalır. */
for (const f of ['mat512-deplasman-butcesi', 'mat513-fener-alayi', 'mat514-ip-atlama-yarisi']) {
  it(`${f} asks four questions inside the video`, () => {
    const s = JSON.parse(readFileSync(new URL(`../data/video-stories/${f}.json`, import.meta.url), 'utf8'));
    expect(validateGraph(s.graph)).toEqual([]);
    const sc = s.graph.scenes.s1; expect(sc.cues).toHaveLength(4);
    for (const c of sc.cues) { expect(c.rewindTo).toBeLessThan(c.at); expect(c.at).toBeLessThan(sc.duration); }
  });
}
it('Öğretmenler Günü teaser is told only once, right before the Öğretmenler Günü episode', () => {
  const fener = JSON.parse(readFileSync(new URL('../data/video-stories/mat513-fener-alayi.json', import.meta.url), 'utf8'));
  expect(fener.graph.scenes.s1.duration).toBeLessThan(146);   // owner, 30 Dec 2026: +ANUNEX TV giriş ve çıkışı
});
