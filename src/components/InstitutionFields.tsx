import { EDUCATION_LEVELS, ILLER, ilceleri, parseLevels } from '../lib/trIller';

/**
 * Kurum formlarının ortak alanları (owner, 15 Dec 2026 test notları): il listeden seçilir, ilçe yalnız o ilin
 * ilçelerinden gelir; eğitim seviyesi yazılmaz, işaretlenir; telefon yalnız rakam alır.
 * Listede olmayan eski bir değer kaybolmasın diye seçenek olarak korunur.
 */
export function CityDistrictSelect({ city, district, onChange }: { city: string; district: string; onChange: (city: string, district: string) => void }) {
  const cities = city && !ILLER.includes(city) ? [city, ...ILLER] : ILLER;
  const ds = ilceleri(city); const districts = district && !ds.includes(district) ? [district, ...ds] : ds;
  return <>
    <label>İl *<select value={city} onChange={(e) => onChange(e.target.value, '')} required aria-label="İl">
      <option value="">İl seçin</option>{cities.map((c) => <option key={c} value={c}>{c}</option>)}
    </select></label>
    <label>İlçe *<select value={district} onChange={(e) => onChange(city, e.target.value)} required disabled={!city} aria-label="İlçe">
      <option value="">{city ? 'İlçe seçin' : 'Önce il seçin'}</option>{districts.map((d) => <option key={d} value={d}>{d}</option>)}
    </select></label>
  </>;
}

export function EducationLevelChecks({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const cur = parseLevels(value); const known = EDUCATION_LEVELS.map(([k]) => k as string);
  const toggle = (k: string) => { const next = cur.includes(k) ? cur.filter((x) => x !== k) : [...cur, k]; onChange([...known.filter((x) => next.includes(x)), ...next.filter((x) => !known.includes(x))].join(',')); };
  return <fieldset className="level-checks"><legend>Eğitim seviyesi</legend>
    {EDUCATION_LEVELS.map(([k, label]) => <label className="check" key={k}><input type="checkbox" checked={cur.includes(k)} onChange={() => toggle(k)} /> {label}</label>)}
  </fieldset>;
}

/** Türkiye telefonu: yalnız rakam, en fazla 11 hane (0 ile başlayan cep/sabit numara). */
export const cleanPhone = (v: string) => v.replace(/\D/g, '').slice(0, 11);
export function PhoneInput({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return <label>{label}<input type="tel" inputMode="numeric" autoComplete="tel" maxLength={11} pattern="0?[0-9]{10}" placeholder="05xx xxx xx xx" value={value} onChange={(e) => onChange(cleanPhone(e.target.value))} title="Yalnız rakam, 10–11 hane" /></label>;
}
