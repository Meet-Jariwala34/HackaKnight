import React from 'react';
import {Routes,Route,Navigate,Outlet,Link,useLocation} from 'react-router-dom';
import {useAuth} from './context/AuthContext';
import {ThemeProvider} from './context/ThemeContext';
import ProtectedRoute from './components/ProtectedRoute';
import Sidebar from './components/Sidebar';
import {ThemeToggle} from './components/Brand';
import Landing from './pages/Landing';
import Auth from './pages/Auth';
import Dashboard from './pages/Dashboard';
import ResumeUpload from './pages/ResumeUpload';
import ResumeCorrections from './pages/ResumeCorrections';
import OpenJobs from './pages/OpenJobs';
import MockInterview from './pages/MockInterview';
import InterviewAnalytics from './pages/InterviewAnalytics';
import QuestionBank from './pages/QuestionBank';
import Account from './pages/Account';
const names={'/dashboard':'Overview','/upload':'Resume analyzer','/corrections':'Resume insights','/jobs':'Practice roles','/questions':'Question bank','/interview':'Mock interview','/analytics':'Interview progress','/account':'My account'};
function Layout(){const {user,logout}=useAuth();const location=useLocation();return <div className="hk-shell"><Sidebar onLogout={logout}/><div style={{minWidth:0}}><header className="hk-top"><span className="hk-muted">{names[location.pathname]||'Workspace'}</span><div className="hk-row"><ThemeToggle/><Link to="/account" className="hk-secondary" aria-label="My account"><span className="hk-logo" style={{width:32,height:32,borderRadius:8}}>{user?.name?.slice(0,1).toUpperCase()||'U'}</span><span className="hidden sm:inline">{user?.name||'Account'}</span></Link></div></header><main className="hk-content hk-enter" key={location.pathname}><Outlet/></main></div></div>;}
export default function App(){const {isAuthenticated,loading}=useAuth();return <ThemeProvider><Routes><Route path="/" element={<Landing/>}/><Route path="/auth" element={loading?<div role="status" className="hk-content">Checking session…</div>:isAuthenticated?<Navigate to="/dashboard" replace/>:<Auth/>}/><Route element={<ProtectedRoute><Layout/></ProtectedRoute>}><Route path="/dashboard" element={<Dashboard/>}/><Route path="/upload" element={<ResumeUpload/>}/><Route path="/corrections" element={<ResumeCorrections/>}/><Route path="/jobs" element={<OpenJobs/>}/><Route path="/questions" element={<QuestionBank/>}/><Route path="/interview" element={<MockInterview/>}/><Route path="/analytics" element={<InterviewAnalytics/>}/><Route path="/account" element={<Account/>}/></Route><Route path="*" element={<Navigate to="/" replace/>}/></Routes></ThemeProvider>;}
