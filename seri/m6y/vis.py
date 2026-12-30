# Her bölüm için sahne planı: (plaka, panel başlığı, panel satırları | None, ek)
# Paneller sorunun cevabını içermez; cevap, cevap repliğiyle yeşil etiket olarak gelir.
VIS = {
'mat613': {'line2': 'Asal ve bileşik sayılar', 's': {
  's1': ('koridor', 'KULÜP PANOSU', ['Bilim Kulübü: 12 kişi', 'Satranç Kulübü: 13 kişi']),
  's2': ('sinif', '13 KİŞİ EŞİT TAKIMLARA?', ['13 ÷ 2 → 1 artar', '13 ÷ 3 → 1 artar', '12 = 2 × 6 = 3 × 4']),
  's3': ('fuar_bos', 'DİĞER KULÜPLER', ['İp atlama: 11', 'Müzik: 7', 'Resim: 15']),
  's4': ('sinif', 'ÇARPAN AĞACI', ['12 = 2 × 6', '6 = 2 × 3', 'Dallar asal sayıda durur']),
  's5': ('koridor', 'SON DAKİKA', ['Uyku Kulübü: 1 üye']), 'kuantum': 's5'}},
'mat616': {'line2': 'Ondalık gösterim ve basamak değeri', 's': {
  's1': ('muze', None, None),
  's2': ('bloklar', 'YAPI BLOKLARI', ['1 bütün = 10 dilim', '1 dilim = 1/10 = 0,1', '1 küçük küp = 1/100 = 0,01']),
  's3': ('bloklar', 'KÖPRÜ: 1,3 METRE', ['1 bütün + 3 dilim']),
  's4': ('bloklar', 'KAPI DÜĞMELERİ', ['0,5', '0,50']),
  's5': ('muze', 'BİLET', ['12,75 TL']), 'kuantum': 's5'}},
'mat617': {'line2': 'Kesir ve bölme', 's': {
  's1': ('bahce_sabah', '29 EKİM HAZIRLIĞI', ['3 tepsi börek', '4 masa']),
  's2': ('ogretmenler', '3 TEPSİ · 4 MASA', ['Her tepsi 4 parça', 'Her masaya her tepsiden 1 parça']),
  's3': ('sinif', '2 PASTA · 5 MASA', ['Her masaya ne kadar?']),
  's4': ('sinif', 'KURAL', ['1 ÷ 2 = 1/2', '3 ÷ 4 = 3/4', 'a ÷ b = a/b']),
  's5': ('bahce_sabah', '7 ŞİŞE · 2 MASA', ['Her masaya kaç şişe?']), 'kuantum': 's5'}},
'mat621': {'line2': 'Uzunluk ölçme birimleri', 's': {
  's1': ('kamp', 'DEFİNE HARİTASI', ['1 km = 1000 m', '1 m = 100 cm', '1 cm = 10 mm']),
  's2': ('orman', '1. İPUCU', ['Kamp alanından 1,2 km yürü']),
  's3': ('orman', '2. İPUCU', ['Büyük çamdan kuzeye 350 cm', 'İp: 1 metre']),
  's4': ('orman', '3. İPUCU', ['Anahtarın boyunu ölç', 'Şifre o sayı']),
  's5': ('kamp', 'YÜRÜNEN YOL', ['1200 m + 800 m'])}},
'mat622': {'line2': 'Veri toplama ve karar', 's': {
  's1': ('sinif', 'BAHAR GEZİSİ', ['Bilim merkezi?', 'Hayvanat bahçesi?', 'Müze?']),
  's2': ('koridor', 'ANKET SORUSU', ['Gezide hangi yere gitmek istersin?']),
  's3': ('calisma_odasi', 'SONUÇLAR', ['Bilim merkezi: 14', 'Hayvanat bahçesi: 9', 'Müze: 5']),
  's4': ('calisma_odasi', 'SÜTUN GRAFİĞİ', ['Bilim merkezi  ██████████████  14', 'Hayvanat bahçesi  █████████  9', 'Müze  █████  5']),
  's5': ('sinif', 'KARAR', ['Veriye göre karar ver']), 'kuantum': 's5'}},
'mat631': {'line2': 'Paralel doğrular ve açılar', 's': {
  's1': ('lab', None, None),
  's2': ('lab', 'LAZER LABİRENTİ', ['İki lazer paralel', 'Üçüncü lazer ikisini kesiyor', 'Üst kesişim, sol üst: 60°'], 'par'),
  's3': ('lab', 'DIŞ TERS AÇILAR', ['Paralel doğruların dışında', 'kesenin zıt yanlarında'], 'par'),
  's4': ('lab', 'ÇIKIŞ KAPISI', ['Şifre: 60°’nin yanındaki açı'], 'par'),
  's5': ('bahce_sabah', 'SON LAZER', ['Paralel lazerler', 'Bir açı: 70°'])}},
'mat632': {'line2': 'Paralel doğrular ve dörtgenler', 's': {
  's1': ('bahce_sabah', 'SON DAKİKA', ['Kuantum kayboldu!']),
  's2': ('sehir', None, None),
  's3': ('sehir', 'UÇAN KAMERA', ['İki cadde de paralel', 'Karşılıklı kenarlar ikişer ikişer paralel']),
  's4': ('kutuphane', 'ŞEHİR HARİTASI', ['Paralelkenar blok', 'Bir kenar: 80 m']),
  's5': ('kutuphane', 'KUANTUM NEREDE?', ['Yamuk mu, paralelkenar mı?']), 'kuantum': 's5'}},
'mat633': {'line2': 'Köşegenler ve dörtgenler', 's': {
  's1': ('lab', 'KATLANIR KÖPRÜ', ['İki çubuk', 'Ortalarından birleşiyor']),
  's2': ('lab', '1. DENEME', ['Farklı boy çubuklar', 'Birbirini ortalıyor']),
  's3': ('lab', '2. DENEME', ['Eşit boy çubuklar', 'Birbirini ortalıyor']),
  's4': ('orman', '3. DENEME', ['Çubuklar birbirine dik', 'Birbirini ortalıyor']),
  's5': ('orman', 'SON ADIM', ['Eşit çubuklar', 'Birbirine dik']), 'kuantum': 's5'}},
'mat635': {'line2': 'Bilinmeyeni bulma ve denge', 's': {
  's1': ('lab', 'GİZEMLİ KUTU MAKİNESİ', ['Terazi dengede mi?']),
  's2': ('lab', 'TERAZİ', ['Sol: kutu + 3 bilye', 'Sağ: 10 bilye', 'İki kefeden aynı şeyi al']),
  's3': ('ogretmenler', 'KANTİN', ['2 paket + 4 simit', '= 20 simit']),
  's4': ('sinif', 'TAHTA', ['Bir sayının 3 katı = 15']),
  's5': ('lab', 'SON DENEME', ['Sol: 2 kutu + 5 bilye', 'Sağ: 1 kutu + 9 bilye']), 'kuantum': 's5'}},
'mat636': {'line2': 'Sayı ve şekil örüntüleri', 's': {
  's1': ('fuar_bos', 'İP ATLAMA FİNALİ', ['6-A: Zeynep', '6-B: Nehir']),
  's2': ('fuar_bos', 'SKOR TABELASI · ZEYNEP', ['1. dakika: 20', '2. dakika: 25', '3. dakika: 30']),
  's3': ('bahce_sabah', 'NEHİR’İN ISINMA SERİSİ', ['3 · 6 · 12 · 24 · ?']),
  's4': ('fuar_bos', 'ÇUBUK ÖRÜNTÜSÜ', ['1. adım: 4', '2. adım: 7', '3. adım: 10']),
  's5': ('fuar_bos', 'ZEYNEP’İN KURALI', ['Dakika × 5 + 15'])}},
'mat637': {'line2': 'Cebirsel ifadeler ve algoritmalar', 's': {
  's1': ('fuar', 'TEKNOLOJİ FUARI', ['Adım robotu', '1 komut = 3 adım']),
  's2': ('fuar', 'KOMUT SAYISI: n', ['Adım sayısı: 3n']),
  's3': ('fuar', 'BAŞLANGIÇ: 2 ADIM ÖNDE', ['Adım sayısı: 3n + 2']),
  's4': ('fuar', 'ALGORİTMA', ['Bir sayı seç', '2 ile çarp', '4 ekle']),
  's5': ('fuar', 'SAHNE', ['n = 10']), 'kuantum': 's5'}},
'mat641': {'line2': 'Uzunluk ve alan birimleri', 's': {
  's1': ('piknik', 'PİKNİK ÖRTÜSÜ', ['Kare', 'Bir kenarı 1 m']),
  's2': ('piknik', '1 m = 10 dm', ['Kenar 10 katı → alan 10 × 10 katı']),
  's3': ('piknik', '1 m = 100 cm', ['1 m² = ? cm²']),
  's4': ('orman', 'YÜRÜYÜŞ YOLU', ['3 m² çim']),
  's5': ('piknik', 'KUMDAKİ İKİ ALAN', ['500 dm²', '2 m²'])}},
'mat642': {'line2': 'Paralelkenar ve üçgenin alanı', 's': {
  's1': ('calisma_odasi', 'ÖDEV', ['Paralelkenarın alanı']),
  's2': ('calisma_odasi', 'KES · TAŞI', ['Paralelkenar → dikdörtgen', 'Alan = taban × yükseklik', 'Taban 8 cm · Yükseklik 5 cm']),
  's3': ('ogretmenler', 'KARE TOST', ['Köşeden köşeye kes → 2 üçgen', 'Taban 6 cm · Yükseklik 4 cm']),
  's4': ('calisma_odasi', 'ÇATI PENCERESİ', ['Paralelkenar', 'Taban 10 dm · Yükseklik 6 dm']),
  's5': ('calisma_odasi', 'YÜKSEKLİK', ['Nasıl çizilir?'])}},
'mat643': {'line2': 'Alan problemleri', 's': {
  's1': ('bahce_sabah', 'BAHÇE KULÜBÜ', ['3 tarh: dikdörtgen, üçgen, paralelkenar']),
  's2': ('bahce_sabah', 'DİKDÖRTGEN TARH', ['6 m × 2 m']),
  's3': ('bahce_sabah', 'SERA', ['1 m² → 5 fide', '12 m² → ?']),
  's4': ('bahce_sabah', 'ÜÇGEN TARH', ['Taban 4 m · Yükseklik 3 m']),
  's5': ('sinif', 'TOPLAM ALAN', ['Dikdörtgen: 12 m²', 'Üçgen: 6 m²', 'Paralelkenar: 10 m²']), 'kuantum': 's5'}},
'mat644': {'line2': 'Çember ve pi sayısı', 's': {
  's1': ('lab', 'Pİ MAKİNESİ', ['Çevre ve çap ölçer']),
  's2': ('lab', 'TABAK', ['Çap: 20 cm', 'Çevre: 62,8 cm', 'Çevre ÷ çap = ?']),
  's3': ('bahce_sabah', 'BİSİKLET TEKERLEĞİ', ['Çap: 50 cm', 'Çevre: 157 cm']),
  's4': ('bahce_sabah', 'Pİ SAYISI', ['Çevre ÷ çap ≈ 3,14']),
  's5': ('lab', 'HALKA', ['Çap: 10 cm', 'π ≈ 3,14']), 'kuantum': 's5'}},
'mat646': {'line2': 'Merkez açı ve yay', 's': {
  's1': ('donme_dolap', None, None),
  's2': ('donme_dolap', 'DÖNME DOLAP', ['12 kabin, eşit aralıklı', 'Tam tur: 360°']),
  's3': ('donme_dolap', 'YAY', ['Komşu kabinler arası yay: 2 m', 'Açı 2 katı → yay 2 katı']),
  's4': ('donme_dolap', 'ŞENLİK SAHNESİ', ['Yarım çember', 'Merkez açı: 180°']),
  's5': ('donme_dolap', 'ÇEYREK TUR', ['Merkez açı: 90°']), 'kuantum': 's5'}},
}
