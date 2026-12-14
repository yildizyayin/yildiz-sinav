import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { PageFlip } from 'page-flip/dist/js/page-flip.module.js';
import { noSound, okSound, pageSound, tapSound, unlockAudio, winSound } from './sounds';
import './live-book.css';

/**
 * Canlı Kitap okuyucusu (owner, 9 Dec 2026: "dokunma hissiyatı önemli … orijinal çeviriyormuş gibi olmalı sayfa sesi
 * de gelmesi gerekli … doğru ise doğru sesi yanlış ise yanlış sesi"). The pages are real leaves: a corner is pulled with
 * a finger and the paper curls (StPageFlip, MIT). Pictures are our own SVG files shown as images (no script runs in
 * them). A tap on a picture goes to the server, which says right or wrong; the key never comes to the browser.
 * The pages are built once, outside React's tree, because the flip library moves them around.
 */
export type PublicTask = { id: string; kind: 'HOTSPOT' | 'CHOICE' | 'EXPLORE'; prompt: string; hint?: string | null; need: number; hotspots: { id: string; x: number; y: number; w: number; h: number }[]; options: { id: string; text: string; art?: string | null; say?: string | null }[] };
export type PublicBook = { cover: { title: string; subtitle?: string; art: string }; back: { art: string; text?: string } | null; lab?: { scene: string } | null; pages: { id: string; art: string; text: string; task: PublicTask | null }[] };
export type TapResult = { correct: boolean; message: string; found: number; need: number; done: boolean };
export type ReaderHandle = { next: () => void; prev: () => void };

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
/** The only markup a page text may carry: **bold** and the reader's first name (written, never spoken). */
export const renderText = (t: string, name: string) => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\{AD\}/g, esc(name || 'sen'));

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, html?: string) { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; }

