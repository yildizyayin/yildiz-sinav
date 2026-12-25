-- Sahip kararı (25 Ara 2026): "video çözümlerini ekleme sil". Soru havuzundaki çözüm videoları kaldırılır.
-- Soru metni, şıklar, çözüm yazısı ve soru görselleri (IMAGE) korunur.
UPDATE question_media_jobs SET attached_asset_id = NULL
  WHERE attached_asset_id IN (SELECT id FROM question_assets WHERE asset_type = 'SOLUTION_VIDEO');
DELETE FROM question_content_blocks
  WHERE asset_id IN (SELECT id FROM question_assets WHERE asset_type = 'SOLUTION_VIDEO');
DELETE FROM question_assets WHERE asset_type = 'SOLUTION_VIDEO';
