import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {expect,it,vi} from 'vitest';
const auth=vi.hoisted(()=>({user:{id:'admin',role:'SUPER_ADMIN'} as any}));
vi.mock('../worker/lib/auth',()=>({getAuthUser:vi.fn(async()=>auth.user)}));
vi.mock('../worker/student-books-entry',()=>({default:{fetch:async()=>new Response('missing',{status:404})}}));
vi.mock('../worker/lib/question-content',()=>({hydrateQuestionMedia:async(_env:any,rows:any[])=>rows}));
vi.mock('../worker/lib/db',async()=>({...await vi.importActual<any>('../worker/lib/db'),audit:async()=>{}}));
import standard from '../worker/question-bank-standard-entry';

/**
 * Toplu onay (owner, 7 Dec 2026): the review queue grouped by learning outcome, and the approval
 * the bulk page sends (owner attestation once for the page) still goes through every single-question
 * gate: RESTRICTED, stale or invalid questions never pass, and each approval is recorded as a batch.
 */
function setup(){
 const db=new DatabaseSync(':memory:');
 db.exec(`CREATE TABLE question_bank(id TEXT PRIMARY KEY,owner_type TEXT DEFAULT 'PLATFORM',owner_id TEXT,academic_year TEXT,grade_level INTEGER,subject_id TEXT,topic TEXT,subtopic TEXT,question_type TEXT,difficulty INTEGER DEFAULT 3,difficulty_level INTEGER DEFAULT 3,content_mode TEXT,option_count INTEGER,prior_grade_refs_json TEXT,lgs_probability REAL,yks_probability REAL,exam_5y_count INTEGER,stem_text TEXT,options_json TEXT,correct_answer TEXT,solution_text TEXT,source_label TEXT,copyright_status TEXT,review_status TEXT,created_by TEXT,created_at TEXT DEFAULT CURRENT_TIMESTAMP,updated_at TEXT DEFAULT CURRENT_TIMESTAMP,origin_kind TEXT DEFAULT 'MANUAL',reviewed_by TEXT,reviewed_at TEXT,rejection_note TEXT);
 CREATE TABLE question_learning_links(question_id TEXT,node_id TEXT,PRIMARY KEY(question_id,node_id));
 CREATE TABLE question_assets(id TEXT PRIMARY KEY,question_id TEXT,external_url TEXT);
 CREATE TABLE question_content_blocks(id TEXT PRIMARY KEY,question_id TEXT,text_content TEXT);
 CREATE TABLE curriculum_versions(id TEXT,academic_year TEXT,grade_level INTEGER,verified INTEGER,program_version TEXT);
 CREATE TABLE outcomes(id TEXT,code TEXT,title TEXT,curriculum_version_id TEXT,grade_level INTEGER,subject_id TEXT,active INTEGER);
 CREATE TABLE learning_nodes(id TEXT,active INTEGER);
 INSERT INTO curriculum_versions VALUES('cv','2026-2027',7,1,'synthetic-reviewed');
 INSERT INTO outcomes VALUES('o','O.1','Synthetic outcome','cv',7,'math',1);
 INSERT INTO learning_nodes VALUES('ln_o',1);`);
 db.exec(readFileSync(new URL('../migrations/0071_question_review_revision.sql',import.meta.url),'utf8'));
 db.prepare(`INSERT INTO question_bank(id,academic_year,grade_level,subject_id,question_type,option_count,stem_text,options_json,correct_answer,solution_text,source_label,copyright_status,review_status,origin_kind) VALUES('q','2026-2027',7,'math','MULTIPLE_CHOICE',4,'Synthetic question','["one","two","three","four"]','A','Synthetic solution','Synthetic provenance','OWNED','REVIEW','AI_GENERATED')`).run();
 db.exec(`INSERT INTO question_learning_links VALUES('q','ln_o')`);
 let beforeWrite:(()=>void)|undefined;
 const prepare=(sql:string,args:any[]=[]):any=>({bind:(...a:any[])=>{if(a.length>100)throw new Error('D1 maximum bound parameter count exceeded');return prepare(sql,a);},first:async()=>db.prepare(sql).get(...args),all:async()=>({results:db.prepare(sql).all(...args)}),run:async()=>{if(sql.startsWith('UPDATE question_bank SET review_status=')&&beforeWrite){const f=beforeWrite;beforeWrite=undefined;f();}const r=db.prepare(sql).run(...args);return {success:true,meta:{changes:Number(r.changes)}};},sql,args});
 const env={DB:{prepare,batch:async(stmts:any[])=>{db.exec('BEGIN');try{const rs=stmts.map(s=>db.prepare(s.sql).run(...s.args));db.exec('COMMIT');return rs;}catch(e){db.exec('ROLLBACK');throw e;}}}} as any;
 const request=(body:any,path='/api/question-bank-standard/q/review',method='PATCH')=>new Request(`https://test${path}`,{method,headers:{'content-type':'application/json'},body:JSON.stringify(body)});
 const revision=()=>Number(db.prepare(`SELECT review_revision FROM question_bank WHERE id='q'`).get()?.review_revision);
 const context=()=>db.prepare(`SELECT o.id,cv.id curriculumVersionId,o.subject_id,o.grade_level,cv.academic_year academicYear,cv.program_version programVersion,cv.verified FROM question_learning_links l JOIN outcomes o ON l.node_id='ln_'||o.id JOIN curriculum_versions cv ON cv.id=o.curriculum_version_id WHERE l.question_id='q' ORDER BY o.id`).all();
 return {db,env,request,revision,context,race:(f:()=>void)=>{beforeWrite=f;}};
}
const clone=(db:any,id:string,patch:string='')=>{db.exec(`INSERT INTO question_bank(id,academic_year,grade_level,subject_id,question_type,option_count,stem_text,options_json,correct_answer,solution_text,source_label,copyright_status,review_status,origin_kind) SELECT '${id}',academic_year,grade_level,subject_id,question_type,option_count,stem_text||' ${id}',options_json,correct_answer,solution_text,source_label,copyright_status,review_status,origin_kind FROM question_bank WHERE id='q';INSERT INTO question_learning_links VALUES('${id}','ln_o');${patch}`);};

