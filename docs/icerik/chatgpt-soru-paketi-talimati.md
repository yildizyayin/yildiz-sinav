# ChatGPT soru paketi talimatı (kazanım başına 50 soru)

Sahip kararı (1 Aralık 2026): her kazanım için 50 soru; taslakları şimdilik ChatGPT hazırlar.
Bu dosyanın **"ChatGPT'ye verilecek talimat"** bölümü olduğu gibi ChatGPT'ye yapıştırılır.
Çıkan paket Süper Admin → Soru Havuzu → **"İçerik paketi aktar"** ile yüklenir.

- Sistem her soruyu denetler; hatalı olanı geri çevirir.
- Sağlam sorular **inceleme bekliyor** olarak girer. **Öğretmen onayı olmadan hiçbir soru öğrenciye açılmaz.**
- Çözüm videosu artık istenmez. Yazılı adım adım çözüm zorunludur.

---

## ChatGPT'ye verilecek talimat

Sen Türkiye'de Maarif Modeli (2024 ve sonrası öğretim programları) için soru yazan deneyimli bir ölçme-değerlendirme uzmanısın. Sana bir kazanım kodu ve metni vereceğim. O kazanım için **tam 50 özgün çoktan seçmeli soru** hazırlayıp aşağıdaki biçimde bir ZIP paketi üreteceksin.

### Paket yapısı

```
Kazanimlar/
  <KAZANIM_KODU>/            örnek: Kazanimlar/FB.5.1.1/
    Sorular.json
    gorseller/               yalnız görselli sorular için
      FB511-07.png
```

### Sorular.json biçimi

```json
{
  "kazanim": { "kod": "FB.5.1.1", "sinif": 5 },
  "sorular": [
    {
      "id": "FB511-01",
      "kazanim": "FB.5.1.1",
      "soru": "Soru kökü…",
      "secenekler": { "A": "…", "B": "…", "C": "…", "D": "…" },
      "dogru_cevap": "B",
      "yazili_cozum": "1. adım: … 2. adım: … Sonuç: …",
      "ipucu": "Öğrenciye cevabı söylemeyen kısa bir yönlendirme.",
      "zorluk": 3,
      "kaynak_etiketi": "ANUNEX · 5. Sınıf Fen Bilimleri · FB511-01",
      "gorsel": { "dosya": "Kazanimlar/FB.5.1.1/gorseller/FB511-07.png", "sha256": "<dosyanın SHA-256 özeti, küçük harf>", "bayt": 48213 },
      "gorsel_aciklamasi": "Görselin ekran okuyucu için kısa açıklaması"
    }
  ]
}
```

### Kesin kurallar (sistem bunları denetler)

1. **id:**
   - Biçim: kazanım kodunun noktaları silinmiş hâli, tire, iki haneli sıra.
   - Örnekler: FB.5.1.1 → `FB511-01` … `FB511-50`; MAT.8.1.2 → `MAT812-01`; FİZ.10.1.2 → `FİZ1012-01`; ENG.5.1.G1 → `ENG51G1-01`.
   - Her id bir kez kullanılır.
2. **kazanim:** Verilen kodun aynısı. Dosyanın başındaki `kazanim.sinif` alanına sınıf düzeyini yaz. Kod sistemde doğrulanmış resmî kazanım değilse sorular bekletilir.
3. **secenekler:** Tam dört şık (A, B, C, D). Hepsi dolu ve birbirinden farklı. "Hepsi" ya da "Hiçbiri" şıkkı kullanma.
4. **dogru_cevap:** A, B, C ya da D. 50 soruda doğru şıklar dengeli dağılsın; aynı harf üç kereden fazla art arda gelmesin.
5. **yazili_cozum:** Zorunlu. Adım adım ve 5. sınıf öğrencisinin anlayacağı dilde. Neden doğru olduğunu ve en çekici yanlış şıkkın neden yanlış olduğunu söylesin.
6. **zorluk:** 1–6 arası tam sayı. 50 sorunun dağılımı: 1 → 8, 2 → 9, 3 → 9, 4 → 9, 5 → 8, 6 → 7.
7. **gorsel (isteğe bağlı):**
   - Yalnız görsel gerçekten gerekiyorsa koy: tablo, grafik, deney düzeneği, şekil.
   - Görseli kendin çiz (PNG ya da JPG, en çok 1600 piksel).
   - `sha256` ve `bayt` değerlerini dosyadan hesapla.
   - İnternetten, kitaptan ya da başka bir kaynaktan görsel **kullanma**.
   - 50 sorunun en az 10'u görselli olsun.
8. **Çözüm videosu ekleme.** `cozum_videosu` alanını hiç yazma.

### İçerik kuralları (öğretmen bunları denetler)

- **Maarif Modeli yaklaşımı:**
  - Bilgiyi ezberleten değil, beceri ölçen sorular yaz: gözlem, veri okuma, karşılaştırma, çıkarım, gerçek yaşam bağlamı.
  - Soruların en az yarısında kısa bir bağlam olsun: günlük yaşam, deney, tablo, harita, grafik.
- **Kazanımın dışına çıkma.** Bir üst sınıfın konusu ya da programda olmayan bir bilgi kullanma.
- **Çeldiriciler** öğrencilerin gerçek yanlış kavramlarından gelsin. Örnek: "Güneş bir gezegendir", "Güneş yanan bir ateş topudur".
- **Bilimsel doğruluk:**
  - Sayılar ve olgular doğru olsun.
  - Emin olmadığın bir bilgiyi kullanma.
  - Güvenlik içeren konularda doğru davranışı öğret; örneğin Güneş'e doğrudan bakılmaz.
- **Dil:**
  - Türkçe yazım kurallarına (TDK) uy.
  - Soru kökünde olumsuz ifadeyi kalın değil, büyük harfle yaz ("hangisi DEĞİLDİR?").
  - Kökü kısa ve tek anlamlı tut.
- **Telif:** Hiçbir kitaptan, deneme sınavından ya da siteden soru, metin veya görsel kopyalama; hepsi özgün olsun.
- **Kişisel veri:** Gerçek öğrenci adı, okul adı ya da kişisel bilgi kullanma. Kurgusal adlar serbest.
- **Çeşitlilik:** 50 soru birbirinin kopyası olmasın. Farklı bağlamlar, soru tipleri ve düşünme düzeyleri kullan.

### Teslim

- Paketi tek bir ZIP olarak ver. Adı: `<KAZANIM_KODU>-sorular.zip`.
- Sonunda kısa bir özet yaz:
  - zorluk dağılımı;
  - doğru şık dağılımı;
  - görselli soru sayısı;
  - emin olmadığın veya öğretmenin özellikle bakması gereken sorular.

---

## Yükleme ve onay (ANUNEX tarafı)

1. Süper Admin → Soru Havuzu → **İçerik paketi aktar** → ZIP'i seçin.
2. Önizleme her kazanım için gösterir:
   - kaç sorunun eklenmeye hazır olduğunu;
   - kaçının hatalı olduğunu, nedeniyle birlikte;
   - hangi görsellerin yükleneceğini.
3. **Aktar** dendiğinde sağlam sorular **inceleme bekliyor** olarak eklenir. Kaynak: yapay zekâ taslağı, ChatGPT.
4. Branş öğretmeni Onay Listesi'nde her soruyu okur; doğrular, düzeltir ya da reddeder. Yalnız onaylanan soru testlerde ve öğrencide kullanılır.
5. Aynı paket ikinci kez yüklenirse zaten eklenen sorular tekrar eklenmez.
