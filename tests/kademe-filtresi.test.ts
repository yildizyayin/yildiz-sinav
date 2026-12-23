// @vitest-environment happy-dom
import {act,createElement,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {expect,it} from 'vitest';
import {LevelFilter,levelOfGrade,matchesLevel,ALL_LEVELS,type LevelChoice} from '../src/components/LevelFilter';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT=true;

/** Kademe filtresi (owner, 30 Nov 2026): kademe → sınıf düzeyi, kept between pages, levels the school lacks hidden. */
it('maps grades to levels and filters rows',()=>{
 expect([1,4,5,8,9,12,0,13].map(levelOfGrade)).toEqual(['ILKOKUL','ILKOKUL','ORTAOKUL','ORTAOKUL','LISE','LISE',null,null]);
 const rows=[{g:3},{g:5},{g:8},{g:10},{g:null}];
 const pick=(c:LevelChoice)=>rows.filter(r=>matchesLevel(r.g,c)).map(r=>r.g);
 expect(pick(ALL_LEVELS)).toEqual([3,5,8,10,null]);
 expect(pick({level:'ORTAOKUL',grade:null})).toEqual([5,8]);
 expect(pick({level:'ORTAOKUL',grade:8})).toEqual([8]);
});

it('offers only the levels the school has, then that level’s grades, and remembers the choice',async()=>{
 sessionStorage.clear();
 const node=document.createElement('div'),root=createRoot(node);document.body.append(node);
 function Host(){const [v,setV]=useState<LevelChoice>(ALL_LEVELS);return createElement(LevelFilter,{value:v,onChange:(c:LevelChoice)=>{sessionStorage.setItem('anunex.levelFilter',JSON.stringify(c));setV(c);},grades:[5,6,8]});}
 try{
  await act(async()=>root.render(createElement(Host)));
  const labels=()=>[...node.querySelectorAll('button')].map(b=>b.textContent);
  expect(labels()).toEqual(['Tümü','Ortaokul']);
  await act(async()=>{[...node.querySelectorAll('button')].find(b=>b.textContent==='Ortaokul')!.click();});
  expect(labels()).toEqual(['Tümü','Ortaokul','Hepsi','5. sınıf','6. sınıf','8. sınıf']);
  await act(async()=>{[...node.querySelectorAll('button')].find(b=>b.textContent==='8. sınıf')!.click();});
  expect(JSON.parse(sessionStorage.getItem('anunex.levelFilter')!)).toEqual({level:'ORTAOKUL',grade:8});
 }finally{await act(async()=>root.unmount());node.remove();}
});
