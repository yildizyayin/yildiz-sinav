import app from './question-bank-standard-entry';
import { listOutcomeMiniTests,startOutcomeMiniTest } from './lib/mini-test-catalog';
import type { Env } from './types';
import { getAuthUser } from './lib/auth';
import { all,json,one } from './lib/db';
import { coachPlanSummary,completeCoachItem,createOrReuseDailyCoachPlan,getTodayCoachPlan } from './lib/education-coach';
import { buildStudentTargetAnalysisV2,guidanceSummary } from './lib/target-analysis-v2';
import { routeNibiruSpecialist } from './lib/nibiru-specialists';
import { withNibiruAiRouter } from './lib/nibiru-ai-proxy';
import { nibiruRoutingMatrix } from './lib/nibiru-model-router';
import { evaluateProviderActivation,evaluateStandardReadiness } from './lib/standard-readiness';
import { guidanceAssessmentChatExtension,handleGuidanceAssessmentApi } from './lib/guidance-assessment-controller';
import { completeCoachFollowup,getCoachMiniTest,startCoachMiniTest,submitCoachMiniTest } from './lib/coach-mastery-cycle';
import { finishLoopGame,listOutcomeLoops,nibiruPlan,loopGame,markLoopStory,markLoopVideoWatched,outcomeLoopState,startLoopGame,startLoopMiniTest,startOutcomeLoop,submitLoopGame } from './lib/nibiru-outcome-loop';

function fail(status:number,code:string,message:string){return json({ok:false,error:{code,message}},status)}
type OperationalCheck={key:string;label:string;state:'READY'|'SETUP_REQUIRED';value:number;detail:string;blocking:boolean};
async function count(env:Env,sql:string){const row=await one<{c:number}>(env.DB.prepare(sql));return Number(row?.c||0)}

