// @vitest-environment happy-dom
import {act,createElement,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {expect,it,vi} from 'vitest';
const mocks=vi.hoisted(()=>({api:vi.fn()}));
vi.mock('../src/api',async()=>{const real=await vi.importActual<any>('../src/api');return {...real,api:mocks.api};});
import {LessonFlow,lessonSentence,type LessonPick} from '../src/components/LessonFlow';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT=true;

/** Ders akışı (owner, 1 Dec 2026): the previous lesson is recalled and continuing or moving on is one tap. Synthetic. */
const ctx={ok:true,class:{id:'c5c',name:'5/C',gradeLevel:5},subjects:[{id:'sub_mat',name:'Matematik'}],subjectId:'sub_mat',
 candidates:[{id:'o1',code:'M.5.1.2',title:'Doğal sayıları okur ve yazar.'},{id:'o2',code:'M.5.1.3',title:'Doğal sayıları sıralar.'}],selected:[],
 last:{date:'2026-11-28',periodNo:3,outcomes:[{id:'o1',code:'M.5.1.2',title:'Doğal sayıları okur ve yazar.'}],absent:[{id:'s1',name:'Elif Arslan'}],success:45},
 suggestion:{continue:['o1'],next:{id:'o2',code:'M.5.1.3',title:'Doğal sayıları sıralar.'}},coverage:{taught:1,total:2}};
it('recalls the previous lesson and sets "devam" or "sıradaki" with one tap',async()=>{
 mocks.api.mockResolvedValue(ctx);
 let seen:LessonPick={subjectId:null,outcomeIds:[]};
 function Host(){const[v,setV]=useState<LessonPick>({subjectId:null,outcomeIds:[]});seen=v;return createElement(LessonFlow,{classId:'c5c',date:'2026-12-01',periodNo:3,value:v,onChange:setV});}
 const node=document.createElement('div'),root=createRoot(node);document.body.append(node);
 try{
  await act(async()=>root.render(createElement(Host)));await act(async()=>{await new Promise(r=>setTimeout(r,0))});
  expect(mocks.api).toHaveBeenCalledWith('/api/school/lesson/context?classId=c5c&date=2026-12-01&periodNo=3');
  expect(node.textContent).toContain('M.5.1.2 “Doğal sayıları okur ve yazar.” kazanımını işlediniz.');
  expect(node.textContent).toContain('O derste 1 öğrenci yoktu: Elif Arslan.');
  expect(node.textContent).toContain('%45');
  const btn=(t:string)=>[...node.querySelectorAll('button')].find(b=>b.textContent?.includes(t)) as HTMLElement;
  await act(async()=>btn('Sıradakine geç').click());
  expect(seen).toEqual({subjectId:'sub_mat',outcomeIds:['o2']});
  await act(async()=>btn('Aynı kazanıma devam').click());
  expect(seen.outcomeIds).toEqual(['o1']);
  expect(node.textContent).toContain('1 / 2');
 }finally{root.unmount();node.remove();}
 expect(lessonSentence(null)).toBeNull();
});
