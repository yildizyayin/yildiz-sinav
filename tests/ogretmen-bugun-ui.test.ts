// @vitest-environment happy-dom
import {act,createElement} from 'react';
import {createRoot} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';
import {expect,it,vi} from 'vitest';
const mocks=vi.hoisted(()=>({api:vi.fn()}));
vi.mock('../src/api',async()=>{const real=await vi.importActual<any>('../src/api');return {...real,api:mocks.api};});
vi.mock('../src/auth',()=>({useAuth:()=>({user:{id:'t1',role:'TEACHER',display_name:'Ayşe Demir'}})}));
import {TeacherToday,attendanceLink} from '../src/pages/TeacherToday';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT=true;

/** Öğretmenin Bugün ekranı (owner, 1 Dec 2026). Synthetic names. */
const day={ok:true,date:'2026-12-01',lessons:[{periodNo:3,classId:'c5c',className:'5/C',gradeLevel:5,subjectId:'sub_mat',subject:'Matematik',seenWeeks:4,taken:false}],classes:[{classId:'c5c',className:'5/C',gradeLevel:5,subjectId:'sub_mat',subject:'Matematik'}]};
const ctx={ok:true,subjects:[],subjectId:'sub_mat',candidates:[],selected:[],last:{date:'2026-11-28',periodNo:3,outcomes:[{id:'o1',code:'M.5.1.2',title:'Doğal sayıları okur ve yazar.'}],absent:[{id:'s1',name:'Elif'}],success:null},suggestion:{continue:['o1'],next:{id:'o2',code:'M.5.1.3'}},coverage:{taught:1,total:20}};
const card={ok:true,kind:'teacher',lessons:[{classId:'c5c',className:'5/C',subject:'Matematik',points:[{success:48},{success:55}],trend:'up'}],suggestions:[{text:'5/C Matematik başarısı yükseldi; emeğiniz görünüyor.',tone:'good'}]};
it('shows today’s lesson with what was taught last time, and opens the lesson attendance in one tap',async()=>{
 mocks.api.mockImplementation(async(u:string)=>u.includes('my-day')?day:u.includes('/lesson/context')?ctx:card);
 const node=document.createElement('div'),root=createRoot(node);document.body.append(node);
 try{
  await act(async()=>root.render(createElement(MemoryRouter,null,createElement(TeacherToday))));
  await act(async()=>{await new Promise(r=>setTimeout(r,0))});await act(async()=>{await new Promise(r=>setTimeout(r,0))});
  expect(node.textContent).toContain('Ayşe');
  expect(node.textContent).toContain('Bugün 1 dersiniz görünüyor, 1 dersin yoklaması bekliyor.');
  expect(node.textContent).toContain('M.5.1.2 “Doğal sayıları okur ve yazar.” kazanımını işlediniz.');
  expect(node.textContent).toContain('Sıradaki kazanım: M.5.1.3.');
  expect(node.querySelector('a.tt-go')!.getAttribute('href')).toBe(attendanceLink({classId:'c5c',periodNo:3,subjectId:'sub_mat'},day.date).replace(day.date,(node.querySelector('a.tt-go')!.getAttribute('href')!.match(/date=([\d-]+)/)||[])[1]));
  expect(node.querySelector('a.tt-go')!.getAttribute('href')).toContain('sessionType=PERIOD&periodNo=3&subjectId=sub_mat');
  expect(node.textContent).toContain('Yükseliyor');
  expect(node.textContent).toContain('emeğiniz görünüyor');
  expect(node.querySelector('a[href="/soru-havuzu/hazirla"]')).not.toBeNull();
 }finally{root.unmount();node.remove();}
});
it('explains how it learns the timetable when there is none yet',async()=>{
 mocks.api.mockImplementation(async(u:string)=>u.includes('my-day')?{...day,lessons:[]}:card);
 const node=document.createElement('div'),root=createRoot(node);document.body.append(node);
 try{
  await act(async()=>root.render(createElement(MemoryRouter,null,createElement(TeacherToday))));await act(async()=>{await new Promise(r=>setTimeout(r,0))});
  expect(node.textContent).toContain('Ders programınızı henüz tanımıyorum.');
  expect(node.querySelector('.tt-start a')!.getAttribute('href')).toContain('classId=c5c');
 }finally{root.unmount();node.remove();}
});
