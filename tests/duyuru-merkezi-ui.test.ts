// @vitest-environment happy-dom
import {act,createElement} from 'react';
import {createRoot} from 'react-dom/client';
import {beforeEach,expect,it,vi} from 'vitest';
const mocks=vi.hoisted(()=>({api:vi.fn(),role:'INSTITUTION_MANAGER'}));
vi.mock('../src/api',async()=>{const real=await vi.importActual<any>('../src/api');return {...real,api:mocks.api};});
vi.mock('../src/auth',()=>({useAuth:()=>({user:{id:'m',role:mocks.role}})}));
import {Announcements,audienceFor} from '../src/pages/Announcements';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT=true;

/** Duyuru merkezi (owner, 30 Nov 2026): choose who, preview, send now (create + send) or keep a draft. Synthetic data. */
beforeEach(()=>{vi.clearAllMocks();mocks.role='INSTITUTION_MANAGER';mocks.api.mockImplementation(async(url:string,init?:any)=>{
 if(url==='/api/announcements'&&!init)return {announcements:[{id:'a0',title:'Eski duyuru',announcement_type:'MEETING',audience_type:'ROLE',audience:{roles:['PARENT']},status:'SENT',sent_count:20,delivery_count:20,created_at:'2026-11-20 10:00:00'}]};
 if(url==='/api/v2/bulk/options'||url==='/api/classes')return {classes:[{id:'c5a',name:'5/A',grade_level:5},{id:'c8b',name:'8/B',grade_level:8}]};
 if(url==='/api/announcements')return {ok:true,id:'a1',status:'DRAFT',recipientCount:31};
 if(url==='/api/announcements/a1/send')return {ok:true,recipients:31};
 throw new Error(url);});});

it('maps each target to the announcement API audience',()=>{
 expect(audienceFor('ALL',[],[])).toEqual({audienceType:'ALL',audience:{}});
 expect(audienceFor('GRADE',[5,8],[])).toEqual({audienceType:'GRADE',audience:{grades:[5,8]}});
 expect(audienceFor('CLASS',[],['c5a'])).toEqual({audienceType:'CLASS',audience:{classIds:['c5a']}});
 expect(audienceFor('TEACHERS',[],[])).toEqual({audienceType:'ROLE',audience:{roles:['TEACHER','GUIDANCE_TEACHER']}});
 expect(audienceFor('PARENTS',[],[]).audience.roles).toEqual(['PARENT']);
});

async function mount(){const node=document.createElement('div'),root=createRoot(node);document.body.append(node);await act(async()=>root.render(createElement(Announcements)));await act(async()=>{await new Promise(r=>setTimeout(r,0));});return {node,close:async()=>{await act(async()=>root.unmount());node.remove();}};}
const type=async(el:Element,value:string)=>act(async()=>{const proto=el instanceof HTMLTextAreaElement?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,'value')!.set!.call(el,value);el.dispatchEvent(new Event('input',{bubbles:true}));});
const button=(n:Element,t:string)=>[...n.querySelectorAll('button')].find(b=>b.textContent!.trim()===t) as HTMLButtonElement;

it('sends to the chosen classes: one create, then one send; the reader preview follows the text',async()=>{
 const f=await mount();try{
  expect(f.node.textContent).toContain('Eski duyuru');expect(f.node.textContent).toContain('Veliler');
  await act(async()=>button(f.node,'Şube').click());
  await act(async()=>button(f.node,'8/B').click());
  await type(f.node.querySelector('input[placeholder="Veli toplantısı"]')!,'Deneme sınavı');
  await type(f.node.querySelector('textarea')!,'Çarşamba 09.00');
  expect(f.node.querySelector('.ann-note')!.textContent).toContain('Deneme sınavı');
  await act(async()=>button(f.node,'Gönder').click());
  const posts=mocks.api.mock.calls.filter((c:any[])=>c[1]?.method==='POST').map((c:any[])=>c[0]);
  expect(posts).toEqual(['/api/announcements','/api/announcements/a1/send']);
  const body=JSON.parse(mocks.api.mock.calls.find((c:any[])=>c[0]==='/api/announcements'&&c[1])![1].body);
  expect(body).toMatchObject({audienceType:'CLASS',audience:{classIds:['c8b']},title:'Deneme sınavı',scheduledAt:null});
  expect(f.node.textContent).toContain('Duyuru gönderildi: 31 kişi.');
 }finally{await f.close();}
});

it('a teacher can only choose classes',async()=>{
 mocks.role='TEACHER';const f=await mount();try{
  expect([...f.node.querySelectorAll('fieldset')[1].querySelectorAll('.ann-chip')].map(b=>b.textContent)).toEqual(['Şube']);
 }finally{await f.close();}
});
