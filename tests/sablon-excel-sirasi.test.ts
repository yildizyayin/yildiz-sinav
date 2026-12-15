import { expect, it } from 'vitest';
import * as XLSX from 'xlsx';
import { buildXlsxTemplate } from '../src/lib/spreadsheetFile';
import { STUDENT_PARENTS3_TEMPLATE } from '../src/components/StudentBulkImport';

/**
 * Owner (15 Dec 2026): "şablonda excel açılmıyor (… /xl/worksheets/sheet1.xml parçası XML hatası içeriyor)". Excel
 * checks the order of the sheet's parts: the drop-down lists must come before ignoredErrors, pageMargins and the rest.
 */
const ORDER = ['sheetData', 'mergeCells', 'conditionalFormatting', 'dataValidations', 'hyperlinks', 'printOptions', 'pageMargins', 'pageSetup', 'headerFooter', 'rowBreaks', 'colBreaks', 'ignoredErrors', 'drawing', 'tableParts', 'extLst'];

it('the sheet parts are in the order Excel requires', async () => {
  const bytes = await buildXlsxTemplate(STUDENT_PARENTS3_TEMPLATE, [5, 8, 11], ['Anne', 'Baba', 'Diğer']);
  const xml = new TextDecoder().decode(XLSX.CFB.find(XLSX.CFB.read(bytes, { type: 'array' }), '/xl/worksheets/sheet1.xml')!.content as Uint8Array);
  const body = xml.slice(xml.indexOf('</sheetData>'));
  const seen = [...body.matchAll(/<([a-zA-Z]+)[\s>/]/g)].map((m) => m[1]).filter((n) => ORDER.includes(n));
  const firsts = seen.filter((n, i) => seen.indexOf(n) === i);
  expect(firsts).toContain('dataValidations');
  expect(firsts.map((n) => ORDER.indexOf(n))).toEqual([...firsts.map((n) => ORDER.indexOf(n))].sort((a, b) => a - b));
});
