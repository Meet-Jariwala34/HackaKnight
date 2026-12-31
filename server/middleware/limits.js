const {createHash}=require('node:crypto');
// Fixed window, bounded memory and no dependence on spoofable proxy headers.
// This is an instance-local safety net, not a distributed abuse prevention system.
function createWindowLimiter({limit,windowMs,maxKeys=5000,now=Date.now}){
 const entries=new Map();let sweepAt=0;
 return key=>{
  const time=now();
  if(time>=sweepAt){for(const [k,v] of entries)if(v.until<=time)entries.delete(k);sweepAt=time+Math.min(windowMs,10000);}
  let entry=entries.get(key);
  if(entry&&entry.until<=time){entries.delete(key);entry=undefined;}
  if(!entry){
   if(entries.size>=maxKeys)return {allowed:false,retryAfter:Math.ceil(windowMs/1000)};
   entry={count:0,until:time+windowMs};entries.set(key,entry);
  }
  if(entry.count>=limit)return {allowed:false,retryAfter:Math.max(1,Math.ceil((entry.until-time)/1000))};
  entry.count++;return {allowed:true};
 };
}
function reject(res,retryAfter){return res.set('Retry-After',String(retryAfter)).status(429).json({error:'Too many requests. Please wait and retry.'});}
function rateLimit(options,keyFor){
 const take=createWindowLimiter(options);
 return (req,res,next)=>{const result=take(keyFor(req));if(!result.allowed)return reject(res,result.retryAfter);next();};
}
function concurrencyGate(max){
 let active=0;
 return (req,res,next)=>{
  if(active>=max)return reject(res,5);
  active++;let released=false;
  const release=()=>{if(!released){released=true;active--;}};
  res.once('finish',release);res.once('close',release);
  next();
 };
}
const emailKey=req=>{
 const email=typeof req.body?.email==='string'&&req.body.email.length<=254?req.body.email.trim().toLowerCase():'invalid';
 return createHash('sha256').update(email).digest('hex');
};
module.exports={createWindowLimiter,rateLimit,concurrencyGate,emailKey};
