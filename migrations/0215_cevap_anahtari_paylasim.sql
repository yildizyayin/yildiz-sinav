-- Cevap anahtarı paylaşımı (owner, 15 Dec 2026: "cevap anahtarı kısmında merkezin onayladığı cevap anahtarlarını
-- görebilsin. kurum yöneticisi rehber isterse öğretmen de öğrenci de görebilsin" — karar: sınav sınav kutucukla,
-- başta kapalı). One row per institution and exam: which of its groups may open the centre's answer key.
CREATE TABLE IF NOT EXISTS exam_answer_key_shares (
  institution_id TEXT NOT NULL REFERENCES institutions(id),
  exam_id TEXT NOT NULL REFERENCES exams(id),
  guidance INTEGER NOT NULL DEFAULT 0,
  teacher INTEGER NOT NULL DEFAULT 0,
  student INTEGER NOT NULL DEFAULT 0,
  updated_by TEXT,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (institution_id, exam_id)
);
