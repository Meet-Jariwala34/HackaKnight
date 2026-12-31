import React,{useEffect,useRef,useState} from 'react';
import {Volume2,Send,History,ArrowRight,Loader2,Wifi,WifiOff} from 'lucide-react';
import api from '../api/axios';
import useVoiceInput from '../hooks/useVoiceInput';
import InterviewVoice from '../components/InterviewVoice';
import {Link} from 'react-router-dom';
import {createInterviewSocket,interviewRequest} from '../services/socket';

const fmt=s=>s===null||s===undefined?'—':s+'/10';
const modeLabel=mode=>mode==='ai'?'AI-assisted':'Concept rubric';
const sourceLabel=source=>source==='ai'?'AI feedback':source==='rubric_fallback'?'Local rubric · AI unavailable':'Concept rubric';

export default function MockInterview(){
 const socketRef=useRef(null);
 const [connected,setConnected]=useState(false),[jobs,setJobs]=useState([]),[jobId,setJobId]=useState(''),[mode,setMode]=useState('rubric'),[aiAvailable,setAiAvailable]=useState(false);
 const [history,setHistory]=useState([]),[session,setSession]=useState(null),[answer,setAnswer]=useState('');
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 const voice=useVoiceInput(text=>setAnswer(prev=>(prev+' '+text).trim().slice(0,4000)),session?.id+':'+session?.question?.id);
 const stopRecording=voice.reset;
 function cancelVoice(){try{window.speechSynthesis?.cancel();}catch{}}
 useEffect(()=>{
   let alive=true;
   const socket=createInterviewSocket();socketRef.current=socket;
   const update=async()=>{if(!alive)return;setConnected(true);setError('');try{const r=await interviewRequest(socket,'interview:list');if(alive){setHistory(r.sessions);setAiAvailable(r.aiAvailable);}}catch(e){if(alive)setError(e.message);}};
   socket.on('connect',update);socket.on('disconnect',()=>{if(alive)setConnected(false);});socket.on('connect_error',()=>{if(alive){setConnected(false);setError('Could not connect to interview service. Reconnect once the server is awake.');}});
   socket.connect();
   api.get('/jobs').then(({data})=>{if(alive){const rows=Array.isArray(data)?data:[];setJobs(rows);setJobId(String(rows[0]?.job_id||''));}}).catch(()=>{if(alive)setError('Target roles could not be loaded. Reload to retry.');});
   return()=>{alive=false;cancelVoice();socket.removeAllListeners();socket.disconnect();socketRef.current=null;};
 },[]);
 useEffect(()=>{stopRecording();cancelVoice();setAnswer('');},[session?.id,session?.question?.id]);
 async function refreshHistory(){const data=await interviewRequest(socketRef.current,'interview:list');setHistory(data.sessions);setAiAvailable(data.aiAvailable);}
 async function action(event,payload){
   if(busy)return;
   stopRecording();cancelVoice();setBusy(true);setError('');
   try{const next=await interviewRequest(socketRef.current,event,payload);setSession(next);try{await refreshHistory();}catch{/* the interview action is already saved */}}
   catch(e){setError(e.message||'Request failed. Retry or reload interview state.');}
   finally{setBusy(false);}
 }
 function speak(){if(!window.speechSynthesis||!session?.question)return;cancelVoice();const u=new SpeechSynthesisUtterance(session.question.prompt);u.lang='en-IN';window.speechSynthesis.speak(u);}
 const active=session?.status==='IN_PROGRESS',last=session?.turns?.at(-1);
 return <div className="hk-stack">
  <header className="hk-page-head"><div><h1>Mock interview</h1><p className="hk-muted">Practice technical answers and receive feedback after each question.</p></div><div className="hk-row">{connected?<span className="hk-chip hk-chip-success"><Wifi size={14}/> Connected</span>:<button className="hk-secondary" onClick={()=>socketRef.current?.connect()}><WifiOff size={16}/> Reconnect</button>}</div></header>
  {error&&<div role="alert" className="hk-alert hk-error">{error}</div>}
  <div className="hk-shell-grid">
   <div className="hk-stack">
   {!session?<section className="hk-panel hk-stack"><h2>Start a practice session</h2>
    <label className="hk-field">Target role<select value={jobId} onChange={e=>setJobId(e.target.value)} className="hk-input">{jobs.map(j=><option key={j.job_id} value={j.job_id}>{j.rols} — {j.company_name}</option>)}</select></label>
    <fieldset className="hk-stack" style={{gap:8}}><legend className="font-semibold mb-2">Evaluation method</legend>
     <label className="hk-row" style={{alignItems:'flex-start',padding:12,border:'1px solid var(--border)',borderRadius:6,flexWrap:'nowrap'}}><input type="radio" name="mode" checked={mode==='rubric'} onChange={()=>setMode('rubric')}/><span><strong>Concept rubric</strong><p className="hk-muted">Feedback based on expected technical concepts.</p></span></label>
     {aiAvailable&&<label className="hk-row" style={{alignItems:'flex-start',padding:12,border:'1px solid var(--border)',borderRadius:6,flexWrap:'nowrap'}}><input type="radio" name="mode" checked={mode==='ai'} onChange={()=>setMode('ai')}/><span><strong>AI-assisted evaluation</strong><p className="hk-muted">Your question and answer are sent to Groq. Avoid private information; concept feedback is used if the provider is unavailable.</p></span></label>}
    </fieldset>
    <div><button disabled={!jobId||busy||!connected} onClick={()=>action('interview:start',{jobId,mode})} className="hk-button">{busy?<Loader2 className="animate-spin" size={16}/>:<ArrowRight size={16}/>} Start or resume interview</button></div>
    <p className="hk-caption hk-muted">Five practice questions. An unfinished session resumes automatically.</p>
   </section>:<>
    <section className="hk-panel hk-stack hk-interview-question" style={{gap:16}}>
     <div className="hk-row hk-between"><span className="hk-muted">{session.role} · {modeLabel(session.mode)}</span>{active?<button disabled={busy||!connected||voice.active} className="hk-secondary" onClick={()=>action('interview:end',{id:session.id})}>End interview</button>:<span className="hk-chip hk-chip-success">{session.status==='COMPLETED'?'Completed':'Ended'}</span>}</div>
     <div className="hk-row hk-between"><span className="hk-caption hk-muted">{session.answered} of {session.total} answered</span><span className="hk-caption hk-muted">{Math.round(session.answered/session.total*100)}%</span></div>
     <div className="hk-progress-track" role="progressbar" aria-label="Interview completion" aria-valuenow={session.answered} aria-valuemin={0} aria-valuemax={session.total}><div className="hk-progress-fill" style={{width:session.answered/session.total*100+'%'}}/></div>
     {active&&session.question?<><p className="hk-label">Question {session.answered+1} of {session.total} · {session.question.topic}</p><h2 className="hk-interview-prompt">{session.question.prompt}</h2><div><button disabled={busy||voice.active} onClick={speak} className="hk-link"><Volume2 size={16}/> Read question aloud</button></div></>:<><h2>Session summary</h2><p className="hk-display">{fmt(session.averageScore)}</p><p className="hk-muted">Average practice score</p><div className="hk-row"><button onClick={()=>setSession(null)} className="hk-button">New interview</button><Link to="/analytics" className="hk-secondary">View progress</Link></div></>}
    </section>
    {active&&session.question&&<section className="hk-panel hk-stack" style={{gap:16}}>
     <label htmlFor="answer" className="font-semibold">Your answer</label>
     <InterviewVoice voice={voice} busy={busy} onStart={cancelVoice}/>
     <textarea id="answer" value={answer} maxLength={4000} onChange={e=>setAnswer(e.target.value)} disabled={busy} rows={7} placeholder="Type an answer or add a transcript. Review it before submitting." className="hk-input resize-y" style={{minHeight:160}}/>
     <div className="hk-row hk-between"><span className="hk-caption hk-muted">{answer.length}/4000 characters</span><button disabled={busy||!connected||voice.active||!!voice.draft||answer.trim().length<3} onClick={()=>action('interview:answer',{id:session.id,questionId:session.question.id,answer})} className="hk-button">{busy?<Loader2 className="animate-spin" size={16}/>:<Send size={16}/>} Submit answer</button></div>
    </section>}
    {last&&<section className="hk-panel hk-stack" style={{gap:16}}><div className="hk-row hk-between"><h2>Latest feedback</h2><strong className="hk-analytics-score">{fmt(last.score)}</strong></div><p className="hk-caption hk-muted">{sourceLabel(last.source)}</p><p>{last.feedback}</p><div className="hk-voice-caption"><p className="hk-label">Reference answer</p><p>{last.modelAnswer}</p></div></section>}
    {session.turns.length>0&&<section className="hk-panel hk-stack" style={{gap:16}}><h2>Answer history</h2><div className="hk-list">{session.turns.map((t,i)=><details key={t.questionId} className="hk-list-item"><summary className="font-semibold">{i+1}. {t.topic} · {fmt(t.score)}</summary><div className="hk-stack" style={{gap:8,marginTop:16}}><p className="font-semibold">{t.question}</p><p className="whitespace-pre-wrap">{t.answer}</p><p className="hk-muted">{t.feedback}</p><p className="hk-caption hk-muted">{sourceLabel(t.source)}</p><p>{t.modelAnswer}</p></div></details>)}</div></section>}
   </>}
   </div>
   <aside className="hk-panel hk-interview-sidebar hk-stack" style={{gap:16}}>
    <div className="hk-row hk-between"><h2>Interview history</h2><History size={18} className="hk-muted"/></div>
    {!history.length?<p className="hk-muted">Your saved sessions appear here.</p>:<div>{history.map(h=><button key={h.id} disabled={busy||!connected||voice.active||!!voice.draft} aria-current={session?.id===h.id} onClick={()=>action('interview:get',{id:h.id})} className="hk-history-button"><strong>{h.role}</strong><span className="hk-caption hk-muted">{h.status==='IN_PROGRESS'?'Resume':h.status==='COMPLETED'?'Completed':'Ended'} · {h.answered}/{h.total} · {fmt(h.averageScore)}</span></button>)}</div>}
    <Link to="/analytics" className="hk-link">View progress <ArrowRight size={16}/></Link>
    <p className="hk-caption hk-muted">Practice scores are feedback, not hiring decisions.</p>
   </aside>
  </div>
 </div>;
}
