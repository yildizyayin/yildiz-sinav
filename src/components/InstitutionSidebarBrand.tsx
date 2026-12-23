import { useEffect } from 'react';
import { logoUrl, useBrand } from './InstitutionLogo';
import { schoolYearLabel } from './Layout';
import '../pages/institution-home.css';

/**
 * Kurum paneli (owner, 30 Nov 2026: "kurum logosu da eklemeliyiz, sistem çok ilkel gözüküyor"): the institution's own
 * logo and name head its menu. No logo yet: its initials on the accent colour, and the home screen offers the upload.
 */
export function initials(name?: string | null) {
  const words = String(name || '').replace(/[^\p{L}\p{N} ]/gu, ' ').split(/\s+/).filter(Boolean);
  return (words.length > 1 ? words[0][0] + words[1][0] : (words[0] || 'K').slice(0, 2)).toLocaleUpperCase('tr-TR');
}

export function InstitutionSidebarBrand({ fallbackName }: { fallbackName?: string | null }) {
  const { brand, reload } = useBrand();
  useEffect(() => { const r = () => void reload(); window.addEventListener('anunex-brand-change', r); return () => window.removeEventListener('anunex-brand-change', r); }, []);
  const name = brand?.institutionName || fallbackName || 'Kurumunuz';
  return <div className="inst-brand">
    {brand?.hasLogo ? <img className="inst-brand-logo" src={logoUrl(brand)} alt={`${name} logosu`} /> : <span className="inst-brand-logo inst-brand-initials" aria-hidden="true">{initials(name)}</span>}
    <span className="inst-brand-text"><strong>{name}</strong><small>{schoolYearLabel()} · Kurum paneli</small></span>
  </div>;
}
