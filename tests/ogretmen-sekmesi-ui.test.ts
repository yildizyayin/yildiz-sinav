// @vitest-environment happy-dom
import {act,createElement} from 'react';
import {createRoot} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';
import {expect,it,vi} from 'vitest';
const mocks=vi.hoisted(()=>({api:vi.fn()}));
vi.mock('../src/api',async()=>{const real=await vi.importActual<any>('../src/api');return {...real,api:mocks.api};});
import {TeacherReport,mergeTeachers} from '../src/pages/ReportsHub';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT=true;

/** Öğretmen sekmesi (owner, 30 Nov 2026: "Bu özellik kurumunuz için henüz etkin değil yazıyor"). Synthetic names. */
it('lists every teacher with the summary link even when the test studio is off, instead of an error',async()=>{
 mocks.api.mockImplementation(async(u:string)=>{if(u==='/api/teacher-tests'){const e:any=new Error('Bu özellik kurumunuz için henüz etkin değil.');e.code='FEATURE_DISABLED';throw e;}
  return {users:[{id:'t2',display_name:'Zeynep Kaya',role:'TEACHER',active:1},{id:'t1',display_name:'Ali Demir',role:'GUIDANCE_TEACHER',active:1},{id:'m',display_name:'Müdür',role:'INSTITUTION_MANAGER',active:1}]};});
 const node=document.createElement('div'),root=createRoot(node);document.body.append(node);
 try{
  await act(async()=>root.render(createElement(MemoryRouter,null,createElement(TeacherReport))));await act(async()=>{await new Promise(r=>setTimeout(r,0))});
  expect(node.querySelector('[role=alert]')).toBeNull();
  expect(node.textContent).toContain('Test Stüdyosu açılınca');
  expect([...node.querySelectorAll('tbody .peek-link')].map(b=>b.textContent)).toEqual(['Ali Demir','Zeynep Kaya']);
 }finally{root.unmount();node.remove();}
 expect(mergeTeachers([{id:'t2',name:'Zeynep Kaya',homework:1}],[{id:'t2',display_name:'Zeynep Kaya'},{id:'t1',display_name:'Ali Demir'}]).map(r=>r.id)).toEqual(['t2','t1']);
});
