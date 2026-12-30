const { verifyToken }=require('../config/auth');
const db=require('../config/db');
const sessions=require('../services/interviewSessions');
async function authenticate(token) {
 if(typeof token!=='string'||token.length>4096)throw new Error('AUTH_REQUIRED');
 let claim;
 try{claim=verifyToken(token,'access');}catch{throw new Error('AUTH_REQUIRED');}
 const {rows:[user]}=await db.query('SELECT user_id,user_name,email,refresh_token FROM user_table WHERE user_id=$1',[claim.id]);
 if(!user?.refresh_token)throw new Error('AUTH_REQUIRED');
 return user;
}
module.exports=io=>{
 io.use(async(socket,next)=>{
   try{const user=await authenticate(socket.handshake.auth?.token);socket.data.userId=user.user_id;next();}
   catch{next(new Error('AUTH_REQUIRED'));}
 });
 io.on('connection',socket=>{
   const handlers={'interview:list':sessions.list,'interview:start':sessions.start,'interview:get':sessions.get,'interview:answer':sessions.answer,'interview:end':sessions.end};
   let requests=[],busy=false;
   for(const [event,handler] of Object.entries(handlers))socket.on(event,async(payload,ack)=>{
     if(typeof ack!=='function')return;
     if(!payload||typeof payload!=='object'||Array.isArray(payload))return ack({ok:false,code:'INVALID',error:'Invalid request.'});
     const now=Date.now();requests=requests.filter(t=>now-t<10000);
     if(requests.length>=12)return ack({ok:false,code:'RATE_LIMIT',error:'Too many requests. Wait a moment.'});
     requests.push(now);
     if(busy)return ack({ok:false,code:'BUSY',error:'A request is already being processed.'});
     busy=true;
     try {
       const user=await authenticate(payload.token);
       if(user.user_id!==socket.data.userId)throw new Error('AUTH_REQUIRED');
       const result=await handler(user,payload);
       ack({ok:true,data:result});
     } catch(error) {
       if(error.message==='AUTH_REQUIRED')ack({ok:false,code:'AUTH_REQUIRED',error:'Session expired. Reconnect or sign in.'});
       else if(error.public)ack({ok:false,code:error.code,error:error.message});
       else {console.error('Interview request failed:',error.code||'unknown');ack({ok:false,code:'UNAVAILABLE',error:'Interview service unavailable. Retry safely.'});}
     } finally {busy=false;}
   });
 });
};
