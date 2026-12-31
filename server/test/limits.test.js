const {test}=require('node:test');
const assert=require('node:assert/strict');
const {EventEmitter}=require('node:events');
const {createWindowLimiter,concurrencyGate,emailKey}=require('../middleware/limits');
const {databaseConnection}=require('../config/databaseTls');
test('rate limiter isolates keys, expires windows and caps map cardinality',()=>{
 let time=0;const take=createWindowLimiter({limit:2,windowMs:1000,maxKeys:2,now:()=>time});
 assert(take('a').allowed);assert(take('a').allowed);assert.deepEqual(take('a'),{allowed:false,retryAfter:1});assert(take('b').allowed);assert(!take('c').allowed);
 time=1001;assert(take('c').allowed);assert(take('a').allowed);
});
test('normalized email keys are consistent without retaining raw email',()=>{
 assert.equal(emailKey({body:{email:' User@Example.invalid '}}),emailKey({body:{email:'user@example.invalid'}}));
 assert.notEqual(emailKey({body:{email:'user@example.invalid'}}),'user@example.invalid');
});
test('concurrency gate rejects overload and releases once on completion or disconnect',()=>{
 const gate=concurrencyGate(1);let calls=0;
 function response(){return Object.assign(new EventEmitter(),{set(){return this},status(s){this.statusCode=s;return this},json(){return this}});}
 const a=response(),b=response(),c=response(),d=response();
 gate({},a,()=>calls++);gate({},b,()=>calls++);assert.equal(b.statusCode,429);
 a.emit('finish');a.emit('close');gate({},c,()=>calls++);gate({},d,()=>calls++);assert.equal(d.statusCode,429);c.emit('close');assert.equal(calls,2);
});
test('database certificate verification is opt-in and strips overriding connection flags',()=>{
 const old=databaseConnection({DATABASE_URL:'postgresql://user:pass@example.invalid/db'});
 assert.equal(old.ssl.rejectUnauthorized,false);
 const strict=databaseConnection({DATABASE_URL:'postgresql://user:pass@example.invalid/db?sslmode=require&application_name=test',DATABASE_SSL_VERIFY:'true',DATABASE_SSL_CA:'first\\nsecond'});
 assert.equal(strict.ssl.rejectUnauthorized,true);assert.equal(strict.ssl.ca,'first\nsecond');
 assert.equal(new URL(strict.connectionString).searchParams.get('sslmode'),null);assert.equal(new URL(strict.connectionString).searchParams.get('application_name'),'test');
 assert.throws(()=>databaseConnection({DATABASE_SSL_VERIFY:'true'}));
});
