const router=require('express').Router();
const multer=require('multer');
const requireAuth=require('../middleware/requireAuth');
const sessions=require('../services/interviewSessions');
const db=require('../config/db');
const {selectQuestions}=require('../services/interviewQuestions');
const speech=require('../services/transcription');
const upload=multer({storage:multer.memoryStorage(),limits:{fileSize:3*1024*1024,files:1,fields:0}});
const rate=new Map();let active=0;
router.use(requireAuth);
router.get('/history',async(req,res)=>{try{res.set('Cache-Control','no-store').json(await sessions.list(req.user));}catch{res.status(503).json({error:'Interview history unavailable.'});}});
router.get('/analytics',async(req,res)=>{
 try{return res.set('Cache-Control','no-store').json(await sessions.analytics(req.user));}
 catch{return res.status(503).json({error:'Interview analytics unavailable.'});}
});
router.get('/questions',async(req,res)=>{
 try{const id=String(req.query.jobId||'');if(!/^[1-9]\d{0,9}$/.test(id)||Number(id)>2147483647)return res.status(400).json({error:'Choose a valid role.'});
 const {rows:[job]}=await db.query('SELECT rols FROM job_table WHERE job_id=$1',[id]);if(!job)return res.status(404).json({error:'Role not found.'});
 return res.json({data:selectQuestions(job.rols).map(({id,topic,prompt,modelAnswer})=>({id,topic,prompt,modelAnswer}))});}catch{return res.status(503).json({error:'Question bank unavailable.'});}
});
router.get('/voice',(_,res)=>res.set('Cache-Control','no-store').json({cloudAvailable:speech.enabled()}));
router.post('/transcribe',(req,res,next)=>{
 if(!speech.enabled())return res.status(503).json({error:'Cloud transcription is not configured.'});
 let options;
 try{options=speech.validateOptions(req.query.mode,req.query.language);}catch(e){return res.status(400).json({error:e.message});}
 const now=Date.now();for(const [id,entry] of rate)if(entry.until<=now)rate.delete(id);
 const id=req.user.user_id,entry=rate.get(id)||{until:now+60000,count:0};
 if(entry.count>=4||active>=2||rate.size>=5000&&!rate.has(id))return res.status(429).json({error:'Voice service busy. Wait a minute.'});
 entry.count++;rate.set(id,entry);active++;
 let released=false,uploading=true;
 const release=()=>{if(!released){released=true;active--;}};
 req.once('aborted',()=>{if(uploading)release();});
 upload.single('audio')(req,res,async error=>{
  uploading=false;
  try{
    if(req.aborted)return;
    if(error)return res.status(error.code==='LIMIT_FILE_SIZE'?413:400).json({error:'Invalid audio upload (max 3 MB).'});
    const text=await speech.transcribe(req.file,fetch,options);return res.set('Cache-Control','no-store').json({text});
  }catch(e){return res.status(e.status||502).json({error:e.status?e.message:'Transcription failed.'});}finally{release();}
 });
});
module.exports=router;

