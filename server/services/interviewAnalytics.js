// Saved technical practice only; AI and rubric scores must not be mixed.
const WINDOW=100;
const scoreOf=values=>values.length?Math.round(values.reduce((sum,n)=>sum+n,0)/values.length*10)/10:null;
const scoreValid=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=10;
const sourceOf=t=>t.source==='ai'?'ai':t.source==='rubric'||t.source==='rubric_fallback'?'rubric':null;
const label=(value,fallback,max=100)=>typeof value==='string'&&value.trim()?value.trim().slice(0,max):fallback;
function buildAnalytics(rows){
 const counts={sessions:0,completed:0,ended:0,inProgress:0,answers:0,aiFallbackAnswers:0};
 const groups=Object.fromEntries(['rubric','ai'].map(key=>[key,{scores:[],topics:new Map(),trend:[]}]));
 const gaps=new Map();
 for(const row of rows.slice(0,WINDOW)){
  if(!['COMPLETED','ENDED','IN_PROGRESS'].includes(row.status)||!Array.isArray(row.chat_transcript))continue;
  const [meta,...turns]=row.chat_transcript;
  if(meta?.type!=='session_v1'||!Array.isArray(meta.questions))continue;
  counts.sessions++;
  counts[row.status==='COMPLETED'?'completed':row.status==='ENDED'?'ended':'inProgress']++;
  const sessionScores={rubric:[],ai:[]};
  const seen=new Set();
  for(const turn of turns){
   if(!turn||typeof turn.questionId!=='string'||seen.has(turn.questionId)||!meta.questions.some(q=>q?.id===turn.questionId))continue;
   seen.add(turn.questionId);counts.answers++;
   const source=sourceOf(turn);
   if(turn.source==='rubric_fallback')counts.aiFallbackAnswers++;
   const topic=label(turn.topic,'General');
   if(source&&scoreValid(turn.score)){
    const group=groups[source];group.scores.push(turn.score);sessionScores[source].push(turn.score);
    const topicScores=group.topics.get(topic)||[];topicScores.push(turn.score);group.topics.set(topic,topicScores);
   }
   // The stored concept rubric is lexical even for AI feedback; count once per answer.
   if(source&&Array.isArray(turn.missing)){
    for(const concept of new Set(turn.missing.map(v=>label(v,'')).filter(Boolean))){
     const composite=JSON.stringify([topic,concept]);
     const gap=gaps.get(composite)||{topic,concept,count:0};gap.count++;gaps.set(composite,gap);
    }
   }
  }
  for(const key of ['rubric','ai']){
   if(row.status==='COMPLETED'&&sessionScores[key].length&&groups[key].trend.length<10){
    const date=new Date(row.created_at);
    groups[key].trend.push({id:String(row.id),role:label(row.rols,'Practice role'),createdAt:Number.isFinite(date.getTime())?date.toISOString():null,averageScore:scoreOf(sessionScores[key]),answers:sessionScores[key].length});
   }
  }
 }
 const bySource=Object.fromEntries(Object.entries(groups).map(([key,g])=>[key,{
  averageScore:scoreOf(g.scores),scoredAnswers:g.scores.length,
  topics:[...g.topics].map(([topic,scores])=>({topic,averageScore:scoreOf(scores),answers:scores.length})).sort((a,b)=>a.averageScore-b.averageScore||b.answers-a.answers||a.topic.localeCompare(b.topic)).slice(0,12),
  trend:g.trend.reverse()
 }]));
 return {scope:{latestSessions:WINDOW,trendLimit:10,topicLimit:12},counts,bySource,conceptGaps:[...gaps.values()].sort((a,b)=>b.count-a.count||a.topic.localeCompare(b.topic)||a.concept.localeCompare(b.concept)).slice(0,8)};
}
module.exports={WINDOW,buildAnalytics};
