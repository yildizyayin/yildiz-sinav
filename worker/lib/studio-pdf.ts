import qrcode from 'qrcode-generator';
import fontkit from '@pdf-lib/fontkit';
import { PDFDocument, PDFFont, PDFImage, PDFPage, rgb } from 'pdf-lib';
import type { Env } from '../types';
import { all, one } from './db';
import { DEFAULT_LAYOUT_SETTINGS, layoutModel, type LayoutModel, type LayoutPlan, type Placement, type PrintLayoutSettings } from './print-layout';
import { parseContentJson } from './question-content';
import { DEJAVU_SANS_BASE64, DEJAVU_SANS_BOLD_BASE64 } from './fonts/dejavu-subset.generated';
import { ANUNEX_MARK_PNG_BASE64, NIBIRU_MARK_PNG_BASE64 } from './fonts/brand-marks.generated';
import { isAiQuestionOrigin } from './question-review';

/**
 * A017: printable Studio booklets.
 * - Turkish text with an embedded font; full stems and options, never truncated.
 * - Real pagination in two columns; a question is never split across columns.
 * - Stem images (PNG/JPEG from R2) and structured TABLE/BAR_CHART visuals are drawn.
 * - Anything that cannot be printed faithfully stops the PDF with a named question and reason.
 * - The last page is a large, phone-readable optical answer form (A018 v2); its geometry is stored with the PDF.
 * - The answer key is a separate document, never inside the student booklet.
 */
export class StudioPrintError extends Error {
  constructor(public code: string, message: string) { super(message); }
}

type Row = { id:string; stem_text:string|null; options_json:string|null; correct_answer:string|null; content_mode:string|null; origin_kind:string|null; question_no:number };
/** Booklet branding: institution logo and name top-left, ANUNEX top-right unless the institution removes it, Nibiru mark next to AI-produced questions. */
export type StudioBranding = { showAnunex: boolean; showNibiru: boolean; institutionName: string | null; institutionLogo: Uint8Array | null };
export const DEFAULT_BRANDING: StudioBranding = { showAnunex: true, showNibiru: true, institutionName: null, institutionLogo: null };
type Asset = { question_id:string; asset_type:string; r2_key:string|null; external_url:string|null; placement:string|null; option_label:string|null; sort_order:number|null; alt_text:string|null };
type Block = { question_id:string; block_type:string; placement:string|null; text_content:string|null; payload_json:string|null; alt_text:string|null; sort_order:number|null };

const PAGE_W = 595;
const PAGE_H = 842;
const MARGIN = 36;
const GUTTER = 18;
const COL_W = (PAGE_W - 2 * MARGIN - GUTTER) / 2;
const TOP = PAGE_H - MARGIN;
const BOTTOM = MARGIN + 22;
const BODY = 9.5;
const LINE = 12.6;
const INK = rgb(0.08, 0.1, 0.14);
const MUTED = rgb(0.38, 0.42, 0.5);
const RULE = rgb(0.72, 0.76, 0.82);
const FILL = rgb(0.93, 0.95, 0.98);
const BAR = rgb(0.2, 0.42, 0.66);
const LABELS = ['A', 'B', 'C', 'D', 'E'];

const b64 = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
export function normalizePrintText(value: unknown): string {
  return String(value ?? '').normalize('NFC').replace(/\r\n?/g, '\n').replace(/[­​-‍﻿]/g, '').replace(/\t/g, ' ');
}

export type Fonts = { regular: PDFFont; bold: PDFFont; charset: Set<number> };
export async function loadFonts(pdf: PDFDocument): Promise<Fonts> {
  pdf.registerFontkit(fontkit);
  const regular = await pdf.embedFont(b64(DEJAVU_SANS_BASE64), { subset: true });
  const bold = await pdf.embedFont(b64(DEJAVU_SANS_BOLD_BASE64), { subset: true });
  return { regular, bold, charset: new Set(regular.getCharacterSet()) };
}

export function assertPrintable(fonts: Fonts, text: string, where: string) {
  for (const ch of text) {
    const cp = ch.codePointAt(0)!;
    if (cp === 10 || cp === 32) continue;
    if (!fonts.charset.has(cp)) throw new StudioPrintError('PRINT_UNSUPPORTED_CHARACTER', `${where}: "${ch}" (U+${cp.toString(16).toUpperCase().padStart(4, '0')}) karakteri baskı yazı tipinde yok. İçerik eksiltilerek PDF üretilmez.`);
  }
}

export function wrapText(font: PDFFont, text: string, size: number, width: number): string[] {
  const out: string[] = [];
  for (const paragraph of normalizePrintText(text).split('\n')) {
    const words = paragraph.split(/ +/).filter(Boolean);
    if (!words.length) { out.push(''); continue; }
    let line = '';
    for (let word of words) {
      while (font.widthOfTextAtSize(word, size) > width) {
        // Break an over-long token (long numbers, URLs) by characters instead of overflowing.
        let cut = word.length - 1;
        while (cut > 1 && font.widthOfTextAtSize(word.slice(0, cut), size) > width) cut--;
        if (line) { out.push(line); line = ''; }
        out.push(word.slice(0, cut)); word = word.slice(cut);
      }
      const next = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(next, size) > width && line) { out.push(line); line = word; } else line = next;
    }
    out.push(line);
  }
  return out;
}

// --- printable question model -------------------------------------------------------------
type Visual =
  | { kind: 'IMAGE'; bytes: Uint8Array; format: 'png' | 'jpg' }
  | { kind: 'TABLE'; title: string; unit: string; columns: string[]; rows: string[][] }
  | { kind: 'BAR_CHART'; title: string; unit: string; categories: string[]; values: number[] };
type Printable = { no: number; stem: string[]; extra: string[]; visuals: Visual[]; options: string[]; correct: string | null; ai: boolean; passage?: { title: string | null; text: string; first: number; last: number } };

