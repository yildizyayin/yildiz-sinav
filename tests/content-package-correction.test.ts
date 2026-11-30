import { describe, expect, it } from 'vitest';
import { evaluatedExam } from './helpers/exam-flow';

/** Paket düzeltmesi: text fixes on package questions still in REVIEW — preview first, history kept, copyright and answer untouched, nothing approved. Synthetic data only. */
async function world() {
  const t = await evaluatedExam('direct');
  t.db.exec(`INSERT INTO question_bank(id,grade_level,subject_id,stem_text,options_json,correct_answer,solution_text,review_status,origin_kind,copyright_status) VALUES
      ('q1',5,'sub_tur','Ela’in grupları — Ela hangi görevi yapar?','[{"label":"A","text":"Bir"},{"label":"B","text":"İki"},{"label":"C","text":"Üç"},{"label":"D","text":"Dört"}]','B','Ela’in görevi ikidir.','REVIEW','AI_GENERATED','OWNED'),
      ('q2',5,'sub_tur','Onaylı soru metni burada.','[{"label":"A","text":"a"},{"label":"B","text":"b"},{"label":"C","text":"c"},{"label":"D","text":"d"}]','A','Çözüm metni.','APPROVED','AI_GENERATED','OWNED'),
      ('q3',5,'sub_tur','Testte kullanılan soru.','[{"label":"A","text":"a"},{"label":"B","text":"b"},{"label":"C","text":"c"},{"label":"D","text":"d"}]','A','Çözüm metni.','REVIEW','AI_GENERATED','OWNED');
    INSERT INTO content_package_items(external_id,package,question_id,outcome_id,hint,video_code) VALUES('SB511-01','sb-5','q1','o_tur1','Ela’in kartına bak.','AAAAAA1'),('SB511-02','sb-5','q2','o_tur1','x','AAAAAA2'),('SB511-03','sb-5','q3','o_tur1','y','AAAAAA3');
    INSERT INTO question_assets(id,question_id,asset_type,r2_key,approved) VALUES('v1','q1','SOLUTION_VIDEO','video/q1.mp4',1);
    INSERT INTO studio_documents(id,institution_id,created_by,document_type,title,status,config_json) VALUES('d1','school','teacher','WORKSHEET','T','DRAFT','{}');
    INSERT INTO studio_document_items(document_id,question_id,booklet_code,sort_order) VALUES('d1','q3','A',1);`);
  return t;
}
const fix = { externalId: 'SB511-01', stemText: 'Ela’nın grupları — Ela hangi görevi yapar?', solutionText: 'Ela’nın görevi ikidir.', hint: 'Ela’nın kartına bak.' };
const note = 'Yazım: özel isimlerde iyelik eki';

describe('Paket düzeltmesi', () => {
  it('previews, then writes only on confirmation; history kept, answer, copyright and REVIEW untouched', async () => {
    const t = await world();
    expect((await t.request('/api/admin/content-package/corrections', 'POST', { corrections: [fix], note }, 'teacher')).response.status).toBe(403);
    const p = await t.request('/api/admin/content-package/corrections', 'POST', { corrections: [fix], note }, 'admin');
    expect(p.response.status, p.text).toBe(200);
    expect(p.data.preview[0].after.stem).toBe(fix.stemText);
    expect((t.db.prepare(`SELECT stem_text FROM question_bank WHERE id='q1'`).get() as any).stem_text).toContain('Ela’in');   // preview writes nothing
    const c = await t.request('/api/admin/content-package/corrections', 'POST', { corrections: [fix], note, confirm: true }, 'admin');
    expect(c.data).toMatchObject({ ok: true, corrected: 1 });
    expect(t.db.prepare(`SELECT stem_text,solution_text,correct_answer,review_status,copyright_status,origin_kind,content_edited_by FROM question_bank WHERE id='q1'`).get())
      .toEqual({ stem_text: fix.stemText, solution_text: fix.solutionText, correct_answer: 'B', review_status: 'REVIEW', copyright_status: 'OWNED', origin_kind: 'AI_GENERATED', content_edited_by: 'admin' });
    expect(t.db.prepare(`SELECT hint FROM content_package_items WHERE external_id='SB511-01'`).get()).toEqual({ hint: fix.hint });
    const rev = t.db.prepare(`SELECT snapshot_json,edit_note FROM question_content_revisions WHERE question_id='q1'`).get() as any;
    expect(JSON.parse(rev.snapshot_json).stemText).toContain('Ela’in');
    expect(rev.edit_note).toBe(`Paket düzeltmesi: ${note}`);
  });

  it('refuses approved and used questions, foreign fields, answer changes and duplicate options — and then changes nothing', async () => {
    const t = await world();
    const send = (corrections: any[], confirm = false) => t.request('/api/admin/content-package/corrections', 'POST', { corrections, note, confirm }, 'admin');
    expect((await send([{ externalId: 'SB511-02', stemText: 'Yeni onaylı metin.' }])).data.errors[0]).toContain('onaylanmış');
    expect((await send([{ externalId: 'SB511-01', correctAnswer: 'C' }])).data.errors[0]).toContain('correctAnswer');
    expect((await send([{ externalId: 'SB511-01', options: { E: 'beş' } }])).data.errors[0]).toContain('E şıkkı');
    expect((await send([{ externalId: 'SB511-01', options: { A: 'İki' } }])).data.errors[0]).toContain('iki şık aynı');
    expect((await send([{ externalId: 'YOK-1', stemText: 'Bir metin.' }])).data.errors[0]).toContain('böyle bir soru yok');
    const bad = await send([fix, { externalId: 'SB511-02', stemText: 'Yeni onaylı metin.' }], true);
    expect(bad.response.status).toBe(400);
    expect((t.db.prepare(`SELECT stem_text FROM question_bank WHERE id='q1'`).get() as any).stem_text).toContain('Ela’in');  // all or nothing
    const used = await send([{ externalId: 'SB511-03', stemText: 'Testte kullanılan soru, düzeltilmiş.' }], true);
    expect(used.data.error.code).toBe('QUESTION_CONTENT_LOCKED');
    expect((await t.request('/api/admin/content-package/corrections', 'POST', { corrections: [fix], note: 'kısa' }, 'admin')).data.error.code).toBe('NOTE_REQUIRED');
  });
});

describe('Paket düzeltmesi · değiştirme kuralları', () => {
  it('replaces exact text where asked and refuses a rule that finds nothing', async () => {
    const t = await world();
    const send = (corrections: any[], confirm = false) => t.request('/api/admin/content-package/corrections', 'POST', { corrections, note, confirm }, 'admin');
    expect((await send([{ externalId: 'SB511-01', replace: [{ from: 'Elanın', to: 'x' }] }])).data.errors[0]).toContain('bulunamadı');
    const r = await send([{ externalId: 'SB511-01', replace: [{ from: 'Ela’in', to: 'Ela’nın' }] }], true);
    expect(r.data.corrected, r.text).toBe(1);
    const q = t.db.prepare(`SELECT stem_text,solution_text FROM question_bank WHERE id='q1'`).get() as any;
    expect([q.stem_text, q.solution_text].join(' ')).not.toContain('Ela’in');
    expect(t.db.prepare(`SELECT hint FROM content_package_items WHERE external_id='SB511-01'`).get()).toEqual({ hint: 'Ela’nın kartına bak.' });
  });
});
