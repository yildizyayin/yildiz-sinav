-- Sınıf oyunları (owner, 16 Dec 2026: "bunun gibi 2-3 oyun daha tasarlamalıyız" → "oyun fikirlerini sevdim").
-- The same live room, questions, team rule and evidence as Sınıf Uzay Yarışı; only the class picture differs:
-- SPACE (roket), TOWER (Kazanım Kulesi), TREASURE (Hazine Haritası), MATCH (Hızlı Eşleştir).
ALTER TABLE class_races ADD COLUMN game_mode TEXT NOT NULL DEFAULT 'SPACE';
