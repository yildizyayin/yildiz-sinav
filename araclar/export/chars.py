import json, collections
P='/home/claude/export/P'
eps=json.load(open(f'{P}/episode_registry.json'))
app=collections.defaultdict(list)
for e in eps:
    for c in e['characters']: app[c].append(e['key'])
def A(*names): return sorted({k for n in names for k in app.get(n, [])})
U='bilinmiyor (kayıtlarda yok)'
img=lambda *f: [f'02_KARAKTERLER/{x}' for x in f]
C=[
 {'id':'kaan','name':'Kaan','surname':U,'age':U,'grade':'5-A (1. sezon), 6-A (2. sezon)','role':'Ana karakter. YouTuber: kamerasıyla video çeker, canlı yayın açar, olayları geri sarıp analiz eder (sahip, 29.12.2026).',
  'personality':'Enerjik, şakacı, meraklı; rekor ve istatistik meraklısı (5. sınıf "Rekor Sayacı" canlı yayını).',
  'appearance':{'kod_cizimi_bust':'Koyu siyah, dikenli kısa saç; buğday ten (#d9a074); lacivert göz; yeşil kapüşonlu (#2fb37a), göğüste ANUNEX "A" işareti','kod_cizimi_ayakta':'Aynı saç; yeşil kapüşonlu, koyu pantolon, beyaz ayakkabı'},
  'outfit':'Yeşil kapüşonlu','voice':{'google':'Puck'},'relations':'Ela ile ANUNEX TV ekibi; Mert ile dostça vlog rekabeti; Bulut ve Kenan\'ın maçlarını çeker (6. sınıf planı).',
  'images':img('kod_cizimleri/kaan_bust_5sinif.png','kod_cizimleri/kaan_ayakta_6sinif.png'),'episodes':A('Kaan')},
 {'id':'ela','name':'Ela','surname':U,'age':U,'grade':'5-A, 6-A','role':'Ana karakter. Spiker: ANUNEX TV / ANUNEX Spor sesi, maçları canlı anlatır, haber sunar, röportaj yapar.',
  'personality':'Hızlı düşünen, net konuşan, doğru bilgiye önem veren.',
  'appearance':{'kod_cizimi_bust':'Koyu kahverengi saç, iki yanda topuz, pembe saç bandı; açık ten (#f1b78d); YUVARLAK GÖZLÜKLÜ; sarı üst (#ffd166)','kod_cizimi_ayakta':'Aynı saç ve pembe bant; GÖZLÜKSÜZ; pembe üst, kahverengi pantolon'},
  'contradiction':'Bust (5. sınıf yayın masası) çiziminde gözlüklü, ayakta öğrenci çiziminde gözlüksüz. Sahibin model sayfasında Ela yok. Hangisinin esas olduğu karar bekliyor.',
  'voice':{'google':'Leda'},'relations':'Kaan ile ekip; Leyla Öğretmen ve Nibiru Hoca ile röportajlar.','images':img('kod_cizimleri/ela_bust_5sinif.png','kod_cizimleri/ela_ayakta_6sinif.png'),'episodes':A('Ela')},
 {'id':'bulut','name':'Bulut','full_name':'Aras Bulut Yıldız','age':U,'grade':'5-A, 6-A','role':'Kartallar 10 numara, forvet. Maç bölümlerinde ana karakter, ders bölümlerinde yardımcı.',
  'personality':'Hızlı, cesur, çalım ustası (6. sınıf planı).',
  'appearance':{'kod_cizimi':'Koyu kahverengi, gür saç; kulakları örter, sivri kahküller; açık ten (#f4d0b5); kahverengi göz; kırmızı kapüşonlu, lacivert cep, mavi kot, beyaz ayakkabı','sahip_model_sayfasi':'Aynı saç ve kırmızı kapüşonlu, ayağının altında top'},
  'outfit':'Okulda kırmızı kapüşonlu; maçta kırmızı-lacivert dikey çizgili forma, 10 numara, lacivert şort, kırmızı tozluk, siyah krampon; 5. sınıf final bölümünde boyunda madalya',
  'voice':{'google':'Fenrir','contradiction':'mat511a (Dev Final) bölümünde "Aras Bulut Yıldız" Achird sesiyle; sonraki bütün bölümlerde Bulut = Fenrir.'},
  'special_rules':'Sahibin gerçek çocuğudur: yalnızca çizgi film karakteri; çoğunlukla "Bulut" diye anılır; aile bilgisi kullanılmaz ve pakete eklenmez.',
  'images':img('kod_cizimleri/aras_bust_5sinif.png','kod_cizimleri/aras_ayakta_6sinif.png','sahip_gorselleri/6A_da_Bir_Gun_model_sayfasi.png','gemini_denemeleri/bulut-v2/sayfa.png','gemini_denemeleri/bulut-v2/ifadeler.png','gemini_denemeleri/mac-deneme/bulut-top.png'),
  'motion_assets':img('gemini_denemeleri/bulut-v2/yuru4.png','gemini_denemeleri/bulut-v2/kos4.png','gemini_denemeleri/mac-deneme/bulut-calim-sut.png','gemini_denemeleri/mac-deneme/bulut-sevinc.png'),'episodes':A('Bulut','Aras Bulut Yıldız')},
 {'id':'kenan','name':'Kenan','full_name':'Kenan Marini','age':U,'grade':'5-A, 6-A','role':'Kartallar 9 numara, kaptan. Maç bölümlerinde ana karakter.','personality':'Sakin, taktikçi, takımı toparlayan (6. sınıf planı).',
  'appearance':{'kod_cizimi':'Siyah kıvırcık saç, esmer ten (#c98a5e), koyu göz; lacivert-kırmızı çizgili kazak','sahip_model_sayfasi':'Kıvırcık saç, lacivert-kırmızı çizgili kazak, başparmak yukarı'},
  'outfit':'Maçta Kartallar forması, 9 numara','voice':{'google':'Achird','contradiction':'mat511a bölümünde "Kenan Marini" Fenrir sesiyle; sonraki bölümlerde Kenan = Achird.'},
  'special_rules':'Uydurma karakterdir.','images':img('kod_cizimleri/kenan_bust_5sinif.png','kod_cizimleri/kenan_ayakta_6sinif.png'),'episodes':A('Kenan','Kenan Marini')},
 {'id':'ali','name':'Ali','surname':U,'age':U,'grade':'5-A, 6-A','role':'Sınıf arkadaşı; 6. sınıf planında Kartallar kalecisi ("açı hesaplayan kaleci").','personality':'Her şeyi hesaplar, şakacı.',
  'appearance':{'kod_cizimi':'Kısa siyah saç, yuvarlak gözlük, turuncu çizgili kazak, gri pantolon'},'voice':{'google':'Algieba'},'images':img('kod_cizimleri/ali_ayakta_6sinif.png'),'episodes':A('Ali')},
 {'id':'can','name':'Can','surname':U,'age':U,'grade':'5-A, 6-A','role':'Sınıf arkadaşı; 6. sınıf planında Kartallar defansı.','personality':'5. sınıfta yeni ve çekingen; 6. sınıfta özgüven kazanır (plan).',
  'appearance':{'kod_cizimi':'Sarı saç, mavi göz, yeşil hırka'},'voice':{'google':'Umbriel'},'images':img('kod_cizimleri/can_ayakta_6sinif.png'),'episodes':A('Can')},
 {'id':'elif','name':'Elif','surname':U,'age':U,'grade':'5-A, 6-A','role':'Sınıf arkadaşı.','personality':'Okçu, sakin, dikkatli gözlemci.',
  'appearance':{'kod_cizimi':'Siyah örgülü saç, mavi ceket, sarı ayakkabı'},'voice':{'google':'Sulafat'},'images':img('kod_cizimleri/elif_ayakta_6sinif.png'),'episodes':A('Elif')},
 {'id':'zeynep','name':'Zeynep','surname':U,'age':U,'grade':'5-A, 6-A','role':'Sınıf arkadaşı; ip atlama tutkunu (5. sınıf "İp Atlama Yarışı"); 6. sınıfta Nehir ile ip atlama finali (plan).','personality':'Sporcu, rekabetçi ama centilmen.',
  'appearance':{'kod_cizimi':'Koyu at kuyruğu, mor kapüşonlu'},'voice':{'google':'Kore'},'images':img('kod_cizimleri/zeynep_ayakta_6sinif.png'),'episodes':A('Zeynep')},
 {'id':'defne','name':'Defne','surname':U,'age':U,'grade':'5-B (5. sınıf kadro kartı); 6. sınıfta 6-B planlandı, ama sahibin "6-A\'da Bir Gün" sayfasında 6-A\'da görünüyor','role':'Robot ve teknoloji meraklısı.',
  'contradiction':'Sınıfı karar bekliyor (6-A mı 6-B mi).','appearance':{'kod_cizimi':'Kızıl kıvırcık saç, yeşil göz, robot yüzlü sarı tişört, kırmızı ayakkabı'},'voice':{'google':'Despina'},'images':img('kod_cizimleri/defne_ayakta_6sinif.png'),'episodes':A('Defne')},
 {'id':'mete','name':'Mete','surname':U,'age':U,'grade':'5-A, 6-A','role':'Sınıf arkadaşı; 6. sınıf planında Kartallar orta sahası.','personality':'Pratik zekâlı, elinden top düşmez (plan); sahibin sayfasında dizüstü bilgisayarla.',
  'appearance':{'sahip_model_sayfasi':'Kahverengi saç, petrol mavisi kapüşonlu, dizüstü bilgisayar','kod_cizimi':'kodda ayrı çizimi yok (genel öğrenci çizimiyle)'},'voice':{'google':'Iapetus'},'images':img('sahip_gorselleri/6A_da_Bir_Gun_model_sayfasi.png'),'episodes':A('Mete')},
 {'id':'mert','name':'Mert','surname':U,'age':U,'grade':'5. sınıfta rakip okul/sınıf; 6. sınıfta 6-B','role':'Şimşekler kaptanı, orta saha; vlogcu, Kaan ile dostça rakip.','appearance':{'kod_cizimi':'Siyah saç, kırmızı tişört'},'voice':{'google':'Sadachbia'},'images':img('kod_cizimleri/mert_ayakta_6sinif.png'),'episodes':A('Mert')},
 {'id':'leyla','name':'Leyla Öğretmen','surname':U,'age':'yetişkin','grade':'6-A matematik öğretmeni','role':'Öğretmen.','appearance':{'kod_cizimi':'Kahverengi saç, yuvarlak gözlük, petrol yeşili ceket, beyaz bluz, koyu pantolon','sahip_model_sayfasi':'Aynı; elinde kitap'},
  'voice':{'google':'Vindemiatrix'},'images':img('kod_cizimleri/leyla_ayakta_6sinif.png'),'episodes':A('Leyla Öğretmen')},
 {'id':'nibiru','name':'Nibiru Hoca','surname':U,'age':'yetişkin','grade':'—','role':'Çılgın profesör / yapay zekâ öğretmen; ANUNEX TV logosundaki canlı yapay zekâ küresi Nibiru ile aynı adı taşır.',
  'appearance':{'esas_tasarim_sahip':'Dağınık mavi saç, tepede kıvrım, altın yuvarlak gözlük, bıyık ve keçi sakal, açık mavi laboratuvar önlüğü, yeşil gömlek, gezegen rozeti, lacivert pantolon, lacivert-beyaz spor ayakkabı','eski_kod_cizimi':'Mavi saç, sarı gözlük, beyaz önlük, mavi kravat (5. sınıf videolarında kullanılan)'},
  'contradiction':'5. sınıf ve fen videolarında eski kod çizimi; 29.12.2026\'dan itibaren sahibin görseli esas.','voice':{'google':'Charon'},
  'images':img('sahip_gorselleri/nibiru_hoca_karakter_sayfasi.png','sahip_gorselleri/nibiru_hoca_avatar_ve_agizlar.png','kod_cizimleri/nibiru_bust_5sinif.png'),'motion_assets':img('nibiru_avatar/'),'episodes':A('Nibiru Hoca','Nibiru')},
 {'id':'kuantum','name':'Kuantum','surname':'—','age':'—','grade':'—','role':'Okulun kedisi; bölüm sonlarında sürpriz (komik kapanış).','appearance':{'sahip_model_sayfasi':'Gri kedi, yeşil gözler, kırmızı-lacivert atkı'},'voice':{'google':'ses yok (miyav efekti sy-miyav.wav)'},'images':img('sahip_gorselleri/6A_da_Bir_Gun_model_sayfasi.png'),'episodes':A('kedi Kuantum')},
]
for n,role,team in [('Barış','Şimşekler kalecisi (6. sınıf planı, ad 29.12.2026\'da verildi)','6-B'),('Emre','Şimşekler defansı (6. sınıf planı)','6-B'),('Yiğit','Şimşekler defansı (plan)','6-B'),('Onur','Şimşekler orta saha (plan)','6-B'),('Arda','Şimşekler forvet, çok hızlı (plan)','6-B'),('Efe','Şimşekler forvet (plan)','6-B'),('Nehir','İp atlama takımı kaptanı, Zeynep\'in rakibi (plan)','6-B'),('Ada','İp atlama takımında, ritim ustası (plan)','6-B')]:
    C.append({'id':n.lower().replace('ş','s').replace('ı','i').replace('ğ','g'),'name':n,'grade':team,'role':role,'appearance':U,'voice':{'google':'seçilecek'},'images':img('gemini_denemeleri/mac-deneme/rakipler.png') if n in ('Barış','Emre') else [],'episodes':[]})
