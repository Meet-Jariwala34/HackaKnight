const db = require('../config/db');
const { selectQuestions } = require('./interviewQuestions');
const { evaluate, providerAvailable } = require('./interviewEvaluation');
const { WINDOW, buildAnalytics } = require('./interviewAnalytics');
const fail=(code,message)=>Object.assign(new Error(message),{code,public:true});
const idOk=id=>typeof id==='string' && /^[1-9]\d{0,18}$/.test(id) && BigInt(id)<=9223372036854775807n;
const fields='s.id,s.job_id,s.status,s.chat_transcript,s.created_at,j.rols,j.company_name';
const joins=' FROM interview_sessions s JOIN candidates c ON c.id=s.candidate_id JOIN job_table j ON j.job_id=s.job_id ';
function view(row) {
  const [meta,...turns]=row.chat_transcript;
  if(meta?.type!=='session_v1'||!Array.isArray(meta.questions)) throw fail('LEGACY_SESSION','This older interview cannot be resumed in the new format.');
  const question=meta.questions[turns.length];
  return {id:String(row.id), jobId:row.job_id, role:row.rols, company:row.company_name,status:row.status,mode:meta.mode,
    createdAt:row.created_at,total:meta.questions.length,answered:turns.length,turns,
    question:row.status==='IN_PROGRESS'&&question?{id:question.id,topic:question.topic,prompt:question.prompt}:null,
    averageScore:turns.length?Math.round(turns.reduce((sum,t)=>sum+t.score,0)/turns.length*10)/10:null};
}
async function owned(user,id,query=db.query) {
  if(!idOk(id)) throw fail('INVALID','Invalid interview ID.');
  const {rows:[row]}=await query('SELECT '+fields+', s.candidate_id'+joins+'WHERE s.id=$1 AND c.email=$2',[id,user.email]);
  if(!row)throw fail('NOT_FOUND','Interview not found.');
  return row;
}
async function list(user) {
 const {rows}=await db.query('SELECT '+fields+joins+"WHERE c.email=$1 AND s.chat_transcript->0->>'type'='session_v1' ORDER BY s.created_at DESC,s.id DESC LIMIT 20",[user.email]);
 return {sessions:rows.map(row=>{const v=view(row);return {id:v.id,role:v.role,status:v.status,mode:v.mode,answered:v.answered,total:v.total,averageScore:v.averageScore,createdAt:v.createdAt};}),aiAvailable:providerAvailable()};
}
async function analytics(user) {
 const {rows}=await db.query('SELECT s.id, s.status, s.created_at, j.rols, s.chat_transcript'+joins+"WHERE c.email=$1 AND s.chat_transcript->0->>'type'='session_v1' ORDER BY s.created_at DESC,s.id DESC LIMIT $2",[user.email,WINDOW]);
 return buildAnalytics(rows);
}
async function start(user,{jobId,mode='rubric'}) {
 if(!Number.isSafeInteger(Number(jobId))||Number(jobId)<1||Number(jobId)>2147483647)throw fail('INVALID','Choose a role.');
 if(!['rubric','ai'].includes(mode)||mode==='ai'&&!providerAvailable())throw fail('INVALID','Choose an available evaluation mode.');
 const client=await db.pool.connect();
 try {
   await client.query('BEGIN');
   await client.query('SELECT pg_advisory_xact_lock($1::bigint)',[user.user_id]);
   const {rows:[previous]}=await client.query('SELECT '+fields+joins+"WHERE c.email=$1 AND s.status='IN_PROGRESS' AND s.chat_transcript->0->>'type'='session_v1' ORDER BY s.id DESC LIMIT 1",[user.email]);
   if(previous){await client.query('COMMIT');return view(previous);}
   const {rows:[job]}=await client.query('SELECT job_id,rols,company_name FROM job_table WHERE job_id=$1',[Number(jobId)]);
   if(!job)throw fail('NOT_FOUND','Role not found.');
   const {rows:[candidate]}=await client.query("INSERT INTO candidates(name,email) VALUES($1,$2) ON CONFLICT(email) DO UPDATE SET name=EXCLUDED.name RETURNING id",[user.user_name,user.email]);
   const snapshot=[{type:'session_v1',mode,questions:selectQuestions(job.rols)}];
   const {rows:[row]}=await client.query("INSERT INTO interview_sessions(candidate_id,job_id,status,chat_transcript) VALUES($1,$2,'IN_PROGRESS',$3) RETURNING id,job_id,status,chat_transcript,created_at",[candidate.id,job.job_id,JSON.stringify(snapshot)]);
   await client.query('COMMIT');return view({...row,...job,id:row.id});
 }catch(error){await client.query('ROLLBACK').catch(()=>{});throw error;}finally{client.release();}
}
async function get(user,{id}) { return view(await owned(user,id)); }
async function answer(user,{id,questionId,answer:raw}) {
 if(typeof questionId!=='string'||typeof raw!=='string'||raw.trim().length<3||raw.length>4000)throw fail('INVALID','Enter an answer between 3 and 4000 characters.');
 const row=await owned(user,id),state=view(row);
 if(state.turns.some(t=>t.questionId===questionId))return state; // idempotent retry
 if(state.status!=='IN_PROGRESS'||state.question?.id!==questionId)throw fail('STALE','This question is no longer active. Reload the interview.');
 const [meta,...turns]=row.chat_transcript;
 const question=meta.questions[turns.length],text=raw.trim();
 const evaluation=await evaluate(question,text,meta.mode);
 const turn={questionId,topic:question.topic,question:question.prompt,answer:text,...evaluation};
 const next=[meta,...turns,turn],status=next.length-1===meta.questions.length?'COMPLETED':'IN_PROGRESS';
 const {rows:[updated]}=await db.query("UPDATE interview_sessions SET chat_transcript=$1,status=$2 WHERE id=$3 AND candidate_id=$4 AND status='IN_PROGRESS' AND chat_transcript=$5::jsonb RETURNING id,job_id,status,chat_transcript,created_at",[JSON.stringify(next),status,row.id,row.candidate_id,JSON.stringify(row.chat_transcript)]);
 if(!updated)return get(user,{id}); // concurrent request/end already won
 return view({...row,...updated});
}
async function end(user,{id}) {
 const row=await owned(user,id);view(row);
 const {rows:[updated]}=await db.query("UPDATE interview_sessions SET status='ENDED' WHERE id=$1 AND candidate_id=$2 AND status='IN_PROGRESS' RETURNING id,job_id,status,chat_transcript,created_at",[row.id,row.candidate_id]);
 return updated ? view({...row,...updated}) : get(user,{id});
}
module.exports={list,start,get,answer,end,view,analytics};
