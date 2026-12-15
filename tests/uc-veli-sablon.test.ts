import { expect, it } from 'vitest';
import * as XLSX from 'xlsx';
import { evaluatedExam } from './helpers/exam-flow';
import { buildXlsxTemplate } from '../src/lib/spreadsheetFile';
import { STUDENT_PARENTS3_TEMPLATE } from '../src/components/StudentBulkImport';
import { parseParentRows } from '../src/components/ParentBulkAccounts';

/**
 * Öğrenci kayıt şablonu (owner, 15 Dec 2026): "veli kaydı tek gibi duruyor 3 tane yan yana veli seçeneği olsun anne,
 * baba, abla, abi gibi … orada seçenekler olsun, yakınlık derecesi dendiğinde anne baba ya da diğeri tıkladığında manuel
 * eklensin". Synthetic data only.
 */
it('the template has three parents side by side and a drop-down (Anne, Baba, Diğer) that still allows typing', async () => {
  const bytes = await buildXlsxTemplate(STUDENT_PARENTS3_TEMPLATE, [5, 8, 11], ['Anne', 'Baba', 'Diğer']);
  const wb = XLSX.read(bytes, { type: 'array' });
  const csv = XLSX.utils.sheet_to_csv(wb.Sheets[wb.SheetNames[0]], { FS: ';', blankrows: false });
  expect(csv.split('\n')[0]).toBe(STUDENT_PARENTS3_TEMPLATE[0]);
  const zip = XLSX.CFB.read(bytes, { type: 'array' });
  const xml = new TextDecoder().decode(XLSX.CFB.find(zip, '/xl/worksheets/sheet1.xml')!.content as Uint8Array);
  for (const col of ['F', 'I', 'L']) expect(xml).toContain(`sqref="${col}2:${col}2000"`);
  expect(xml).toContain('<formula1>"Anne,Baba,Diğer"</formula1>');
  expect(xml).toContain('showErrorMessage="0"');
  expect(xml.indexOf('<dataValidations')).toBeGreaterThan(xml.indexOf('</sheetData>'));
});

it('each filled parent slot becomes its own parent row; the old one-parent list still reads the same', () => {
  const rows = parseParentRows(STUDENT_PARENTS3_TEMPLATE.join('\n'));
  expect(rows).toEqual([
    { studentNumber: '101', parentName: 'ÖRNEK ANNE', phone: '05320000001', relationship: 'Anne' },
    { studentNumber: '101', parentName: 'ÖRNEK BABA', phone: '05320000002', relationship: 'Baba' },
    { studentNumber: '101', parentName: 'ÖRNEK ABLA', phone: '05320000003', relationship: 'Abla' },
    { studentNumber: '102', parentName: 'DENEME VELİ', phone: '05320000004', relationship: 'Baba' },
  ]);
  expect(parseParentRows('numara;ad_soyad;sınıf;veli_ad_soyad;veli_telefonu;yakınlık\n7;A B;5/A;C D;0532;Anne')).toEqual([{ studentNumber: '7', parentName: 'C D', phone: '0532', relationship: 'Anne' }]);
});

it('the student import reads the new list: student columns only, parent columns ignored', async () => {
  const t = await evaluatedExam('direct');
  Object.assign(t.env, { FILES: { put: async () => undefined, get: async () => null, delete: async () => undefined } });
  try {
    const fd = new FormData(); fd.append('file', new File([STUDENT_PARENTS3_TEMPLATE.join('\n')], 'liste.csv', { type: 'text/csv' })); fd.append('sourceSystem', 'EXCEL_CSV'); fd.append('institutionId', 'school');
    const r = await t.request('/api/imports/preview', 'POST', fd as any, 'admin');
    expect(r.response.status, r.text).toBeLessThan(300);
    expect(r.data.summary.total).toBe(2);
    const staged = t.db.prepare('SELECT source_json FROM import_staging_rows WHERE import_job_id=? ORDER BY row_no').all(r.data.importJobId).map((x: any) => JSON.parse(x.source_json).name);
    expect(staged).toEqual(['ÖRNEK ÖĞRENCİ', 'DENEME ÖĞRENCİ']);
  } finally { t.db.close(); }
}, 60000);
