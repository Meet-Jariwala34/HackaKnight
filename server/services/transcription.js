const enabled=()=>process.env.INTERVIEW_TRANSCRIPTION_ENABLED==='true' && !!process.env.GROQ_API_KEY;
const formats={'audio/webm':'webm','audio/ogg':'ogg','audio/mp4':'m4a','audio/wav':'wav','audio/x-wav':'wav'};
const fail=(status,message)=>Object.assign(new Error(message),{status});
const modes=new Set(['transcribe','translate']);
const languages=new Set(['en','hi','gu','auto']);
function validateOptions(mode='transcribe',language='en'){
 if(!modes.has(mode)||!languages.has(language))throw fail(400,'Choose a supported voice mode and language.');
 return {mode,language};
}
async function transcribe(file,request=fetch,options={}){
 const {mode,language}=validateOptions(options.mode,options.language);
 if(!enabled())throw fail(503,'Cloud transcription is not configured.');
 const type=file?.mimetype?.split(';')[0];
 if(!file?.buffer?.length||!formats[type])throw fail(415,'Record a supported audio clip.');
 if(file.buffer.length>3*1024*1024)throw fail(413,'Audio clip exceeds 3 MB.');
 const b=file.buffer;
 const valid=type==='audio/webm'?b.subarray(0,4).equals(Buffer.from([0x1a,0x45,0xdf,0xa3])):type==='audio/ogg'?b.subarray(0,4).toString()==='OggS':type==='audio/mp4'?b.subarray(4,8).toString()==='ftyp':b.subarray(0,4).toString()==='RIFF'&&b.subarray(8,12).toString()==='WAVE';
 if(!valid)throw fail(415,'Invalid audio format.');
 const form=new FormData();
 form.append('file',new Blob([b],{type}),'answer.'+formats[type]);form.append('model',mode==='translate'?'whisper-large-v3':'whisper-large-v3-turbo');form.append('response_format','json');
 if(mode==='transcribe'&&language!=='auto')form.append('language',language);
 const endpoint=mode==='translate'?'translations':'transcriptions';
 try{
  const response=await request('https://api.groq.com/openai/v1/audio/'+endpoint,{method:'POST',headers:{Authorization:'Bearer '+process.env.GROQ_API_KEY},body:form,signal:AbortSignal.timeout(18000),redirect:'error'});
  if(!response.ok)throw fail(response.status===429?429:502,'Transcription service could not process this clip. Please retry or type your answer.');
  const data=await response.json();
  if(typeof data.text!=='string'||!data.text.trim())throw fail(422,'No speech detected. Try again while speaking clearly.');
  return data.text.trim().slice(0,4000);
 }catch(error){if(error.status)throw error;throw fail(502,'Transcription service unavailable. Try again or type your answer.');}
}
module.exports={enabled,transcribe,validateOptions};
