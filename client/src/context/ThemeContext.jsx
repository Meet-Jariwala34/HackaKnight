import {createContext,useContext,useEffect,useState} from 'react';
const Context=createContext(null);
function initialTheme(){
 try{const stored=localStorage.getItem('hk-theme');if(stored==='light'||stored==='dark')return stored;}catch{/* storage may be blocked */}
 return 'light';
}
export function ThemeProvider({children}){
 const [theme,setTheme]=useState(initialTheme);useEffect(()=>{document.documentElement.dataset.theme=theme;try{localStorage.setItem('hk-theme',theme);}catch{/* allow theme without persistence */}},[theme]);
 return <Context.Provider value={{theme,toggle:()=>setTheme(t=>t==='dark'?'light':'dark'),setTheme}}>{children}</Context.Provider>;
}
export function useTheme(){return useContext(Context);}
