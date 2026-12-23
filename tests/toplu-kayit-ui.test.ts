// @vitest-environment happy-dom
import {act,createElement} from 'react';
import {createRoot} from 'react-dom/client';
import {beforeEach,expect,it,vi} from 'vitest';
import * as XLSX from 'xlsx';
const mocks=vi.hoisted(()=>({api:vi.fn(),done:vi.fn()}));
vi.mock('../src/api',async()=>{const real=await vi.importActual<any>('../src/api');return {...real,api:mocks.api};});
import {StudentBulkImport,STUDENT_TEMPLATE} from '../src/components/StudentBulkImport';
import {spreadsheetText} from '../src/lib/spreadsheetFile';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT=true;

/** Toplu kayıt (owner, 30 Nov 2026): an Excel list becomes the CSV the A045 import reads; nothing is saved before the preview. Synthetic names only. */
beforeEach(()=>{vi.clearAllMocks();mocks.api.mockImplementation(async(url:string)=>{
 if(url==='/api/imports/preview')return {ok:true,importJobId:'imp1',summary:{total:2,matched:0,new:2,review:0}};
 if(url==='/api/imports/imp1')return {ok:true,rows:[]};
 if(url==='/api/imports/imp1/commit')return {ok:true,created:2,reused:0,skipped:0};
 throw new Error('unexpected '+url);});});

function xlsxFile(rows:string[][]){const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(rows),'Liste');const buf=XLSX.write(wb,{type:'array',bookType:'xlsx'});return new File([buf],'liste.xlsx',{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});}

it('reads the first sheet of an Excel file as a semicolon CSV with Turkish letters intact',async()=>{
 const text=await spreadsheetText(xlsxFile([['numara','ad_soyad','sınıf'],['101','ÖRNEK ÇİĞDEM','5/A']]));
 expect(text.split('\n')).toEqual(['numara;ad_soyad;sınıf','101;ÖRNEK ÇİĞDEM;5/A']);
 expect(STUDENT_TEMPLATE[0]).toBe('numara;ad_soyad;sınıf');
});

it('previews the chosen file first and saves only on the second press',async()=>{
 const node=document.createElement('div'),root=createRoot(node);document.body.append(node);
 try{
  await act(async()=>root.render(createElement(StudentBulkImport,{onDone:mocks.done})));
  const input=node.querySelector('input[type=file]') as HTMLInputElement;
  Object.defineProperty(input,'files',{value:[xlsxFile([['numara','ad_soyad','sınıf'],['101','A B','5/A'],['102','C D','5/B']])]});
  await act(async()=>{input.dispatchEvent(new Event('change',{bubbles:true}));});
  await act(async()=>{await new Promise(r=>setTimeout(r,20));});
  expect(mocks.api.mock.calls[0][0]).toBe('/api/imports/preview');
  const sent=mocks.api.mock.calls[0][1].body as FormData;
  expect(sent.get('sourceSystem')).toBe('EXCEL_CSV');
  expect(await (sent.get('file') as File).text()).toContain('101;A B;5/A');
  expect(mocks.api.mock.calls.some((c:any[])=>String(c[0]).endsWith('/commit'))).toBe(false);
  const save=[...node.querySelectorAll('button')].find(b=>b.textContent!.includes('2 satırı kaydet'))!;
  await act(async()=>{save.click();});
  expect(mocks.api.mock.calls.some((c:any[])=>c[0]==='/api/imports/imp1/commit')).toBe(true);
  expect(mocks.done).toHaveBeenCalledWith('2 öğrenci eklendi.');
 }finally{await act(async()=>root.unmount());node.remove();}
});
