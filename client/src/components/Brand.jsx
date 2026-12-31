import {Link} from 'react-router-dom';
import {Sun,Moon} from 'lucide-react';
import {useTheme} from '../context/ThemeContext';
export function Brand({to='/'}) {
 return <Link to={to} className="hk-brand"><span className="hk-logo" aria-hidden="true">HK</span><span>HackaKnight</span></Link>;
}
export function ThemeToggle(){
 const {theme,toggle}=useTheme();
 return <button className="hk-icon-btn" onClick={toggle} aria-label={theme==='dark'?'Switch to light mode':'Switch to dark mode'} title={theme==='dark'?'Light mode':'Dark mode'}>{theme==='dark'?<Sun size={18}/>:<Moon size={18}/>}</button>;
}
