import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {ArrowRight} from 'lucide-react';
import {useAuth} from '../context/AuthContext';
import api from '../api/axios';
const date=value=>value?new Date(value).toLocaleDateString(undefined,{month:'short',day:'numeric'}):'—';
const statusLabel=status=>status==='IN_PROGRESS'?'In progress':status==='COMPLETED'?'Completed':'Ended';
export default function Dashboard(){
 const {user}=useAuth();
 const [data,setData]=useState({analyses:[],sessions:[]}),[loading,setLoading]=useState(true),[errors,setErrors]=useState([]);
 useEffect(()=>{
  const c=new AbortController();
  Promise.allSettled([api.get('/upload/history',{signal:c.signal}),api.get('/interviews/history',{signal:c.signal})]).then(([a,i])=>{
   if(c.signal.aborted)return;
   setData({analyses:a.status==='fulfilled'&&Array.isArray(a.value.data.data)?a.value.data.data:[],sessions:i.status==='fulfilled'&&Array.isArray(i.value.data.sessions)?i.value.data.sessions:[]});
   setErrors([a.status==='rejected'?'Resume history':null,i.status==='rejected'?'Interview history':null].filter(Boolean));setLoading(false);
  });return()=>c.abort();
 },[]);
 const latest=data.analyses[0],complete=data.sessions.filter(s=>s.status==='COMPLETED'),active=data.sessions.find(s=>s.status==='IN_PROGRESS');
 const stats=[['Resume analyses',errors.includes('Resume history')?'—':data.analyses.length,'Recent saved analyses'],['Completed interviews',errors.includes('Interview history')?'—':complete.length,'Recent saved sessions'],['Latest skill coverage',latest?latest.atsScore+'%':'—',latest?latest.targetRole:'No analysis yet']];
 return <div className="hk-stack">
  <header className="hk-page-head"><div><h1>Overview</h1><p className="hk-muted">Welcome back, {user?.name?.split(' ')[0]||'there'}. Pick up your preparation where you left off.</p></div><div className="hk-row"><Link to="/upload" className="hk-secondary">Analyze resume</Link><Link to="/interview" className="hk-button">{active?'Resume interview':'Start interview'} <ArrowRight size={16}/></Link></div></header>
  {loading?<p role="status" className="hk-muted">Loading your activity…</p>:<>
   {errors.length>0&&<p role="alert" className="hk-alert">Could not load {errors.join(' and ')}.</p>}
   <section className="hk-metrics" aria-label="Recent activity metrics">{stats.map(([label,value,note])=><div className="hk-metric" key={label}><p className="hk-muted">{label}</p><p className="hk-display">{value}</p><p className="hk-caption hk-muted">{note}</p></div>)}</section>
  </>}
  <section className="hk-panel hk-stack">
   <div className="hk-row hk-between"><h2>Interview activity</h2><Link className="hk-link" to="/analytics">View progress <ArrowRight size={16}/></Link></div>
   {errors.includes('Interview history')?<p className="hk-muted">Interview history is unavailable.</p>:data.sessions.length?<div className="hk-table-scroll"><table className="hk-table"><thead><tr><th scope="col">Role</th><th scope="col">Started</th><th scope="col">Status</th><th scope="col">Score</th></tr></thead><tbody>{data.sessions.slice(0,5).map(s=><tr key={s.id}><td><strong>{s.role}</strong><p className="hk-caption hk-muted">{s.answered}/{s.total} answers</p></td><td>{date(s.createdAt)}</td><td><span className={'hk-chip '+(s.status==='COMPLETED'?'hk-chip-success':'')}>{statusLabel(s.status)}</span></td><td>{s.averageScore==null?'—':s.averageScore+'/10'}</td></tr>)}</tbody></table></div>:<p className="hk-muted">{loading?'Loading…':'No saved interviews yet. Start a practice session to see your activity.'}</p>}
  </section>
  <section className="hk-panel hk-stack">
   <div className="hk-row hk-between"><h2>Resume analyses</h2><Link className="hk-link" to="/corrections">View history <ArrowRight size={16}/></Link></div>
   {errors.includes('Resume history')?<p className="hk-muted">Resume history is unavailable.</p>:data.analyses.length?<div className="hk-table-scroll"><table className="hk-table"><thead><tr><th scope="col">Target role</th><th scope="col">Date</th><th scope="col">Coverage</th></tr></thead><tbody>{data.analyses.slice(0,5).map(a=><tr key={a.id}><td><strong>{a.targetRole}</strong></td><td>{date(a.createdAt)}</td><td>{a.atsScore}%</td></tr>)}</tbody></table></div>:<p className="hk-muted">{loading?'Loading…':'No saved analyses yet. Analyze a PDF resume to get started.'}</p>}
  </section>
  <section className="hk-row hk-between"><div><h2>Prepare for your next session</h2><p className="hk-muted">Review role-specific technical questions.</p></div><Link to="/questions" className="hk-link">Question bank <ArrowRight size={16}/></Link></section>
 </div>;
}
