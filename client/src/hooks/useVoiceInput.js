import {useState,useRef,useEffect,useCallback} from 'react';
import api from '../api/axios';
const messages={'not-allowed':'Microphone permission denied. Allow access in browser settings, then retry.','service-not-allowed':'Browser speech service is blocked. Try cloud transcription if enabled.','audio-capture':'No accessible microphone. Check the selected input device.','network':'Browser speech service could not connect. Try cloud transcription if enabled.','no-speech':'No speech detected. Speak clearly after the Listening indicator appears.','aborted':'Speech recognition was interrupted.'};
function micMessage(error){return ({NotAllowedError:'Microphone access denied. Allow it in the site settings and reload.',NotFoundError:'No microphone was found.',NotReadableError:'Microphone is unavailable or in use by another application.',SecurityError:'Microphone is blocked by the browser.'})[error?.name]||'Could not access your microphone.';}
export default function useVoiceInput(onText,questionKey){
 const [status,setStatus]=useState('idle'),[notice,setNotice]=useState(''),[interim,setInterim]=useState(''),[cloudAvailable,setCloudAvailable]=useState(false);
 const recognition=useRef(null),recorder=useRef(null),stream=useRef(null),timer=useRef(null),generation=useRef(0),append=useRef(onText);
 append.current=onText;
 const clearResources=useCallback(()=>{
  generation.current++;clearTimeout(timer.current);timer.current=null;
  const r=recognition.current;recognition.current=null;try{r?.abort();}catch{}
  const m=recorder.current;recorder.current=null;try{if(m&&m.state!=='inactive')m.stop();}catch{}
  stream.current?.getTracks().forEach(t=>t.stop());stream.current=null;
 },[]);
 const reset=useCallback(()=>{clearResources();setStatus('idle');setInterim('');},[clearResources]);
 useEffect(()=>{reset();setNotice('');return clearResources;},[questionKey,reset,clearResources]);
 useEffect(()=>{let alive=true;api.get('/interviews/voice').then(({data})=>{if(alive)setCloudAvailable(data.cloudAvailable===true);}).catch(()=>{});return()=>{alive=false;};},[]);
 async function checkMic(){
  if(!navigator.mediaDevices?.getUserMedia){setNotice('Microphone requires HTTPS and a supported browser.');return;}
  reset();setStatus('checking');setNotice('');const g=generation.current;
  try{const s=await navigator.mediaDevices.getUserMedia({audio:true});s.getTracks().forEach(t=>t.stop());if(g===generation.current){setNotice('Microphone access granted. Start dictation or cloud recording.');setStatus('idle');}}
  catch(e){if(g===generation.current){setNotice(micMessage(e));setStatus('idle');}}
 }
 function startBrowser(){
  const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!Recognition){setNotice('Browser dictation is unsupported here. Try cloud recording if enabled.');return;}
  reset();setNotice('');setStatus('starting');const g=generation.current;const r=new Recognition();recognition.current=r;let heard=false,failed=false,manual=false,partial='';
  r.lang='en-IN';r.continuous=true;r.interimResults=true;
  const current=()=>generation.current===g&&recognition.current===r;
  r.onstart=()=>{if(current()){clearTimeout(timer.current);setStatus('listening');}};
  r.onaudiostart=()=>{if(current()){clearTimeout(timer.current);setStatus('listening');}};
  r.onresult=e=>{if(!current())return;let final='';partial='';
   for(let i=e.resultIndex;i<e.results.length;i++){const part=e.results[i][0].transcript;if(e.results[i].isFinal)final+=part+' ';else partial+=part;}
   if(final.trim()){heard=true;append.current(final.trim());}setInterim(partial);
  };
  r.onerror=e=>{if(!current())return;failed=true;setNotice(messages[e.error]||'Browser dictation stopped. Try again or record using cloud transcription.');reset();};
  r.onend=()=>{if(!current())return;if(manual&&partial.trim()){heard=true;append.current(partial.trim());}reset();if(!failed&&!manual)setNotice(heard?'Dictation ended. Your text is preserved; start again to continue.':'Dictation ended before detecting speech. Check microphone permissions or use cloud transcription.');};
  r.finish=()=>{manual=true;setStatus('stopping');try{r.stop();}catch{reset();}clearTimeout(timer.current);timer.current=setTimeout(()=>{if(current())reset();},2500);};
  timer.current=setTimeout(()=>{if(current()){reset();setNotice('Browser dictation did not start. Check microphone permission or use cloud transcription.');}},12000);
  try{r.start();}catch{reset();setNotice('Browser dictation could not start. Check microphone permission or use cloud transcription.');}
 }
 async function startCloud(){
  if(!cloudAvailable||!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){setNotice('Cloud recording is unavailable on this browser or service.');return;}
  reset();setNotice('');setStatus('starting');const g=generation.current;
  try{
   const s=await navigator.mediaDevices.getUserMedia({audio:true});if(g!==generation.current){s.getTracks().forEach(t=>t.stop());return;}stream.current=s;
   const format=['audio/webm;codecs=opus','audio/ogg;codecs=opus','audio/mp4'].find(t=>MediaRecorder.isTypeSupported(t));if(!format)throw new Error('Unsupported format');
   const m=new MediaRecorder(s,{mimeType:format});recorder.current=m;let chunks=[],size=0;
   m.ondataavailable=e=>{if(g!==generation.current||!e.data.size)return;size+=e.data.size;if(size>3*1024*1024){reset();setNotice('Recording exceeds 3 MB. Record a shorter answer.');return;}chunks.push(e.data);};
   m.onerror=()=>{if(g===generation.current){reset();setNotice('Recording failed. Try again.');}};
   m.onstop=async()=>{if(g!==generation.current)return;clearTimeout(timer.current);s.getTracks().forEach(t=>t.stop());stream.current=null;recorder.current=null;
    const mime=m.mimeType.split(';')[0],blob=new Blob(chunks,{type:mime});chunks=[];if(!blob.size){reset();setNotice('No audio recorded.');return;}
    setStatus('transcribing');try{const data=new FormData();data.append('audio',blob,'answer.'+(mime==='audio/mp4'?'m4a':mime.split('/')[1]));const result=await api.post('/interviews/transcribe',data,{timeout:25000});if(g===generation.current){append.current(result.data.text);setNotice('Transcript added. Review it before submitting.');}}
    catch(e){if(g===generation.current)setNotice(e.response?.data?.error||'Transcription failed. Retry or type your answer.');}finally{if(g===generation.current)reset();}
   };
   m.start(250);setStatus('recording');timer.current=setTimeout(()=>{if(m.state==='recording')m.stop();},60000);
  }catch(e){if(g===generation.current){reset();setNotice(micMessage(e));}}
 }
 function stop(){if(recorder.current?.state==='recording'){setStatus('stopping');recorder.current.stop();}else if(recognition.current?.finish)recognition.current.finish();else reset();}
 return {status,notice,interim,cloudAvailable,checkMic,startBrowser,startCloud,stop,reset,active:status!=='idle'};
}
