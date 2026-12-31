import {Link} from 'react-router-dom';
import {ArrowRight,FileText,BookOpen,Mic} from 'lucide-react';
import {Brand,ThemeToggle} from '../components/Brand';
import {useAuth} from '../context/AuthContext';
export default function Landing(){
 const {isAuthenticated}=useAuth();const link=isAuthenticated?'/dashboard':'/auth';
 return <main className="hk-landing">
  <header className="hk-public-nav"><Brand/><div className="hk-row"><ThemeToggle/><Link to={link} className="hk-secondary">{isAuthenticated?'Open workspace':'Sign in'}</Link></div></header>
  <div className="hk-public-body">
   <section className="hk-stack">
    <h1 className="hk-public-title">Practice for technical interviews with clarity.</h1>
    <p className="hk-public-copy">Analyze your resume against a target role, prepare with focused questions and review your interview performance in one workspace.</p>
    <div className="hk-row"><Link to={link} className="hk-button">{isAuthenticated?'Open workspace':'Start practicing'} <ArrowRight size={18}/></Link></div>
   </section>
   <section className="hk-panel hk-landing-preview" aria-label="Example interview workflow">
    <div className="hk-example-header"><strong>Technical interview</strong><span className="hk-caption hk-muted">Example question</span></div>
    <div className="hk-stack" style={{gap:8}}><p className="hk-caption hk-muted">Frontend development · React</p><p className="hk-example-question">How do you manage asynchronous data and state in a React application?</p></div>
    <div className="hk-example-answer"><span className="hk-caption hk-muted">Example answer</span><p>Use state to represent loading, errors and the resolved data. Clean up asynchronous effects to prevent stale updates.</p></div>
    <div className="hk-row hk-between"><span className="hk-muted">Practice by voice or typing.</span><span className="hk-chip">Concept-based feedback</span></div>
   </section>
  </div>
  <section className="hk-landing-features" aria-label="Practice tools">
   {[[FileText,'Resume analysis','Compare skills in a PDF with the requirements of a practice role.'],[BookOpen,'Role-specific questions','Review concepts and reference answers before a session.'],[Mic,'Interview practice','Respond by voice or typing and review saved feedback.']].map(([Icon,title,desc])=><article className="hk-feature" key={title}><Icon size={22} style={{color:'var(--accent)'}} aria-hidden="true"/><h2>{title}</h2><p className="hk-muted">{desc}</p></article>)}
  </section>
 </main>;
}
