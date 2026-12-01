// @vitest-environment happy-dom
import {readFileSync} from 'node:fs';
import {act,createElement} from 'react';
import {createRoot} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';
import {beforeEach,expect,it,vi} from 'vitest';
const mocks=vi.hoisted(()=>({api:vi.fn()}));
vi.mock('../src/api',async()=>{const real=await vi.importActual<any>('../src/api');return {...real,api:mocks.api};});
vi.mock('../src/auth',()=>({useAuth:()=>({user:{id:'m',role:'INSTITUTION_MANAGER',institution_id:'school'}})}));
vi.mock('../src/pages/Reports',()=>({Reports:({studentOnly}:any)=>createElement('div',{id:'student-reports'},studentOnly?'öğrenci karnesi':'tam rapor')}));
vi.mock('../src/components/InstitutionFrozenReport',()=>({InstitutionFrozenReport:()=>createElement('div',{id:'inst-report'},'kurum raporu')}));
vi.mock('../src/components/RubricArchiveDirectory',()=>({RubricArchiveDirectory:()=>null}));
import {ReportsHub,teacherRows} from '../src/pages/ReportsHub';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT=true;

/** Raporlar üçe bölünür (owner, 30 Nov 2026): Kurum / Öğretmen / Öğrenci for the institution manager. Synthetic names. */
beforeEach(()=>{mocks.api.mockResolvedValue({tests:[{kind:'HOMEWORK',teacher:{id:'t1',name:'Ayşe Yılmaz'},homework:{total:20,done:15}},{kind:'PRINTED',teacher:{id:'t2',name:'Mehmet Demir'}}],quickTests:[]});});

it('counts what each teacher gave students',()=>{
 expect(teacherRows([{kind:'HOMEWORK',teacher:{id:'a',name:'A'},homework:{total:10,done:4}},{kind:'DRAFT',teacher:{id:'b',name:'B'}}],[{teacher:{id:'a',name:'A'}}]))
  .toEqual([{id:'a',name:'A',homework:1,done:4,total:10,online:0,printed:0,quick:1}]);
 expect(readFileSync('src/App.tsx','utf8')).toContain("import('./pages/ReportsHub').then(module=>({default:module.ReportsHub}))");
});

it('opens on Kurum and moves between the three report kinds',async()=>{
 const node=document.createElement('div'),root=createRoot(node);document.body.append(node);
 try{
  await act(async()=>root.render(createElement(MemoryRouter,{initialEntries:['/reports']},createElement(ReportsHub))));
  expect([...node.querySelectorAll('[role=tab] strong')].map(s=>s.textContent)).toEqual(['Kurum','Öğretmen','Öğrenci']);
  expect(node.querySelector('#inst-report')).toBeTruthy();
  await act(async()=>{([...node.querySelectorAll('[role=tab]')][1] as HTMLButtonElement).click();});
  await act(async()=>{await new Promise(r=>setTimeout(r,0));});
  expect([...node.querySelectorAll('tbody tr')].map(r=>r.querySelector('td')!.textContent)).toEqual(['Ayşe Yılmaz','Mehmet Demir']);
  expect(node.textContent).toContain('15 / 20 (%75)');
  await act(async()=>{([...node.querySelectorAll('[role=tab]')][2] as HTMLButtonElement).click();});
  expect(node.querySelector('#student-reports')!.textContent).toBe('öğrenci karnesi');
 }finally{await act(async()=>root.unmount());node.remove();}
});
