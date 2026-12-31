import {useState,useEffect} from 'react';
import {NavLink,useLocation} from 'react-router-dom';
import {LayoutDashboard,FileUp,FileCheck,Briefcase,BookOpen,Mic,BarChart3,UserCircle,LogOut,Menu,X} from 'lucide-react';
import {Brand} from './Brand';
const groups=[
 {label:'Workspace',items:[['/dashboard','Overview',LayoutDashboard],['/jobs','Practice roles',Briefcase]]},
 {label:'Resume',items:[['/upload','Resume analyzer',FileUp],['/corrections','Resume insights',FileCheck]]},
 {label:'Interview',items:[['/questions','Question bank',BookOpen],['/interview','Mock interview',Mic],['/analytics','Interview progress',BarChart3]]},
 {label:'Settings',items:[['/account','My account',UserCircle]]}
];
export default function Sidebar({onLogout}){
 const [open,setOpen]=useState(false);const location=useLocation();useEffect(()=>setOpen(false),[location.pathname]);
 return <aside className="hk-side" data-open={open}><div className="hk-row hk-between"><Brand to="/dashboard"/><button aria-expanded={open} aria-controls="hk-navigation" aria-label={open?'Close menu':'Open menu'} className="hk-mobile hk-icon-btn" onClick={()=>setOpen(v=>!v)}>{open?<X size={20}/>:<Menu size={20}/>}</button></div>
  <nav id="hk-navigation" aria-label="Workspace" className="hk-nav">{groups.map(({label,items})=><div className="hk-nav-group" key={label}><span className="hk-nav-label">{label}</span>{items.map(([path,name,Icon])=><NavLink key={path} to={path} className={({isActive})=>isActive?'active':''}><Icon size={18} aria-hidden="true"/>{name}</NavLink>)}</div>)}</nav>
  <div className="hk-side-bottom"><button className="hk-secondary" onClick={onLogout}><LogOut size={16}/> Sign out</button></div>
 </aside>;
}
