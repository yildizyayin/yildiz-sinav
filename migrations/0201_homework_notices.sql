-- Ödev bildirimleri (owner, 1 Dec 2026: "bildirimler: ödev ve sınav sonuçları otomatik"). A new choice in
-- "Bildirim tercihlerim": HOMEWORK (new homework, last day tomorrow, a task from the teacher). The CHECK of
-- nibiru_notify_prefs is widened by rebuilding the table with its rows.
CREATE TABLE nibiru_notify_prefs_new (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category TEXT NOT NULL CHECK(category IN ('RESULT','ABSENCE','GUIDANCE','MEETING','WEEKLY','STAFF','HOMEWORK')),
  enabled INTEGER NOT NULL CHECK(enabled IN (0,1)),
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY(user_id, category)
);
INSERT INTO nibiru_notify_prefs_new(user_id,category,enabled,updated_at) SELECT user_id,category,enabled,updated_at FROM nibiru_notify_prefs;
DROP TABLE nibiru_notify_prefs;
ALTER TABLE nibiru_notify_prefs_new RENAME TO nibiru_notify_prefs;