async function operationalChecks(env:Env):Promise<OperationalCheck[]>{
  const [readyOpticals,verifiedScoring,printableQuestions,measurableOutcomes,publishedWorksheets,officialTargets,activeInstitutions,activeStudents,teacherAssignments]=await Promise.all([
    count(env,`SELECT COUNT(*) c FROM optical_templates t WHERE t.active=1 AND t.status='READY' AND EXISTS(SELECT 1 FROM optical_template_versions v WHERE v.template_id=t.id AND v.active=1)`),
    count(env,`SELECT COUNT(*) c FROM scoring_rule_versions WHERE verified=1`),
    count(env,`SELECT COUNT(*) c FROM question_bank WHERE review_status='APPROVED' AND copyright_status IN ('OWNED','LICENSED','PUBLIC_DOMAIN')`),
    count(env,`SELECT COUNT(*) c FROM (
      SELECT l.node_id
      FROM question_learning_links l
      JOIN question_bank q ON q.id=l.question_id
      WHERE l.node_id LIKE 'ln_%'
        AND q.review_status='APPROVED'
        AND q.copyright_status IN ('OWNED','LICENSED','PUBLIC_DOMAIN')
        AND q.correct_answer IS NOT NULL
        AND q.options_json IS NOT NULL
      GROUP BY l.node_id
      HAVING COUNT(DISTINCT q.id)>=5
    ) measurable_outcomes`),
    count(env,`SELECT COUNT(*) c FROM worksheets WHERE status='PUBLISHED'`),
    count(env,`SELECT (SELECT COUNT(*) FROM secondary_school_targets WHERE active=1)+(SELECT COUNT(*) FROM university_program_targets WHERE active=1) c`),
    count(env,`SELECT COUNT(*) c FROM institutions WHERE status='ACTIVE'`),
    count(env,`SELECT COUNT(*) c FROM student_entities WHERE status='ACTIVE'`),
    count(env,`SELECT COUNT(*) c FROM teacher_assignments WHERE active=1`),
  ]);
  const make=(key:string,label:string,value:number,detailReady:string,detailMissing:string,blocking:boolean):OperationalCheck=>({key,label,value,state:value>0?'READY':'SETUP_REQUIRED',detail:value>0?detailReady:detailMissing,blocking});
  return [
    make('READY_OPTICAL','Okunabilir hazır optik şablonu',readyOpticals,`${readyOpticals} hazır optik şablonu var.`,'En az bir optik şablon READY durumuna getirilmelidir.',true),
    make('VERIFIED_SCORING','Doğrulanmış puanlama kuralı',verifiedScoring,`${verifiedScoring} doğrulanmış puanlama sürümü var.`,'Resmî/standart değerlendirme için doğrulanmış puanlama kuralı gerekir.',true),
    make('PRINTABLE_QUESTIONS','Basılabilir onaylı soru',printableQuestions,`${printableQuestions} soru Kişiye Özel Kitap / Sıfır Hata için kullanılabilir.`,'Soru Havuzunda APPROVED + OWNED/LICENSED/PUBLIC_DOMAIN soru eklenmelidir.',true),
    make('COACH_MINI_TEST_POOL','Ölçülebilir kazanım mini-test havuzu',measurableOutcomes,`${measurableOutcomes} kazanımda en az 5 doğrulanmış mini-test sorusu var.`,'Eğitim Koçu doğrulama döngüsü için en az bir kazanıma 5 onaylı, seçenekli ve cevap anahtarlı soru bağlanmalıdır.',true),
    make('PUBLISHED_WORKSHEETS','Yayınlanmış föy',publishedWorksheets,`${publishedWorksheets} yayınlanmış föy var.`,'Standard Föy Merkezi için en az bir yayınlanmış föy hazırlanmalıdır.',true),
    make('OFFICIAL_TARGET_DATA','LGS/YKS hedef verisi',officialTargets,`${officialTargets} resmî hedef kaydı hazır.`,'LGS/YKS hedef araması için resmî hedef verisi içe aktarılmalıdır.',false),
    make('ACTIVE_INSTITUTION','Aktif kurum',activeInstitutions,`${activeInstitutions} aktif kurum var.`,'Demo/kabul testi için aktif kurum oluşturulmalıdır.',true),
    make('ACTIVE_STUDENT','Aktif öğrenci',activeStudents,`${activeStudents} aktif öğrenci var.`,'Uçtan uca kabul testi için aktif öğrenci gerekir.',true),
    make('TEACHER_ASSIGNMENT','Öğretmen ataması',teacherAssignments,`${teacherAssignments} aktif öğretmen-sınıf/branş ataması var.`,'Öğretmen rolü kabul testi için en az bir atama gerekir.',true),
  ];
}

async function readiness(request:Request,env:Env){
  const user=await getAuthUser(env,request);
  if(!user)return fail(401,'UNAUTHENTICATED','Oturum açmanız gerekiyor.');
  if(user.role!=='SUPER_ADMIN')return fail(403,'SUPER_ADMIN_ONLY','Standard hazırlık denetimi yalnız Süper Admin içindir.');
  const rows=await all<{name:string}>(env.DB.prepare(`SELECT name FROM sqlite_master WHERE type='table'`));
  const providers=evaluateProviderActivation({youtubeApiKey:env.YOUTUBE_API_KEY,whatsappVerifyToken:env.WHATSAPP_VERIFY_TOKEN,whatsappAppSecret:env.WHATSAPP_APP_SECRET,whatsappAccessToken:env.WHATSAPP_ACCESS_TOKEN,whatsappPhoneNumberId:env.WHATSAPP_PHONE_NUMBER_ID});
  const report=evaluateStandardReadiness(rows.map(r=>r.name),{files:Boolean(env.FILES),ai:Boolean(env.AI),youtube:providers.youtube.ready,whatsapp:providers.whatsapp.ready});
  let operational:OperationalCheck[]=[];let operationalError:string|null=null;
  if(report.summary.missing===0){try{operational=await operationalChecks(env)}catch(e){operationalError=e instanceof Error?e.message:'OPERATIONAL_CHECK_FAILED'}}
  const blockingSetup=operational.filter(x=>x.blocking&&x.state==='SETUP_REQUIRED').length,externalSetup=report.summary.configRequired,coreAcceptanceReady=report.summary.coreReady&&blockingSetup===0,saleReady=coreAcceptanceReady&&externalSetup===0&&!operationalError;
  return json({ok:true,environment:env.ENVIRONMENT||'unknown',generatedAt:new Date().toISOString(),...report,providers,aiRouting:nibiruRoutingMatrix(env),operational,operationalError,acceptance:{coreReady:report.summary.coreReady,blockingSetup,externalSetup,coreAcceptanceReady,saleReady,standardAcceptanceReady:saleReady}});
}

