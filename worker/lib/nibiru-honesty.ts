/**
 * Nibiru dürüstlük kilidi (owner, 30 Nov 2026): a school manager asked Nibiru how to register students; it pointed to
 * the wrong place, then said "kaydettim" and "CSV'yi gönderdim" — nothing was saved and no file existed.
 *
 * Nibiru cannot change anything in ANUNEX and cannot receive or send files. So:
 *  1. "Nasıl yaparım / yapar mısın" questions about everyday school work get a fixed, correct how-to with a button to
 *     the right screen — no model is asked.
 *  2. Both model prompts carry HONESTY_RULE.
 *  3. A model answer that still claims an action ("kaydettim", "gönderdim", "sisteme eklendi") is never shown and never
 *     saved to the history; the honest answer is shown instead. Old claim turns are left out of the model history.
 */

export const HONESTY_RULE = `- Sen yalnız konuşan bir asistansın: sistemde HİÇBİR işlem yapamazsın (kayıt ekleme/silme, sınav atama, mesaj/duyuru gönderme, ayar değiştirme) ve dosya alamaz, gönderemez, hazırlayıp iletemezsin. ASLA "kaydettim, ekledim, gönderdim, yükledim, atadım, oluşturdum, hallettim" deme; böyle bir şey istenirse bunu senin yapamayacağını açıkça söyle ve kullanıcının hangi ekrandan kendisinin yapacağını anlat. Emin olmadığın ekran adı uydurma; "menüden ilgili sayfayı açın" de.`;

export type HowToGuide = { id: string; roles: string[]; label: string; to: string; steps: string[]; elseRole: string };

const STAFF = ['INSTITUTION_MANAGER', 'SUPER_ADMIN'];
export const GUIDES: HowToGuide[] = [
  { id: 'STUDENTS', roles: STAFF, label: 'Öğrenciler sayfasını aç', to: '/students', elseRole: 'Öğrenci kaydını kurum yöneticiniz yapar.',
    steps: ['Soldaki menüden **Öğrenciler** sayfasını açın.', '**Toplu öğrenci kaydı** düğmesine basın ve **Şablonu indir** ile Excel şablonunu alın.', 'Şablona numara, ad soyad ve sınıf/şube (ör. 5/A) yazıp kaydedin.', '**Dosya seç** ile Excel ya da CSV dosyanızı seçin; önizlemede kontrol gereken satır varsa düzeltin.', '**Kaydet**e basın. Şubeler yoksa kendiliğinden açılır.'] },
  { id: 'USERS', roles: STAFF, label: 'Kullanıcılar sayfasını aç', to: '/users', elseRole: 'Öğretmen ve personel kaydını kurum yöneticiniz yapar.',
    steps: ['Soldaki menüden **Kullanıcılar** (Kadro) sayfasını açın.', 'Tek kişi için **Yeni kullanıcı**, çok kişi için **Toplu kayıt (Excel / CSV)** düğmesini kullanın.', 'Toplu kayıtta önce şablonu indirip ad soyad, e-posta ve rolü doldurun, sonra dosyayı seçin.', 'Önizlemeyi kontrol edip kaydedin; giriş bilgileri ekranda görünür.'] },
  { id: 'CLASSES', roles: STAFF, label: 'Sınıflar sayfasını aç', to: '/classes', elseRole: 'Sınıf ve şube açma işini kurum yöneticiniz yapar.',
    steps: ['Soldaki menüden **Sınıflar** sayfasını açın.', '**Yeni sınıf** ile düzeyi ve şube adını girin.', 'Öğrencileri toplu kayıtla eklerseniz şubeler kendiliğinden de açılır.'] },
  { id: 'EXAMS', roles: [...STAFF, 'TEACHER'], label: 'Sınav merkezini aç', to: '/exam-center', elseRole: 'Sınav işlemlerini kurum yöneticisi ya da öğretmen yapar.',
    steps: ['Soldaki menüden **Sınav Merkezi**ni açın.', 'Üstten kademeyi ve sınıf düzeyini seçin.', 'Hazır sınav için katalogdan seçip sınıflara atayın; kendi sınavınız için **Sınav yükle**yi kullanın.', 'Sonuçlar optik okuma ya da çevrim içi cevaplarla gelince raporlara düşer.'] },
  { id: 'ANNOUNCE', roles: [...STAFF, 'TEACHER'], label: 'Duyuru merkezini aç', to: '/announcements', elseRole: 'Duyuruları kurum yöneticisi ve öğretmenler gönderir.',
    steps: ['Soldaki menüden **Duyurular** sayfasını açın.', 'Duyuru türünü ve kime gideceğini (öğrenci, veli, öğretmen, sınıf) seçin.', 'Başlık ve metni yazıp **Gönder**e basın.'] },
  { id: 'REPORTS', roles: [...STAFF, 'TEACHER'], label: 'Raporları aç', to: '/reports', elseRole: 'Raporlar öğretmen ve yönetici panelindedir.',
    steps: ['Soldaki menüden **Raporlar**ı açın.', 'Üstten **Kurum**, **Öğretmen** ya da **Öğrenci** raporunu seçin.', 'Kademe ve sınıf filtresiyle daraltıp PDF olarak indirebilirsiniz.'] },
];

