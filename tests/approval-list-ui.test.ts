// @vitest-environment happy-dom
import {act,createElement} from 'react';
import {createRoot} from 'react-dom/client';
import {beforeEach,expect,it,vi} from 'vitest';
const mocks=vi.hoisted(()=>({api:vi.fn(),group:vi.fn(),clear:vi.fn()}));
vi.mock('../src/api',async()=>{const real=await vi.importActual<any>('../src/api');return {...real,api:mocks.api};});
import {ApprovalListLoader,APPROVAL_GROUP} from '../src/components/ApprovalListLoader';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT=true;

const ids=Array.from({length:120},(_,i)=>`q${i}`);
beforeEach(()=>{vi.clearAllMocks();mocks.api.mockResolvedValue({ok:true,requested:125,questionIds:ids,approved:3,missingCount:2,notInReviewCount:3});});

it('opens the recommended list 50 at a time and never approves anything itself',async()=>{
 const node=document.createElement('div'),root=createRoot(node);document.body.append(node);
 try{
  await act(async()=>root.render(createElement(ApprovalListLoader,{onGroup:mocks.group,onClear:mocks.clear})));
  const input=node.querySelector('input[type=file]') as HTMLInputElement;
  const file=new File([JSON.stringify({name:'Onay önerisi 1',externalIds:['A-1','A-2']})],'liste.json',{type:'application/json'});
  Object.defineProperty(input,'files',{value:[file]});
  await act(async()=>{input.dispatchEvent(new Event('change',{bubbles:true}));});
  await act(async()=>{await new Promise(r=>setTimeout(r,0));});
  expect(mocks.api).toHaveBeenCalledTimes(1);
  expect(mocks.api.mock.calls[0][0]).toBe('/api/question-bank-standard/approval-list');
  expect(JSON.parse(mocks.api.mock.calls[0][1].body)).toEqual({externalIds:['A-1','A-2']});
  expect(mocks.group).toHaveBeenLastCalledWith(ids.slice(0,APPROVAL_GROUP));
  expect(node.textContent).toContain('120 soru onay bekliyor · 3 zaten onaylı · 2 kod bulunamadı');
  expect(node.textContent).toContain('Grup 1 / 3');
  const next=[...node.querySelectorAll('button')].find(b=>b.textContent==='Sonraki grup')!;
  await act(async()=>{next.click();});
  await act(async()=>{next.click();});
  expect(mocks.group).toHaveBeenLastCalledWith(ids.slice(100,120));
  expect(node.textContent).toContain('Grup 3 / 3');
  await act(async()=>{[...node.querySelectorAll('button')].find(b=>b.textContent==='Listeden çık')!.click();});
  expect(mocks.clear).toHaveBeenCalledTimes(1);
  expect(mocks.api).toHaveBeenCalledTimes(1);
 }finally{await act(async()=>root.unmount());node.remove();}
});