async function routingApi(request:Request,env:Env){
  const user=await getAuthUser(env,request);if(!user)return fail(401,'UNAUTHENTICATED','Oturum açmanız gerekiyor.');
  if(user.role!=='SUPER_ADMIN')return fail(403,'SUPER_ADMIN_ONLY','AI model yönlendirme matrisi yalnız Süper Admin içindir.');
  return json({ok:true,environment:env.ENVIRONMENT||'unknown',routing:nibiruRoutingMatrix(env),policy:{identity:'Nibiru',gateway:'Cloudflare AI Gateway',personalizedCache:false,authoritativeCalculations:'DETERMINISTIC_ENGINES',providerNamesHiddenFromEndUsers:true}});
}

const LOOP_MESSAGES:Record<string,[number,string]>={
 STUDENT_ONLY:[403,'Kazanım döngüsü öğrenci hesabına açıktır.'],
 QUESTION_NOT_FOUND:[404,'Bu soru yanlış ya da boş bıraktığın, sonucu yayımlanmış bir deneme sorusu olarak bulunamadı.'],
 OUTCOME_REQUIRED:[400,'Çalışılacak kazanım seçilmelidir.'],
 OUTCOME_NOT_VERIFIED:[409,'Bu sorunun kazanımı senin sınıf düzeyindeki doğrulanmış MEB programında eşleşmiyor. Öğretmenin incelemesi gerekiyor.'],
 LOOP_NOT_FOUND:[404,'Kazanım çalışması bulunamadı.'],
 LOOP_CLOSED:[409,'Bu kazanım çalışması tamamlandı.'],
 VIDEO_FIRST:[409,'Önce konu videosunu izle.'],
 MINI_TEST_FIRST:[409,'Mini oyun, mini testten sonra açılır.'],
 GAME_NOT_FOUND:[404,'Mini oyun bulunamadı.'],
 ALL_QUESTIONS_REQUIRED:[400,'Bütün soruların cevabı gönderilmelidir.'],
 NOT_ENOUGH_QUESTIONS:[409,'Bu kazanım için yeterli onaylı soru yok; mini test açılamadı. Öğretmenine bildirildi.'],
 NO_GAME_QUESTIONS:[409,'Mini oyun için yeterli onaylı soru yok. Öğretmenine bildirildi.'],
 FEN_LOOP_BUSY:[409,'Önce başladığın fen çalışmasını bitir; sonra sıradaki kazanıma geçeriz.'],
 STORY_FIRST:[409,'Önce kazanımın hikâyesini izle.'],
 GAME_FIRST:[409,'Önce mini oyunu oyna.'],
 GAME_DONE:[409,'Mini oyun adımı tamamlandı; sıradaki adım mini test.'],
 GAME_NOT_PLAYED:[409,'Önce mini oyunu oyna.'],
 NO_GAME:[409,'Bu kazanım için henüz mini oyun yok; mini teste geçebilirsin.'],
 STORY_NOT_FOUND:[404,'Bu kazanımın onaylı hikâyesi bulunamadı.'],
 STORY_NOT_FINISHED:[409,'Hikâye henüz bitmedi.'],
 STORY_SKIP_NOT_ALLOWED:[409,'Hikâyeyi atlamak için son 30 günde onu iyi bir sonuçla bitirmiş olman gerekir.'],
 NOT_FEN_LOOP:[400,'Bu adım yalnız fen çalışmalarında var.'],
 LOOP_WAITING:[409,'Bu çalışma sırada; önce devam eden çalışmanı bitir.'],
};
async function outcomeLoopApi(request:Request,env:Env,user:any,url:URL){
 const done=(result:any,status=200)=>{if(result.ok)return json(result,status);const [code,message]=LOOP_MESSAGES[result.reason]||[400,'Kazanım çalışması güncellenemedi.'];return json({...result,error:{code:result.reason,message,...(result.details?{details:result.details}:{})}},code);};
 if(url.pathname==='/api/nibiru/coach/loops'&&request.method==='GET')return json({ok:true,loops:await listOutcomeLoops(env,user)});
 if(url.pathname==='/api/nibiru/coach/loops'&&request.method==='POST'){const body:any=await request.json().catch(()=>({}));const started=await startOutcomeLoop(env,user,body);if(!started.ok)return done(started);return done(await outcomeLoopState(env,user,started.loopId),started.reused?200:201);}
 const m=url.pathname.match(/^\/api\/nibiru\/coach\/loops\/([^/]+)(\/video-done|\/story-done|\/story-skip|\/mini-test|\/game|\/game\/submit|\/game\/done)?$/);
 if(!m)return fail(404,'NOT_FOUND','Bulunamadı.');
 const [,id,action]=m;
 if(!action&&request.method==='GET')return done(await outcomeLoopState(env,user,id));
 if(action==='/video-done'&&request.method==='POST'){const r=await markLoopVideoWatched(env,user,id);return r.ok?done(await outcomeLoopState(env,user,id)):done(r);}
 if((action==='/story-done'||action==='/story-skip')&&request.method==='POST'){const body:any=await request.json().catch(()=>({}));const r=await markLoopStory(env,user,id,action==='/story-skip'?'SKIP':'VIEWED',body);return r.ok?done(await outcomeLoopState(env,user,id)):done(r);}
 if(action==='/game/done'&&request.method==='POST'){const r=await finishLoopGame(env,user,id);return r.ok?done(await outcomeLoopState(env,user,id)):done(r);}
 if(action==='/mini-test'&&request.method==='POST')return done(await startLoopMiniTest(env,user,id));
 if(action==='/game'&&request.method==='GET')return done(await loopGame(env,user,id));
 if(action==='/game'&&request.method==='POST')return done(await startLoopGame(env,user,id));
 if(action==='/game/submit'&&request.method==='POST'){const body:any=await request.json().catch(()=>({}));return done(await submitLoopGame(env,user,id,body));}
 return fail(405,'METHOD_NOT_ALLOWED','Bu işlem desteklenmiyor.');
}

