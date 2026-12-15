/**
 * Toplu kayıt (owner, 30 Nov 2026): schools keep their lists in Excel. A chosen .xlsx/.xls file is turned into a
 * semicolon CSV in the browser (first sheet, header row kept), so the existing CSV importers read it unchanged.
 * A .csv/.txt file passes through as text.
 */
export const SPREADSHEET_ACCEPT = '.csv,.txt,.xlsx,.xls,text/csv,text/plain,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel';

export function isExcelFile(file: File) { return /\.(xlsx|xls)$/i.test(file.name); }

export async function spreadsheetText(file: File): Promise<string> {
  if (!isExcelFile(file)) return (await file.text()).replace(/^﻿/, '');
  const XLSX = await import('xlsx');
  const book = XLSX.read(await file.arrayBuffer(), { type: 'array' });
  const sheet = book.Sheets[book.SheetNames[0]];
  if (!sheet) return '';
  return XLSX.utils.sheet_to_csv(sheet, { FS: ';', blankrows: false }).trim();
}

/** The same content as a CSV file, for endpoints that take a file upload. */
export async function spreadsheetAsCsvFile(file: File): Promise<File> {
  if (!isExcelFile(file)) return file;
  const text = await spreadsheetText(file);
  return new File([text], file.name.replace(/\.(xlsx|xls)$/i, '.csv'), { type: 'text/csv' });
}

/** A template the school fills in Excel: UTF-8 with BOM so Turkish letters open correctly, semicolons for Turkish Excel. */
export function downloadTemplate(fileName: string, lines: string[]) {
  const blob = new Blob(['﻿' + lines.join('\r\n') + '\r\n'], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = fileName; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const colName = (i: number) => { let s = ''; for (let n = i + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s; return s; };

/**
 * An .xlsx template whose chosen columns offer a drop-down (owner, 15 Dec 2026: "yakınlık derecesi dendiğinde anne baba
 * ya da diğeri"). The list only suggests: another word (Abla, Abi, Dede…) can still be typed in the cell.
 */
export async function buildXlsxTemplate(lines: string[], listCols: number[], options: string[]): Promise<Uint8Array> {
  const XLSX = await import('xlsx');
  const rows = lines.map((l) => l.split(';'));
  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = rows[0].map((h) => ({ wch: Math.max(12, h.length + 2) }));
  const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Liste');
  const out = XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;
  const zip = XLSX.CFB.read(new Uint8Array(out), { type: 'array' });
  const entry = XLSX.CFB.find(zip, '/xl/worksheets/sheet1.xml');
  if (!entry || !listCols.length) return new Uint8Array(out);
  const xml = new TextDecoder().decode(entry.content as Uint8Array);
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const dv = `<dataValidations count="${listCols.length}">${listCols.map((c) => `<dataValidation type="list" allowBlank="1" showErrorMessage="0" showInputMessage="1" promptTitle="Yakınlık" prompt="${esc(`${options.join(', ')} seçin ya da yazın (Abla, Abi…)`)}" sqref="${colName(c)}2:${colName(c)}2000"><formula1>"${esc(options.join(','))}"</formula1></dataValidation>`).join('')}</dataValidations>`;
  // schema order: dataValidations come before hyperlinks … ignoredErrors (Excel refuses the file otherwise; owner 15 Dec 2026)
  const at = ['<hyperlinks', '<printOptions', '<pageMargins', '<pageSetup', '<headerFooter', '<rowBreaks', '<colBreaks', '<customProperties', '<cellWatches', '<ignoredErrors', '<smartTags', '<drawing', '<legacyDrawing', '<tableParts', '<extLst', '</worksheet>'].map((t) => xml.indexOf(t)).filter((i) => i >= 0).sort((a, b) => a - b)[0];
  const next = xml.slice(0, at) + dv + xml.slice(at);
  XLSX.CFB.utils.cfb_add(zip, '/xl/worksheets/sheet1.xml', new TextEncoder().encode(next));
  return new Uint8Array(XLSX.CFB.write(zip, { fileType: 'zip', type: 'array' }) as ArrayBuffer);
}

export async function downloadXlsxTemplate(fileName: string, lines: string[], listCols: number[], options: string[]) {
  const bytes = await buildXlsxTemplate(lines, listCols, options);
  const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  const a = document.createElement('a'); a.href = url; a.download = fileName; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
