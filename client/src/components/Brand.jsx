import React from 'react';
import {Link} from 'react-router-dom';
import {Shield,Sparkles,Sun,Moon} from 'lucide-react';
import {useTheme} from '../context/ThemeContext';
export function Brand({to='/'}){return <Link to={to} className="hk-brand"><span className="hk-logo"><Shield size={24}/></span><span>HackaKnight<span style={{color:'var(--accent)'}}>.</span></span></Link>;}
export function ThemeToggle(){const {theme,toggle}=useTheme();return <button className="hk-icon-btn" onClick={toggle} aria-label={theme==='dark'?'Switch to light mode':'Switch to dark mode'} title={theme==='dark'?'Light mode':'Dark mode'}>{theme==='dark'?<Sun size={20}/>:<Moon size={20}/>}</button>;}
