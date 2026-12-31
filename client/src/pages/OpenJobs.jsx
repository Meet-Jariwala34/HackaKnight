import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import api from '../api/axios';
import {ArrowRight} from 'lucide-react';
export default function OpenJobs(){
 const [jobs,setJobs]=useState([]),[query,setQuery]=useState(''),[loading,setLoading]=useState(true),[error,setError]=useState('');
 useEffect(()=>{const c=new AbortController();api.get('/jobs',{signal:c.signal}).then(({data})=>{if(!c.signal.aborted)setJobs(Array.isArray(data)?data:[]);}).catch(()=>{if(!c.signal.aborted)setError('Practice roles could not be loaded.');}).finally(()=>{if(!c.signal.aborted)setLoading(false);});return()=>c.abort();},[]);
 const filtered=jobs.filter(j=>[j.rols,j.company_name,j.location,...(j.required_skills||[])].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
 return <div className="hk-stack"><header className="hk-page-head"><div><h1>Practice roles</h1><p className="hk-muted">Choose a target role to analyze your resume or study its required skills.</p></div></header>
  <label className="hk-field" style={{maxWidth:440}}>Search roles<input className="hk-input" type="search" placeholder="Search title or skill" value={query} onChange={e=>setQuery(e.target.value)}/></label>
  {error?<p role="alert" className="hk-alert hk-error">{error}</p>:loading?<p role="status">Loading roles…</p>:!filtered.length?<div className="hk-panel"><p className="hk-muted">No matching roles.</p></div>:
   <div className="hk-list">{filtered.map(job=><article className="hk-list-item hk-stack" style={{gap:16}} key={job.job_id}>
    <div className="hk-row hk-between"><div><h2>{job.rols}</h2><p className="hk-muted">{[job.company_name,job.location].filter(Boolean).join(' · ')}</p></div>{job.is_demo&&<span className="hk-chip">Practice role</span>}</div>
    {job.job_description&&<p className="hk-muted">{job.job_description}</p>}
    <div className="hk-row">{(job.required_skills||[]).map(s=><span className="hk-chip" key={s}>{s}</span>)}</div>
    <div className="hk-row"><Link to={'/upload?job='+job.job_id} className="hk-secondary">Analyze resume</Link><Link to={'/questions?job='+job.job_id} className="hk-link">Study questions <ArrowRight size={16}/></Link></div>
   </article>)}</div>}
 </div>;
}
