-- Karma sınav 2b (1 Dec 2026): açık uçlu, boşluk doldurma ve eşleştirme soruları; puan; elle puanlama.
-- Multiple-choice rows keep correct_answer as before. Other kinds leave it NULL and keep their key in answer_json.
ALTER TABLE quick_test_questions ADD COLUMN qtype TEXT NOT NULL DEFAULT 'MC' CHECK(qtype IN ('MC','OPEN','FILL','MATCH'));
ALTER TABLE quick_test_questions ADD COLUMN points REAL CHECK(points IS NULL OR (points>0 AND points<=100));
ALTER TABLE quick_test_questions ADD COLUMN answer_json TEXT;
ALTER TABLE quick_test_questions ADD COLUMN answer_lines INTEGER CHECK(answer_lines IS NULL OR answer_lines BETWEEN 1 AND 20);

-- Teacher grades per question: {"<qid>": {"points": 4, "note": "…", "by": "<user>", "at": "…"}}.
ALTER TABLE quick_test_attempts ADD COLUMN grades_json TEXT;
ALTER TABLE quick_test_attempts ADD COLUMN pending_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE quick_test_attempts ADD COLUMN earned_points REAL;
ALTER TABLE quick_test_attempts ADD COLUMN total_points REAL;