export function sniff(bytes: Uint8Array): 'png' | 'jpg' | null {
  if (bytes.length > 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return 'png';
  if (bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'jpg';
  return null;
}

async function loadPrintables(env: Env, documentId: string, booklet: string): Promise<{ rows: Row[]; items: Printable[] }> {
  const rows = await all<Row>(env.DB.prepare(`SELECT q.id,q.stem_text,q.options_json,q.correct_answer,q.content_mode,q.origin_kind,i.sort_order question_no
    FROM studio_document_items i JOIN question_bank q ON q.id=i.question_id WHERE i.document_id=? AND i.booklet_code=? ORDER BY i.sort_order`).bind(documentId, booklet));
  if (!rows.length) throw new StudioPrintError('BOOKLET_EMPTY', 'Bu kitapçıkta soru yok.');
  return { rows, items: await printablesFromRows(env, rows) };
}

/** Shared by Studio booklets and personal books (A058): validated, printable questions in the given order. */
async function printablesFromRows(env: Env, rows: Row[]): Promise<Printable[]> {
  const ids = rows.map(r => r.id);
  const marks = ids.map(() => '?').join(',');
  // P03: a shared stem (paragraph/figure text) prints once before its questions; only an approved text is printed.
  const { sharedPassages, passageRuns } = await import('./studio-booklets');
  const passages = await sharedPassages(env, ids);
  if (passages.unapproved.length) { const k = ids.indexOf(passages.unapproved[0]); throw new StudioPrintError('PRINT_STEM_GROUP_NOT_APPROVED', `Soru ${k + 1}: ortak kök metni henüz onaylanmadı; onaylanmayan metin basılmaz.`); }
  const runs = passageRuns(ids, passages.byQuestion);
  for (const [, [first, last]] of runs) for (let n = first; n <= last; n++) if (passages.byQuestion.get(ids[n - 1])?.groupId !== passages.byQuestion.get(ids[first - 1])?.groupId) throw new StudioPrintError('STEM_GROUP_INTEGRITY', `Soru ${first}–${last}: ortak köklü sorular art arda olmalı.`);
  const assets = await all<Asset>(env.DB.prepare(`SELECT question_id,asset_type,r2_key,external_url,placement,option_label,sort_order,alt_text FROM question_assets WHERE question_id IN (${marks}) ORDER BY question_id,sort_order,id`).bind(...ids)).catch(() => [] as Asset[]);
  const blocks = await all<Block>(env.DB.prepare(`SELECT question_id,block_type,placement,text_content,payload_json,alt_text,sort_order FROM question_content_blocks WHERE question_id IN (${marks}) ORDER BY question_id,sort_order,id`).bind(...ids)).catch(() => [] as Block[]);
  // Baskı görseli (owner, 30 Nov 2026): a light version of a dark screen image, made for paper, replaces it in print.
  const printImages = new Map((await all<any>(env.DB.prepare(`SELECT question_id,r2_key FROM question_print_images WHERE question_id IN (${marks})`).bind(...ids)).catch(() => [] as any[])).map((r) => [r.question_id as string, r.r2_key as string]));
  const items: Printable[] = [];
  for (let index = 0; index < rows.length; index++) {
    const row = rows[index], no = index + 1, where = `Soru ${no}`;
    const options = parseContentJson<any[]>(row.options_json, []).map((o: any) => normalizePrintText(typeof o === 'string' ? o : o?.text ?? o?.content ?? ''));
    if (options.length > 5) throw new StudioPrintError('PRINT_OPTION_COUNT', `${where}: ${options.length} seçenek basılamaz (en fazla 5).`);
    if (options.some(o => !o.trim()) && row.content_mode === 'TEXT') throw new StudioPrintError('PRINT_EMPTY_OPTION', `${where}: boş seçenek var.`);
    const visuals: Visual[] = [];
    const extra: string[] = [];
    for (const asset of assets.filter(a => a.question_id === row.id)) {
      if (asset.asset_type !== 'IMAGE') continue; // audio/video/solution media are not part of the printed booklet
      if ((asset.placement || 'STEM') !== 'STEM') throw new StudioPrintError('PRINT_OPTION_IMAGE_UNSUPPORTED', `${where}: şık veya çözüm görseli içeren soru henüz basılamaz.`);
      if (!asset.r2_key) throw new StudioPrintError('PRINT_EXTERNAL_IMAGE_UNSUPPORTED', `${where}: dış bağlantılı görsel baskıya alınamaz; görseli platforma yükleyin.`);
      const printKey = printImages.get(row.id);
      if (printKey) printImages.delete(row.id);                          // one print version replaces the question's (first) image
      const object = (printKey ? await env.FILES.get(printKey) : null) || await env.FILES.get(asset.r2_key);
      if (!object) throw new StudioPrintError('PRINT_IMAGE_MISSING', `${where}: soru görseli depoda bulunamadı.`);
      const bytes = new Uint8Array(await object.arrayBuffer());
      const format = sniff(bytes);
      if (!format) throw new StudioPrintError('PRINT_IMAGE_FORMAT_UNSUPPORTED', `${where}: görsel PNG veya JPEG değil (WEBP/GIF baskıda desteklenmiyor).`);
      visuals.push({ kind: 'IMAGE', bytes, format });
    }
    for (const block of blocks.filter(b => b.question_id === row.id)) {
      const placement = block.placement || 'STEM';
      if (placement === 'SOLUTION') continue;
      if (placement !== 'STEM') throw new StudioPrintError('PRINT_OPTION_BLOCK_UNSUPPORTED', `${where}: şık içi zengin içerik henüz basılamaz.`);
      if (block.block_type === 'IMAGE') continue; // drawn from its asset above
      if (block.block_type === 'TEXT') { if (block.text_content?.trim()) extra.push(normalizePrintText(block.text_content)); continue; }
      const v = parseContentJson<any>(block.payload_json, null);
      if ((block.block_type === 'TABLE' || block.block_type === 'DIAGRAM') && v?.schemaVersion === 1) {
        if (v.kind === 'TABLE' && Array.isArray(v.columns) && Array.isArray(v.rows)) { visuals.push({ kind: 'TABLE', title: normalizePrintText(v.title), unit: normalizePrintText(v.unit), columns: v.columns.map(normalizePrintText), rows: v.rows.map((r: any[]) => r.map(normalizePrintText)) }); continue; }
        if (v.kind === 'BAR_CHART' && Array.isArray(v.categories) && Array.isArray(v.values) && v.values.every((n: any) => Number.isFinite(Number(n)) && Number(n) >= 0)) { visuals.push({ kind: 'BAR_CHART', title: normalizePrintText(v.title), unit: normalizePrintText(v.unit), categories: v.categories.map(normalizePrintText), values: v.values.map(Number) }); continue; }
      }
      throw new StudioPrintError('PRINT_BLOCK_UNSUPPORTED', `${where}: ${block.block_type} içeriği baskıda henüz desteklenmiyor.`);
    }
    if (row.content_mode && row.content_mode !== 'TEXT' && !visuals.some(v => v.kind === 'IMAGE')) throw new StudioPrintError('PRINT_IMAGE_MISSING', `${where}: görsel soru, ama basılabilir görseli yok.`);
    const shared = passages.byQuestion.get(row.id), run = shared ? runs.get(shared.groupId) : undefined;
    const passage = shared && run && run[0] === no ? { title: shared.title ? normalizePrintText(shared.title) : null, text: normalizePrintText(shared.text), first: run[0], last: run[1] } : undefined;
    items.push({ no, stem: [normalizePrintText(row.stem_text)], extra, visuals, options, correct: row.correct_answer, ai: isAiQuestionOrigin(row.origin_kind), ...(passage ? { passage } : {}) });
  }
  return items;
}

// --- layout --------------------------------------------------------------------------------
type Cursor = { page: PDFPage; col: 0 | 1; y: number; top: number };
type Ctx = { pdf: PDFDocument; fonts: Fonts; images: Map<Uint8Array, any>; title: string; booklet: string; pages: PDFPage[]; branding: StudioBranding; marks: { anunex?: any; nibiru?: any; logo?: any }; L: LayoutModel };
const DEFAULT_MODEL = layoutModel(DEFAULT_LAYOUT_SETTINGS);

function newPage(ctx: Ctx, first: boolean): Cursor {
  const L = ctx.L;
  const page = ctx.pdf.addPage([L.pageW, L.pageH]);
  ctx.pages.push(page);
  let top = L.top;
  if (first) {
    const { fonts, branding, marks } = ctx;
    let left = L.margin;
    if (marks.logo) {
      const s = Math.min(40 / marks.logo.width, 40 / marks.logo.height);
      page.drawImage(marks.logo, { x: left, y: top - 40 + (40 - marks.logo.height * s) / 2, width: marks.logo.width * s, height: marks.logo.height * s });
      left += marks.logo.width * s + 10;
    }
    const rightBlock = branding.showAnunex ? 110 : 70;
    const textWidth = L.pageW - L.margin - rightBlock - left;
    if (branding.institutionName) page.drawText(branding.institutionName, { x: left, y: top - 11, size: 9.5, font: fonts.bold, color: MUTED, maxWidth: textWidth });
    page.drawText(ctx.title, { x: left, y: top - (branding.institutionName ? 28 : 20), size: 13, font: fonts.bold, color: INK, maxWidth: textWidth });
    if (branding.showAnunex && marks.anunex) {
      const size = 22, label = 'ANUNEX', lw = fonts.bold.widthOfTextAtSize(label, 10);
      page.drawImage(marks.anunex, { x: L.pageW - L.margin - size, y: top - size, width: size, height: size });
      page.drawText(label, { x: L.pageW - L.margin - size - 5 - lw, y: top - 15, size: 10, font: fonts.bold, color: rgb(0.07, 0.2, 0.5) });
    }
    if (ctx.booklet) { const bk = `Kitapçık ${ctx.booklet}`; page.drawText(bk, { x: L.pageW - L.margin - fonts.bold.widthOfTextAtSize(bk, 12), y: top - 40, size: 12, font: fonts.bold, color: INK }); }
    page.drawText('Ad Soyad: ______________________________   Sınıf: ________   Numara: ____________', { x: L.margin, y: top - 56, size: 9, font: fonts.regular, color: INK });
    page.drawLine({ start: { x: L.margin, y: top - 66 }, end: { x: L.pageW - L.margin, y: top - 66 }, thickness: 0.8, color: RULE });
    top -= 78;
  } else {
    page.drawText(ctx.booklet ? `${ctx.title} · Kitapçık ${ctx.booklet}` : ctx.title, { x: L.margin, y: top - 9, size: 8, font: ctx.fonts.regular, color: MUTED, maxWidth: L.pageW - 2 * L.margin });
    top -= 20;
  }
  if (L.columns === 2) page.drawLine({ start: { x: L.pageW / 2, y: top + 4 }, end: { x: L.pageW / 2, y: L.bottom - 4 }, thickness: 0.5, color: RULE });
  return { page, col: 0, y: top, top };
}

function colX(ctx: Ctx, c: Cursor) { return ctx.L.margin + c.col * (ctx.L.colW + ctx.L.gutter); }

type Op = { h: number; draw: (page: PDFPage, x: number, y: number) => void };

function textOps(ctx: Ctx, lines: string[], x0: number, size = ctx.L.body, bold = false, indent = 0): Op[] {
  return lines.map(line => ({ h: ctx.L.line, draw: (page, x, y) => { if (line) page.drawText(line, { x: x + x0 + indent, y: y - size, size, font: bold ? ctx.fonts.bold : ctx.fonts.regular, color: INK }); } }));
}

export function chartAxisMax(value: number) { const raw = Math.max(value, 1) / 4, unit = 10 ** Math.floor(Math.log10(raw)); return ([1, 2, 2.5, 5, 10].find(n => n * unit >= raw) ?? 10) * unit * 4; }

function visualOps(ctx: Ctx, v: Visual, width: number, where: string): Op[] {
  const { regular, bold } = ctx.fonts;
  const ops: Op[] = [];
  const caption = (title: string, unit: string) => {
    const t = [title, unit].filter(Boolean).join(' · ');
    if (t) { assertPrintable(ctx.fonts, t, where); ops.push(...textOps(ctx, wrapText(bold, t, 8.5, width), 0, 8.5, true)); }
  };
  if (v.kind === 'IMAGE') {
    // Images are embedded before layout (prepareImages), so their size is known here.
    const img = ctx.images.get(v.bytes);
    if (!img) throw new StudioPrintError('PRINT_IMAGE_MISSING', `${where}: görsel hazırlanamadı.`);
    const s = Math.min(width / img.width, 230 / img.height, 1), w = img.width * s, h = img.height * s;
    ops.push({ h: h + 6, draw: (page, x, y) => page.drawImage(img, { x: x + (width - w) / 2, y: y - h - 2, width: w, height: h }) });
    return ops;
  }
  if (v.kind === 'TABLE') {
    caption(v.title, v.unit);
    const cols = v.columns.length, cw = width / cols, size = 8;
    const cellLines = (cells: string[], font: PDFFont) => cells.map(c => { assertPrintable(ctx.fonts, c, where); return wrapText(font, c, size, cw - 6); });
    const rowsAll: { lines: string[][]; header: boolean }[] = [{ lines: cellLines(v.columns, bold), header: true }, ...v.rows.map(r => ({ lines: cellLines(r, regular), header: false }))];
    for (const r of rowsAll) {
      const h = Math.max(...r.lines.map(l => l.length)) * 10.5 + 5;
      ops.push({ h, draw: (page, x, y) => {
        if (r.header) page.drawRectangle({ x, y: y - h, width, height: h, color: FILL });
        r.lines.forEach((lines, ci) => {
          page.drawRectangle({ x: x + ci * cw, y: y - h, width: cw, height: h, borderColor: RULE, borderWidth: 0.6 });
          lines.forEach((line, li) => page.drawText(line, { x: x + ci * cw + 3, y: y - 3 - (li + 1) * 10.5 + 2.5, size, font: r.header ? bold : regular, color: INK }));
        });
      } });
    }
    ops.push({ h: 6, draw: () => {} });
    return ops;
  }
  // BAR_CHART: zero baseline, every bar labelled with its exact value.
  caption(v.title, v.unit);
  const max = chartAxisMax(Math.max(...v.values, 0));
  const plotH = 110, labelSize = 7, n = v.categories.length, slot = (width - 24) / n, barW = Math.min(28, slot * 0.6);
  const catLines = v.categories.map(c => { assertPrintable(ctx.fonts, c, where); return wrapText(regular, c, labelSize, slot - 2); });
  const labelH = Math.max(...catLines.map(l => l.length)) * 8.5;
  const h = plotH + labelH + 18;
  ops.push({ h, draw: (page, x, y) => {
    const x0 = x + 22, base = y - 10 - plotH;
    for (let t = 0; t <= 4; t++) {
      const val = (max / 4) * t, gy = base + (plotH * t) / 4, label = Number.isInteger(val) ? val.toLocaleString('tr-TR') : val.toLocaleString('tr-TR', { maximumFractionDigits: 2 });
      page.drawLine({ start: { x: x0, y: gy }, end: { x: x + width, y: gy }, thickness: t === 0 ? 0.9 : 0.3, color: t === 0 ? INK : RULE });
      page.drawText(label, { x: x0 - 3 - regular.widthOfTextAtSize(label, 6.5), y: gy - 2, size: 6.5, font: regular, color: MUTED });
    }
    v.values.forEach((value, i) => {
      const bh = (plotH * value) / max, bx = x0 + i * slot + (slot - barW) / 2;
      page.drawRectangle({ x: bx, y: base, width: barW, height: bh, color: BAR });
      const vl = value.toLocaleString('tr-TR');
      page.drawText(vl, { x: bx + barW / 2 - regular.widthOfTextAtSize(vl, 7) / 2, y: base + bh + 2, size: 7, font: bold, color: INK });
      catLines[i].forEach((line, li) => page.drawText(line, { x: x0 + i * slot + slot / 2 - regular.widthOfTextAtSize(line, labelSize) / 2, y: base - 9 - li * 8.5, size: labelSize, font: regular, color: INK }));
    });
  } });
  ops.push({ h: 6, draw: () => {} });
  return ops;
}

/** P03: the shared text box printed once before its first question ("X–Y. soruları … cevaplayınız"). */
function passageOps(ctx: Ctx, p: NonNullable<Printable['passage']>, where: string): Op[] {
  const { regular, bold } = ctx.fonts, BODY = ctx.L.body, LINE = ctx.L.line, pad = 6, width = ctx.L.colW - 2 * pad;
  const head = p.first === p.last ? `${p.first}. soruyu aşağıdaki metne göre cevaplayınız.` : `${p.first}–${p.last}. soruları aşağıdaki metne göre cevaplayınız.`;
  assertPrintable(ctx.fonts, head, where); assertPrintable(ctx.fonts, p.text, `${where} ortak kök metni`);
  if (p.title) assertPrintable(ctx.fonts, p.title, `${where} ortak kök başlığı`);
  const headLines = wrapText(bold, head, BODY - 0.5, width), titleLines = p.title ? wrapText(bold, p.title, BODY, width) : [], textLines = wrapText(regular, p.text, BODY, width);
  const lines: Array<{ t: string; b: boolean; s: number }> = [...headLines.map((t) => ({ t, b: true, s: BODY - 0.5 })), ...titleLines.map((t) => ({ t, b: true, s: BODY })), ...textLines.map((t) => ({ t, b: false, s: BODY }))];
  const h = lines.length * LINE + 2 * pad;
  return [{ h, draw: (page, x, y) => {
    page.drawRectangle({ x, y: y - h, width: ctx.L.colW, height: h, color: FILL, borderColor: RULE, borderWidth: 0.6 });
    lines.forEach((l, i) => { if (l.t) page.drawText(l.t, { x: x + pad, y: y - pad - i * LINE - l.s, size: l.s, font: l.b ? bold : regular, color: INK }); });
  } }, { h: 6, draw: () => {} }];
}

function questionOps(ctx: Ctx, q: Printable): Op[] {
  const where = `Soru ${q.no}`;
  const { regular, bold } = ctx.fonts;
  const BODY = ctx.L.body, LINE = ctx.L.line;
  // Room for three-digit numbers so '100.' never touches the stem.
  const numW = bold.widthOfTextAtSize('100.', BODY + 0.5) + 5, inner = ctx.L.colW - numW;
  const ops: Op[] = [];
  if (q.passage) ops.push(...passageOps(ctx, q.passage, where));
  const stemText = [...q.stem, ...q.extra].join('\n');
  assertPrintable(ctx.fonts, stemText, where);
  const stemLines = wrapText(regular, stemText, BODY, inner);
  const nibiru = q.ai && ctx.branding.showNibiru ? ctx.marks.nibiru : null;
  ops.push({ h: 0, draw: (page, x, y) => {
    page.drawText(`${q.no}.`, { x, y: y - BODY, size: BODY + 0.5, font: bold, color: INK });
    if (nibiru) page.drawImage(nibiru, { x: x + 1, y: y - BODY - 15, width: 11, height: 11 });
  } });
  ops.push(...textOps(ctx, stemLines, numW));
  for (const v of q.visuals) { ops.push({ h: 4, draw: () => {} }); for (const op of visualOps(ctx, v, inner, where)) ops.push({ h: op.h, draw: (page, x, y) => op.draw(page, x + numW, y) }); }
  ops.push({ h: 3, draw: () => {} });
  q.options.forEach((option, i) => {
    assertPrintable(ctx.fonts, option, `${where} ${LABELS[i]} seçeneği`);
    const label = `${LABELS[i]})`, labelW = bold.widthOfTextAtSize('E) ', BODY);
    const lines = wrapText(regular, option, BODY, inner - labelW);
    lines.forEach((line, li) => ops.push({ h: LINE, draw: (page, x, y) => {
      if (li === 0) page.drawText(label, { x: x + numW, y: y - BODY, size: BODY, font: bold, color: INK });
      if (line) page.drawText(line, { x: x + numW + labelW, y: y - BODY, size: BODY, font: regular, color: INK });
    } }));
  });
  ops.push({ h: ctx.L.questionGap, draw: () => {} });
  return ops;
}

async function prepareImages(ctx: Ctx, items: Printable[]) {
  for (const q of items) for (const v of q.visuals) if (v.kind === 'IMAGE' && !ctx.images.has(v.bytes)) {
    try { ctx.images.set(v.bytes, v.format === 'png' ? await ctx.pdf.embedPng(v.bytes) : await ctx.pdf.embedJpg(v.bytes)); }
    catch { throw new StudioPrintError('PRINT_IMAGE_UNREADABLE', `Soru ${q.no}: görsel dosyası okunamadı.`); }
  }
}

function footer(ctx: Ctx) {
  const total = ctx.pages.length;
  ctx.pages.forEach((page, i) => {
    const label = `Sayfa ${i + 1} / ${total}`;
    page.drawText(label, { x: ctx.L.pageW / 2 - ctx.fonts.regular.widthOfTextAtSize(label, 7.5) / 2, y: ctx.L.margin - 4, size: 7.5, font: ctx.fonts.regular, color: MUTED });
    // Owner, 27 Nov 2026: the institution's name stays on every page of the printed booklet, not only the first.
    if (ctx.branding.institutionName) page.drawText(ctx.branding.institutionName, { x: ctx.L.margin, y: ctx.L.margin - 4, size: 7.5, font: ctx.fonts.regular, color: MUTED, maxWidth: ctx.L.pageW / 2 - ctx.L.margin - 40 });
  });
}

// --- optical page (A018 v2) ------------------------------------------------------------------
// One full A4 page at the end of the booklet, drawn for a phone camera: four large solid corner squares
// (found anywhere in the photo, then the perspective is undone), a small disc under the top-left square that
// tells the reader which way is up, and bubbles that grow to fill the page for short tests.
export const STUDIO_OPTICAL_CAPACITY = 44;
const PT_TO_MM = 2.83465;
const mmX = (x: number) => Math.round(x / PT_TO_MM * 100) / 100;
const mmY = (y: number) => Math.round((PAGE_H - y) / PT_TO_MM * 100) / 100;
/** 30pt (10.6mm) solid squares; lower-left corners. */
export const STUDIO_MARKERS: Array<[number, number]> = [[24, 788], [541, 788], [24, 24], [541, 24]];
const MARKER = 30;
export const STUDIO_FIDUCIAL_TARGETS = STUDIO_MARKERS.map(([x, y]) => ({ xMm: mmX(x + MARKER / 2), yMm: mmY(y + MARKER / 2) }));
const PROBE = { x: 39, y: 768, r: 6 };
const BOOKLET_Y = 748, BOOKLET_X = [478, 512], BOOKLET_R = 10;
export const STUDIO_BOOKLET_REGION = { id: 'booklet', purpose: 'booklet', markThreshold: .45, doubleMarkDelta: .1,
  cells: ['A', 'B'].map((value, i) => ({ xMm: mmX(BOOKLET_X[i]), yMm: mmY(BOOKLET_Y), radiusMm: mmX(BOOKLET_R), value, position: 1 })) };

type Bubble = { x: number; y: number; r: number; option: string; questionNo: number };
export type OpticalLayout = { title: string; booklet: string; questionCount: number; options: string[]; bubbles: Bubble[]; numbers: Array<{ no: number; x: number; y: number; size: number }> };

export function opticalLayout(title: string, booklet: string, questionCount: number, optionCount: number): OpticalLayout {
  const options = optionCount === 5 ? ['A', 'B', 'C', 'D', 'E'] : ['A', 'B', 'C', 'D'];
  const top = 690, bottom = 78, left = 64, right = 531;
  const columns = questionCount <= 15 ? 1 : questionCount <= 30 ? 2 : 3;
  const rows = Math.ceil(questionCount / columns);
  const pitch = Math.min(36, (top - bottom) / Math.max(1, rows));
  const colW = (right - left) / columns;
  const spacing = Math.min(38, (colW - 34) / options.length);
  const r = Math.max(6, Math.min(11, spacing * .38, pitch * .36));
  const block = 34 + spacing * options.length;
  const bubbles: Bubble[] = [], numbers: OpticalLayout['numbers'] = [];
  for (let i = 0; i < questionCount; i++) {
    const col = Math.floor(i / rows), row = i % rows;
    const x0 = left + col * colW + (colW - block) / 2, y = top - pitch / 2 - row * pitch;
    numbers.push({ no: i + 1, x: x0 + 26, y, size: Math.min(12, r * 1.05) });
    options.forEach((option, j) => bubbles.push({ x: x0 + 34 + spacing * (j + .5), y, r, option, questionNo: i + 1 }));
  }
  return { title, booklet, questionCount, options, bubbles, numbers };
}

export function opticalGeometry(layout: OpticalLayout): Record<string, unknown> {
  return { version: 'ANUNEX-OPTICAL-2', pageWidthMm: 210, pageHeightMm: 297,
    fiducials: { targets: STUDIO_FIDUCIAL_TARGETS, searchRadiusRatio: .06, orientationProbe: { xMm: mmX(PROBE.x), yMm: mmY(PROBE.y), radiusMm: mmX(PROBE.r) } },
    cameraGeometry: { regions: [
      { id: 'answers', purpose: 'answers', subjectCode: 'GENEL', questionCount: layout.questionCount, options: layout.options, markThreshold: .45, doubleMarkDelta: .1,
        cells: layout.bubbles.map(b => ({ xMm: mmX(b.x), yMm: mmY(b.y), questionNo: b.questionNo, option: b.option, radiusMm: mmX(b.r) })) },
      STUDIO_BOOKLET_REGION] } };
}

/** Kept for callers/tests that want both at once. */
export function opticalPage(title: string, booklet: string, questionCount: number, optionCount: number) {
  const layout = opticalLayout(title, booklet, questionCount, optionCount);
  return { layout, geometry: opticalGeometry(layout) };
}

const BLACK = rgb(0, 0, 0), LETTER = rgb(0.55, 0.58, 0.63);
/**
 * Owner, 27 Nov 2026: the answer form carries the institution too — its name above the title and its logo in the
 * free box between the title and the top-right corner square. Only text and the logo move; corner squares, the
 * orientation disc and every bubble stay exactly where the camera expects them (the geometry is unchanged).
 */
export type PrintBrand = { name: string | null; logo: PDFImage | null };
export const OPTICAL_LOGO_BOX = { x: 472, y: 768, size: 30 };
export function drawOpticalPage(pdf: PDFDocument, fonts: Fonts, layout: OpticalLayout, brand?: PrintBrand) {
  const page = pdf.addPage([PAGE_W, PAGE_H]);
  for (const [x, y] of STUDIO_MARKERS) page.drawRectangle({ x, y, width: MARKER, height: MARKER, color: BLACK });
  page.drawCircle({ x: PROBE.x, y: PROBE.y, size: PROBE.r, color: BLACK });
  const name = brand?.name || null, logo = brand?.logo || null;
  if (logo) { const b = OPTICAL_LOGO_BOX, s = Math.min(b.size / logo.width, b.size / logo.height), w = logo.width * s, h = logo.height * s; page.drawImage(logo, { x: b.x + (b.size - w) / 2, y: b.y + (b.size - h) / 2, width: w, height: h }); }
  if (name) page.drawText(name, { x: 70, y: 811, size: 8.5, font: fonts.bold, color: MUTED, maxWidth: logo ? 390 : 460 });
  page.drawText(layout.title, { x: 70, y: name ? 797 : 800, size: 15, font: fonts.bold, color: INK, maxWidth: logo ? 390 : 400 });
  page.drawText(`Cevap Formu · Kitapçık ${layout.booklet} · ${layout.questionCount} soru`, { x: 70, y: 786, size: 9, font: fonts.regular, color: MUTED });
  page.drawText('Ad Soyad: ____________________________   Sınıf: ________', { x: 70, y: BOOKLET_Y - 3.5, size: 10, font: fonts.regular, color: INK });
  page.drawText('Kitapçık', { x: 418, y: BOOKLET_Y - 3.5, size: 10, font: fonts.bold, color: INK });
  ['A', 'B'].forEach((v, i) => bubbleAt(page, fonts, BOOKLET_X[i], BOOKLET_Y, BOOKLET_R, v));
  page.drawLine({ start: { x: 64, y: 728 }, end: { x: 531, y: 728 }, thickness: .6, color: RULE });
  page.drawText('Koyu kurşun kalemle yuvarlağın tamamını doldurun. Okuturken dört köşedeki siyah kare görünsün.', { x: 64, y: 712, size: 8.5, font: fonts.regular, color: MUTED, maxWidth: 467 });
  for (const n of layout.numbers) { const label = `${n.no}.`; page.drawText(label, { x: n.x - fonts.bold.widthOfTextAtSize(label, n.size), y: n.y - n.size * .36, size: n.size, font: fonts.bold, color: INK }); }
  for (const b of layout.bubbles) bubbleAt(page, fonts, b.x, b.y, b.r, b.option);
  const foot = 'ANUNEX · telefonla okutulabilir optik form';
  page.drawText(foot, { x: PAGE_W / 2 - fonts.regular.widthOfTextAtSize(foot, 7.5) / 2, y: 36, size: 7.5, font: fonts.regular, color: MUTED });
  return page;
}
function bubbleAt(page: PDFPage, fonts: Fonts, x: number, y: number, r: number, label: string) {
  page.drawCircle({ x, y, size: r, borderColor: rgb(0.2, 0.24, 0.32), borderWidth: .9 });
  const size = r * .95; page.drawText(label, { x: x - fonts.regular.widthOfTextAtSize(label, size) / 2, y: y - size * .36, size, font: fonts.regular, color: LETTER });
}

// --- public API ----------------------------------------------------------------------------
/**
 * P02: the booklet laid out once, with the document's validated settings; the PDF and the preview plan both come
 * from this, so the preview cannot disagree with the print.
 */
export async function layoutStudioBooklet(env: Env, documentId: string, booklet: string, branding: StudioBranding = DEFAULT_BRANDING, settings: PrintLayoutSettings = DEFAULT_LAYOUT_SETTINGS, overflow?: Array<{ questionId: string; no: number; height: number; room: number }>) {
  const doc = await one<any>(env.DB.prepare('SELECT * FROM studio_documents WHERE id=?').bind(documentId)); if (!doc) throw new Error('STUDIO_NOT_FOUND');
  const { rows, items } = await loadPrintables(env, documentId, booklet);
  const pdf = await PDFDocument.create();
  pdf.setTitle(`${doc.title} - Kitapçık ${booklet}`); pdf.setCreator('ANUNEX Studio'); pdf.setProducer('ANUNEX Studio');
  const fonts = await loadFonts(pdf);
  const title = normalizePrintText(doc.title);
  assertPrintable(fonts, title, 'Belge başlığı');
  if (branding.institutionName) assertPrintable(fonts, branding.institutionName, 'Kurum adı');
  const marks: Ctx['marks'] = {};
  if (branding.showAnunex) marks.anunex = await pdf.embedPng(b64(ANUNEX_MARK_PNG_BASE64));
  if (branding.showNibiru && items.some(q => q.ai)) marks.nibiru = await pdf.embedPng(b64(NIBIRU_MARK_PNG_BASE64));
  if (branding.institutionLogo) marks.logo = await embedLogo(pdf, branding.institutionLogo);
  const L = layoutModel(settings);
  const ctx: Ctx = { pdf, fonts, images: new Map(), title, booklet, pages: [], branding, marks, L };
  await prepareImages(ctx, items);
  const placements: Placement[] = [];
  let cur = newPage(ctx, true);
  items.forEach((q, i) => {
    const ops = questionOps(ctx, q);
    const height = ops.reduce((s, o) => s + o.h, 0);
    const room = L.top - 20 - L.bottom;
    if (height > room) {
      // The check collects every overflow (and keeps laying out); printing stops at the first one.
      if (!overflow) throw new StudioPrintError('PRINT_QUESTION_TOO_LONG', `Soru ${q.no}: tek sütuna sığmayacak kadar uzun. İçerik eksiltilerek PDF üretilmez.`);
      overflow.push({ questionId: rows[i].id, no: q.no, height: Math.round(height), room: Math.round(room) });
    }
    if (cur.y - height < L.bottom) {
      if (cur.col === 0 && L.columns === 2) cur = { ...cur, col: 1, y: cur.top };
      else cur = newPage(ctx, false);
      if (cur.y - height < L.bottom) { cur = newPage(ctx, false); }
    }
    let y = cur.y;
    const x = colX(ctx, cur);
    const dpis = q.visuals.filter(v => v.kind === 'IMAGE').map(v => { const img = ctx.images.get((v as any).bytes); if (!img) return null; const inner = L.colW - (ctx.fonts.bold.widthOfTextAtSize('100.', L.body + 0.5) + 5); const sc = Math.min(inner / img.width, 230 / img.height, 1); return Math.round(72 / sc); }).filter((d): d is number => d !== null);
    placements.push({ ...(dpis.length ? { minImageDpi: Math.min(...dpis) } : {}), questionId: rows[i].id, no: q.no, page: ctx.pages.length, column: cur.col, x: Math.round(x * 10) / 10, y: Math.round((L.pageH - cur.y) * 10) / 10, width: Math.round(L.colW * 10) / 10, height: Math.round(height * 10) / 10 });
    for (const op of ops) { op.draw(cur.page, x, y); y -= op.h; }
    cur.y = y;
  });
  footer(ctx);
  let deliveryMode = 'PDF_OPTICAL'; try { deliveryMode = String(JSON.parse(doc.config_json || '{}').deliveryMode || 'PDF_OPTICAL').toUpperCase(); } catch {}
  const plan: LayoutPlan = { settings, model: L, pages: ctx.pages.length, placements };
  return { doc, pdf, fonts, title, items, plan, deliveryMode, branding, logo: (marks.logo ?? null) as PDFImage | null };
}

/** The institution's print logo (PNG/JPEG) embedded once per PDF; anything else stops printing with the reason. */
export async function embedLogo(pdf: PDFDocument, bytes: Uint8Array): Promise<PDFImage> {
  const format = sniff(bytes);
  if (!format) throw new StudioPrintError('PRINT_LOGO_FORMAT_UNSUPPORTED', 'Kurum logosu PNG veya JPEG olmalıdır.');
  try { return format === 'png' ? await pdf.embedPng(bytes) : await pdf.embedJpg(bytes); }
  catch { throw new StudioPrintError('PRINT_LOGO_UNREADABLE', 'Kurum logosu okunamadı.'); }
}

export async function renderStudioPdf(env: Env, documentId: string, booklet: string, branding: StudioBranding = DEFAULT_BRANDING, settings: PrintLayoutSettings = DEFAULT_LAYOUT_SETTINGS): Promise<{ bytes: ArrayBuffer; metadata: Record<string, unknown>; questionCount: number; plan: LayoutPlan }> {
  const { pdf, fonts, title, items, plan, deliveryMode, logo } = await layoutStudioBooklet(env, documentId, booklet, branding, settings);
  const brand: PrintBrand = { name: branding.institutionName, logo };
  const withOptical = deliveryMode === 'PDF_OPTICAL';
  if (withOptical && items.length > STUDIO_OPTICAL_CAPACITY) throw new StudioPrintError('PRINT_OPTICAL_CAPACITY', `Bu optik form en fazla ${STUDIO_OPTICAL_CAPACITY} soruyu okutabilir; kitapçıkta ${items.length} soru var. Soru sayısını azaltın veya optiksiz PDF teslimini seçin.`);
  const optionCount = items.some(q => q.options.length >= 5) ? 5 : 4;
  const optical = withOptical ? opticalPage(title, booklet, items.length, optionCount) : null;
  if (optical) drawOpticalPage(pdf, fonts, optical.layout, brand);
  const bytes = await pdf.save();
  return { bytes: bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer, metadata: { bookletCode: booklet, questionCount: items.length, optionCount, questionPages: plan.pages, layout: settings, branding: { showAnunex: branding.showAnunex, showNibiru: branding.showNibiru, institutionName: branding.institutionName, institutionLogo: !!branding.institutionLogo }, optical: optical?.geometry ?? null }, questionCount: items.length, plan };
}

/** Teacher-facing answer key: one table per booklet, derived from the same stored order as the booklets. */
export async function renderStudioAnswerKey(env: Env, documentId: string, branding: StudioBranding = DEFAULT_BRANDING): Promise<{ bytes: ArrayBuffer; booklets: Record<string, string[]> }> {
  const doc = await one<any>(env.DB.prepare('SELECT * FROM studio_documents WHERE id=?').bind(documentId)); if (!doc) throw new Error('STUDIO_NOT_FOUND');
  const rows = await all<{ booklet_code: string; sort_order: number; correct_answer: string | null }>(env.DB.prepare(`SELECT i.booklet_code,i.sort_order,q.correct_answer FROM studio_document_items i JOIN question_bank q ON q.id=i.question_id WHERE i.document_id=? ORDER BY i.booklet_code,i.sort_order`).bind(documentId));
  const booklets: Record<string, string[]> = {};
  for (const r of rows) {
    const answer = String(r.correct_answer || '').trim().toUpperCase();
    if (!LABELS.includes(answer)) throw new StudioPrintError('PRINT_ANSWER_KEY_INVALID', `Kitapçık ${r.booklet_code} soru ${(booklets[r.booklet_code]?.length ?? 0) + 1}: cevap anahtarı geçersiz.`);
    (booklets[r.booklet_code] ??= []).push(answer);
  }
  if (!Object.keys(booklets).length) throw new StudioPrintError('BOOKLET_EMPTY', 'Bu belgede soru yok.');
  const pdf = await PDFDocument.create();
  pdf.setTitle(`${doc.title} - Cevap Anahtarı`); pdf.setCreator('ANUNEX Studio');
  const fonts = await loadFonts(pdf);
  const title = normalizePrintText(doc.title);
  assertPrintable(fonts, title, 'Belge başlığı');
  const page = pdf.addPage([PAGE_W, PAGE_H]);
  const top = drawKeyHeader(page, fonts, title, 'Cevap Anahtarı · Öğretmen kopyası · Öğrenciye dağıtmayın', { name: branding.institutionName, logo: branding.institutionLogo ? await embedLogo(pdf, branding.institutionLogo) : null });
  let y = top - 28;
  for (const code of Object.keys(booklets).sort()) {
    const answers = booklets[code];
    page.drawText(`Kitapçık ${code}`, { x: MARGIN, y, size: 11, font: fonts.bold, color: INK }); y -= 18;
    const perRow = 10, cellW = (PAGE_W - 2 * MARGIN) / perRow, cellH = 26;
    for (let i = 0; i < answers.length; i++) {
      const r = Math.floor(i / perRow), c = i % perRow, x = MARGIN + c * cellW, cy = y - r * cellH;
      if (cy - cellH < BOTTOM) throw new StudioPrintError('PRINT_ANSWER_KEY_TOO_LONG', 'Cevap anahtarı tek sayfaya sığmıyor.');
      page.drawRectangle({ x, y: cy - cellH, width: cellW, height: cellH, borderColor: RULE, borderWidth: 0.6 });
      page.drawText(`${i + 1}`, { x: x + 4, y: cy - 10, size: 7, font: fonts.regular, color: MUTED });
      page.drawText(answers[i], { x: x + cellW / 2 - 4, y: cy - 21, size: 12, font: fonts.bold, color: INK });
    }
    y -= Math.ceil(answers.length / perRow) * cellH + 22;
  }
  const bytes = await pdf.save();
  return { bytes: bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer, booklets };
}

/**
 * Answer-key header. Without an institution it is the original two lines (title, note); with one, the logo sits
 * top-left and the institution's name above the title, as on the booklet. Returns the y of the header's last line.
 */
export function drawKeyHeader(page: PDFPage, fonts: Fonts, title: string, note: string, brand: PrintBrand): number {
  if (brand.name) assertPrintable(fonts, brand.name, 'Kurum adı');
  if (!brand.name && !brand.logo) {
    page.drawText(title, { x: MARGIN, y: TOP - 14, size: 14, font: fonts.bold, color: INK, maxWidth: PAGE_W - 2 * MARGIN });
    page.drawText(note, { x: MARGIN, y: TOP - 32, size: 9, font: fonts.regular, color: MUTED });
    return TOP - 32;
  }
  let left = MARGIN;
  if (brand.logo) { const s = Math.min(40 / brand.logo.width, 40 / brand.logo.height); page.drawImage(brand.logo, { x: left, y: TOP - 40 + (40 - brand.logo.height * s) / 2, width: brand.logo.width * s, height: brand.logo.height * s }); left += brand.logo.width * s + 10; }
  const w = PAGE_W - MARGIN - left;
  if (brand.name) page.drawText(brand.name, { x: left, y: TOP - 10, size: 9.5, font: fonts.bold, color: MUTED, maxWidth: w });
  page.drawText(title, { x: left, y: TOP - (brand.name ? 26 : 16), size: 14, font: fonts.bold, color: INK, maxWidth: w });
  page.drawText(note, { x: left, y: TOP - (brand.name ? 40 : 32), size: 9, font: fonts.regular, color: MUTED, maxWidth: w });
  return TOP - 44;
}

/**
 * A058: a student's personal book — the given approved questions in two columns, section titles before each
 * outcome's first question, and an answer key on its own last page (for self-checking after solving).
 */
export async function renderQuestionBookPdf(env: Env, title: string, sections: { heading: string; questionIds: string[] }[]): Promise<{ bytes: ArrayBuffer; questionCount: number }> {
  const ordered = sections.flatMap(sec => sec.questionIds);
  if (!ordered.length) throw new StudioPrintError('BOOKLET_EMPTY', 'Kitapta soru yok.');
  const marks = ordered.map(() => '?').join(',');
  const found = await all<Row>(env.DB.prepare(`SELECT q.id,q.stem_text,q.options_json,q.correct_answer,q.content_mode,q.origin_kind,0 question_no FROM question_bank q WHERE q.id IN (${marks})`).bind(...ordered));
  const rows = ordered.map(id => found.find(r => r.id === id)).filter(Boolean) as Row[];
  if (rows.length !== ordered.length) throw new StudioPrintError('PRINT_QUESTION_MISSING', 'Kitaptaki bir soru artık havuzda yok; kitabı yeniden oluşturun.');
  const items = await printablesFromRows(env, rows);
  const pdf = await PDFDocument.create();
  pdf.setTitle(title); pdf.setCreator('ANUNEX'); pdf.setProducer('ANUNEX');
  const fonts = await loadFonts(pdf);
  const cleanTitle = normalizePrintText(title); assertPrintable(fonts, cleanTitle, 'Kitap başlığı');
  const marksCtx: Ctx['marks'] = { anunex: await pdf.embedPng(b64(ANUNEX_MARK_PNG_BASE64)) };
  if (items.some(q => q.ai)) marksCtx.nibiru = await pdf.embedPng(b64(NIBIRU_MARK_PNG_BASE64));
  const ctx: Ctx = { pdf, fonts, images: new Map(), title: cleanTitle, booklet: '', pages: [], branding: DEFAULT_BRANDING, marks: marksCtx, L: DEFAULT_MODEL };
  await prepareImages(ctx, items);
  let cur = newPage(ctx, true), k = 0;
  for (const sec of sections) {
    const heading = normalizePrintText(sec.heading); assertPrintable(fonts, heading, 'Bölüm başlığı');
    const headLines = wrapText(fonts.bold, heading, 10.5, COL_W);
    for (let j = 0; j < sec.questionIds.length; j++, k++) {
      const ops = questionOps(ctx, items[k]);
      const head = j === 0 ? headLines.length * 14 + 6 : 0;
      const height = head + ops.reduce((t, o) => t + o.h, 0);
      if (height > TOP - 20 - BOTTOM) throw new StudioPrintError('PRINT_QUESTION_TOO_LONG', `Soru ${items[k].no}: tek sütuna sığmayacak kadar uzun. İçerik eksiltilerek PDF üretilmez.`);
      if (cur.y - height < BOTTOM) { cur = cur.col === 0 ? { ...cur, col: 1, y: cur.top } : newPage(ctx, false); if (cur.y - height < BOTTOM) cur = newPage(ctx, false); }
      let y = cur.y;
      if (head) { for (const line of headLines) { cur.page.drawText(line, { x: colX(ctx, cur), y: y - 11, size: 10.5, font: fonts.bold, color: BAR }); y -= 14; } y -= 6; }
      for (const op of ops) { op.draw(cur.page, colX(ctx, cur), y); y -= op.h; }
      cur.y = y;
    }
  }
  footer(ctx);
  const page = pdf.addPage([PAGE_W, PAGE_H]);
  page.drawText('Cevap Anahtarı', { x: MARGIN, y: TOP - 14, size: 14, font: fonts.bold, color: INK });
  page.drawText('Soruları çözdükten sonra kontrol edin.', { x: MARGIN, y: TOP - 32, size: 9, font: fonts.regular, color: MUTED });
  const perRow = 10, cellW = (PAGE_W - 2 * MARGIN) / perRow, cellH = 26, top = TOP - 50;
  for (let i = 0; i < items.length; i++) {
    const answer = String(items[i].correct || '').trim().toUpperCase();
    if (!LABELS.includes(answer)) throw new StudioPrintError('PRINT_ANSWER_KEY_INVALID', `Soru ${i + 1}: cevap anahtarı geçersiz.`);
    const r = Math.floor(i / perRow), c = i % perRow, x = MARGIN + c * cellW, cy = top - r * cellH;
    if (cy - cellH < BOTTOM) throw new StudioPrintError('PRINT_ANSWER_KEY_TOO_LONG', 'Cevap anahtarı tek sayfaya sığmıyor.');
    page.drawRectangle({ x, y: cy - cellH, width: cellW, height: cellH, borderColor: RULE, borderWidth: 0.6 });
    page.drawText(`${i + 1}`, { x: x + 4, y: cy - 10, size: 7, font: fonts.regular, color: MUTED });
    page.drawText(answer, { x: x + cellW / 2 - 4, y: cy - 21, size: 12, font: fonts.bold, color: INK });
  }
  const bytes = await pdf.save();
  return { bytes: bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer, questionCount: items.length };
}

/** A QR code drawn as squares (no image, crisp in print). */
function drawQr(page: PDFPage, text: string, x: number, y: number, size: number) {
  const qr = qrcode(0, 'M'); qr.addData(text); qr.make();
  const n = qr.getModuleCount(), m = size / n;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) page.drawRectangle({ x: x + c * m, y: y + size - (r + 1) * m, width: m + 0.02, height: m + 0.02, color: INK });
}

/**
 * "Cevap anahtarı ve çözüm QR'ları" (owner, 27 Nov 2026): the sheet handed to students after the test. Each question:
 * its number, the right answer, the outcome it measures and a QR that opens its solution video at
 * <base>/<code> (cozum.yildizyayin.com/<code>, or /c/<code> on the app host) without an account. A question without a public video gets its answer and no QR.
 */
export async function renderSolutionSheet(env: Env, documentId: string, booklet: string, branding: StudioBranding, base: string, rows: Array<{ answer: string; code: string | null; outcome: { code: string; title: string } | null }>): Promise<ArrayBuffer> {
  const doc = await one<any>(env.DB.prepare('SELECT * FROM studio_documents WHERE id=?').bind(documentId)); if (!doc) throw new Error('STUDIO_NOT_FOUND');
  if (!rows.length) throw new StudioPrintError('BOOKLET_EMPTY', 'Bu kitapçıkta soru yok.');
  rows.forEach((r, i) => { if (!LABELS.includes(r.answer)) throw new StudioPrintError('PRINT_ANSWER_KEY_INVALID', `Soru ${i + 1}: cevap anahtarı geçersiz.`); });
  const pdf = await PDFDocument.create();
  pdf.setTitle(`${doc.title} - Cevap anahtarı ve çözüm videoları`); pdf.setCreator('ANUNEX Studio');
  const fonts = await loadFonts(pdf);
  const title = normalizePrintText(doc.title); assertPrintable(fonts, title, 'Belge başlığı');
  const logo = branding.institutionLogo ? await embedLogo(pdf, branding.institutionLogo) : null;
  const host = base.replace(/^https?:\/\//, '');
  const cols = 2, gap = 12, cardW = (PAGE_W - 2 * MARGIN - gap) / cols, cardH = 92, qr = 72;
  let page = pdf.addPage([PAGE_W, PAGE_H]);
  const top = drawKeyHeader(page, fonts, title, `Cevap anahtarı ve çözüm videoları · Kitapçık ${booklet} · Sınavdan sonra dağıtılır`, { name: branding.institutionName, logo });
  page.drawText('Telefon kamerasıyla QR’ı okut; o sorunun çözüm videosu açılır. Giriş gerekmez.', { x: MARGIN, y: top - 22, size: 9.5, font: fonts.bold, color: INK, maxWidth: PAGE_W - 2 * MARGIN });
  let y = top - 36;
  rows.forEach((r, i) => {
    const col = i % cols;
    if (col === 0 && y - cardH < BOTTOM) { page = pdf.addPage([PAGE_W, PAGE_H]); page.drawText(`${title} · Kitapçık ${booklet}`, { x: MARGIN, y: TOP - 9, size: 8, font: fonts.regular, color: MUTED, maxWidth: PAGE_W - 2 * MARGIN }); y = TOP - 22; }
    const x = MARGIN + col * (cardW + gap), yTop = y;
    page.drawRectangle({ x, y: yTop - cardH, width: cardW, height: cardH, borderColor: RULE, borderWidth: 0.7 });
    page.drawText(`${i + 1}.`, { x: x + 10, y: yTop - 24, size: 14, font: fonts.bold, color: MUTED });
    page.drawText(r.answer, { x: x + 10, y: yTop - 58, size: 30, font: fonts.bold, color: INK });
    const textX = x + 52, textW = cardW - 52 - (r.code ? qr + 16 : 10);
    if (r.outcome) {
      page.drawText(normalizePrintText(r.outcome.code), { x: textX, y: yTop - 20, size: 8.5, font: fonts.bold, color: MUTED, maxWidth: textW });
      wrapText(fonts.regular, normalizePrintText(r.outcome.title), 8.5, textW).slice(0, 4).forEach((line, k) => page.drawText(line, { x: textX, y: yTop - 33 - k * 11, size: 8.5, font: fonts.regular, color: INK }));
    }
    if (r.code) {
      drawQr(page, `${base}/${r.code}`, x + cardW - qr - 8, yTop - qr - 6, qr);
      page.drawText(`${host}/${r.code}`, { x: textX, y: yTop - cardH + 9, size: 7.5, font: fonts.regular, color: MUTED, maxWidth: textW });
    } else page.drawText('Bu sorunun videosu henüz yok.', { x: textX, y: yTop - cardH + 9, size: 7.5, font: fonts.regular, color: MUTED, maxWidth: textW });
    if (col === cols - 1 || i === rows.length - 1) y -= cardH + gap;
  });
  const total = pdf.getPageCount();
  pdf.getPages().forEach((p, i) => { const l = `ANUNEX · Kodlar kalıcıdır: video güncellense de QR aynı sayfayı açar · ${i + 1}/${total}`; p.drawText(l, { x: PAGE_W / 2 - fonts.regular.widthOfTextAtSize(l, 7) / 2, y: MARGIN - 6, size: 7, font: fonts.regular, color: MUTED }); });
  const bytes = await pdf.save();
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

export type DejavuSection = { heading: string; note: string | null; items: Array<{ questionId: string; solutionUrl: string | null }> };
export type DejavuPrint = { title: string; studentName: string; classLine: string; institutionName: string | null; dateLabel: string; bookUrl: string | null; sections: DejavuSection[]; answerKey: 'APPEND' | 'NONE' };

/**
 * Dejavu (owner, 10 Nov 2026): the student's personal book. A cover with the student and the outcomes it works on,
 * each outcome's questions in two columns with a QR code under every question that opens its solution page in the
 * app, and the answer key on its own last page (or left out, for a teacher printing it separately).
 */
export async function renderDejavuBookPdf(env: Env, input: DejavuPrint): Promise<{ bytes: ArrayBuffer; questionCount: number; pageCount: number }> {
  const ordered = input.sections.flatMap((sec) => sec.items.map((i) => i.questionId));
  if (!ordered.length) throw new StudioPrintError('BOOKLET_EMPTY', 'Kitapta soru yok.');
  const found = await all<Row>(env.DB.prepare(`SELECT q.id,q.stem_text,q.options_json,q.correct_answer,q.content_mode,q.origin_kind,0 question_no FROM question_bank q WHERE q.id IN (${ordered.map(() => '?').join(',')})`).bind(...ordered));
  const rows = ordered.map((id) => found.find((r) => r.id === id)).filter(Boolean) as Row[];
  if (rows.length !== ordered.length) throw new StudioPrintError('PRINT_QUESTION_MISSING', 'Kitaptaki bir soru artık havuzda yok; kitabı yeniden oluşturun.');
  const items = await printablesFromRows(env, rows);
  const pdf = await PDFDocument.create();
  pdf.setTitle(input.title); pdf.setCreator('ANUNEX'); pdf.setProducer('ANUNEX');
  const fonts = await loadFonts(pdf);
  const clean = (v: string, where: string) => { const t = normalizePrintText(v); assertPrintable(fonts, t, where); return t; };
  const title = clean(input.title, 'Kitap başlığı');
  const anunex = await pdf.embedPng(b64(ANUNEX_MARK_PNG_BASE64));
  const marksCtx: Ctx['marks'] = { anunex };
  if (items.some((q) => q.ai)) marksCtx.nibiru = await pdf.embedPng(b64(NIBIRU_MARK_PNG_BASE64));
  const ctx: Ctx = { pdf, fonts, images: new Map(), title, booklet: '', pages: [], branding: DEFAULT_BRANDING, marks: marksCtx, L: DEFAULT_MODEL };
  await prepareImages(ctx, items);

  // cover
  const cover = pdf.addPage([PAGE_W, PAGE_H]); ctx.pages.push(cover);
  cover.drawRectangle({ x: 0, y: PAGE_H - 250, width: PAGE_W, height: 250, color: rgb(0.06, 0.13, 0.32) });
  cover.drawImage(anunex, { x: MARGIN, y: PAGE_H - 80, width: 30, height: 30 });
  cover.drawText('ANUNEX', { x: MARGIN + 38, y: PAGE_H - 70, size: 12, font: fonts.bold, color: rgb(1, 1, 1) });
  if (input.institutionName) cover.drawText(clean(input.institutionName, 'Kurum adı'), { x: MARGIN, y: PAGE_H - 108, size: 10, font: fonts.regular, color: rgb(0.78, 0.84, 0.95), maxWidth: PAGE_W - 2 * MARGIN });
  cover.drawText('DEJAVU', { x: MARGIN, y: PAGE_H - 150, size: 34, font: fonts.bold, color: rgb(1, 1, 1) });
  cover.drawText('Kişiye özel çalışma kitabı', { x: MARGIN, y: PAGE_H - 176, size: 14, font: fonts.regular, color: rgb(0.86, 0.9, 1) });
  cover.drawText(clean(input.studentName, 'Öğrenci adı'), { x: MARGIN, y: PAGE_H - 214, size: 16, font: fonts.bold, color: rgb(1, 1, 1), maxWidth: PAGE_W - 2 * MARGIN - 90 });
  cover.drawText(clean(`${input.classLine} · ${input.dateLabel}`, 'Sınıf'), { x: MARGIN, y: PAGE_H - 232, size: 10, font: fonts.regular, color: rgb(0.78, 0.84, 0.95) });
  if (input.bookUrl) { cover.drawRectangle({ x: PAGE_W - MARGIN - 78, y: PAGE_H - 238, width: 78, height: 78, color: rgb(1, 1, 1) }); drawQr(cover, input.bookUrl, PAGE_W - MARGIN - 74, PAGE_H - 234, 70); }
  let y = PAGE_H - 290;
  cover.drawText('Bu kitapta çalışacağın kazanımlar', { x: MARGIN, y, size: 13, font: fonts.bold, color: INK }); y -= 22;
  for (const sec of input.sections) {
    const head = wrapText(fonts.bold, clean(sec.heading, 'Bölüm başlığı'), 10, PAGE_W - 2 * MARGIN - 70);
    if (y - head.length * 13 - 16 < 150) break;
    cover.drawText(`${sec.items.length} soru`, { x: PAGE_W - MARGIN - 50, y: y - 10, size: 9, font: fonts.regular, color: MUTED });
    for (const line of head) { cover.drawText(line, { x: MARGIN + 12, y: y - 10, size: 10, font: fonts.bold, color: INK }); y -= 13; }
    cover.drawCircle({ x: MARGIN + 3, y: y + 9, size: 2.4, color: BAR });
    if (sec.note) { const n = clean(sec.note, 'Bölüm notu'); cover.drawText(n, { x: MARGIN + 12, y: y - 8, size: 8.5, font: fonts.regular, color: MUTED, maxWidth: PAGE_W - 2 * MARGIN - 70 }); y -= 12; }
    y -= 10;
  }
  const steps = ['1. Soruları sırayla çöz; işaretlerini kitabın üzerine yap.', '2. Takıldığın sorunun altındaki QR kodu okut: çözümü uygulamada açılır.', '3. Bitirince cevaplarını uygulamada "Benim Kitaplarım" bölümüne gir; sonuçların karnene işlenir.', input.answerKey === 'APPEND' ? '4. Cevap anahtarı son sayfadadır; cevaplarını girdikten sonra kontrol et.' : '4. Cevap anahtarı öğretmenindedir.'];
  let sy = 128;
  cover.drawText('Nasıl çalışırım?', { x: MARGIN, y: sy, size: 11, font: fonts.bold, color: INK }); sy -= 16;
  for (const st of steps) { cover.drawText(clean(st, 'Yönerge'), { x: MARGIN, y: sy, size: 9, font: fonts.regular, color: INK, maxWidth: PAGE_W - 2 * MARGIN }); sy -= 13; }

  // questions: each outcome starts with a titled band; a QR under every question opens its solution
  const QR = 34;
  let cur = newPage(ctx, false), k = 0;
  for (const sec of input.sections) {
    const headLines = wrapText(fonts.bold, clean(sec.heading, 'Bölüm başlığı'), 10.5, COL_W - 8);
    for (let j = 0; j < sec.items.length; j++, k++) {
      const ops = questionOps(ctx, items[k]);
      const url = sec.items[j].solutionUrl;
      if (url) {
        ops.splice(ops.length - 1, 0, { h: QR + 4, draw: (page, x, yy) => {
          drawQr(page, url, x + COL_W - QR, yy - QR - 2, QR);
          page.drawText('Çözüm için okut', { x: x + COL_W - QR - 6 - fonts.regular.widthOfTextAtSize('Çözüm için okut', 7), y: yy - QR / 2 - 4, size: 7, font: fonts.regular, color: MUTED });
        } });
      }
      const head = j === 0 ? headLines.length * 14 + 12 : 0;
      const height = head + ops.reduce((t, o) => t + o.h, 0);
      if (height > TOP - 20 - BOTTOM) throw new StudioPrintError('PRINT_QUESTION_TOO_LONG', `Soru ${items[k].no}: tek sütuna sığmayacak kadar uzun. İçerik eksiltilerek PDF üretilmez.`);
      if (cur.y - height < BOTTOM) { cur = cur.col === 0 ? { ...cur, col: 1, y: cur.top } : newPage(ctx, false); if (cur.y - height < BOTTOM) cur = newPage(ctx, false); }
      let yy = cur.y;
      if (head) {
        cur.page.drawRectangle({ x: colX(ctx, cur) - 4, y: yy - headLines.length * 14 - 6, width: COL_W + 8, height: headLines.length * 14 + 8, color: FILL });
        cur.page.drawRectangle({ x: colX(ctx, cur) - 4, y: yy - headLines.length * 14 - 6, width: 3, height: headLines.length * 14 + 8, color: BAR });
        for (const line of headLines) { cur.page.drawText(line, { x: colX(ctx, cur) + 4, y: yy - 11, size: 10.5, font: fonts.bold, color: INK }); yy -= 14; }
        yy -= 12;
      }
      for (const op of ops) { op.draw(cur.page, colX(ctx, cur), yy); yy -= op.h; }
      cur.y = yy;
    }
  }
  footer(ctx);
  if (input.answerKey === 'APPEND') drawAnswerKeyPage(pdf, fonts, items.map((q) => q.correct), title);
  const bytes = await pdf.save();
  return { bytes: bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer, questionCount: items.length, pageCount: pdf.getPageCount() };
}

function drawAnswerKeyPage(pdf: PDFDocument, fonts: Fonts, answers: Array<string | null | undefined>, title: string) {
  const page = pdf.addPage([PAGE_W, PAGE_H]);
  page.drawText('Cevap Anahtarı', { x: MARGIN, y: TOP - 14, size: 14, font: fonts.bold, color: INK });
  page.drawText(title, { x: MARGIN, y: TOP - 32, size: 9, font: fonts.regular, color: MUTED, maxWidth: PAGE_W - 2 * MARGIN });
  const perRow = 10, cellW = (PAGE_W - 2 * MARGIN) / perRow, cellH = 26, top = TOP - 50;
  answers.forEach((a, i) => {
    const answer = String(a || '').trim().toUpperCase();
    if (!LABELS.includes(answer)) throw new StudioPrintError('PRINT_ANSWER_KEY_INVALID', `Soru ${i + 1}: cevap anahtarı geçersiz.`);
    const r = Math.floor(i / perRow), c = i % perRow, x = MARGIN + c * cellW, cy = top - r * cellH;
    if (cy - cellH < BOTTOM) throw new StudioPrintError('PRINT_ANSWER_KEY_TOO_LONG', 'Cevap anahtarı tek sayfaya sığmıyor.');
    page.drawRectangle({ x, y: cy - cellH, width: cellW, height: cellH, borderColor: RULE, borderWidth: 0.6 });
    page.drawText(`${i + 1}`, { x: x + 4, y: cy - 10, size: 7, font: fonts.regular, color: MUTED });
    page.drawText(answer, { x: x + cellW / 2 - 4, y: cy - 21, size: 12, font: fonts.bold, color: INK });
  });
}

/** The answer key alone, for a teacher who prints the books without it. */
export async function renderDejavuAnswerKeyPdf(env: Env, title: string, questionIds: string[]): Promise<ArrayBuffer> {
  if (!questionIds.length) throw new StudioPrintError('BOOKLET_EMPTY', 'Kitapta soru yok.');
  const found = await all<any>(env.DB.prepare(`SELECT id,correct_answer FROM question_bank WHERE id IN (${questionIds.map(() => '?').join(',')})`).bind(...questionIds));
  const pdf = await PDFDocument.create(); pdf.setTitle(`${title} · Cevap Anahtarı`); pdf.setCreator('ANUNEX');
  const fonts = await loadFonts(pdf);
  const t = normalizePrintText(title); assertPrintable(fonts, t, 'Kitap başlığı');
  drawAnswerKeyPage(pdf, fonts, questionIds.map((id) => found.find((r) => r.id === id)?.correct_answer), t);
  const bytes = await pdf.save();
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

/** P02 check: whether one question can be printed at all, as a named reason (never thrown). */
export async function printableIssue(env: Env, row: { id: string; stem_text: string; options_json: string | null; correct_answer: string | null; content_mode: string | null; origin_kind: string | null }, no: number): Promise<{ code: string; message: string } | null> {
  try { await printablesFromRows(env, [{ ...row, question_no: no } as any]); return null; }
  catch (error) {
    if (error instanceof StudioPrintError) return { code: error.code, message: error.message.replace(/^Soru 1:/, `Soru ${no}:`) };
    throw error;
  }
}
