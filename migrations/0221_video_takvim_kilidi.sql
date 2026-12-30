-- Akademik takvim kilidi (sahip, 30 Aralık 2026: "videolar takvim gelmeden aktifleşmemeli. öğretmen veya kurum isterse
-- ancak görebilmeli … ikisinde de olsun"). Tarihler data/akademik-takvim/*.json dosyasında; burada yalnızca erken açmalar.
CREATE TABLE IF NOT EXISTS video_story_early_unlocks (
  id TEXT PRIMARY KEY,
  story_id TEXT NOT NULL REFERENCES video_stories(id) ON DELETE CASCADE,
  institution_id TEXT NOT NULL REFERENCES institutions(id),
  class_id TEXT REFERENCES classes(id),
  unlocked_by TEXT NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_vs_unlock_scope ON video_story_early_unlocks(story_id, institution_id, IFNULL(class_id, ''));
CREATE INDEX IF NOT EXISTS idx_vs_unlock_lookup ON video_story_early_unlocks(institution_id, story_id);