const low = (s: string) => String(s || '').toLocaleLowerCase('tr-TR');
const ASK = /(nasıl|nereden|nerede|nereye|hangi ekran|eder mis|eder mi|yapar mıs|yapabilir mi|ekler mi|ekleyebilir|kaydeder mi|kaydet|kayded|yükler mi|yükle|gönder|yolla|hazırla|ata\b|atar mı|açar mı|oluştur|tanımla|ekle)/;
const TOPICS: Array<[string, RegExp, RegExp]> = [
  ['REPORTS', /(rapor|karne)/, /(nasıl|nerede|nereden|indir|çıkar|al\b)/],
  ['ANNOUNCE', /(duyuru|veliye mesaj|velilere mesaj|toplu mesaj)/, /./],
  ['EXAMS', /sınav/, /(ata|yükle|ekle|oluştur|tanımla)/],
  ['STUDENTS', /öğrenci/, /(kayıt|kaydet|kayded|kaydı|ekle|yükle|liste|csv|excel|aktar|tanımla)/],
  ['USERS', /(öğretmen|kullanıcı|personel|kadro|yönetici hesab)/, /(kayıt|kaydet|kayded|kaydı|ekle|yükle|liste|csv|excel|aktar|hesap|tanımla)/],
  ['CLASSES', /(sınıf|şube)/, /(aç|oluştur|ekle|tanımla)/],
];
const FILE = /(csv|excel|xlsx|dosya|şablon)/;
const FILE_ASK = /(gönder|yolla|at\b|ver\b|ilet|paylaş|hazırla|oluştur)/;

export function guideFor(message: string): HowToGuide | null {
  const m = low(message);
  if (!ASK.test(m) && !(FILE.test(m) && FILE_ASK.test(m))) return null;
  for (const [id, topic, verb] of TOPICS) if (topic.test(m) && verb.test(m)) return GUIDES.find((g) => g.id === id) || null;
  return null;
}

const CANT = 'Bunu ben yapamıyorum: Nibiru sistemde kayıt ekleyemez, değiştiremez, dosya alıp gönderemez.';

/** Fixed how-to for staff "nasıl / yapar mısın" questions; null when the message is not one. */
export function howToAnswer(message: string, role: string): { answer: string; suggestions: string[]; actions: Array<{ type: 'GUIDE'; label: string; to: string }> } | null {
  if (!STAFF.concat('TEACHER').includes(role)) return null; // students and parents keep the normal conversation
  const g = guideFor(message);
  const m = low(message);
  const wantsFile = FILE.test(m) && FILE_ASK.test(m);
  if (!g) {
    if (!wantsFile) return null;
    return { answer: `${CANT} Şablonlar ilgili sayfadaki **Şablonu indir** düğmesindedir; dolu dosyayı da aynı sayfadan siz seçersiniz.`, suggestions: ['Öğrencileri nasıl toplu kaydederim?'], actions: [] };
  }
  if (!g.roles.includes(role)) return { answer: `${g.elseRole} Ben bu işlemi yapamam; sistemde değişiklik yapma yetkim yok.`, suggestions: [], actions: [] };
  const doIt = /(eder mis|yapar mıs|ekler mi|kaydeder mi|yükler mi|gönder|yolla|hazırla|atar mı|açar mı|yapabilir mi|ekleyebilir)/.test(m);
  const head = doIt || wantsFile ? `${CANT} Siz birkaç dakikada şöyle yaparsınız:` : 'Şöyle yaparsınız:';
  return { answer: `${head}\n${g.steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}`, suggestions: [], actions: [{ type: 'GUIDE', label: g.label, to: g.to }] };
}

/** A first-person claim that something was done in the system or a file was sent. */
const CLAIM = /(kaydettim|kayıt ettim|kaydını (yaptım|oluşturdum|tamamladım)|ekledim|gönderdim|yolladım|ilettim|yükledim|atadım|sildim|güncelledim|tanımladım|aktardım|hallettim|dosyay[ıi] (hazırladım|oluşturdum|paylaştım)|(csv|excel|şablon)\S* (hazırladım|oluşturdum|paylaştım)|ekte (bulabilir|gönder)|(sisteme|listeye|kurumunuza|kaydınıza)\s+(\S+\s+){0,3}(eklendi|kaydedildi|tanımlandı|yüklendi))/;
export function claimsAction(text: string) { return CLAIM.test(low(text)); }

/** The answer to show when a model answer claimed an action it cannot do. */
export function honestFallback(message: string, role: string) {
  const h = howToAnswer(message, role);
  if (h && h.actions.length) return h;
  return { answer: `${CANT} İsterseniz bu işin hangi ekrandan, hangi adımlarla yapıldığını anlatayım.`, suggestions: ['Öğrencileri nasıl toplu kaydederim?'], actions: [] as Array<{ type: 'GUIDE'; label: string; to: string }> };
}

/** Model history without Nibiru turns that claimed an action (they would teach the model to keep claiming). */
export function honestHistory<T extends { speaker: string; text: string }>(rows: T[]) {
  return rows.filter((h) => h.speaker === 'USER' || !claimsAction(h.text));
}
