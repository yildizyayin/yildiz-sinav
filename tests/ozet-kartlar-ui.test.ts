// @vitest-environment happy-dom
import {act,createElement} from 'react';
import {createRoot} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';
import {beforeEach,expect,it,vi} from 'vitest';
const mocks=vi.hoisted(()=>({api:vi.fn()}));
vi.mock('../src/api',async()=>{const real=await vi.importActual<any>('../src/api');return {...real,api:mocks.api};});
import {PeekHost,PeekLink,closePeek} from '../src/components/PeekCard';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT=true;

/** Özet kartları (owner, 30 Nov 2026): a click opens a short summary with Nibiru's suggestions. Synthetic names. */
const student={ok:true,kind:'student',student:{id:'s1',name:'Elif Arslan',number:'214',className:'7/B',classId:'c7b',gradeLevel:7},view:{restricted:true,guidance:'NONE',subjects:['Matematik']},
 exams:[{id:'a',title:'D1',date:'2026-10-01',success:60,classAvg:55},{id:'b',title:'D2',date:'2026-11-01',success:49,classAvg:55}],trend:'down',
 subjects:[{name:'Matematik',success:31,previous:48,schoolAvg:51}],outcomes:[{id:'o1',code:'M.7.2.1',title:'Cebirsel ifadeler',subject:'Matematik',success:25}],
 attendance:{absent30:4,late30:0},flags:{studentAccount:true,parentAccount:true,supportGroups:[]},guidance:null,
 suggestions:[{text:'Son sınavda 11 puan düştü.',tone:'warn'},{text:'M.7.2.1 kazanımında destek gerekiyor (%25).',tone:'warn',to:'/soru-havuzu/hazirla',label:'Ödev hazırla'}]};
const cls={ok:true,kind:'class',class:{id:'c7b',name:'7/B',gradeLevel:7,studentCount:1,guidanceTeacher:null},view:{restricted:false,guidance:'FLAG',subjects:null},exam:null,success:null,previous:null,gradeAvg:null,subjects:[],outcomes:[],
 students:[{id:'s1',name:'Elif Arslan',success:49,change:-11,absent30:4,tookLast:true}],attention:{dropping:[],missedLast:[],absent:[]},suggestions:[{text:'Şubede öne çıkan bir sorun görünmüyor.',tone:'good'}]};
beforeEach(()=>{mocks.api.mockReset();mocks.api.mockImplementation(async(u:string)=>u.includes('/student/')?student:cls);act(()=>closePeek());});

async function mount(){const node=document.createElement('div'),root=createRoot(node);document.body.append(node);
 await act(async()=>root.render(createElement(MemoryRouter,null,createElement('div',null,createElement(PeekLink,{kind:'class',id:'c7b'},'7/B'),createElement(PeekHost)))));return {node,root};}
const flush=()=>act(async()=>{await new Promise(r=>setTimeout(r,0))});

it('opens a class, then a student inside it, shows a branch teacher only the own subject, and goes back',async()=>{
 const {node,root}=await mount();
 try{
  expect(node.querySelector('[role=dialog]')).toBeNull();
  await act(async()=>(node.querySelector('.peek-link') as HTMLElement).click());await flush();
  expect(mocks.api).toHaveBeenLastCalledWith('/api/v2/cards/class/c7b');
  expect(node.querySelector('[role=dialog]')!.getAttribute('aria-label')).toBe('Şube özeti');
  await act(async()=>(node.querySelector('.pk-people .peek-link') as HTMLElement).click());await flush();
  expect(mocks.api).toHaveBeenLastCalledWith('/api/v2/cards/student/s1');
  const d=node.querySelector('[role=dialog]')!;
  expect(d.getAttribute('aria-label')).toBe('Öğrenci özeti');
  expect(d.textContent).toContain('Yalnız sizin dersiniz: Matematik');
  expect(d.textContent).toContain('Nibiru’nun önerileri');
  expect(d.querySelector('.pk-nibiru a')!.getAttribute('href')).toBe('/soru-havuzu/hazirla');
  expect(d.textContent).toContain('Şube ortalamasının 6 puan altında');
  expect(d.textContent).toContain('Düşüşte');
  expect(d.textContent).not.toContain('Rehberlik dosyasını aç');
  await act(async()=>(node.querySelector('[aria-label=Geri]') as HTMLElement).click());await flush();
  expect(node.querySelector('[role=dialog]')!.getAttribute('aria-label')).toBe('Şube özeti');
  await act(async()=>(node.querySelector('[aria-label=Kapat]') as HTMLElement).click());
  expect(node.querySelector('[role=dialog]')).toBeNull();
 }finally{root.unmount();node.remove();}
});
