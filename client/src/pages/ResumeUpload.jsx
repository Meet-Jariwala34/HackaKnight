import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { FileUp, FileText, X, AlertCircle, Loader2, ShieldCheck, ArrowRight, Target } from 'lucide-react';
import api from '../api/axios';

export default function ResumeUpload() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const input = useRef(null);
  const [file, setFile] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [jobId, setJobId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  useEffect(() => {
    let alive = true;
    api.get('/jobs').then(({data}) => {
      if (!alive) return;
      const roles = Array.isArray(data) ? data : [];
      setJobs(roles);
      const chosen = roles.find(j => String(j.job_id) === params.get('job'));
      setJobId(String(chosen?.job_id || roles[0]?.job_id || ''));
    }).catch(() => { if (alive) setError('Unable to load target roles. Please reload and try again.'); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [params]);
  const job = jobs.find(j => String(j.job_id) === jobId);
  const selectFile = selected => {
    if (!selected || busy) return;
    setError('');
    if (!/\.pdf$/i.test(selected.name) || (selected.type && selected.type !== 'application/pdf')) { setError('Please select a PDF file.'); return; }
    if (selected.size === 0 || selected.size > 5 * 1024 * 1024) { setError('Select a non-empty PDF no larger than 5 MB.'); return; }
    setFile(selected);
  };
  async function submit(e) {
    e.preventDefault();
    if (!file || !jobId || busy) return;
    setBusy(true); setError('');
    try {
      const body = new FormData(); body.append('resume', file); body.append('targetJobId', jobId);
      const { data } = await api.post('/upload', body, { timeout: 25000 });
      navigate('/corrections', { state: { analysisId: data.data.id } });
    } catch (e) { setError(e.response?.data?.error || 'Unable to reach the analyzer. Please retry.'); }
    finally { setBusy(false); }
  }
  return <div className="max-w-6xl mx-auto space-y-6">
    <header><h1 className="text-3xl font-extrabold text-slate-900">Resume analyzer</h1><p className="text-sm text-slate-500 mt-2">Compare a text-based PDF with the skills required for your target role.</p></header>
    <form onSubmit={submit} className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-6 items-start">
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 shadow-sm space-y-6">
        <div><label htmlFor="target-job" className="text-sm font-bold text-slate-800 flex items-center gap-2"><Target size={17}/> Target role</label>
          <select id="target-job" value={jobId} onChange={e=>setJobId(e.target.value)} disabled={busy || loading} className="w-full border border-slate-200 rounded-xl p-3 mt-2 bg-slate-50 text-slate-900">
            <option value="">{loading ? 'Loading roles…' : 'Choose a role'}</option>
            {jobs.map(j => <option key={j.job_id} value={j.job_id}>{j.rols} — {j.company_name}{j.is_demo ? ' (practice)' : ''}</option>)}
          </select>
          {job && <div className="flex flex-wrap gap-2 mt-3">{(job.required_skills || []).map(s => <span key={s} className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-700">{s}</span>)}</div>}
        </div>
        <div><label className="text-sm font-bold text-slate-800">Resume PDF</label>
          <input ref={input} type="file" accept=".pdf,application/pdf" className="sr-only" aria-label="Choose PDF resume" disabled={busy} onChange={e=>{selectFile(e.target.files[0]); e.target.value='';}} />
          <div onDragOver={e=>{e.preventDefault();setDrag(true);}} onDragLeave={()=>setDrag(false)} onDrop={e=>{e.preventDefault();setDrag(false);selectFile(e.dataTransfer.files[0]);}} className={'mt-2 rounded-2xl border-2 border-dashed p-6 text-center '+(drag?'border-blue-500 bg-blue-50':'border-slate-200 bg-slate-50')}>
            {file ? <div className="flex items-center text-left gap-3"><FileText className="text-blue-600 shrink-0"/><div className="min-w-0 flex-1"><p className="font-bold truncate">{file.name}</p><p className="text-xs text-slate-500">{(file.size/1024).toFixed(1)} KB</p></div><button type="button" aria-label="Remove file" disabled={busy} onClick={()=>setFile(null)} className="p-2 text-slate-500 hover:text-red-600"><X size={18}/></button></div> :
              <button type="button" disabled={busy} onClick={()=>input.current.click()} className="flex w-full flex-col items-center gap-2 py-4 text-slate-700"><FileUp className="text-blue-600" size={32}/><strong>Choose or drop your PDF</strong><span className="text-xs text-slate-500">Maximum 5 MB · 15 pages</span></button>}
          </div>
        </div>
        {error && <div role="alert" className="flex gap-2 bg-red-50 p-3 rounded-xl text-red-700 text-sm"><AlertCircle size={18} className="shrink-0"/>{error}</div>}
        <button disabled={busy || !file || !jobId} className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-bold py-3.5 rounded-xl">{busy ? <><Loader2 className="animate-spin" size={18}/> Reading and analyzing PDF…</> : <>Analyze resume <ArrowRight size={18}/></>}</button>
      </div>
      <aside className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4"><h2 className="font-bold flex gap-2 items-center"><ShieldCheck className="text-emerald-600" size={20}/> How it works</h2>
        <ul className="text-sm text-slate-600 space-y-3 list-disc pl-4"><li>Uses the text contained in your PDF; scanned images are not supported.</li><li>Compares skill mentions with the selected role's requirements.</li><li>Saves only matching results and recommendations, not the raw PDF or text.</li><li>Score is an explainable skill-coverage estimate, not a hiring prediction.</li></ul>
        <button type="button" onClick={()=>navigate('/corrections')} className="text-blue-600 font-semibold text-sm">View analysis history →</button>
      </aside>
    </form>
  </div>;
}
