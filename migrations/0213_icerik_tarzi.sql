-- İçerik tarzı (owner, 14 Dec 2026: "bunu bir kalıp haline getirmeyelim … çeşitlilik önemli … ilerde raporlardan şunu
-- elde edebiliriz öğrenciler izledikleri videoların en çok hangisinde gerçek kazanıma ulaşmış bulabiliriz").
-- Every story and live book records the style it was made in, so the platform editor can compare styles by what
-- matters: whether students who finished it later reached the outcome (the Birleşik Karne "learned" rule).
ALTER TABLE video_stories ADD COLUMN style TEXT NOT NULL DEFAULT 'SINIF_MACERASI';
ALTER TABLE live_books ADD COLUMN style TEXT NOT NULL DEFAULT 'CANLI_KITAP';
UPDATE live_books SET style='KESIF_LAB' WHERE json_extract(book_json,'$.lab') IS NOT NULL;
