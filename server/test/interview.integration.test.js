const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const {Server}=require('socket.io');
const {io}=require('socket.io-client');
const {generateTokens}=require('../config/auth');

test('Socket.IO interviews authenticate, isolate accounts, and persist/resume idempotently',async()=>{
 const {PGlite}=await import('@electric-sql/pglite');
 const db=new PGlite();
 process.env.ACCESS_TOKEN_SECRET='interview-test-access-'.repeat(3);
 process.env.REFRESH_TOKEN_SECRET='interview-test-refresh-'.repeat(3);
 process.env.INTERVIEW_AI_ENABLED='false';
 await db.exec('create role anon; create role authenticated;');
 await db.exec(fs.readFileSync(path.join(__dirname,'../database/bootstrap.sql'),'utf8'));
 const users=[{user_id:1,user_name:'Local One',email:'one@example.invalid'},{user_id:2,user_name:'Local Two',email:'two@example.invalid'}],tokens=users.map(generateTokens);
 for(let i=0;i<2;i++)await db.query('INSERT INTO user_table(user_id,user_name,email,password,refresh_token) VALUES($1,$2,$3,$4,$5)',[users[i].user_id,users[i].user_name,users[i].email,'test-only',tokens[i].refreshToken]);
 const query=async(sql,params)=>{const result=await db.query(sql,params);return {...result,rowCount:result.affectedRows};};
 const dbPath=require.resolve('../config/db');require.cache[dbPath]={id:dbPath,filename:dbPath,loaded:true,exports:{query,pool:{connect:async()=>({query,release(){}})}}};
 const server=http.createServer(require('../app'));const sio=new Server(server);require('../sockets/interviewSocket')(sio);server.listen(0,'127.0.0.1');await new Promise(resolve=>server.once('listening',resolve));
 const url='http://127.0.0.1:'+server.address().port;const clients=[];
 function connect(token){const s=io(url,{auth:{token},reconnection:false,transports:['websocket'],timeout:4000,autoConnect:false});clients.push(s);return new Promise((resolve,reject)=>{s.once('connect',()=>resolve(s));s.once('connect_error',reject);s.connect();});}
 const call=(s,token,event,data={})=>s.timeout(10000).emitWithAck(event,{...data,token});
 try{
  await assert.rejects(connect('invalid'),/AUTH_REQUIRED/);
  const a=await connect(tokens[0].accessToken),b=await connect(tokens[1].accessToken);
  const first=await call(a,tokens[0].accessToken,'interview:start',{jobId:1,mode:'rubric'});assert.equal(first.ok,true,JSON.stringify(first));const session=first.data;assert.equal(session.total,5);assert.equal(session.question.id,'react');assert(!('concepts' in session.question));
  assert.equal((await call(a,tokens[0].accessToken,'interview:start',{jobId:1})).data.id,session.id);
  assert.equal((await call(b,tokens[1].accessToken,'interview:get',{id:session.id})).code,'NOT_FOUND');
  assert.equal((await call(a,tokens[1].accessToken,'interview:list')).code,'AUTH_REQUIRED');
  const reply=await call(a,tokens[0].accessToken,'interview:answer',{id:session.id,questionId:session.question.id,answer:'useState, useEffect, loading, error and cleanup.'});assert.equal(reply.ok,true,JSON.stringify(reply));assert.equal(reply.data.turns[0].score,10);
  const repeated=await call(a,tokens[0].accessToken,'interview:answer',{id:session.id,questionId:session.question.id,answer:'duplicate retry'});assert.equal(repeated.data.answered,1);
  a.disconnect();const reconnect=await connect(tokens[0].accessToken);let current=(await call(reconnect,tokens[0].accessToken,'interview:get',{id:session.id})).data;assert.equal(current.answered,1);
  const parallel=await connect(tokens[0].accessToken);
  const pair=await Promise.all([call(reconnect,tokens[0].accessToken,'interview:answer',{id:session.id,questionId:current.question.id,answer:'I need more practice.'}),call(parallel,tokens[0].accessToken,'interview:answer',{id:session.id,questionId:current.question.id,answer:'Another retry.'})]);
  assert(pair.every(r=>r.ok&&r.data.answered===2));current=pair[0].data;
  while(current.question){const response=await call(reconnect,tokens[0].accessToken,'interview:answer',{id:session.id,questionId:current.question.id,answer:'I need more practice.'});assert.equal(response.ok,true,JSON.stringify(response));current=response.data;}
  assert.equal(current.status,'COMPLETED');assert.equal(current.answered,5);assert.equal(current.averageScore,2);
  const analyticsPath=url+'/api/interviews/analytics';
  assert.equal((await fetch(analyticsPath)).status,401);
  const ownResponse=await fetch(analyticsPath,{headers:{Authorization:'Bearer '+tokens[0].accessToken}});
  assert.equal(ownResponse.status,200);assert.equal(ownResponse.headers.get('cache-control'),'no-store');
  const analytics=await ownResponse.json();
  assert.equal(analytics.counts.completed,1);assert.equal(analytics.counts.answers,5);
  assert.equal(analytics.bySource.rubric.averageScore,2);assert.equal(analytics.bySource.ai.averageScore,null);
  assert(!JSON.stringify(analytics).includes('I need more practice.'));
  const other=await (await fetch(analyticsPath,{headers:{Authorization:'Bearer '+tokens[1].accessToken}})).json();
  assert.equal(other.counts.sessions,0);assert.equal(other.bySource.rubric.averageScore,null);
  assert.equal((await call(b,tokens[1].accessToken,'interview:list')).data.sessions.length,0);
  assert.equal((await call(b,tokens[1].accessToken,'interview:end',{id:session.id})).code,'NOT_FOUND');
  const next=(await call(parallel,tokens[0].accessToken,'interview:start',{jobId:2})).data;assert.notEqual(next.id,session.id);
  assert.equal((await call(parallel,tokens[0].accessToken,'interview:end',{id:next.id})).data.status,'ENDED');
  await db.query('UPDATE user_table SET refresh_token=NULL WHERE user_id=1');
  assert.equal((await call(reconnect,tokens[0].accessToken,'interview:list')).code,'AUTH_REQUIRED');
 }finally{clients.forEach(s=>s.disconnect());await new Promise(resolve=>sio.close(resolve));await db.close();}
});
