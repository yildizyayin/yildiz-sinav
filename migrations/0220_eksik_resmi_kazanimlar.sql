-- Sahip, 25 Ara 2026 ("eksiklerini ve yanlışlarını gider"): MEB'in 2027–2028 programında olup katalogda eksik kalan
-- üç 5. sınıf öğrenme çıktısı eklenir (kaynak: data/maarif/official-curricula-collected.json, tymm.meb.gov.tr).
-- Her biri aynı ünitedeki kardeş kazanımın müfredat sürümüne, konusuna ve ünitesine bağlanır; kardeşi olmayan
-- ortamda (yerel test) hiçbir şey eklenmez. Sosyal Bilgiler paketindeki ek hataları da onay bekleyen sorularda düzeltilir.
INSERT INTO outcomes(id,curriculum_version_id,subject_id,grade_level,code,topic,subtopic,title,official,active,parent_outcome_id,node_type,unit)
SELECT 'out_prod_fb571_tymm2028',o.curriculum_version_id,o.subject_id,5,'FB.5.7.1',o.topic,NULL,'Evsel atıklarda geri dönüştürülebilen ve dönüştürülemeyen maddeleri sınıflandırabilme',1,1,NULL,'OUTCOME',o.unit
FROM outcomes o WHERE o.code='FB.5.7.2' AND o.grade_level=5 AND o.active=1
  AND NOT EXISTS(SELECT 1 FROM outcomes x WHERE x.code='FB.5.7.1' AND x.grade_level=5 AND x.active=1) LIMIT 1;
INSERT INTO outcomes(id,curriculum_version_id,subject_id,grade_level,code,topic,subtopic,title,official,active,parent_outcome_id,node_type,unit)
SELECT 'out_prod_sb561_tymm2028',o.curriculum_version_id,o.subject_id,5,'SB.5.6.1',o.topic,NULL,'Teknolojik gelişmelerin toplum hayatına etkilerini tartışabilme',1,1,NULL,'OUTCOME',o.unit
FROM outcomes o WHERE o.code='SB.5.6.2' AND o.grade_level=5 AND o.active=1
  AND NOT EXISTS(SELECT 1 FROM outcomes x WHERE x.code='SB.5.6.1' AND x.grade_level=5 AND x.active=1) LIMIT 1;
INSERT INTO outcomes(id,curriculum_version_id,subject_id,grade_level,code,topic,subtopic,title,official,active,parent_outcome_id,node_type,unit)
SELECT 'out_prod_eng57r3_tymm2028',o.curriculum_version_id,o.subject_id,5,'ENG5.7.R3',o.topic,NULL,'Students can make meaning of / derive meaning from the current content about “life in nature with types of animals in nature; wild animals in nature; their habitats” by reading it carefully.',1,1,NULL,'OUTCOME',o.unit
FROM outcomes o WHERE o.code='ENG5.7.R2' AND o.grade_level=5 AND o.active=1
  AND NOT EXISTS(SELECT 1 FROM outcomes x WHERE x.code='ENG5.7.R3' AND x.grade_level=5 AND x.active=1) LIMIT 1;

INSERT INTO learning_nodes(id,academic_year,node_type,subject_id,grade_level,code,title,parent_id,official,source_url,active,curriculum_version_id,official_code)
SELECT 'ln_'||o.id,cv.academic_year,'OUTCOME',o.subject_id,o.grade_level,o.code,o.title,NULL,1,s.source_url,1,o.curriculum_version_id,o.code
FROM outcomes o JOIN curriculum_versions cv ON cv.id=o.curriculum_version_id
LEFT JOIN learning_nodes s ON s.id=(SELECT 'ln_'||k.id FROM outcomes k WHERE k.curriculum_version_id=o.curriculum_version_id AND k.id<>o.id LIMIT 1)
WHERE o.id IN ('out_prod_fb571_tymm2028','out_prod_sb561_tymm2028','out_prod_eng57r3_tymm2028')
  AND NOT EXISTS(SELECT 1 FROM learning_nodes n WHERE n.id='ln_'||o.id);

-- SB511 sorularında özel isim ekleri: "Ela’in" → "Ela’nın" vb. (yalnız onay bekleyen sorular)
UPDATE question_bank SET
  stem_text=replace(replace(replace(replace(stem_text,'Ela’in','Ela’nın'),'Arda’in','Arda’nın'),'Aslı’in','Aslı’nın'),'Duru’in','Duru’nun'),
  options_json=replace(replace(replace(replace(options_json,'Ela’in','Ela’nın'),'Arda’in','Arda’nın'),'Aslı’in','Aslı’nın'),'Duru’in','Duru’nun'),
  solution_text=replace(replace(replace(replace(solution_text,'Ela’in','Ela’nın'),'Arda’in','Arda’nın'),'Aslı’in','Aslı’nın'),'Duru’in','Duru’nun'),
  review_revision=review_revision+1, updated_at=CURRENT_TIMESTAMP,
  review_checks_json=NULL, reviewed_by=NULL, reviewed_at=NULL,
  content_edited_by='svc-soru-ajani', content_edit_note='Sahip kararı 25.12.2026: özel isim ekleri düzeltildi (Duru’nun, Ela’nın, Arda’nın, Aslı’nın).'
WHERE review_status='REVIEW'
  AND EXISTS(SELECT 1 FROM users WHERE id='svc-soru-ajani')
  AND NOT EXISTS(SELECT 1 FROM studio_document_items WHERE question_id=question_bank.id)
  AND NOT EXISTS(SELECT 1 FROM studio_exam_booklet_positions WHERE source_question_id=question_bank.id)
  AND NOT EXISTS(SELECT 1 FROM coach_mini_test_questions WHERE question_id=question_bank.id)
  AND NOT EXISTS(SELECT 1 FROM coach_question_exposures WHERE question_id=question_bank.id)
  AND NOT EXISTS(SELECT 1 FROM question_practice_attempts WHERE question_id=question_bank.id)
  AND NOT EXISTS(SELECT 1 FROM assessment_responses WHERE question_id=question_bank.id)
  AND NOT EXISTS(SELECT 1 FROM student_personal_book_items WHERE bank_question_id=question_bank.id)
  AND NOT EXISTS(SELECT 1 FROM zero_error_booklet_items WHERE bank_question_id=question_bank.id)
  AND (stem_text||COALESCE(options_json,'')||COALESCE(solution_text,'')) GLOB '*’in*'
  AND (instr(stem_text||COALESCE(options_json,'')||COALESCE(solution_text,''),'Ela’in')>0 OR instr(stem_text||COALESCE(options_json,'')||COALESCE(solution_text,''),'Arda’in')>0
    OR instr(stem_text||COALESCE(options_json,'')||COALESCE(solution_text,''),'Aslı’in')>0 OR instr(stem_text||COALESCE(options_json,'')||COALESCE(solution_text,''),'Duru’in')>0);
