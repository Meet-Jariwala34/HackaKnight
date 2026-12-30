import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Target, CheckCircle2, TriangleAlert, FileText, ArrowUpRight, Loader2, History } from 'lucide-react';
import api from '../api/axios';

export default function ResumeCorrections() {
  const navigate = useNavigate();
  const location = useLocation();
  const [history, setHistory] = useState([]);
  const [id, setId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    let alive = true;
    api.get('/upload/history').then(({data}) => {
      if (!alive) return;
      const rows = Array.isArray(data.data) ? data.data : [];
      setHistory(rows);
      setId(rows.find(r => r.id === location.state?.analysisId)?.id || rows[0]?.id || '');
    }).catch(e => { if (alive) setError(e.response?.data?.error || 'Could not load analysis history.'); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [location.state]);
  const result = history.find(r => r.id === id);
  const tags = (values, missing=false) => (values || []).length ? values.map((v,i)=><span key={i} className={'text-xs font-medium px-4 py-1.5 rounded-full '+(missing?'bg-amber-50 text-amber-800':'bg-emerald-50 text-emerald-800')}>{v}</span>) : <p className="text-sm text-slate-500">{missing ? 'No required skills missing.' : 'No required skill mentions found.'}</p>;
  return <div className="max-w-6xl mx-auto space-y-6">
    <header className="flex flex-wrap items-center justify-between gap-4"><div><h1 className="text-3xl font-extrabold text-slate-900">Resume insights</h1><p className="mt-2 text-sm text-slate-500">Your saved role-specific skill analysis and recommendations.</p></div><button onClick={()=>navigate('/upload')} className="bg-blue-600 rounded-xl text-white px-4 py-4 font-semibold text-sm flex gap-2 items-center"><FileText size={17}/> New analysis</button></header>
    {loading ? <div role="status" className="p-10 flex justify-center gap-2 text-slate-500"><Loader2 className="animate-spin"/> Loading your analyses…</div> : error ? <div role="alert" className="bg-red-50 rounded-xl p-6 text-red-700">{error}</div> : !result ?
      <div className="text-center p-12 bg-white rounded-2xl border border-slate-200"><FileText className="mx-auto text-slate-400" size={34}/><h2 className="font-bold text-lg mt-4">No analyses yet</h2><p className="text-slate-500 text-sm mt-2">Upload a PDF and select a target role to see real results.</p><button onClick={()=>navigate('/upload')} className="mt-4 text-blue-600 font-bold">Analyze a resume →</button></div> :
      <>
      <section className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-wrap gap-4 items-center justify-between">
        <div><p className="text-xs font-semibold text-slate-500 flex items-center gap-2"><Target size={15}/> Target role {result.isDemo?' · Practice role':''}</p><h2 className="text-xl font-bold mt-2">{result.targetRole}</h2><p className="text-sm text-slate-500">{result.company}</p></div>
        <div><label htmlFor="analysis-history" className="text-xs font-medium text-slate-500 flex gap-2 items-center"><History size={14}/> Analysis history</label><select id="analysis-history" className="border border-slate-200 rounded-lg p-2 mt-2 max-w-full text-sm" value={id} onChange={e=>setId(e.target.value)}>{history.map(r=><option key={r.id} value={r.id}>{new Date(r.createdAt).toLocaleDateString()} · {r.targetRole} · {r.atsScore}%</option>)}</select></div>
      </section>
      <div className="grid md:grid-cols-3 gap-6">
        <section className="bg-slate-900 text-white rounded-2xl p-6"><p className="text-sm text-slate-300">Skill coverage estimate</p><p className="text-5xl font-black mt-4">{result.atsScore}<span className="text-xl font-medium">%</span></p><div className="h-2 rounded-full bg-slate-700 mt-4"><div className="h-full rounded-full bg-blue-400" style={{width:Math.max(0,Math.min(100,result.atsScore))+'%'}}/></div><p className="text-xs text-slate-300 mt-4">{result.matchedSkills.length} of {result.matchedSkills.length+result.missingSkills.length} required skill mentions found. Not a hiring probability.</p></section>
        <section className="bg-white border border-slate-200 rounded-2xl p-6"><h3 className="font-bold flex gap-2 items-center"><CheckCircle2 className="text-emerald-600" size={18}/> Matched skills</h3><div className="flex gap-2 flex-wrap mt-4">{tags(result.matchedSkills)}</div></section>
        <section className="bg-white border border-slate-200 rounded-2xl p-6"><h3 className="font-bold flex gap-2 items-center"><TriangleAlert className="text-amber-600" size={18}/> Skills not found</h3><div className="flex gap-2 flex-wrap mt-4">{tags(result.missingSkills,true)}</div></section>
      </div>
      <section className="bg-white border border-slate-200 rounded-2xl p-6"><h3 className="font-bold text-lg">Recommended improvements</h3><ol className="space-y-4 mt-4">{result.suggestions.map((v,i)=><li key={i} className="flex gap-4 bg-slate-50 rounded-xl p-4 text-sm text-slate-700"><ArrowUpRight size={18} className="shrink-0 text-blue-600"/>{v}</li>)}</ol></section>
      </>
    }
  </div>;
}
