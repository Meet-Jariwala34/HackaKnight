import React,{useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {ArrowRight,BarChart3,CheckCircle2,Clock,MessageSquare,Target} from 'lucide-react';
import api from '../api/axios';
const score=n=>n==null?'—':n.toFixed(1)+'/10';
const names={rubric:'Concept rubric',ai:'AI-assisted'};
const date=value=>value?new Date(value).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'}):'Unknown date';
function ScoreBar({value,label}){return <div className="hk-progress-track" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={10} aria-valuenow={value}><div className="hk-progress-fill" style={{width:value*10+'%'}}/></div>;}
export default function InterviewAnalytics(){
 const [data,setData]=useState(null),[error,setError]=useState(''),[loading,setLoading]=useState(true),[attempt,setAttempt]=useState(0),[source,setSource]=useState('rubric');
 useEffect(()=>{
  const c=new AbortController();setLoading(true);setError('');
  api.get('/interviews/analytics',{signal:c.signal}).then(({data:result})=>{
   if(c.signal.aborted)return;setData(result);
   setSource(prev=>result.bySource[prev].scoredAnswers||!result.bySource.ai.scoredAnswers?prev:'ai');
  }).catch(()=>{if(!c.signal.aborted){setData(null);setError('Could not load saved interview analytics.');}}).finally(()=>{if(!c.signal.aborted)setLoading(false);});
  return()=>c.abort();
 },[attempt]);
 const group=data?.bySource[source];
 return <div className="hk-stack">
  <header className="hk-hero"><div className="hk-row hk-between"><span className="hk-icon"><BarChart3 size={24}/></span><Link to="/interview" className="hk-button">Practice interview <ArrowRight size={18}/></Link></div><h1>Interview progress</h1><p className="hk-muted">Review your saved practice, track scores and identify concepts worth revisiting.</p></header>
  {loading?<p role="status" className="hk-muted">Loading saved interviews…</p>:error?<section role="alert" className="hk-panel hk-stack"><p>{error}</p><div><button className="hk-secondary" onClick={()=>setAttempt(v=>v+1)}>Retry</button></div></section>:data&&<>
   <p className="hk-caption hk-muted">Based on your latest {data.scope.latestSessions} sessions at most. Scores include submitted answers; trends include completed interviews only.</p>
   {!data.counts.sessions?<section className="hk-panel hk-stack"><h2>Start with your first interview</h2><p className="hk-muted">Your scores and feedback will appear after you submit answers. There is no estimated or sample data.</p><div><Link to="/interview" className="hk-button">Start practicing <ArrowRight size={18}/></Link></div></section>:<>
   <div className="hk-grid">{[[CheckCircle2,'Completed interviews',data.counts.completed],[MessageSquare,'Submitted answers',data.counts.answers],[Clock,'Sessions in progress',data.counts.inProgress]].map(([Icon,label,value])=><section className="hk-panel hk-metric" key={label}><span className="hk-icon"><Icon size={24}/></span><span className="hk-display">{value}</span><span className="hk-muted">{label}</span></section>)}</div>
   <div className="hk-grid-2">{Object.entries(data.bySource).map(([key,g])=><section key={key} className="hk-panel hk-metric"><h2>{names[key]} average</h2><p className="hk-display">{score(g.averageScore)}</p><p className="hk-caption hk-muted">{g.scoredAnswers} scored answers {key==='rubric'&&data.counts.aiFallbackAnswers>0?'· includes '+data.counts.aiFallbackAnswers+' rubric fallback answers':''}</p>{g.averageScore!=null&&<ScoreBar value={g.averageScore} label={names[key]+' average'}/>}</section>)}</div>
   <section className="hk-panel hk-stack"><div className="hk-row hk-between"><div><h2>Score history &amp; topics</h2><p className="hk-caption hk-muted">Different scoring methods are shown separately.</p></div><div role="group" aria-label="Scoring method" className="hk-row" style={{gap:8}}>{Object.entries(names).map(([key,name])=><button key={key} type="button" aria-pressed={source===key} className={source===key?'hk-button':'hk-secondary'} onClick={()=>setSource(key)}>{name}</button>)}</div></div>
    <div className="hk-grid-2">
     <div className="hk-stack" style={{gap:8}}><h3>Completed session trend</h3><p className="hk-caption hk-muted">Last {data.scope.trendLimit} completed sessions with this score source, ordered by session start.</p>{group.trend.length?group.trend.map(item=><div key={item.id} className="hk-analytics-item"><div className="hk-row hk-between"><strong>{item.role}</strong><span className="hk-analytics-score">{score(item.averageScore)}</span></div><ScoreBar value={item.averageScore} label={item.role+' score on '+date(item.createdAt)}/><p className="hk-caption hk-muted">{date(item.createdAt)} · {item.answers} scored {item.answers===1?'answer':'answers'}</p></div>):<p className="hk-muted">Complete an interview with this score source to see a trend.</p>}</div>
     <div className="hk-stack" style={{gap:8}}><h3>Topic-level performance</h3><p className="hk-caption hk-muted">Up to {data.scope.topicLimit} topics, lowest average first. Small samples can vary a lot.</p>{group.topics.length?group.topics.map(item=><div key={item.topic} className="hk-analytics-item"><div className="hk-row hk-between"><strong>{item.topic}</strong><span className="hk-analytics-score">{score(item.averageScore)}</span></div><ScoreBar value={item.averageScore} label={item.topic+' average'}/><p className="hk-caption hk-muted">{item.answers} scored {item.answers===1?'answer':'answers'}</p></div>):<p className="hk-muted">No scored answers for this method yet.</p>}</div>
    </div>
   </section>
   <section className="hk-panel hk-stack"><div className="hk-row"><span className="hk-icon"><Target size={24}/></span><div><h2>Concepts to revisit</h2><p className="hk-caption hk-muted">Expected concepts not detected in saved answers. This is mention-based, not proof of a knowledge gap.</p></div></div>{data.conceptGaps.length?data.conceptGaps.map(item=><div className="hk-analytics-item hk-analytics-gap" key={JSON.stringify([item.topic,item.concept])}><div><strong>{item.concept}</strong><p className="hk-caption hk-muted">{item.topic}</p></div><span className="hk-chip">{item.count} {item.count===1?'answer':'answers'}</span></div>):<p className="hk-muted">No missing concept mentions recorded yet.</p>}<div><Link className="hk-secondary" to="/questions">Review question bank <ArrowRight size={18}/></Link></div></section>
   <p className="hk-caption hk-muted">{data.counts.sessions} total sessions in this window · {data.counts.ended} ended early. Practice scores are feedback, not an objective hiring or ability assessment.</p>
   </>}
  </>}
 </div>;
}
