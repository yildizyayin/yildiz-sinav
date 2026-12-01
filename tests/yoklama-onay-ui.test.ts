// @vitest-environment happy-dom
import {act,createElement} from 'react';
import {createRoot} from 'react-dom/client';
import {expect,it,vi} from 'vitest';
const mocks=vi.hoisted(()=>({api:vi.fn()}));
vi.mock('../src/api',async()=>{const real=await vi.importActual<any>('../src/api');return {...real,api:mocks.api};});
import {AttendanceApprovals} from '../src/components/AttendanceApprovals';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT=true;

/** Onay bekleyen yoklamalar (owner, 1 Dec 2026): one tap approves all; a note sends one back. Synthetic names. */
const pending=[{sessionId:'a1',date:'2026-12-01',type:'PERIOD',periodNo:3,className:'7/B',subject:'Matematik',teacher:'Ayşe Demir',absent:2,late:1,total:26},{sessionId:'a2',date:'2026-12-01',type:'DAILY',periodNo:0,className:'5/A',subject:null,teacher:'Can Er',absent:0,late:0,total:24}];
it('approves everything with one tap, and sends one back only with a note',async()=>{
 let left=[...pending];
 mocks.api.mockImplementation(async(u:string,o?:any)=>{if(o?.method==='POST'){const b=JSON.parse(o.body);left=left.filter(p=>!b.sessionIds.includes(p.sessionId));return {decided:b.sessionIds.length,notified:b.action==='APPROVE'?3:0};}return {pending:left};});
 const node=document.createElement('div'),root=createRoot(node);document.body.append(node);
 const flush=()=>act(async()=>{await new Promise(r=>setTimeout(r,0))});
 try{
  await act(async()=>root.render(createElement(AttendanceApprovals)));await flush();
  expect(node.textContent).toContain('Onay bekleyen yoklamalar (2)');
  expect(node.textContent).toContain('2 gelmedi · 1 geç');
  expect(node.textContent).toContain('Herkes geldi');
  const btn=(t:string)=>[...node.querySelectorAll('button')].find(b=>b.textContent?.includes(t)) as HTMLButtonElement;
  await act(async()=>btn('Geri gönder').click());
  expect(btn('Gönder').disabled).toBe(true);
  const input=node.querySelector('.att-back input') as HTMLInputElement;
  await act(async()=>{const set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')!.set!;set.call(input,'Ali raporlu');input.dispatchEvent(new Event('input',{bubbles:true}));});
  await act(async()=>btn('Gönder').click());await flush();
  expect(JSON.parse(mocks.api.mock.calls.find(c=>c[1]?.method==='POST')![1].body)).toEqual({sessionIds:['a1'],action:'REJECT',note:'Ali raporlu'});
  expect(node.textContent).toContain('Yoklama öğretmene geri gönderildi.');
  await act(async()=>btn('Hepsini onayla').click());await flush();
  expect(node.textContent).toContain('1 yoklama onaylandı, 3 veliye bildirim gitti.');
 }finally{root.unmount();node.remove();}
});
