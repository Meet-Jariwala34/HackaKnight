import {lazy,Suspense} from 'react';
import {Routes,Route,Navigate,Outlet,Link,useLocation} from 'react-router-dom';
import {ChevronRight} from 'lucide-react';
import {useAuth} from './context/AuthContext';
import {ThemeProvider} from './context/ThemeContext';
import ProtectedRoute from './components/ProtectedRoute';
import Sidebar from './components/Sidebar';
import {ThemeToggle} from './components/Brand';
import Landing from './pages/Landing';
const Auth=lazy(()=>import('./pages/Auth'));
const Dashboard=lazy(()=>import('./pages/Dashboard'));
const ResumeUpload=lazy(()=>import('./pages/ResumeUpload'));
const ResumeCorrections=lazy(()=>import('./pages/ResumeCorrections'));
const OpenJobs=lazy(()=>import('./pages/OpenJobs'));
const MockInterview=lazy(()=>import('./pages/MockInterview'));
const InterviewAnalytics=lazy(()=>import('./pages/InterviewAnalytics'));
const QuestionBank=lazy(()=>import('./pages/QuestionBank'));
const Account=lazy(()=>import('./pages/Account'));
const names={'/dashboard':'Overview','/upload':'Resume analyzer','/corrections':'Resume insights','/jobs':'Practice roles','/questions':'Question bank','/interview':'Mock interview','/analytics':'Interview progress','/account':'My account'};
function Loading(){return <p role="status" className="hk-muted" style={{padding:16}}>Loading workspace…</p>;}
function Layout(){
 const {user,logout}=useAuth();const location=useLocation();
 return <div className="hk-shell"><Sidebar onLogout={logout}/><div style={{minWidth:0}}>
  <header className="hk-top"><nav aria-label="Breadcrumb" className="hk-breadcrumb"><Link to="/dashboard">Workspace</Link><ChevronRight size={14} aria-hidden="true"/><strong aria-current="page">{names[location.pathname]||'Workspace'}</strong></nav>
  <div className="hk-row" style={{flexWrap:'nowrap'}}><ThemeToggle/><Link to="/account" className="hk-profile" aria-label="My account"><span className="hk-avatar">{user?.name?.slice(0,1).toUpperCase()||'U'}</span><span className="hk-profile-name">{user?.name||'Account'}</span></Link></div></header>
  <main className="hk-content" key={location.pathname}><Suspense fallback={<Loading/>}><Outlet/></Suspense></main>
 </div></div>;
}
export default function App(){
 const {isAuthenticated,loading}=useAuth();
 return <ThemeProvider><Suspense fallback={<Loading/>}><Routes>
  <Route path="/" element={<Landing/>}/><Route path="/auth" element={loading?<Loading/>:isAuthenticated?<Navigate to="/dashboard" replace/>:<Auth/>}/>
  <Route element={<ProtectedRoute><Layout/></ProtectedRoute>}>
   <Route path="/dashboard" element={<Dashboard/>}/><Route path="/upload" element={<ResumeUpload/>}/><Route path="/corrections" element={<ResumeCorrections/>}/><Route path="/jobs" element={<OpenJobs/>}/><Route path="/questions" element={<QuestionBank/>}/><Route path="/interview" element={<MockInterview/>}/><Route path="/analytics" element={<InterviewAnalytics/>}/><Route path="/account" element={<Account/>}/>
  </Route><Route path="*" element={<Navigate to="/" replace/>}/>
 </Routes></Suspense></ThemeProvider>;
}
