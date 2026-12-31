const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { generateTokens } = require('../config/auth');
function syntheticPdf(text) {
  const stream = 'BT /F1 12 Tf 50 700 Td (' + text.replace(/[()\\]/g, '\\$&') + ') Tj ET';
  const objs = ['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>','<< /Length '+Buffer.byteLength(stream)+' >>\nstream\n'+stream+'\nendstream'];
  let pdf='%PDF-1.4\n';const offsets=[0];
  for (let i=0;i<objs.length;i++) { offsets.push(Buffer.byteLength(pdf)); pdf+=(i+1)+' 0 obj\n'+objs[i]+'\nendobj\n'; }
  const xref=Buffer.byteLength(pdf);
  pdf+='xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';
  return Buffer.from(pdf);
}

test('authenticated upload persists a real score, history is isolated, invalid requests rejected', async () => {
  const { PGlite } = await import('@electric-sql/pglite');
  const db = new PGlite();
  process.env.ACCESS_TOKEN_SECRET = 'integration-access-only-'.repeat(3);
  process.env.REFRESH_TOKEN_SECRET = 'integration-refresh-only-'.repeat(3);
  await db.exec('create role anon; create role authenticated;');
  await db.exec(fs.readFileSync(path.join(__dirname, '../database/bootstrap.sql'), 'utf8'));
  const users = [
    {user_id:1,user_name:'Test One',email:'one@example.invalid'},
    {user_id:2,user_name:'Test Two',email:'two@example.invalid'}
  ];
  const tokens = users.map(generateTokens);
  for(let i=0;i<users.length;i++) await db.query('INSERT INTO user_table (user_id,user_name,email,password,refresh_token) VALUES ($1,$2,$3,$4,$5)',[users[i].user_id,users[i].user_name,users[i].email,'unused-test-hash',tokens[i].refreshToken]);
  const query = async (sql,params) => {const result=await db.query(sql,params);return {...result,rowCount:result.affectedRows};};
  const dbPath=require.resolve('../config/db');
  require.cache[dbPath]={id:dbPath,filename:dbPath,loaded:true,exports:{query,pool:{connect:async()=>({query,release(){}})}}};
  const app=require('../app');
  const server=app.listen(0,'127.0.0.1');
  await new Promise(resolve=>server.once('listening',resolve));
  const base='http://127.0.0.1:'+server.address().port;
  function payload(job='1',pdf=syntheticPdf('Projects: JavaScript React Node.js Express REST APIs PostgreSQL')) {
    const form=new FormData();form.set('targetJobId',job);form.set('resume',new Blob([pdf],{type:'application/pdf'}),'resume.pdf');return form;
  }
  const headers=i=>({Authorization:'Bearer '+tokens[i].accessToken});
  try {
    const unauthenticated=await fetch(base+'/api/upload',{method:'POST',body:payload()});
    assert.equal(unauthenticated.status,401);
    assert.equal(unauthenticated.headers.get('cache-control'),'no-store');
    assert.equal(unauthenticated.headers.get('x-content-type-options'),'nosniff');
    assert.equal((await fetch(base+'/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'x'.repeat(40000)})})).status,413);
    assert.equal((await fetch(base+'/api/upload',{method:'POST',headers:headers(0),body:payload('999999')})).status,404);
    assert.equal((await fetch(base+'/api/upload',{method:'POST',headers:headers(0),body:payload('1',Buffer.from('bad'))})).status,415);
    const response=await fetch(base+'/api/upload',{method:'POST',headers:headers(0),body:payload()});
    assert.equal(response.status,201);
    const result=(await response.json()).data;assert.equal(result.atsScore,100);assert.equal(result.missingSkills.length,0);
    const history1=await (await fetch(base+'/api/upload/history',{headers:headers(0)})).json();
    const history2=await (await fetch(base+'/api/upload/history',{headers:headers(1)})).json();
    assert.equal(history1.data.length,1);assert.equal(history1.data[0].id,result.id);assert.equal(history2.data.length,0);
    assert.equal((await db.query('SELECT count(*)::int AS count FROM resume_analyses')).rows[0].count,1);
  } finally { await new Promise(resolve=>server.close(resolve)); await db.close(); }
});
