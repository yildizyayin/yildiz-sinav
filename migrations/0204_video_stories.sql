-- Videolu Hikâye (owner, 1 Dec 2026): "video izlerken sistem bir anda videonun içerisinde öğrenciye şık sunacak …
-- Black Mirror gibi seçeneklere göre hikâye farklı olsun". A story is a small graph of our own short videos (scenes):
-- questions pause a scene at a second, a decision at a scene's end picks the next scene. The whole graph, answers
-- included, lives in graph_json and never leaves the server whole; students see only APPROVED stories.
CREATE TABLE IF NOT EXISTS video_stories (
  id TEXT PRIMARY KEY,
  outcome_id TEXT NOT NULL REFERENCES outcomes(id) ON DELETE CASCADE,
  grade_level INTEGER NOT NULL CHECK(grade_level BETWEEN 1 AND 12),
  title TEXT NOT NULL,
  summary TEXT,
  graph_json TEXT NOT NULL,
  rights TEXT NOT NULL DEFAULT 'OWNED' CHECK(rights IN ('OWNED','LICENSED')),
  status TEXT NOT NULL DEFAULT 'REVIEW' CHECK(status IN ('DRAFT','REVIEW','APPROVED','RETIRED')),
  created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  approved_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  approved_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_video_stories_grade ON video_stories(grade_level, status);
CREATE INDEX IF NOT EXISTS idx_video_stories_outcome ON video_stories(outcome_id);

-- One viewing. Choices and answers are kept for the student's own summary and, counted together, the teacher's report.
CREATE TABLE IF NOT EXISTS video_story_runs (
  id TEXT PRIMARY KEY,
  story_id TEXT NOT NULL REFERENCES video_stories(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  student_id TEXT REFERENCES student_entities(id) ON DELETE CASCADE,
  institution_id TEXT REFERENCES institutions(id) ON DELETE CASCADE,
  path_json TEXT NOT NULL DEFAULT '[]',
  answers_json TEXT NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'PLAYING' CHECK(status IN ('PLAYING','FINISHED')),
  lu_session_id TEXT,
  started_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  finished_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_video_story_runs_story ON video_story_runs(story_id, status);
CREATE INDEX IF NOT EXISTS idx_video_story_runs_student ON video_story_runs(student_id, story_id);
