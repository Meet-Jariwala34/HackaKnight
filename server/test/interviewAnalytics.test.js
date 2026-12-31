const test=require('node:test');
const assert=require('node:assert/strict');
const {buildAnalytics,WINDOW}=require('../services/interviewAnalytics');
const turn=(questionId,topic,score,source,missing=[])=>({questionId,topic,score,source,missing,answer:'private answer',feedback:'private feedback',modelAnswer:'private reference'});
const make=(id,status,turns)=>({id,status,rols:'Frontend developer',created_at:new Date(Date.UTC(2026,0,id)),chat_transcript:[{type:'session_v1',questions:turns.map(t=>({id:t.questionId}))},...turns]});
test('analytics separates actual score sources, counts gaps once per answer and excludes answer text',()=>{
 const rows=[
  make(4,'IN_PROGRESS',[turn('x','React',3,'rubric_fallback',['hooks','hooks'])]),
  make(3,'ENDED',[turn('a','React',4,'ai',['hooks'])]),
  make(2,'COMPLETED',[turn('b','React',7,'rubric'),turn('c','APIs',9,'ai')]),
  make(1,'COMPLETED',[turn('d','React',5,'rubric',['hooks'])])
 ];
 const data=buildAnalytics(rows);
 assert.deepEqual(data.counts,{sessions:4,completed:2,ended:1,inProgress:1,answers:5,aiFallbackAnswers:1});
 assert.equal(data.bySource.rubric.averageScore,5);assert.equal(data.bySource.rubric.scoredAnswers,3);
 assert.equal(data.bySource.ai.averageScore,6.5);assert.equal(data.bySource.ai.scoredAnswers,2);
 assert.deepEqual(data.bySource.rubric.trend.map(t=>[t.id,t.averageScore]),[['1',5],['2',7]]);
 assert.deepEqual(data.bySource.ai.trend.map(t=>t.id),['2']);
 assert.deepEqual(data.conceptGaps,[{topic:'React',concept:'hooks',count:3}]);
 assert(!JSON.stringify(data).includes('private'));
});
test('empty, malformed, duplicate and oversized windows handled honestly',()=>{
 const empty=buildAnalytics([]);assert.equal(empty.counts.sessions,0);assert.equal(empty.bySource.rubric.averageScore,null);
 const invalid=make(1,'COMPLETED',[turn('a','React',99,'rubric'),turn('a','React',4,'rubric')]);invalid.chat_transcript.push(turn('not-in-session','React',10,'ai'));
 const actual=buildAnalytics([invalid,{status:'COMPLETED',chat_transcript:[]}]);
 assert.equal(actual.counts.answers,1);assert.equal(actual.bySource.rubric.averageScore,null);assert.equal(actual.bySource.ai.scoredAnswers,0);
 const bounded=buildAnalytics(Array.from({length:150},(_,i)=>make(150-i,'COMPLETED',[turn('a','React',8,'rubric')])));
 assert.equal(bounded.counts.sessions,WINDOW);assert.equal(bounded.bySource.rubric.trend.length,10);
});
