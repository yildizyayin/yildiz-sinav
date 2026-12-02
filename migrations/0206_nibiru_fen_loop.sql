-- Nibiru fen döngüsü (owner, 2 Dec 2026): "youtube kazanım videoları fen grubunda şimdilik olmayacak onun yerine bizim
-- bu hikayeli videolar olacak sonra mini oyun sonra mini 5 soruluk test". Decisions the same day: 5–8 Fen Bilimleri
-- first; a lost game still goes on to the test (at most two game tries); a failed test goes straight to the teacher;
-- no parent notice; at most one active fen loop per student.
-- flow FEN: Videolu Hikâye → Öğrenme Evreni mini oyunu → 5 soruluk mini test. CLASSIC loops are unchanged.
ALTER TABLE nibiru_outcome_loops ADD COLUMN flow TEXT NOT NULL DEFAULT 'CLASSIC';
ALTER TABLE nibiru_outcome_loops ADD COLUMN story_id TEXT REFERENCES video_stories(id) ON DELETE SET NULL;
ALTER TABLE nibiru_outcome_loops ADD COLUMN story_run_id TEXT REFERENCES video_story_runs(id) ON DELETE SET NULL;
ALTER TABLE nibiru_outcome_loops ADD COLUMN story_done_at TEXT;
-- the story's decisions the student first answered with a misconception, e.g. [{"prompt":…,"text":…}] — for the teacher
ALTER TABLE nibiru_outcome_loops ADD COLUMN misconceptions_json TEXT;
ALTER TABLE nibiru_outcome_loops ADD COLUMN game_attempts INTEGER NOT NULL DEFAULT 0;
ALTER TABLE nibiru_outcome_loops ADD COLUMN game_best_percent REAL;
ALTER TABLE nibiru_outcome_loops ADD COLUMN game_done_at TEXT;
CREATE INDEX IF NOT EXISTS idx_nibiru_loop_fen_active ON nibiru_outcome_loops(student_id,flow,status);