async function coachApi(request:Request,env:Env,url:URL){
 const user=await getAuthUser(env,request);if(!user)return fail(401,'UNAUTHENTICATED','Oturum açmanız gerekiyor.');if(user.role!=='STUDENT'||!user.student_id)return fail(403,'STUDENT_ONLY','Eğitim Koçu günlük planı öğrenci hesabına açıktır.');
 if(url.pathname==='/api/nibiru/coach/daily-plan'&&request.method==='GET'){const result=await getTodayCoachPlan(env,user);return json({ok:true,...result});}
 if(url.pathname==='/api/nibiru/coach/daily-plan'&&request.method==='POST'){const result=await createOrReuseDailyCoachPlan(env,user);if(!result.available)return fail(result.reason==='INSUFFICIENT_EVIDENCE'?409:400,result.reason||'COACH_PLAN_UNAVAILABLE','Günlük plan oluşturmak için yeterli doğrulanmış akademik kanıt bulunamadı.');return json({ok:true,...result},result.reused?200:201);}
 if(url.pathname==='/api/nibiru/coach/mini-test-catalog'&&request.method==='GET')return listOutcomeMiniTests(env,user,url);
 if(url.pathname==='/api/nibiru/coach/plan'&&request.method==='GET'){const{maybeEvaluateNibiru}=await import('./lib/nibiru-triggers');await maybeEvaluateNibiru(env,user);return json({ok:true,...(await nibiruPlan(env,user))});}
 if(url.pathname.startsWith('/api/nibiru/coach/loops'))return outcomeLoopApi(request,env,user,url);
 const startOutcome=url.pathname.match(/^\/api\/nibiru\/coach\/outcomes\/([^/]+)\/mini-test$/);
 const startTest=url.pathname.match(/^\/api\/nibiru\/coach\/items\/([^/]+)\/mini-test$/);
 if((startTest||startOutcome)&&request.method==='POST'){
  const body:any=await request.json().catch(()=>({}));
  const mode=body.mode??'NEW';
  if(mode!=='NEW'&&mode!=='REPEAT')return fail(400,'INVALID_QUESTION_MODE','Yeni soru veya tekrar çalışması seçin.');
  if(mode==='REPEAT'&&body.repeatConsent!==true)return fail(400,'REPEAT_CONSENT_REQUIRED','Tekrar çalışması için daha önce gördüğünüz soruları çözmeyi onaylayın.');
  const result=startOutcome?await startOutcomeMiniTest(env,user,startOutcome[1],mode):await startCoachMiniTest(env,user,startTest![1],mode);
  if(!result.ok){
   if(result.reason==='SNAPSHOT_CONTEXT_AMBIGUOUS')return fail(409,result.reason,'Test için tekil öğrenci ve müfredat bağlamı belirlenemedi.');
   if(result.reason==='ITEM_NOT_FOUND')return fail(404,'ITEM_NOT_FOUND','Kazanım görevi bulunamadı.');
   if(result.reason==='SUPPORT_REQUIRED')return json({...result,error:{code:'SUPPORT_REQUIRED',message:'Yeni ölçümden önce açılan destek adımlarından en az birini tamamlayın.'}},409);
   if(result.reason==='NEW_QUESTIONS_REQUIRED'||result.reason==='REPEAT_QUESTIONS_REQUIRED'){const available=Number(result.availableQuestionCount||0),required=Number(result.requiredQuestionCount||5);return json({...result,error:{code:result.reason,message:mode==='NEW'?`Bu kazanım için ${available} yeni ve doğrulanmış soru kullanılabilir; mini test için en az ${required} soru gerekiyor. Daha önce gördüğünüz sorular otomatik eklenmez.`:`Bu kazanım için ${available} tekrar sorusu kullanılabilir; tekrar çalışması için en az ${required} soru gerekiyor.`,details:{availableQuestionCount:available,requiredQuestionCount:required,questionMode:mode}}},409);}
   if(result.reason==='INSUFFICIENT_VERIFIED_QUESTIONS')return json({...result,error:{code:'INSUFFICIENT_VERIFIED_QUESTIONS',message:'Bu kazanım için mini-test oluşturacak en az 5 onaylı ve telif hakkı uygun soru bulunmuyor.'}},409);
   return fail(400,result.reason||'MINI_TEST_FAILED','Mini-test başlatılamadı.');
  }
  return json(result,result.reused?200:201);
 }
 const miniTest=url.pathname.match(/^\/api\/nibiru\/coach\/mini-tests\/([^/]+)$/);
 if(miniTest&&request.method==='GET'){const result=await getCoachMiniTest(env,user,miniTest[1]);if(!result.ok)return fail(result.reason==='SNAPSHOT_REQUIRED'?409:result.reason==='TEST_NOT_FOUND'?404:403,result.reason||'MINI_TEST_FAILED','Mini-test bulunamadı.');return json(result);}
 const submitTest=url.pathname.match(/^\/api\/nibiru\/coach\/mini-tests\/([^/]+)\/submit$/);
 if(submitTest&&request.method==='POST'){
  const body:any=await request.json().catch(()=>({}));const result=await submitCoachMiniTest(env,user,submitTest[1],body.answers);
  if(!result.ok){if(result.reason==='SUBMISSION_NOT_COMMITTED')return fail(409,'SUBMISSION_NOT_COMMITTED','Test gönderimi tamamlanmadı. Erişim durumunuzu kontrol edip yeniden deneyin.');if(result.reason==='SNAPSHOT_REQUIRED')return fail(409,'SNAPSHOT_REQUIRED','Bu eski testin sabit soru sürümü bulunmuyor; yeni test başlatın.');if(result.reason==='TEST_NOT_FOUND')return fail(404,'TEST_NOT_FOUND','Mini-test bulunamadı.');if(result.reason==='ALL_QUESTIONS_REQUIRED')return fail(400,'ALL_QUESTIONS_REQUIRED','Mini-testi göndermek için bütün soruları cevaplayın.');return fail(403,result.reason||'MINI_TEST_FAILED','Mini-test gönderilemedi.');}
  return json(result);
 }
 const followup=url.pathname.match(/^\/api\/nibiru\/coach\/followups\/([^/]+)\/complete$/);
 if(followup&&request.method==='PATCH'){const result=await completeCoachFollowup(env,user,followup[1]);if(!result.ok)return fail(result.reason==='FOLLOWUP_NOT_FOUND'?404:403,result.reason||'FOLLOWUP_FAILED','Destek adımı güncellenemedi.');return json(result);}
 const item=url.pathname.match(/^\/api\/nibiru\/coach\/items\/([^/]+)\/complete$/);
 if(item&&request.method==='PATCH'){const body:any=await request.json().catch(()=>({}));const result=await completeCoachItem(env,user,item[1],body.completed!==false);if(!result.ok){const reason='reason' in result?result.reason:'COACH_ITEM_FAILED';if(reason==='ITEM_NOT_FOUND')return fail(404,'ITEM_NOT_FOUND','Eğitim Koçu görevi bulunamadı.');if(reason==='MINI_TEST_REQUIRED')return fail(409,'MINI_TEST_REQUIRED','Kazanım görevi mini-test ile doğrulanmadan tamamlanamaz.');return fail(403,reason||'COACH_ITEM_FAILED','Eğitim Koçu görevi güncellenemedi.');}return json(result);}
 return fail(404,'NOT_FOUND','Eğitim Koçu API yolu bulunamadı.');
}

