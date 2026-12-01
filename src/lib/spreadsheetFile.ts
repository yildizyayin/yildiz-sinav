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
