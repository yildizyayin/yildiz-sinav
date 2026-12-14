/**
 * İçerik tarzları (owner, 14 Dec 2026: "çeşitlilik önemli bu tarzda farklı tarzda çeşitli üretimler yapabiliriz").
 * A story or book file may say its style as `"tarz": "CANLI_YAYIN"`; without it, stories are SINIF_MACERASI and
 * books CANLI_KITAP (KESIF_LAB for a lab). The list is open to grow: add a style here and in worker/lib/content-styles.ts.
 */
export const STYLES = ['SINIF_MACERASI', 'CANLI_YAYIN', 'MAC_ANLATIMI', 'SAHNE_KLIP', 'DIZI', 'DEDEKTIF', 'CANLI_KITAP', 'KESIF_LAB'];
export function styleOf(item, fallback, file = 'içerik') {
  const s = item?.tarz ?? fallback;
  if (!STYLES.includes(s)) throw new Error(`${file}: tarz tanınmıyor (${s}).`);
  return s;
}