async function guidanceApi(request:Request,env:Env){
 const user=await getAuthUser(env,request);if(!user)return fail(401,'UNAUTHENTICATED','Oturum açmanız gerekiyor.');if(user.role!=='STUDENT'||!user.student_id)return fail(403,'STUDENT_ONLY','Rehber Öğretmen hedef rotası öğrenci hesabına açıktır.');
 if(request.method!=='GET')return fail(405,'METHOD_NOT_ALLOWED','Bu yöntem desteklenmiyor.');
 try{const payload=await buildStudentTargetAnalysisV2(env,user);const extension=await guidanceAssessmentChatExtension(env,user,'');return json({ok:true,...payload,guidance:{summary:guidanceSummary(payload),policy:'Resmî hedef profili yoksa net/rank farkı tahmin edilmez; kurum içi sıra ÖSYM başarı sırası sayılmaz. Yalnız gerçek rehber öğretmen tarafından incelenmiş RBA/rehberlik sonuçları gelişim bağlamına girer.',development:extension.development}});}catch{return fail(400,'GUIDANCE_ROUTE_FAILED','Rehber Öğretmen hedef rotası oluşturulamadı.');}
}

async function capabilityLabApi(request:Request,env:Env){
  const user=await getAuthUser(env,request);
  if(!user)return fail(401,'UNAUTHENTICATED','Oturum açmanız gerekiyor.');
  if(user.role!=='SUPER_ADMIN')return fail(403,'SUPER_ADMIN_ONLY','Nibiru Yetenek Laboratuvarı yalnızca Süper Admin içindir.');
  if(request.method!=='GET')return fail(405,'METHOD_NOT_ALLOWED','Bu yöntem desteklenmiyor.');
  const institution=await one<any>(env.DB.prepare(`SELECT id,name,code FROM institutions WHERE demo_mode=1 AND code='NIBIRU-LAB' LIMIT 1`));
  if(!institution)return json({ok:true,enabled:false,students:[],message:'Yetenek Laboratuvarı henüz kurulmamış.'});
  const students=await all<any>(env.DB.prepare(`
    SELECT s.id,s.first_name,s.last_name,e.grade_level,e.section,e.student_number,c.name class_name
    FROM student_entities s
    JOIN student_enrollments e ON e.student_id=s.id AND e.institution_id=? AND e.status='ACTIVE'
    LEFT JOIN classes c ON c.id=e.class_id
    WHERE s.status='ACTIVE'
    ORDER BY s.last_name,s.first_name
  `).bind(institution.id));
  const exams=await all<any>(env.DB.prepare(`SELECT id,title,exam_date,exam_type FROM exams WHERE institution_id=? ORDER BY exam_date DESC LIMIT 6`).bind(institution.id));
  const outcomeCount=await one<{c:number}>(env.DB.prepare(`SELECT COUNT(*) c FROM outcomes WHERE curriculum_version_id='cv_nibiru_lab_2627' AND active=1`));
  const questionCount=await one<{c:number}>(env.DB.prepare(`SELECT COUNT(*) c FROM question_bank WHERE source_label='ANUNEX Nibiru Yetenek Laboratuvarı' AND review_status='APPROVED'`));
  return json({
    ok:true,
    enabled:true,
    synthetic:true,
    institution:{id:institution.id,name:institution.name,code:institution.code},
    students,
    exams,
    metrics:{outcomes:Number(outcomeCount?.c||0),approvedQuestions:Number(questionCount?.c||0)},
    prompts:['Son sınav ne oldu?','Hangi kazanımlarda zorlanıyor?','Son iki sınav arasında nasıl bir gelişim var?','Bugün ne çalışmalıyız?'],
    notice:'Bu alan yalnızca sentetik kabul testi içindir; gerçek kişi veya kurum verisi içermez.',
  });
}

