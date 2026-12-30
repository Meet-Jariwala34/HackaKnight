import React,{useEffect,useRef,useState} from 'react';
import {Mic,MicOff,Volume2,Send,History,ArrowRight,CheckCircle2,AlertCircle,Loader2,Wifi,WifiOff,MessageSquare,Brain,BookOpen} from 'lucide-react';
import api from '../api/axios';
import {createInterviewSocket,interviewRequest} from '../services/socket';

const fmt=s=>s===null||s===undefined?'—':s+'/10';
const modeLabel=mode=>mode==='ai'?'AI-assisted':'Concept rubric';
const sourceLabel=source=>source==='ai'?'AI feedback':source==='rubric_fallback'?'Local rubric · AI unavailable':'Concept rubric';

export default function MockInterview(){
 const socketRef=useRef(null),recognitionRef=useRef(null),startingRef=useRef(false),speechActive=useRef(false);
 const [connected,setConnected]=useState(false),[jobs,setJobs]=useState([]),[jobId,setJobId]=useState(''),[mode,setMode]=useState('rubric'),[aiAvailable,setAiAvailable]=useState(false);
 const [history,setHistory]=useState([]),[session,setSession]=useState(null),[answer,setAnswer]=useState(''),[interim,setInterim]=useState(''),[recording,setRecording]=useState(false);
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[speechError,setSpeechError]=useState('');
 const stopRecording=()=>{const r=recognitionRef.current;recognitionRef.current=null;speechActive.current=false;startingRef.current=false;try{r?.abort();}catch{}setRecording(false);setInterim('');};
 function cancelVoice(){try{window.speechSynthesis?.cancel();}catch{}}
 useEffect(()=>{
   let alive=true;
   const socket=createInterviewSocket();socketRef.current=socket;
   const update=async()=>{if(!alive)return;setConnected(true);setError('');try{const r=await interviewRequest(socket,'interview:list');if(alive){setHistory(r.sessions);setAiAvailable(r.aiAvailable);}}catch(e){if(alive)setError(e.message);}};
   socket.on('connect',update);socket.on('disconnect',()=>{if(alive)setConnected(false);});socket.on('connect_error',()=>{if(alive){setConnected(false);setError('Could not connect to interview service. Reconnect once the server is awake.');}});
   socket.connect();
   api.get('/jobs').then(({data})=>{if(alive){const rows=Array.isArray(data)?data:[];setJobs(rows);setJobId(String(rows[0]?.job_id||''));}}).catch(()=>{if(alive)setError('Target roles could not be loaded. Reload to retry.');});
   return()=>{alive=false;speechActive.current=false;startingRef.current=false;const r=recognitionRef.current;recognitionRef.current=null;try{r?.abort();}catch{}cancelVoice();socket.removeAllListeners();socket.disconnect();socketRef.current=null;};
 },[]);
 useEffect(()=>{stopRecording();cancelVoice();setAnswer('');setSpeechError('');},[session?.id,session?.question?.id]);
 async function refreshHistory(){const data=await interviewRequest(socketRef.current,'interview:list');setHistory(data.sessions);setAiAvailable(data.aiAvailable);}
 async function action(event,payload){
   if(busy)return;
   stopRecording();cancelVoice();setBusy(true);setError('');
   try{const next=await interviewRequest(socketRef.current,event,payload);setSession(next);try{await refreshHistory();}catch{/* the interview action is already saved */}}
   catch(e){setError(e.message||'Request failed. Retry or reload interview state.');}
   finally{setBusy(false);}
 }
 function startVoice(){
   if(recording||startingRef.current||busy||!session?.question)return;
   setSpeechError('');const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
   if(!Recognition){setSpeechError('Speech recognition is not supported by this browser. Type your answer below.');return;}
   const r=new Recognition();recognitionRef.current=r;startingRef.current=true;speechActive.current=true;
   r.lang='en-IN';r.continuous=true;r.interimResults=true;
   r.onstart=()=>{if(recognitionRef.current===r){startingRef.current=false;setRecording(true);}};
   r.onresult=event=>{
     if(recognitionRef.current!==r||!speechActive.current)return;
     let final='',partial='';
     for(let i=event.resultIndex;i<event.results.length;i++){const s=event.results[i][0].transcript;if(event.results[i].isFinal)final+=s+' ';else partial+=s;}
     if(final)setAnswer(prev=>(prev+' '+final).trim().slice(0,4000));setInterim(partial);
   };
   r.onerror=event=>{
     if(recognitionRef.current!==r)return;
     const messages={'not-allowed':'Microphone permission denied. Allow the microphone in browser site settings, reload, or type your answer.','service-not-allowed':'Speech service unavailable. Type your answer instead.','audio-capture':'No accessible microphone detected. Check the device or type your answer.','network':'Speech recognition network error. You can type your answer.'};
     if(event.error!=='aborted')setSpeechError(messages[event.error]||'Speech recognition stopped. You can retry or type your answer.');
     stopRecording();
   };
   r.onend=()=>{if(recognitionRef.current===r){recognitionRef.current=null;speechActive.current=false;startingRef.current=false;setRecording(false);setInterim('');}};
   try{r.start();}catch{stopRecording();setSpeechError('Microphone could not start. Type your answer below.');}
 }
 function finishVoice(){const r=recognitionRef.current;if(!r){stopRecording();return;}try{r.stop();}catch{stopRecording();}}
 function speak(){if(!window.speechSynthesis||!session?.question)return;stopRecording();cancelVoice();const u=new SpeechSynthesisUtterance(session.question.prompt);u.lang='en-IN';window.speechSynthesis.speak(u);}
 const active=session?.status==='IN_PROGRESS',last=session?.turns?.at(-1);
 return <div className="max-w-6xl mx-auto space-y-5">
   <header className="flex flex-wrap justify-between items-center gap-4"><div><h1 className="text-3xl font-extrabold text-slate-900">Mock interview</h1><p className="text-sm text-slate-500 mt-1">Practice technical answers, get feedback and track your progress.</p></div><div className="flex gap-2 items-center text-sm">{connected?<><Wifi size={18} className="text-emerald-600"/> Connected</>:<button className="border rounded-lg px-3 py-2 flex gap-2 items-center" onClick={()=>socketRef.current?.connect()}><WifiOff size={17}/> Reconnect</button>}</div></header>
   {error&&<div role="alert" className="bg-red-50 text-red-700 rounded-xl p-4 text-sm flex gap-2"><AlertCircle size={18} className="shrink-0"/>{error}</div>}
   <div className="grid lg:grid-cols-[minmax(0,1fr)_300px] gap-5 items-start">
    <div className="space-y-5">
    {!session?<section className="rounded-2xl bg-white border border-slate-200 p-6 space-y-5"><h2 className="text-xl font-bold">Start a practice session</h2><label className="block text-sm font-semibold">Target role<select value={jobId} onChange={e=>setJobId(e.target.value)} className="block w-full mt-2 p-3 rounded-xl border border-slate-200">{jobs.map(j=><option key={j.job_id} value={j.job_id}>{j.rols} — {j.company_name}</option>)}</select></label>
      <div className="space-y-2"><p className="text-sm font-semibold">Evaluation mode</p><label className="flex gap-3 items-start border rounded-xl p-3"><input type="radio" name="mode" checked={mode==='rubric'} onChange={()=>setMode('rubric')}/><span className="text-sm"><strong>Concept rubric</strong><br/><span className="text-slate-500">Local, transparent feedback based on expected technical concepts.</span></span></label>{aiAvailable&&<label className="flex gap-3 items-start border rounded-xl p-3"><input type="radio" name="mode" checked={mode==='ai'} onChange={()=>setMode('ai')}/><span className="text-sm"><strong>AI-assisted evaluation</strong><br/><span className="text-slate-500">Your answer and question are sent to Groq for evaluation. Do not include private information. Local feedback is used if the provider is unavailable.</span></span></label>}</div>
      <button disabled={!jobId||busy||!connected} onClick={()=>action('interview:start',{jobId,mode})} className="w-full bg-blue-600 text-white rounded-xl p-3.5 font-bold disabled:opacity-50 flex gap-2 justify-center items-center">{busy?<Loader2 className="animate-spin" size={18}/>:<ArrowRight size={18}/>} Start or resume interview</button><p className="text-xs text-slate-500">Five server-selected practice questions. An unfinished session resumes automatically.</p></section>:<>
      <section className="rounded-2xl p-5 sm:p-7 bg-slate-900 text-white space-y-4">
        <div className="flex flex-wrap justify-between gap-2 items-center"><span className="text-xs text-blue-200 font-semibold">{session.role} · {modeLabel(session.mode)}</span>{active?<button disabled={busy||!connected} className="border border-slate-600 px-3 py-2 rounded-lg text-xs" onClick={()=>action('interview:end',{id:session.id})}>End interview</button>:<span className="text-xs text-emerald-300">{session.status==='COMPLETED'?'Completed':'Ended'}</span>}</div>
        <div className="h-2 bg-slate-700 rounded-full"><div className="h-full bg-blue-400 rounded-full transition-all" style={{width:session.answered/session.total*100+'%'}}/></div>
        {active&&session.question?<><p className="text-sm text-slate-300">Question {session.answered+1} of {session.total} · {session.question.topic}</p><h2 className="text-xl sm:text-2xl font-semibold leading-relaxed">{session.question.prompt}</h2><button disabled={busy} onClick={speak} className="flex gap-2 items-center text-sm border border-slate-600 rounded-lg px-3 py-2"><Volume2 size={17}/> Read question aloud</button></>:<><h2 className="text-2xl font-bold">Session summary</h2><p className="text-slate-300">{session.answered} of {session.total} answered · Average {fmt(session.averageScore)}</p><button onClick={()=>setSession(null)} className="bg-blue-600 rounded-lg px-4 py-2 text-sm font-bold">New interview</button></>}
      </section>
      {active&&session.question&&<section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4"><div className="flex flex-wrap gap-3 justify-between items-center"><label htmlFor="answer" className="font-bold flex gap-2 items-center"><MessageSquare size={18}/> Your answer</label><button disabled={busy} onClick={recording?finishVoice:startVoice} className={'rounded-lg px-3 py-2 flex gap-2 items-center text-sm font-semibold '+(recording?'bg-red-100 text-red-700':'bg-blue-50 text-blue-700')}>{recording?<MicOff size={17}/>:<Mic size={17}/>} {recording?'Stop microphone':'Use microphone'}</button></div>
        {speechError&&<p role="status" className="text-sm text-amber-800 bg-amber-50 rounded-lg p-3">{speechError}</p>}{recording&&<p role="status" className="text-sm text-red-600">Listening… {interim}</p>}
        <textarea id="answer" value={answer} maxLength={4000} onChange={e=>setAnswer(e.target.value)} disabled={busy} rows={7} placeholder="Type your answer here, or use your microphone. Your transcript can be edited before submitting." className="w-full border rounded-xl p-3 text-sm bg-slate-50 resize-y"/>
        <div className="flex flex-wrap gap-2 justify-between items-center"><span className="text-xs text-slate-500">{answer.length}/4000 characters</span><button disabled={busy||!connected||recording||answer.trim().length<3} onClick={()=>action('interview:answer',{id:session.id,questionId:session.question.id,answer})} className="bg-blue-600 text-white font-bold text-sm rounded-xl px-4 py-3 flex gap-2 items-center disabled:opacity-50">{busy?<Loader2 className="animate-spin" size={17}/>:<Send size={17}/>} Submit answer</button></div></section>}
      {last&&<section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3"><div className="flex justify-between gap-2"><h3 className="font-bold flex gap-2 items-center"><Brain size={18} className="text-blue-600"/> Latest feedback</h3><span className="font-bold text-blue-700">{fmt(last.score)}</span></div><p className="text-xs text-slate-500">{sourceLabel(last.source)}</p><p className="text-sm text-slate-700">{last.feedback}</p><div className="bg-slate-50 rounded-lg p-3"><p className="text-xs font-bold text-slate-600">Reference answer</p><p className="text-sm mt-1">{last.modelAnswer}</p></div></section>}
      {session.turns.length>0&&<section className="bg-white rounded-2xl border p-5"><h3 className="font-bold flex gap-2 items-center"><BookOpen size={18}/> Answer history</h3><div className="mt-3 space-y-2">{session.turns.map((t,i)=><details key={t.questionId} className="border rounded-xl p-3"><summary className="cursor-pointer text-sm font-semibold">{i+1}. {t.topic} · {fmt(t.score)}</summary><div className="mt-3 text-sm space-y-2"><p className="font-medium">{t.question}</p><p className="whitespace-pre-wrap">{t.answer}</p><p className="text-slate-600">{t.feedback}</p><p className="text-xs text-slate-500">{sourceLabel(t.source)}</p><p className="text-slate-600">{t.modelAnswer}</p></div></details>)}</div></section>}
    </>}
    </div>
    <aside className="bg-white border rounded-2xl p-4 space-y-4"><h2 className="font-bold flex items-center gap-2"><History size={18}/> Interview history</h2>{!history.length?<p className="text-sm text-slate-500">Your completed and unfinished sessions appear here.</p>:history.map(h=><button key={h.id} disabled={busy||!connected} onClick={()=>action('interview:get',{id:h.id})} className={'text-left block w-full border rounded-xl p-3 hover:bg-slate-50 '+(session?.id===h.id?'border-blue-500 bg-blue-50':'border-slate-200')}><p className="text-sm font-semibold">{h.role}</p><p className="text-xs text-slate-500 mt-1">{h.status==='IN_PROGRESS'?'Resume':h.status==='COMPLETED'?'Completed':'Ended'} · {h.answered}/{h.total} · {fmt(h.averageScore)}</p></button>)}<p className="text-xs text-slate-500">Practice scores are not hiring decisions. Voice recognition depends on the browser and its speech service.</p></aside>
   </div>
 </div>;
}
