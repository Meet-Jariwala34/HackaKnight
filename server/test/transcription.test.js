const test=require('node:test');
const assert=require('node:assert/strict');
const {enabled,transcribe}=require('../services/transcription');
const clip={mimetype:'audio/webm',buffer:Buffer.from([0x1a,0x45,0xdf,0xa3,1,2,3])};
test('voice transcription is disabled by default; opt-in validates file and provider output',async()=>{
 const oldEnabled=process.env.INTERVIEW_TRANSCRIPTION_ENABLED,oldKey=process.env.GROQ_API_KEY;
 try{
  delete process.env.INTERVIEW_TRANSCRIPTION_ENABLED;delete process.env.GROQ_API_KEY;
  assert.equal(enabled(),false);await assert.rejects(transcribe(clip),{status:503});
  process.env.INTERVIEW_TRANSCRIPTION_ENABLED='true';process.env.GROQ_API_KEY='test-only';
  assert.equal(enabled(),true);
  await assert.rejects(transcribe({mimetype:'audio/webm',buffer:Buffer.from('bad')}),{status:415});
  await assert.rejects(transcribe({mimetype:'audio/webm',buffer:Buffer.alloc(3*1024*1024+1)}),{status:413});
  const actual=await transcribe(clip,async(url,options)=>{assert.equal(url,'https://api.groq.com/openai/v1/audio/transcriptions');assert.equal(options.body.get('model'),'whisper-large-v3-turbo');assert.equal(options.body.get('file').size,clip.buffer.length);return {ok:true,json:async()=>({text:'  Test transcript  '})};});
  assert.equal(actual,'Test transcript');
  const hindi=await transcribe(clip,async(url,options)=>{
   assert.equal(url,'https://api.groq.com/openai/v1/audio/transcriptions');
   assert.equal(options.body.get('language'),'hi');return {ok:true,json:async()=>({text:'नमस्ते'})};
  },{mode:'transcribe',language:'hi'});assert.equal(hindi,'नमस्ते');
  const english=await transcribe(clip,async(url,options)=>{
   assert.equal(url,'https://api.groq.com/openai/v1/audio/translations');
   assert.equal(options.body.get('model'),'whisper-large-v3');
   assert.equal(options.body.has('language'),false);return {ok:true,json:async()=>({text:'Hello'})};
  },{mode:'translate',language:'gu'});assert.equal(english,'Hello');
  await assert.rejects(transcribe(clip,async()=>{throw Error('must not hit provider');},{mode:'invalid'}),{status:400});
  await assert.rejects(transcribe(clip,async()=>{throw Error('must not hit provider');},{language:'other'}),{status:400});
  await assert.rejects(transcribe(clip,async()=>({ok:false,status:429})),{status:429});
  await assert.rejects(transcribe(clip,async()=>({ok:true,json:async()=>({text:''})})),{status:422});
 }finally{if(oldEnabled===undefined)delete process.env.INTERVIEW_TRANSCRIPTION_ENABLED;else process.env.INTERVIEW_TRANSCRIPTION_ENABLED=oldEnabled;if(oldKey===undefined)delete process.env.GROQ_API_KEY;else process.env.GROQ_API_KEY=oldKey;}
});
