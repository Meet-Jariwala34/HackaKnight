import {useState,useRef,useEffect,useCallback} from 'react';
import api from '../api/axios';
import {browserVoiceCapabilities,createSpeechCollector} from '../lib/speechResults';
const messages={'not-allowed':'Microphone permission denied. Allow access in browser settings, then retry.','service-not-allowed':'Browser speech service is blocked. Try cloud recording if enabled.','audio-capture':'No accessible microphone. Check the selected input device.','network':'Browser speech service could not connect. Try cloud recording if enabled.','no-speech':'No speech detected. Speak clearly after the Listening indicator appears.','aborted':'Speech recognition was interrupted.','language-not-supported':'This browser cannot recognize the selected language. Try another language or cloud recording.'};
function micMessage(error){return ({NotAllowedError:'Microphone access denied. Allow it in the site settings and reload.',NotFoundError:'No microphone was found.',NotReadableError:'Microphone is unavailable or in use by another application.',SecurityError:'Microphone is blocked by the browser.'})[error?.name]||'Could not access or record from your microphone.';}
export const spokenLanguages=[['en-IN','English'],['hi-IN','Hindi'],['gu-IN','Gujarati']];
export default function useVoiceInput(onText,questionKey){
 const [status,setStatus]=useState('idle'),[notice,setNotice]=useState(''),[interim,setInterim]=useState(''),[draft,setDraft]=useState(''),[confirmed,setConfirmed]=useState(''),[cloudAvailable,setCloudAvailable]=useState(false),[language,setLanguage]=useState('en-IN'),[cloudMode,setCloudMode]=useState('transcribe'),[seconds,setSeconds]=useState(0);
 const recognition=useRef(null),recorder=useRef(null),stream=useRef(null),timer=useRef(null),ticker=useRef(null),request=useRef(null),generation=useRef(0),append=useRef(onText);
 append.current=onText;
 const capabilities=browserVoiceCapabilities(window);
 const clearResources=useCallback(()=>{
  generation.current++;clearTimeout(timer.current);clearInterval(ticker.current);timer.current=null;ticker.current=null;
  request.current?.abort();request.current=null;
  const r=recognition.current;recognition.current=null;try{r?.abort();}catch{}
  const m=recorder.current;recorder.current=null;try{if(m&&m.state!=='inactive')m.stop();}catch{}
  stream.current?.getTracks().forEach(t=>t.stop());stream.current=null;
 },[]);
 const finish=useCallback(()=>{clearResources();setStatus('idle');setInterim('');},[clearResources]);
 const reset=useCallback(()=>{finish();setDraft('');setConfirmed('');setNotice('');setSeconds(0);},[finish]);
 useEffect(()=>{reset();return clearResources;},[questionKey,reset,clearResources]);
 useEffect(()=>{const controller=new AbortController();api.get('/interviews/voice',{signal:controller.signal}).then(({data})=>{if(!controller.signal.aborted)setCloudAvailable(data.cloudAvailable===true);}).catch(()=>{});return()=>controller.abort();},[]);
 function accept(text){if(!text?.trim())return;const clean=text.trim();append.current(clean);setConfirmed(prev=>(prev+' '+clean).trim().slice(0,4000));}
 function useDraft(){accept(draft);setDraft('');setNotice('Draft inserted. Check the wording before submitting.');}
 function discardDraft(){setDraft('');setNotice('Draft discarded.');}
 async function checkMic(){
  if(!capabilities.microphone){setNotice('Microphone requires HTTPS and a supported browser.');return;}
  finish();setStatus('checking');setNotice('');const g=generation.current;
  try{const s=await navigator.mediaDevices.getUserMedia({audio:true});s.getTracks().forEach(t=>t.stop());if(g===generation.current){setNotice('Microphone access granted. Start live dictation or cloud recording.');setStatus('idle');}}
  catch(e){if(g===generation.current){setNotice(micMessage(e));setStatus('idle');}}
 }
 function startBrowser(){
  if(!capabilities.native){setNotice('Live dictation is unsupported here. Try cloud recording or typing.');return;}
  if(draft){setNotice('Insert or discard the unconfirmed draft before starting again.');return;}
  finish();setConfirmed('');setNotice('');setStatus('starting');const g=generation.current;
  const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
  let r;
  try{r=new Recognition();}catch{finish();setNotice('Browser dictation could not initialize. Try cloud recording or typing.');return;}
  recognition.current=r;let heard=false,manual=false,partial='';
  const collector=createSpeechCollector();
  r.lang=language;r.continuous=true;r.interimResults=true;
  const current=()=>generation.current===g&&recognition.current===r;
  const end=(message)=>{if(!current())return;if(partial.trim())setDraft(partial);finish();setNotice(message+(partial.trim()?' An unconfirmed draft is available below.':''));};
  r.onstart=()=>{if(current()){clearTimeout(timer.current);setStatus('listening');}};
  r.onaudiostart=()=>{if(current()){clearTimeout(timer.current);setStatus('listening');}};
  r.onresult=e=>{if(!current())return;const result=collector(e.results);partial=result.draft;
   if(result.confirmed){heard=true;accept(result.confirmed);}setInterim(partial);
  };
  r.onerror=e=>end(messages[e.error]||'Live dictation stopped unexpectedly. Try again or record with cloud transcription.');
  r.onend=()=>end(manual?'Dictation stopped. Review your answer.':heard?'Dictation ended. Your confirmed words are preserved. Restart to continue.':'Dictation ended before detecting speech. Check microphone access or try cloud recording.');
  r.finish=()=>{if(!current())return;manual=true;setStatus('stopping');clearTimeout(timer.current);timer.current=setTimeout(()=>end('Dictation stopped. Review your answer.'),2500);try{r.stop();}catch{end('Dictation stopped. Review your answer.');}};
  timer.current=setTimeout(()=>end('Live dictation did not start. Check microphone permissions or try cloud recording.'),12000);
  try{r.start();}catch{end('Live dictation could not start. Try cloud recording or typing.');}
 }
 async function startCloud(mode='transcribe'){
  if(!cloudAvailable||!capabilities.recording){setNotice('Cloud recording is unavailable on this browser or service.');return;}
  if(draft){setNotice('Insert or discard the unconfirmed draft before starting again.');return;}
  finish();setNotice('');setSeconds(0);setConfirmed('');setCloudMode(mode);setStatus('starting');const g=generation.current;
  try{
   const s=await navigator.mediaDevices.getUserMedia({audio:true});if(g!==generation.current){s.getTracks().forEach(t=>t.stop());return;}stream.current=s;
   const formats=['audio/webm;codecs=opus','audio/webm','audio/ogg;codecs=opus','audio/ogg','audio/mp4'];
   const format=typeof MediaRecorder.isTypeSupported==='function'?formats.find(t=>MediaRecorder.isTypeSupported(t)):undefined;
   const m=format?new MediaRecorder(s,{mimeType:format}):new MediaRecorder(s);recorder.current=m;let chunks=[],size=0;
   m.ondataavailable=e=>{if(g!==generation.current||!e.data.size)return;size+=e.data.size;if(size>3*1024*1024){finish();setNotice('Recording exceeds 3 MB. Record a shorter answer.');return;}chunks.push(e.data);};
   m.onerror=()=>{if(g===generation.current){finish();setNotice('Recording failed. Try again.');}};
   m.onstop=async()=>{if(g!==generation.current)return;clearTimeout(timer.current);clearInterval(ticker.current);s.getTracks().forEach(t=>t.stop());stream.current=null;recorder.current=null;
    const mime=(m.mimeType||chunks[0]?.type||'').split(';')[0];
    if(!['audio/webm','audio/ogg','audio/mp4','audio/wav','audio/x-wav'].includes(mime)){finish();setNotice('This browser produced an unsupported audio format. Try live dictation or typing.');return;}
    const blob=new Blob(chunks,{type:mime});chunks=[];if(!blob.size){finish();setNotice('No audio recorded.');return;}
    setStatus('transcribing');const controller=new AbortController();request.current=controller;
    try{const data=new FormData();data.append('audio',blob,'answer.'+(mime==='audio/mp4'?'m4a':mime==='audio/x-wav'?'wav':mime.split('/')[1]));const result=await api.post('/interviews/transcribe',data,{params:{mode,language:language.split('-')[0]},timeout:25000,signal:controller.signal});if(g===generation.current){accept(result.data.text);setNotice(mode==='translate'?'English translation added. Review technical terminology before submitting.':'Transcript added. Review it before submitting.');}}
    catch(e){if(g===generation.current)setNotice(e.response?.data?.error||'Audio processing failed. Retry or type your answer.');}finally{if(g===generation.current)finish();}
   };
   m.start(250);setStatus('recording');const started=Date.now();ticker.current=setInterval(()=>{if(g===generation.current)setSeconds(Math.min(60,Math.floor((Date.now()-started)/1000)));},1000);timer.current=setTimeout(()=>{if(g===generation.current&&m.state==='recording'){setStatus('stopping');m.stop();}},60000);
  }catch(e){if(g===generation.current){finish();setNotice(micMessage(e));}}
 }
 function stop(){if(recorder.current?.state==='recording'){setStatus('stopping');recorder.current.stop();}else if(recognition.current?.finish)recognition.current.finish();else if(status!=='stopping'){finish();setNotice('Voice operation cancelled. Confirmed text is preserved.');}}
 return {status,notice,interim,draft,confirmed,cloudAvailable,capabilities,language,setLanguage,cloudMode,seconds,checkMic,startBrowser,startCloud,stop,reset,useDraft,discardDraft,active:status!=='idle'};
}
