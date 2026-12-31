// Each result index can become final once during a SpeechRecognition run.
// Read all current provisional results; resultIndex can point past earlier drafts.
export function createSpeechCollector(){
 const committed=new Set();
 return results=>{
  const confirmed=[],draft=[];
  for(let i=0;i<results.length;i++){
   const result=results[i];
   const text=String(result?.[0]?.transcript||'').trim();
   if(result.isFinal){
    if(!committed.has(i)){committed.add(i);if(text)confirmed.push(text);}
   }else if(!committed.has(i)&&text)draft.push(text);
  }
  return {confirmed:confirmed.join(' '),draft:draft.join(' ')};
 };
}
export function browserVoiceCapabilities(scope){
 const secure=scope.isSecureContext===true;
 const native=secure&&typeof (scope.SpeechRecognition||scope.webkitSpeechRecognition)==='function';
 const microphone=secure&&typeof scope.navigator?.mediaDevices?.getUserMedia==='function';
 const recording=microphone&&typeof scope.MediaRecorder==='function';
 return {native,microphone,recording};
}