guests=[{'name':n,'google':v,'episodes':A(n)} for n,v in [('Doktor Defne','Kore'),('Antrenör','Orus'),('Babaanne','Gacrux'),('Dede','Rasalgethi'),('Robot','Alnilam'),('Köşegen','Alnilam'),('Spiker','Sadaltager'),('Söyleşi konuğu','Enceladus'),('Rehber','Schedar')]]
json.dump({'note':'Kaynaklar: video hikâye kayıtları, ses dosyaları (voice spec), çizim kodu (tur-sitkom6-render.html PAL ve kadro kartları), 6. sınıf yapım dosyası (sahip onaylı 29.12.2026), sahibin görselleri. Bilinmeyen alanlar "bilinmiyor" yazıldı; uydurma yok.',
  'teams':{'Kartallar':'6-A; kırmızı-lacivert dikey çizgili forma','Mavi Şimşekler / Şimşekler':'6-B; açık mavi forma, beyaz şort','Yeşil Timsahlar':'6-C (turnuva)','Turuncu Arılar':'6-D (turnuva)','Gri Kurtlar':'5. sınıf liginde; okul dışı turnuva'},
  'characters':C,'guest_roles':guests}, open(f'{P}/character_bible.json','w'), ensure_ascii=False, indent=1)
print(len(C))
