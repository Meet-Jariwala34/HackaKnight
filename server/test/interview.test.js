const test=require('node:test');
const assert=require('node:assert/strict');
const {selectQuestions}=require('../services/interviewQuestions');
const {evaluateRubric,evaluate}=require('../services/interviewEvaluation');
const axios=require('axios');
test('five unique questions selected by target role and independent snapshots',()=>{
 const front=selectQuestions('Frontend Developer Intern'),back=selectQuestions('Backend Developer Intern');
 assert.equal(front.length,5);assert.equal(new Set(front.map(q=>q.id)).size,5);assert.notEqual(front[0].id,back[0].id);
 front[0].prompt='changed';assert.notEqual(selectQuestions('Frontend Developer Intern')[0].prompt,'changed');
});
test('rubric scores depend on answer and warn about missing concepts',()=>{
 const q=selectQuestions('Frontend Developer Intern')[0];
 const strong=evaluateRubric(q,'Use useState and useEffect; handle loading and error, abort stale requests.');
 const weak=evaluateRubric(q,'I do not know.');
 assert.equal(strong.score,10);assert.equal(weak.score,0);assert(weak.missing.length>0);assert.equal(strong.source,'rubric');
});
test('optional AI adapter validates output and labels fallback without network',async()=>{
 const old=axios.post,env={enabled:process.env.INTERVIEW_AI_ENABLED,key:process.env.GROQ_API_KEY,model:process.env.INTERVIEW_GROQ_MODEL};
 const q=selectQuestions('Frontend Developer Intern')[0];
 try{
  process.env.INTERVIEW_AI_ENABLED='true';process.env.GROQ_API_KEY='synthetic-test-key';process.env.INTERVIEW_GROQ_MODEL='synthetic-model';
  axios.post=async()=>({data:{choices:[{message:{content:'{"score":7,"feedback":"Explain cleanup."}'}}]}});
  assert.equal((await evaluate(q,'React state','ai')).source,'ai');
  axios.post=async()=>({data:{choices:[{message:{content:'{"score":99,"feedback":"invalid"}'}}]}});
  assert.equal((await evaluate(q,'React state','ai')).source,'rubric_fallback');
  axios.post=async()=>{throw new Error('offline');};
  assert.equal((await evaluate(q,'React state','ai')).source,'rubric_fallback');
  assert.equal((await evaluate(q,'React state','rubric')).source,'rubric');
 }finally{axios.post=old;for(const [key,value] of [['INTERVIEW_AI_ENABLED',env.enabled],['GROQ_API_KEY',env.key],['INTERVIEW_GROQ_MODEL',env.model]]) if(value===undefined)delete process.env[key];else process.env[key]=value;}
});
