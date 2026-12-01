// @vitest-environment happy-dom
import {act,createElement} from 'react';
import {createRoot} from 'react-dom/client';
import {expect,it,vi} from 'vitest';
const mocks=vi.hoisted(()=>({api:vi.fn()}));
vi.mock('../src/api',async()=>{const real=await vi.importActual<any>('../src/api');return {...real,api:mocks.api};});
import {PoolPicker} from '../src/components/PoolPicker';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT=true;

/** Havuzdan soru ekle (owner, 1 Dec 2026). Synthetic questions. */
it('opens, lists the pool questions of an outcome, and adds the ticked ones to the test',async()=>{
 mocks.api.mockImplementation(async(u:string,o?:any)=>{
  if(o?.method==='POST')return {added:1,skipped:0};
  if(u.includes('pool-subjects'))return {subjects:[{id:'sub_mat',name:'Matematik',count:12}]};
  if(u.includes('pool-outcomes'))return {outcomes:[{id:'o1',code:'M.8.1.1',title:'Üslü ifadeler',count:12}]};
  return {more:false,questions:[{id:'pq1',stem:'2 üssü 3 kaçtır?',options:['6','8','9','12'],correctAnswer:'B',difficulty:2,codes:'M.8.1.1'}]};});
 const done=vi.fn();
 const node=document.createElement('div'),root=createRoot(node);document.body.append(node);
 const flush=()=>act(async()=>{await new Promise(r=>setTimeout(r,0))});
 try{
  await act(async()=>root.render(createElement(PoolPicker,{testId:'t1',gradeLevel:8,onAdded:done})));
  await act(async()=>(node.querySelector('.pp-open') as HTMLElement).click());await flush();await flush();await flush();
  expect(node.textContent).toContain('2 üssü 3 kaçtır?');
  expect(node.querySelector('.pp-list ol li.ok')!.textContent).toBe('8');
  const add=[...node.querySelectorAll('button')].find(b=>b.textContent?.includes('Teste ekle')) as HTMLButtonElement;
  expect(add.disabled).toBe(true);
  await act(async()=>(node.querySelector('.pp-list input[type=checkbox]') as HTMLElement).click());
  await act(async()=>add.click());await flush();
  expect(mocks.api).toHaveBeenCalledWith('/api/quick-tests/t1/bank-questions',{method:'POST',body:JSON.stringify({questionIds:['pq1']})});
  expect(done).toHaveBeenCalledWith('1 havuz sorusu testin sonuna eklendi.');
 }finally{root.unmount();node.remove();}
});
