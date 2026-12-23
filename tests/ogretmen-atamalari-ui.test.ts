// @vitest-environment happy-dom
import {act,createElement} from 'react';
import {createRoot} from 'react-dom/client';
import {expect,it,vi} from 'vitest';
import {TeacherWork} from '../src/pages/TestLibrary';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT=true;

/** Öğretmenlerin atadıkları (owner, 30 Nov 2026): what each teacher gave students; a row opens their tests. Synthetic names. */
it('counts homework with completion, online, printed and quick tests per teacher',async()=>{
 const A={id:'t1',name:'Ayşe Yılmaz'},M={id:'t2',name:'Mehmet Demir'},Z={id:'t3',name:'Zeynep Kaya'};
 const t=(kind:string,teacher:any,homework:any=null)=>({id:Math.random().toString(),kind,teacher,homework} as any);
 const tests=[t('HOMEWORK',A,{total:28,done:20}),t('HOMEWORK',A,{total:28,done:28}),t('ONLINE',A),t('PRINTED',M),t('DRAFT',Z)];
 const pick=vi.fn();
 const node=document.createElement('div'),root=createRoot(node);document.body.append(node);
 try{
  await act(async()=>root.render(createElement(TeacherWork,{tests,quick:[{teacher:M}],onPick:pick})));
  const rows=[...node.querySelectorAll('tbody tr')].map(r=>[...r.querySelectorAll('td')].map(c=>c.textContent));
  expect(rows).toEqual([['Ayşe Yılmaz','2','48 / 56','1','0','0'],['Mehmet Demir','0','—','0','1','1']]);
  await act(async()=>{(node.querySelector('.mt-teacher-link') as HTMLButtonElement).click();});
  expect(pick).toHaveBeenCalledWith('t1');
 }finally{await act(async()=>root.unmount());node.remove();}
});
