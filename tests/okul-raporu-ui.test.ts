// @vitest-environment happy-dom
import {act,createElement} from 'react';
import {createRoot} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';
import {beforeEach,expect,it,vi} from 'vitest';
const mocks=vi.hoisted(()=>({api:vi.fn()}));
vi.mock('../src/api',async()=>{const real=await vi.importActual<any>('../src/api');return {...real,api:mocks.api};});
import {SchoolReport,band,barHeight} from '../src/components/SchoolReport';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT=true;

/** Okulun geneli (owner, 30 Nov 2026: "rapor ekranı kötü … anlayacağımız şekilde hazırla"). Synthetic names. */
const report={ok:true,scope:'last',filters:{classes:[{id:'c1',name:'8/A',gradeLevel:8},{id:'c2',name:'8/B',gradeLevel:8}]},
 exams:[{id:'e1',title:'LGS Deneme 4',date:'2026-11-26',gradeLevel:8}],
 summary:{students:50,expected:50,participants:47,success:61.4,previousSuccess:58.2,strongest:{name:'Türkçe',success:71.2},weakest:{name:'Matematik',success:46.8}},
 subjectNames:['Matematik','Türkçe'],classes:[{id:'c1',name:'8/A',gradeLevel:8,participants:24,success:68,change:5.1,subjects:{Matematik:60,Türkçe:82}},{id:'c2',name:'8/B',gradeLevel:8,participants:23,success:48,change:-11.4,subjects:{Matematik:38,Türkçe:66}}],
 outcomes:[{id:'o1',code:'M.8.1.2',title:'Üslü ifadeler',subject:'Matematik',success:31.5,students:47,needing:30}],
 trend:[{gradeLevel:8,points:[{examId:'a',title:'LGS 3',date:'2026-11-12',success:58},{examId:'e1',title:'LGS 4',date:'2026-11-26',success:61}]}],
 attention:{absent:{count:3,students:[{id:'s1',name:'Elif Arslan',className:'8/B'}]},dropped:[{id:'c2',name:'8/B',change:-11.4}]}};
beforeEach(()=>{mocks.api.mockReset();try{sessionStorage.clear()}catch{/* */}});

async function render(){const node=document.createElement('div'),root=createRoot(node);document.body.append(node);
 await act(async()=>root.render(createElement(MemoryRouter,null,createElement(SchoolReport))));await act(async()=>{await new Promise(r=>setTimeout(r,0))});return {node,root};}

it('opens ready with the last exam: cards, classes side by side, outcomes with an etüt link and what needs attention',async()=>{
 mocks.api.mockResolvedValue(report);
 const {node,root}=await render();
 try{
  expect(mocks.api.mock.calls[0][0]).toBe('/api/v2/reports/school?scope=last');
  expect(node.textContent).not.toContain('Yükle');
  expect(node.textContent).toContain('%94');
  expect(node.textContent).toContain('öncekine göre +3,2 puan');
  expect(node.querySelector('caption')!.textContent).toBe('8. sınıflar');
  expect([...node.querySelectorAll('tbody th')].map(x=>x.textContent)).toEqual(['8/A','8/B']);
  expect(node.querySelector('td.cell.low')!.getAttribute('title')).toBe('Destek');
  expect(node.querySelector('a[href="/kazanim-destek"]')!.textContent).toBe('Destek grubu aç');
  expect(node.textContent).toContain('8/B öncekine göre -11,4 puan düştü');
  expect(node.textContent).toContain('3 öğrenci son sınava girmedi');
  // another scope asks again
  await act(async()=>{(([...node.querySelectorAll('[role=radio]')] as HTMLElement[]).find(b=>b.textContent==='Son 3 sınav'))!.click();await new Promise(r=>setTimeout(r,0))});
  expect(mocks.api.mock.calls.at(-1)![0]).toBe('/api/v2/reports/school?scope=last3');
 }finally{root.unmount();node.remove();}
});

it('says plainly when nothing is published yet, and colours always come with a word',async()=>{
 mocks.api.mockResolvedValue({...report,exams:[],classes:[],outcomes:[],trend:[]});
 const {node,root}=await render();
 try{expect(node.textContent).toContain('Bu seçimde henüz sonucu açıklanmış sınav yok.');}finally{root.unmount();node.remove();}
 expect([band(75).word,band(55).word,band(30).word,band(null).word]).toEqual(['İyi','Orta','Destek','—']);
 expect(barHeight(30)).toBe(6);expect(barHeight(100)).toBe(100);
});