async function orchestratedNibiruChat(request:Request,env:Env,ctx:ExecutionContext){
  const user=await getAuthUser(env,request);if(!user)return app.fetch(request,env,ctx);
  let message='';try{const body=await request.clone().json<{message?:string}>();message=body.message?.trim()||''}catch{}
  const route=routeNibiruSpecialist(user,message),response=await app.fetch(request,env,ctx);
  if(!response.headers.get('content-type')?.includes('application/json'))return response;
  let payload:any;try{payload=await response.clone().json()}catch{return response}if(!payload?.ok||typeof payload.answer!=='string')return response;
  let coachPlan:any=null,guidanceRoute:any=null,guidanceAssessment:any=null;
  if(route.specialist==='EDUCATION_COACH'&&user.role==='STUDENT'&&user.student_id){
    const result=await createOrReuseDailyCoachPlan(env,user);
    if(result.available){const summary=coachPlanSummary(result);coachPlan=result;if(summary&&payload.intent==='TODAY_PLAN'&&!/Bugünkü planın|planın hazır/.test(payload.answer))payload.answer=`${payload.answer}\n\nBugünkü planın sisteme kaydedildi:\n${summary}`;/* 13 Nov: only when the plan was asked */}
    else coachPlan={available:false,reason:result.reason};
  }
  if(route.specialist==='GUIDANCE_COUNSELOR'&&user.role==='STUDENT'&&user.student_id){
    try{
      guidanceAssessment=await guidanceAssessmentChatExtension(env,user,message);
      guidanceRoute=await buildStudentTargetAnalysisV2(env,user);
      const summary=guidanceSummary(guidanceRoute);
      if(guidanceRoute.targets?.length&&summary&&!payload.answer.includes('Rehber rotan'))payload.answer=`${payload.answer}\n\nRehber rotan:\n${summary}`;
      if(!guidanceRoute.targets?.length&&!payload.answer.includes('Henüz bir akademik hedef'))payload.answer=`${payload.answer}\n\nRehber rotası: Henüz aktif akademik hedef bulunmuyor.`;
      if(guidanceAssessment?.development?.available&&guidanceAssessment.development.summary&&!payload.answer.includes('Rehber öğretmen onaylı gelişim'))payload.answer=`${payload.answer}\n\n${guidanceAssessment.development.summary}`;
      if(guidanceAssessment?.proposal?.session&&!payload.answer.includes('rehber öğretmen'))payload.answer=`${payload.answer}\n\nİstediğin eğitimsel değerlendirme gerçek rehber öğretmeninin onay kuyruğuna gönderildi. Onay verilmeden sorular açılmaz ve sonuçlar gelişim profiline eklenmez.`;
    }catch{guidanceRoute={error:'GUIDANCE_ROUTE_FAILED'};}
  }
  const headers=new Headers(response.headers);headers.delete('content-length');headers.set('content-type','application/json; charset=utf-8');
  const baseOrchestration=payload.orchestration&&typeof payload.orchestration==='object'?payload.orchestration:{};
  const orchestration={
    ...baseOrchestration,
    version:'multi-ai-v1',
    specialist:baseOrchestration.specialist||route.specialist,
    specialistLabel:baseOrchestration.specialistLabel||route.label,
    label:route.label,
    reason:route.reason,
    subjectHint:route.subjectHint,
  };
  return new Response(JSON.stringify({...payload,orchestration,coachPlan,guidanceRoute,guidanceAssessment}),{status:response.status,statusText:response.statusText,headers});
}

