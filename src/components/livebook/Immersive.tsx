import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import './immersive.css';

/**
 * Tam ekran oynatıcı (owner, 15 Dec 2026: "keşif lab. ve canlı kitap mobilde de pcde de problem hissiyatı veriyor
 * tam ekran olamıyor ekranı aşağı çekince webin bir parçası olarak gözüküyor"). The book or lab opens over the whole
 * screen, above the site's menus: the page behind cannot scroll, pulling down neither scrolls nor reloads it, and the
 * phone's notch and home bar are respected. Where the browser allows it, "Tam ekran" also hides the browser's own bars
 * (iPhone Safari does not allow it for pages; there this cover is the full screen).
 */
export function Immersive({ eyebrow, title, onClose, closeLabel = 'Çık', tools, children, theme = 'lab' }: { eyebrow?: string; title: string; onClose: () => void; closeLabel?: string; tools?: ReactNode; children: ReactNode; theme?: 'lab' | 'book' }) {
  const root = useRef<HTMLDivElement>(null);
  const [full, setFull] = useState(false);
  const doc = document as Document & { webkitFullscreenElement?: Element; webkitExitFullscreen?: () => void };
  const canFull = typeof document !== 'undefined' && Boolean(document.documentElement.requestFullscreen || (document.documentElement as any).webkitRequestFullscreen);

  useEffect(() => {
    const h = document.documentElement, b = document.body;
    const before = { ho: h.style.overflow, bo: b.style.overflow, hb: h.style.overscrollBehavior, bb: b.style.overscrollBehavior };
    h.style.overflow = 'hidden'; b.style.overflow = 'hidden'; h.style.overscrollBehavior = 'none'; b.style.overscrollBehavior = 'none';
    b.classList.add('immersive-open');
    const fs = () => setFull(Boolean(doc.fullscreenElement || doc.webkitFullscreenElement));
    document.addEventListener('fullscreenchange', fs); document.addEventListener('webkitfullscreenchange', fs);
    return () => {
      h.style.overflow = before.ho; b.style.overflow = before.bo; h.style.overscrollBehavior = before.hb; b.style.overscrollBehavior = before.bb;
      b.classList.remove('immersive-open');
      document.removeEventListener('fullscreenchange', fs); document.removeEventListener('webkitfullscreenchange', fs);
      if (doc.fullscreenElement || doc.webkitFullscreenElement) { try { (doc.exitFullscreen || doc.webkitExitFullscreen)?.call(doc); } catch { /* already left */ } }
    };
  }, []);

  const toggle = async () => {
    try {
      if (doc.fullscreenElement || doc.webkitFullscreenElement) { await (doc.exitFullscreen || doc.webkitExitFullscreen)?.call(doc); return; }
      const el = root.current as any; if (!el) return;
      await (el.requestFullscreen ? el.requestFullscreen({ navigationUI: 'hide' }) : el.webkitRequestFullscreen?.());
    } catch { /* the browser said no; the cover still fills the window */ }
  };

  return createPortal(<div ref={root} className={`imm imm-${theme}`} role="dialog" aria-modal="true" aria-label={title}>
    <div className="imm-bar">
      <button type="button" className="imm-btn" onClick={onClose} aria-label={closeLabel}>✕ <span>{closeLabel}</span></button>
      <div className="imm-t">{eyebrow && <span>{eyebrow}</span>}<b>{title}</b></div>
      <div className="imm-tools">{tools}{canFull && <button type="button" className="imm-btn" onClick={toggle} aria-pressed={full}>{full ? '⤡ Küçült' : '⤢ Tam ekran'}</button>}</div>
    </div>
    <div className="imm-body">{children}</div>
  </div>, document.body);
}
