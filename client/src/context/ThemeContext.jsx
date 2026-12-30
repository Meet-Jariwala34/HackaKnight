import React,{createContext,useContext,useEffect,useState} from 'react';
const Context=createContext(null);
export function ThemeProvider({children}){const [theme,setTheme]=useState(()=>localStorage.getItem('hk-theme')==='light'?'light':'dark');useEffect(()=>{document.documentElement.dataset.theme=theme;localStorage.setItem('hk-theme',theme);},[theme]);return <Context.Provider value={{theme,toggle:()=>setTheme(t=>t==='dark'?'light':'dark'),setTheme}}>{children}</Context.Provider>;}
export function useTheme(){return useContext(Context);}