export default {
  async fetch(request:Request,env:Env,ctx:ExecutionContext):Promise<Response>{
    const routedEnv=withNibiruAiRouter(env),url=new URL(request.url);
    if(url.pathname==='/api/standard-readiness'&&request.method==='GET')return readiness(request,routedEnv);
    if(url.pathname==='/api/nibiru/ai-routing'&&request.method==='GET')return routingApi(request,routedEnv);
    if(url.pathname==='/api/nibiru/lab'&&request.method==='GET')return capabilityLabApi(request,routedEnv);
    if(url.pathname.startsWith('/api/nibiru/coach/'))return coachApi(request,routedEnv,url);
    if(url.pathname.startsWith('/api/nibiru/guidance/')&&url.pathname!=='/api/nibiru/guidance/route'){
      const user=await getAuthUser(routedEnv,request);if(!user)return fail(401,'UNAUTHENTICATED','Oturum açmanız gerekiyor.');const handled=await handleGuidanceAssessmentApi(request,routedEnv,user,url);if(handled)return handled;
    }
    if(url.pathname==='/api/nibiru/guidance/route')return guidanceApi(request,routedEnv);
    if(url.pathname==='/api/nibiru/chat'&&request.method==='POST')return orchestratedNibiruChat(request,routedEnv,ctx);
    return app.fetch(request,routedEnv,ctx);
  },
  async scheduled(event:ScheduledController,env:Env,ctx:ExecutionContext){const routedEnv=withNibiruAiRouter(env);if('scheduled' in app&&typeof app.scheduled==='function')return app.scheduled(event,routedEnv,ctx);},
} satisfies ExportedHandler<Env>;
