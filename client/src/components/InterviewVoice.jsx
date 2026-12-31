import React from 'react';
import {Mic,MicOff,Languages,AudioLines} from 'lucide-react';
import {spokenLanguages} from '../hooks/useVoiceInput';

const statuses={checking:'Checking microphone…',starting:'Waiting for microphone…',listening:'Listening — speak now',recording:'Recording',stopping:'Finishing…',transcribing:'Processing audio…'};
export default function InterviewVoice({voice,busy,onStart}){
 const {capabilities,cloudAvailable,status,active}=voice;
 const cloud=capabilities.recording&&cloudAvailable;
 const canStart=!busy&&!active&&!voice.draft;
 const begin=fn=>()=>{onStart();fn();};
 return <section aria-label="Voice answer tools" className="hk-voice">
  <div className="hk-row hk-between">
   <div className="hk-row" style={{gap:8}}><AudioLines size={20} aria-hidden="true"/><strong>Voice input</strong><span className="hk-chip">{capabilities.native?'Live dictation available':cloud?'Cloud recording available':'Typing available'}</span></div>
   {capabilities.microphone&&!active&&<button type="button" disabled={busy} className="hk-secondary" onClick={begin(voice.checkMic)}>Check mic</button>}
  </div>
  {(capabilities.native||cloud)&&<label className="hk-field">Spoken language<select className="hk-input" disabled={active||busy} value={voice.language} onChange={e=>voice.setLanguage(e.target.value)}>{spokenLanguages.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>}
  {active?<div className="hk-row hk-between"><span role="status" className="hk-voice-status"><span className="hk-voice-dot" data-active={status==='listening'||status==='recording'}/>{status==='recording'?('Recording · '+voice.seconds+' / 60 seconds'):status==='transcribing'&&voice.cloudMode==='translate'?'Translating into English…':statuses[status]}</span><button type="button" disabled={status==='stopping'} className="hk-secondary" onClick={voice.stop}><MicOff size={18}/>{status==='transcribing'?'Cancel processing':status==='checking'||status==='starting'?'Cancel':status==='stopping'?'Finishing…':'Stop recording'}</button></div>:
  <div className="hk-row">
   {capabilities.native&&<button type="button" disabled={!canStart} className="hk-button" onClick={begin(voice.startBrowser)}><Mic size={18}/> Live dictation</button>}
   {cloud&&<><button type="button" disabled={!canStart} className="hk-secondary" onClick={begin(()=>voice.startCloud('transcribe'))}><Mic size={18}/> Record &amp; transcribe</button><button type="button" disabled={!canStart} className="hk-secondary" onClick={begin(()=>voice.startCloud('translate'))}><Languages size={18}/> Record &amp; translate to English</button></>}
  </div>}
  {voice.notice&&<p role="status" className="hk-alert">{voice.notice}</p>}
  {(status==='listening'||voice.interim||voice.confirmed)&&<div className="hk-voice-caption">
   <div className="hk-row hk-between"><strong>Transcript preview</strong><span className="hk-caption hk-muted">Confirmed words are added to your answer</span></div>
   <p className="hk-voice-text">{voice.confirmed||<span className="hk-muted">Waiting for speech…</span>} {voice.interim&&<span className="hk-voice-draft">{voice.interim}</span>}</p>
   {voice.interim&&<p className="hk-caption hk-muted">Highlighted words are provisional and may change.</p>}
  </div>}
  {voice.draft&&<div className="hk-voice-caption"><strong>Unconfirmed draft</strong><p className="hk-voice-text">{voice.draft}</p><div className="hk-row"><button type="button" className="hk-button" onClick={voice.useDraft}>Insert draft</button><button type="button" className="hk-secondary" onClick={voice.discardDraft}>Discard</button></div></div>}
  {!capabilities.native&&<p className="hk-caption hk-muted">Live recognition is not supported in this browser or context. {cloud?'Use cloud recording instead.':'Type your answer below.'}</p>}
  {capabilities.native&&<p className="hk-caption hk-muted">Live dictation may use your browser’s speech service. Language support varies by browser.</p>}
  {cloud&&<p className="hk-caption hk-muted">Cloud recording sends up to 60 seconds of audio to Groq only when selected. Translation runs after recording, not while speaking.</p>}
  {voice.language!=='en-IN'&&<p className="hk-caption hk-muted">For English technical questions and concept scoring, review or translate your answer into English before submitting.</p>}
 </section>;
}
