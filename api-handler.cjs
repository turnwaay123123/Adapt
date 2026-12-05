'use strict';
const {askCoach}=require('./ai-coach.cjs');
const {foodApi}=require('./nutrition-api.cjs');
const {isConfigured,redact}=require('./minddo-key.cjs');
const {syncGarmin}=require('./garmin-api.cjs');
const library=require('./wellness-library.cjs');
const fail=(status,message)=>Object.assign(new Error(message),{status});
// Best-effort per-instance protection. Vercel Firewall limits should also be
// configured for a public app; this Map is not a distributed quota system.
const buckets=new Map();
let active=0;
function allowRequest(req){
  const now=Date.now();
  for(const [key,bucket] of buckets)if(bucket.until<=now)buckets.delete(key);
  const key=String(req.headers['x-forwarded-for']||req.socket?.remoteAddress||'unknown').split(',')[0].trim();
  const bucket=buckets.get(key)||{count:0,until:now+60000};
  if(active>=4||bucket.count>=20||(!buckets.has(key)&&buckets.size>=2000))throw fail(429,'Please wait a minute before sending another request.');
  bucket.count++;buckets.set(key,bucket);
}
async function readBody(req){
  let body;
  try{body=req.body;}catch{throw fail(400,'The request could not be read.');}
  if(body===undefined){
    let bytes=0;const chunks=[];
    for await(const chunk of req){bytes+=Buffer.byteLength(chunk);if(bytes>64000)throw fail(413,'That message is too large.');chunks.push(Buffer.from(chunk));}
    body=Buffer.concat(chunks).toString('utf8');
  }
  if(Buffer.isBuffer(body))body=body.toString('utf8');
  if(typeof body==='string'){
    if(Buffer.byteLength(body)>64000)throw fail(413,'That message is too large.');
    try{body=JSON.parse(body);}catch{throw fail(400,'The request could not be read.');}
  }
  if(!body||typeof body!=='object'||Array.isArray(body))throw fail(400,'Send a JSON object.');
  if(Buffer.byteLength(JSON.stringify(body))>64000)throw fail(413,'That message is too large.');
  return body;
}
function sameOrigin(req){
  // Host is supplied by Vercel, not a client-selected redirect destination.
  const host=req.headers.host;
  if(typeof host!=='string'||!/^[a-z0-9.-]+(?::\d+)?$/i.test(host))return false;
  const protocol=/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host)?'http':'https';
  return req.headers.origin===`${protocol}://${host}`;
}
function handler(route,{fetcher=fetch}={}){
  const getOnly=route==='/api/status'||route==='/api/library';
  return async(req,res)=>{
    res.setHeader('Cache-Control','no-store');
    res.setHeader('Content-Type','application/json; charset=utf-8');
    res.setHeader('X-Content-Type-Options','nosniff');
    const send=(status,body)=>{res.statusCode=status;res.end(JSON.stringify(body));};
    let acquired=false;
    try{
      if(req.method!==(getOnly?'GET':'POST')){res.setHeader('Allow',getOnly?'GET':'POST');throw fail(405,'This request method is not supported.');}
      if(route==='/api/status')return send(200,{ai:isConfigured(),usda:Boolean(process.env.USDA_API_KEY),garmin:true,hosted:true});
      if(route==='/api/library')return send(200,library);
      if(!sameOrigin(req))throw fail(403,'Send this request from the Adapt website.');
      if(String(req.headers['content-type']).split(';')[0].trim()!=='application/json')throw fail(415,'Send JSON data.');
      const body=await readBody(req);
      allowRequest(req);active++;acquired=true;
      if(route==='/api/chat')return send(200,await askCoach(body,fetcher));
      if(route.startsWith('/api/foods/'))return send(200,await foodApi(route,body,fetcher));
      if(route==='/api/garmin/sync'){
        if(body.consent!==true)throw fail(400,'Confirm that Adapt may fetch your readings.');
        if(typeof body.personalKey!=='string'||!body.personalKey.trim()||body.personalKey.length>4096)throw fail(400,'Enter your own Garmin personal API key.');
        if(typeof body.date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(body.date))throw fail(400,'Choose a valid date.');
        return send(200,await syncGarmin(body.date,fetcher,body.personalKey.trim()));
      }
      throw fail(404,'Not found.');
    }catch(error){
      if(error.fix)console.error(redact(error.fix));
      send(error.status||502,{error:{message:error.status?redact(error.message):'Could not reach the service. Please check your internet connection and try again.'}});
    }finally{if(acquired)active--;}
  };
}
module.exports={handler,readBody,sameOrigin};
