import type {AuthUser,Env} from '../types';
import {all,forbidden,json} from './db';

/**
 * Toplu onay (owner, 7 Dec 2026): the review queue grouped by learning outcome,
 * so the owner opens one outcome at a time, skims its waiting questions on one
 * page and approves the ones they keep in one action. Reading only: every
 * decision still goes through the unchanged review gate (review-batch).
 */
export async function reviewQueueOutcomes(env:Env,user:AuthUser){
 if(user.role!=='SUPER_ADMIN')return forbidden('Toplu onay listesini yalnız Süper Admin görebilir.');
 const outcomes=await all<any>(env.DB.prepare(`SELECT o.id outcomeId,o.code,o.title,o.grade_level gradeLevel,o.subject_id subjectId,s.name subjectName,COUNT(DISTINCT q.id) waiting
  FROM question_bank q JOIN question_learning_links l ON l.question_id=q.id JOIN outcomes o ON o.id=substr(l.node_id,4) LEFT JOIN subjects s ON s.id=o.subject_id
  WHERE q.review_status='REVIEW' AND NOT (q.owner_type='USER' AND COALESCE(q.origin_kind,'')='TEACHER_WRITTEN')
  GROUP BY o.id ORDER BY o.grade_level,s.name,o.code`));
 const unlinked=await all<any>(env.DB.prepare(`SELECT COUNT(*) n FROM question_bank q WHERE q.review_status='REVIEW' AND NOT EXISTS(SELECT 1 FROM question_learning_links l WHERE l.question_id=q.id) AND NOT (q.owner_type='USER' AND COALESCE(q.origin_kind,'')='TEACHER_WRITTEN')`));
 return json({ok:true,outcomes:outcomes.map(o=>({...o,waiting:Number(o.waiting)})),unlinkedWaiting:Number(unlinked[0]?.n??0)});
}
