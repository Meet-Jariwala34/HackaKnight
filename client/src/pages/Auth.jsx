import {useState} from 'react';
import {useNavigate,Link} from 'react-router-dom';
import {Eye,EyeOff,Loader2,ArrowLeft} from 'lucide-react';
import {useAuth} from '../context/AuthContext';
import {Brand,ThemeToggle} from '../components/Brand';
export default function Auth(){
 const {login,signup}=useAuth();const navigate=useNavigate();
 const [register,setRegister]=useState(false),[name,setName]=useState(''),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[show,setShow]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
 async function submit(e){e.preventDefault();if(busy)return;setBusy(true);setError('');try{if(register)await signup({name,email,password});else await login(email,password);navigate('/dashboard',{replace:true});}catch(e){setError(e.response?.data?.error||'Unable to reach the authentication service. Please retry.');}finally{setBusy(false);}}
 return <main className="hk-auth"><header className="hk-public-nav"><Brand/><ThemeToggle/></header>
  <div className="hk-public-body">
   <section className="hk-stack"><Link to="/" className="hk-link"><ArrowLeft size={16}/> Back to home</Link><h1 className="hk-public-title">Your interview practice workspace.</h1><p className="hk-public-copy">Keep resume analyses and interview history in your own account.</p></section>
   <form className="hk-panel hk-form" onSubmit={submit}>
    <div className="hk-stack" style={{gap:8}}><h2>{register?'Create an account':'Sign in'}</h2><p className="hk-muted">{register?'Get started with your personal practice history.':'Continue to your workspace.'}</p></div>
    {register&&<label className="hk-field">Full name<input className="hk-input" required maxLength={100} autoComplete="name" value={name} onChange={e=>setName(e.target.value)}/></label>}
    <label className="hk-field">Email address<input className="hk-input" type="email" required autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)}/></label>
    <label className="hk-field">Password<div className="hk-row" style={{flexWrap:'nowrap'}}><input className="hk-input" type={show?'text':'password'} required minLength={register?8:undefined} maxLength={72} autoComplete={register?'new-password':'current-password'} value={password} onChange={e=>setPassword(e.target.value)}/><button type="button" className="hk-icon-btn" aria-label={show?'Hide password':'Show password'} onClick={()=>setShow(s=>!s)}>{show?<EyeOff size={18}/>:<Eye size={18}/>}</button></div>{register&&<span className="hk-caption hk-muted">At least 8 characters, up to 72 bytes.</span>}</label>
    {error&&<p role="alert" className="hk-alert hk-error">{error}</p>}
    <button className="hk-button" disabled={busy}>{busy&&<Loader2 size={16} className="animate-spin"/>} {register?'Create account':'Sign in'}</button>
    <p className="hk-muted">{register?'Already registered? ':'New to HackaKnight? '}<button type="button" className="hk-link" disabled={busy} onClick={()=>{setRegister(v=>!v);setError('');}}>{register?'Sign in':'Create an account'}</button></p>
   </form>
  </div>
 </main>;
}