// The payload QuestionBulkApproval sends after the owner ticks the attestation.
const pageChecks={answerAndSolution:true,curriculum:true,ageAppropriate:true,originalityAndRights:true,rubric:true,bulkAttestation:true};
const pageReasons={outcomeAlignment:'Seçilen soruların her biri bağlı olduğu 2027–2028 öğrenme çıktısını doğrudan ölçüyor; kazanım ve sınıf düzeyi toplu onay sayfasında gözden geçirildi.',languageAndDistractors:'Soru dili sınıf düzeyine uygun; çeldiriciler makul, birbirinden ayrışıyor ve tek doğru cevap var (toplu onay sayfasında gözden geçirildi).',duplicateRationale:'Aynı kazanımın soruları tek sayfada birlikte görüldü; aynı kökü veya aynı çözümü tekrar eden soru seçilmedi.',duplicateDisposition:'NO_REPETITION_FOUND'};
const item=(f:any,id:string)=>({id,expectedRevision:Number(f.db.prepare('SELECT review_revision FROM question_bank WHERE id=?').get(id)?.review_revision),expectedContext:f.context()});
const call=(f:any,path:string,method='GET',body?:any)=>standard.fetch(new Request(`https://test${path}`,{method,headers:{'content-type':'application/json'},body:body?JSON.stringify(body):undefined}),f.env,{} as any);
const withSubjects=(f:any)=>{try{f.db.exec(`CREATE TABLE subjects(id TEXT PRIMARY KEY,name TEXT); INSERT INTO subjects VALUES('math','Matematik');`);}catch{}};

it('lists waiting questions grouped by learning outcome, with unlinked ones counted apart',async()=>{
 const f=setup();try{
  withSubjects(f);
  f.db.exec(`INSERT INTO outcomes VALUES('o2','O.2','Second synthetic outcome','cv',7,'math',1); INSERT INTO learning_nodes VALUES('ln_o2',1);`);
  clone(f.db,'q2');clone(f.db,'q3');clone(f.db,'done',`UPDATE question_bank SET review_status='APPROVED' WHERE id='done';`);clone(f.db,'lone');
  f.db.exec(`DELETE FROM question_learning_links WHERE question_id='q3'; INSERT INTO question_learning_links VALUES('q3','ln_o2'); DELETE FROM question_learning_links WHERE question_id='lone';`);
  const r:any=await (await call(f,'/api/question-bank-standard/review-queue')).json();
  expect(r.ok).toBe(true);
  expect(r.outcomes.map((o:any)=>[o.code,o.waiting,o.subjectName])).toEqual([['O.1',2,'Matematik'],['O.2',1,'Matematik']]);
  expect(r.unlinkedWaiting).toBe(1);
 }finally{f.db.close();}
});

it('shows the queue only to the Super Admin',async()=>{
 const f=setup();try{
  withSubjects(f);auth.user={id:'t',role:'TEACHER'};
  expect((await call(f,'/api/question-bank-standard/review-queue')).status).toBe(403);
 }finally{auth.user={id:'admin',role:'SUPER_ADMIN'};f.db.close();}
});

it('approves the questions the owner kept on the page in one action, each through its own gate, recorded as a batch',async()=>{
 const f=setup();try{
  clone(f.db,'q2');clone(f.db,'restricted',`UPDATE question_bank SET copyright_status='RESTRICTED' WHERE id='restricted';`);
  const r:any=await (await call(f,'/api/question-bank-standard/review-batch','POST',{status:'APPROVED',checks:pageChecks,qualityReview:pageReasons,items:['q','q2','restricted'].map(id=>item(f,id))})).json();
  expect(r).toMatchObject({requested:3,succeeded:2,failed:1});
  const status=(id:string)=>f.db.prepare('SELECT review_status,review_checks_json FROM question_bank WHERE id=?').get(id) as any;
  expect(status('q').review_status).toBe('APPROVED');expect(status('q2').review_status).toBe('APPROVED');
  expect(status('restricted').review_status).toBe('REVIEW');
  expect(JSON.parse(status('q').review_checks_json).review).toEqual({mode:'BATCH',batchId:r.batchId});
 }finally{f.db.close();}
});

it('still refuses an approval without the owner attestation',async()=>{
 const f=setup();try{
  const r:any=await (await call(f,'/api/question-bank-standard/review-batch','POST',{status:'APPROVED',qualityReview:pageReasons,items:[item(f,'q')]})).json();
  expect(r.results[0]).toMatchObject({ok:false,code:'HUMAN_REVIEW_REQUIRED'});
 }finally{f.db.close();}
});
