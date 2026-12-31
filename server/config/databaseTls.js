// Preserve the existing deployment while allowing explicit certificate verification.
// Connection-string SSL flags override pg SSL objects, so remove them in strict mode.
function databaseConnection(env){
 const url=env.DATABASE_URL;
 if(env.DATABASE_SSL_VERIFY!=='true')return {connectionString:url,ssl:{rejectUnauthorized:false}};
 if(!url)throw new Error('DATABASE_URL is required when strict database TLS is enabled');
 const parsed=new URL(url);
 for(const key of ['sslmode','sslcert','sslkey','sslrootcert','ssl','sslnegotiation'])parsed.searchParams.delete(key);
 const ca=env.DATABASE_SSL_CA?.replace(/\\n/g,'\n');
 return {connectionString:parsed.toString(),ssl:{rejectUnauthorized:true,...(ca?{ca}:{})}};
}
module.exports={databaseConnection};
