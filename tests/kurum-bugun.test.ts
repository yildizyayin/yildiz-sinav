// @vitest-environment happy-dom
import {readFileSync} from 'node:fs';
import {expect,it} from 'vitest';
import {todayTasks} from '../src/pages/InstitutionPanelV2';
import {initials} from '../src/components/InstitutionSidebarBrand';

/** Kurum paneli "Bugün" (owner, 30 Nov 2026): today's work with one button each; eight menu headings; the school's logo. */
it('turns the dashboard numbers into tasks, most urgent first, each with where to go',()=>{
 const tasks=todayTasks({attendanceMissing:[{id:'a',name:'6/B'},{id:'b',name:'7/C'}],classesWithoutTeacher:[{id:'c',name:'5/C'}],studentsWithoutAccount:12,studentsWithoutNumber:0},[{label:'Bekleyen Optik',value:3}]);
 expect(tasks.map(t=>[t.tone,t.title,t.to])).toEqual([
  ['bad','2 şubenin bugünkü yoklaması alınmadı','/attendance'],
  ['warn','1 şubeye öğretmen atanmadı','/teacher-assignments'],
  ['warn','12 öğrencinin giriş hesabı yok','/access-accounts'],
  ['ok','3 optik okuma değerlendirme bekliyor','/exam-center'],
 ]);
 expect(todayTasks({attendanceMissing:[],classesWithoutTeacher:[],studentsWithoutAccount:0,studentsWithoutNumber:0},[])).toEqual([]);
});

it('shows the institution’s initials when no logo is uploaded',()=>{
 expect(initials('Örnek Ortaokulu')).toBe('ÖO');
 expect(initials('İnci Koleji')).toBe('İK');
 expect(initials('')).toBe('K');
});

it('the manager menu has eight headings and the class map data comes from the dashboard',()=>{
 const layout=readFileSync('src/components/Layout.tsx','utf8');
 const block=layout.slice(layout.indexOf("  INSTITUTION_MANAGER: [\n    { label:'GENEL'"),layout.indexOf('const nav:'));
 const general=block.slice(0,block.indexOf("{ label:'HESAP'"));
 const top=[...general.matchAll(/^      \{to:'[^']+',label:'([^']+)'/gm)].map(m=>m[1]);
 expect(top).toEqual(['Bugün','Sınıflar ve Öğrenciler','Kadro','Sınavlar','Raporlar','Destek','İçerik','İletişim']);
 expect(readFileSync('worker/v2-entry.ts','utf8')).toContain('classMap');
});
