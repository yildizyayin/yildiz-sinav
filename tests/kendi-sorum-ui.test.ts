// @vitest-environment happy-dom
import {act,createElement} from 'react';
import {createRoot} from 'react-dom/client';
import {expect,it,vi} from 'vitest';
const mocks=vi.hoisted(()=>({api:vi.fn()}));
vi.mock('../src/api',async()=>{const real=await vi.importActual<any>('../src/api');return {...real,api:mocks.api};});
import {OwnQuestionForm} from '../src/components/OwnQuestionForm';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT=true;

/** Kendim yazayım (owner, 1 Dec 2026): a true/false question in three taps. Synthetic. */
it('writes a true/false question only after the right to use it is declared',async()=>{
 mocks.api.mockImplementation(async(u:string,o?:any)=>o?.method==='POST'?{questionId:'q1'}:{subjects:[{id:'sub_fen',name:'Fen Bilimleri'}]});
 const done=vi.fn();
 const node=document.createElement('div'),root=createRoot(node);document.body.append(node);
 const btn=(t:string)=>[...node.querySelectorAll('button')].find(b=>b.textContent?.trim()===t||b.textContent?.includes(t)) as HTMLButtonElement;
 const type=async(el:HTMLTextAreaElement|HTMLInputElement,v:string)=>act(async()=>{const proto=el instanceof HTMLTextAreaElement?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,'value')!.set!.call(el,v);el.dispatchEvent(new Event('input',{bubbles:true}));});
 try{
  await act(async()=>root.render(createElement(OwnQuestionForm,{testId:'t1',optionCount:4,onAdded:done})));
  await act(async()=>btn('Kendim yazayım').click());await act(async()=>{await new Promise(r=>setTimeout(r,0))});
  await act(async()=>btn('Doğru / Yanlış').click());
  await type(node.querySelector('textarea')!,'Su 100 derecede kaynar.');
  await act(async()=>([...node.querySelectorAll('.own-opts button')][0] as HTMLElement).click());
  expect(btn('Teste ekle').disabled).toBe(true);
  await act(async()=>(node.querySelector('.own-rights input') as HTMLElement).click());
  expect(node.textContent).toContain('Doğru cevap: Doğru');
  await act(async()=>btn('Teste ekle').click());await act(async()=>{await new Promise(r=>setTimeout(r,0))});
  const post=mocks.api.mock.calls.find(c=>c[1]?.method==='POST')!;
  expect(post[0]).toBe('/api/quick-tests/t1/own-questions');
  expect(JSON.parse(post[1].body)).toEqual({type:'TRUE_FALSE',stem:'Su 100 derecede kaynar.',correctAnswer:'A',subjectId:'sub_fen',rightsDeclared:true});
  expect(done).toHaveBeenCalled();
 }finally{root.unmount();node.remove();}
});
