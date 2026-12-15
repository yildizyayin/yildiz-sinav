-- Tek paket: bütün modüller açık (owner, 15 Dec 2026: "tek paketimiz olacak"; öğretmen paneli testinde "ödev ve testlerde
-- öğrenme evreni, video hikâye, mini oyun, soru havuzundan seç tarzı bir şeyler yok" → "Hepsini aç").
-- Ödev Merkezi, Soru havuzu / Testlerim / Hızlı Test ve Öğrenme Evreni every institution has unless switched off one by one.
UPDATE platform_features SET enabled_default=1 WHERE feature_key IN ('ASSIGNMENTS','STUDIO','LEARNING_UNIVERSE');
