// @vitest-environment happy-dom
import {act,createElement} from 'react';
import {createRoot} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';
import {expect,it,vi} from 'vitest';
const mocks=vi.hoisted(()=>({api:vi.fn()}));
vi.mock('../src/api',async()=>{const real=await vi.importActual<any>('../src/api');return {...real,api:mocks.api};});
import {PeekHost,openPeek} from '../src/components/PeekCard';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT=true;

/** Şifreyi sıfırla (owner, 30 Nov 2026): from the student summary; the new temporary password is shown once. Synthetic. */
const card={ok:true,kind:'student',student:{id:'s1',name:'Elif Arslan',number:'214',className:'7/B',classId:'c7b',gradeLevel:7},view:{restricted:false,guidance:'FLAG',subjects:null},
 exams:[],trend:null,subjects:[],outcomes:[],attendance:{absent30:0,late30:0},flags:{studentAccount:false,parentAccount:true,supportGroups:[]},guidance:{following:false},
 access:{student:null,parents:[{userId:'p1',name:'Ayşe Arslan',username:'ayse.arslan',active:true}]},suggestions:[]};
it('opens a missing account and resets a parent password, showing the new password once',async()=>{
 vi.stubGlobal('confirm',()=>true);
 mocks.api.mockImplementation(async(u:string)=>u.includes('/cards/')?card:u.includes('/auto')?{institution:{name:'Örnek'},created:[{name:'Elif Arslan',username:'ornek-214',password:'Gecici-1'}],skipped:[]}:{name:'Ayşe Arslan',username:'ayse.arslan',password:'Yeni-2',institution:'Örnek'});
 const node=document.createElement('div'),root=createRoot(node);document.body.append(node);
 const flush=()=>act(async()=>{await new Promise(r=>setTimeout(r,0))});
 try{
  await act(async()=>root.render(createElement(MemoryRouter,null,createElement(PeekHost))));
  await act(async()=>openPeek({kind:'student',id:'s1'}));await flush();
  const box=()=>node.querySelector('.pk-access')!;
  expect(box().textContent).toContain('Hesap yok');
  await act(async()=>([...box().querySelectorAll('button')].find(b=>b.textContent==='Hesap aç') as HTMLElement).click());await flush();
  expect(mocks.api).toHaveBeenCalledWith('/api/students/access-accounts/auto',expect.objectContaining({method:'POST'}));
  expect(box().querySelector('.pk-newpass')!.textContent).toContain('Gecici-1');
  await act(async()=>([...box().querySelectorAll('button')].find(b=>b.textContent==='Şifreyi sıfırla') as HTMLElement).click());await flush();
  expect(mocks.api).toHaveBeenLastCalledWith('/api/access-users/p1/reset-password',expect.objectContaining({method:'POST'}));
  expect(box().querySelector('.pk-newpass')!.textContent).toContain('Yeni-2');
  expect(box().textContent).toContain('ilk girişte değiştirilecek');
 }finally{root.unmount();node.remove();vi.unstubAllGlobals();}
});
