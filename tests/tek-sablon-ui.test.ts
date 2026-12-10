// @vitest-environment happy-dom
import {act,createElement} from 'react';
import {createRoot} from 'react-dom/client';
import {beforeEach,expect,it,vi} from 'vitest';
const mocks=vi.hoisted(()=>({api:vi.fn(),done:vi.fn(),print:vi.fn()}));
vi.mock('../src/api',async()=>{const real=await vi.importActual<any>('../src/api');return {...real,api:mocks.api};});
vi.mock('../src/lib/printAccessCard',async()=>{const real=await vi.importActual<any>('../src/lib/printAccessCard');return {...real,printAccessCards:mocks.print};});
import {StudentBulkImport} from '../src/components/StudentBulkImport';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT=true;

/** Owner, 10 Dec 2026: after saving the one list, one press opens the students' and parents' accounts and prints one set of cards. Synthetic names. */
beforeEach(()=>{vi.clearAllMocks();(window as any).confirm=()=>true;mocks.api.mockImplementation(async(url:string,o?:any)=>{
 if(url==='/api/imports/preview')return {ok:true,importJobId:'imp1',summary:{total:2,matched:0,new:2,review:0}};
 if(url==='/api/imports/imp1')return {ok:true,rows:[]};
 if(url==='/api/imports/imp1/commit')return {ok:true,created:2,reused:0,skipped:0};
 if(url==='/api/access-accounts')return {ok:true,students:[{id:'s1',student_user_id:null},{id:'s2',student_user_id:'u9'}]};
 if(url==='/api/students/access-accounts/auto'){expect(JSON.parse(o.body).studentIds).toEqual(['s1']);return {ok:true,institution:{name:'Okul'},created:[{name:'A B',username:'ozkan-101',password:'P1',gradeLevel:5,section:'A',studentNumber:'101'}],skipped:[]};}
 if(url==='/api/parent-access/auto'){const b=JSON.parse(o.body);expect(b.rows).toEqual([{studentNumber:'101',parentName:'VELİ B',phone:'0532 000 00 01',relationship:'Anne'}]);expect(b.preview).toBe(false);return {ok:true,institution:{name:'Okul'},created:[{name:'VELİ B',username:'ozkan-v101',password:'P2',relationship:'Anne',phone:'05320000001',students:['A B']}],problems:[]};}
 throw new Error('unexpected '+url);});});

it('saves the list, then opens student and parent accounts and prints them together',async()=>{
 const node=document.createElement('div'),root=createRoot(node);document.body.append(node);
 try{
  await act(async()=>root.render(createElement(StudentBulkImport,{onDone:mocks.done})));
  const input=node.querySelector('input[type=file]') as HTMLInputElement;
  Object.defineProperty(input,'files',{value:[new File(['numara;ad_soyad;sınıf;veli_ad_soyad;veli_telefonu;yakınlık\n101;A B;5/A;VELİ B;0532 000 00 01;Anne\n102;C D;5/B;;;'],'liste.csv',{type:'text/csv'})]});
  await act(async()=>{input.dispatchEvent(new Event('change',{bubbles:true}));});
  await act(async()=>{await new Promise(r=>setTimeout(r,20));});
  const save=[...node.querySelectorAll('button')].find(b=>b.textContent!.includes('2 satırı kaydet'))!;
  await act(async()=>{save.click();});
  expect(mocks.done).toHaveBeenCalledWith('2 öğrenci eklendi.');
  const open=[...node.querySelectorAll('button')].find(b=>b.textContent!.includes('Hesapları aç'))!;
  await act(async()=>{open.click();await new Promise(r=>setTimeout(r,20));});
  expect(node.textContent).toContain('1 öğrenci ve 1 veli hesabı açıldı');
  const print=[...node.querySelectorAll('button')].find(b=>b.textContent!.includes('Kartları yazdır'))!;
  await act(async()=>{print.click();});
  const cards=mocks.print.mock.calls[0][0];
  expect(cards.map((c:any)=>[c.role,c.username])).toEqual([['STUDENT','ozkan-101'],['PARENT','0532 000 00 01']]);
 }finally{await act(async()=>root.unmount());node.remove();}
});