export const LiveBookReader = forwardRef<ReaderHandle, { book: PublicBook; name: string; onTap: (taskId: string, choiceId: string) => Promise<TapResult>; onPage?: (index: number, count: number) => void }>(
  function LiveBookReader({ book, name, onTap, onPage }, ref) {
    const host = useRef<HTMLDivElement>(null);
    const pf = useRef<PageFlip | null>(null);
    const tapRef = useRef(onTap); tapRef.current = onTap;
    const pageRef = useRef(onPage); pageRef.current = onPage;
    useImperativeHandle(ref, () => ({ next: () => { unlockAudio(); pf.current?.flipNext('top'); }, prev: () => { unlockAudio(); pf.current?.flipPrev('top'); } }), []);

    useEffect(() => {
      const root = host.current; if (!root) return;
      root.innerHTML = '';
      const bookEl = el('div', 'lb-book'); root.appendChild(bookEl);
      const cover = el('div', 'lb-page lb-hard'); cover.dataset.density = 'hard';
      cover.innerHTML = `<img class="lb-cover-img" alt="" src="${esc(book.cover.art)}"><div class="lb-cover-t"><h2>${esc(book.cover.title)}</h2>${book.cover.subtitle ? `<div>${esc(book.cover.subtitle)}</div>` : ''}</div>`;
      bookEl.appendChild(cover);
      book.pages.forEach((p, i) => {
        const page = el('div', 'lb-page'); const pin = el('div', 'lb-pin'); page.appendChild(pin);
        const art = el('div', 'lb-art'); const img = el('img') as HTMLImageElement; img.src = p.art; img.alt = ''; img.draggable = false; art.appendChild(img); pin.appendChild(art);
        const toast = el('div', 'lb-toast'); art.appendChild(toast);
        let tt: number | undefined;
        const say = (msg: string, ok: boolean | null) => { toast.textContent = msg; toast.className = 'lb-toast show' + (ok === true ? ' ok' : ok === false ? ' no' : ''); window.clearTimeout(tt); tt = window.setTimeout(() => { toast.className = 'lb-toast'; }, 3200); };
        pin.appendChild(el('div', 'lb-txt', renderText(p.text, name)));
        const score = el('div', 'lb-score'); pin.appendChild(score);
        const t = p.task;
        if (t?.kind === 'HOTSPOT') t.hotspots.forEach((h) => {
          const b = el('button', 'lb-hs') as HTMLButtonElement; b.type = 'button'; b.setAttribute('aria-label', 'Resimde buraya dokun');
          Object.assign(b.style, { left: h.x + '%', top: h.y + '%', width: h.w + '%', height: h.h + '%' });
          b.addEventListener('click', async (e) => { e.stopPropagation(); unlockAudio();
            try { const r = await tapRef.current(t.id, h.id); say(r.message, r.correct);
              if (r.correct) { b.classList.add('good'); if (r.done) { winSound(); score.textContent = '✓ Tamam! Sayfayı çevir.'; } else { okSound(); score.textContent = `${r.found}/${r.need} bulundu`; } }
              else { noSound(); b.classList.remove('bad'); void b.offsetWidth; b.classList.add('bad'); } }
            catch { say('Bağlantı kurulamadı, bir daha dene.', null); } });
          art.appendChild(b);
        });
        if (t && (t.kind === 'CHOICE' || t.kind === 'EXPLORE')) {
          const row = el('div', 'lb-ch'); pin.insertBefore(row, score);
          t.options.forEach((o) => { const b = el('button', 'lb-opt') as HTMLButtonElement; b.type = 'button'; b.textContent = o.text;
            b.addEventListener('click', async (e) => { e.stopPropagation(); unlockAudio(); row.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
              if (t.kind === 'EXPLORE') { tapSound(); if (o.art) img.src = o.art; if (o.say) say(o.say, null); return; }
              try { const r = await tapRef.current(t.id, o.id); say(r.message, r.correct); if (r.correct) { b.classList.add('good'); winSound(); score.textContent = '✓ Tamam! Sayfayı çevir.'; } else { noSound(); b.classList.remove('bad'); void b.offsetWidth; b.classList.add('bad'); } }
              catch { say('Bağlantı kurulamadı, bir daha dene.', null); } });
            row.appendChild(b); });
        }
        pin.appendChild(el('div', 'lb-pn', String(i + 1)));
        bookEl.appendChild(page);
      });
      if (book.back) { const back = el('div', 'lb-page lb-hard'); back.dataset.density = 'hard'; back.innerHTML = `<img class="lb-cover-img" alt="" src="${esc(book.back.art)}">${book.back.text ? `<div class="lb-cover-t lb-back-t"><div>${esc(book.back.text)}</div></div>` : ''}`; bookEl.appendChild(back); }
      const flip = new PageFlip(bookEl, { width: 460, height: 540, size: 'stretch', minWidth: 280, maxWidth: 560, minHeight: 330, maxHeight: 660, showCover: true, usePortrait: true, mobileScrollSupport: false,
        flippingTime: 900, maxShadowOpacity: 0.55, drawShadow: true, clickEventForward: true, disableFlipByClick: true, startZIndex: 2 });
      flip.loadFromHTML(bookEl.querySelectorAll<HTMLElement>('.lb-page'));
      let flipping = false;
      flip.on('changeState', (e) => { if ((e.data === 'flipping' || e.data === 'user_fold') && !flipping) { flipping = true; pageSound(); } if (e.data === 'read') flipping = false; });
      flip.on('flip', (e) => pageRef.current?.(Number(e.data), flip.getPageCount()));
      pf.current = flip; pageRef.current?.(0, flip.getPageCount());
      const key = (e: KeyboardEvent) => { if (e.key === 'ArrowRight') flip.flipNext(); if (e.key === 'ArrowLeft') flip.flipPrev(); };
      window.addEventListener('keydown', key);
      return () => { window.removeEventListener('keydown', key); try { flip.destroy(); } catch { /* already gone */ } pf.current = null; root.innerHTML = ''; };
    }, [book, name]);

    return <div className="lb-stage" ref={host} onPointerDown={unlockAudio} />;
  });
