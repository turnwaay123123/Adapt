'use strict';
const http=require('node:http');
const fs=require('node:fs/promises');
const path=require('node:path');
const {askCoach}=require('./ai-coach.cjs');
const {foodApi}=require('./nutrition-api.cjs');
const {syncGarmin,configured:garminConfigured}=require('./garmin-api.cjs');
const {isConfigured,redact}=require('./minddo-key.cjs');
const library=require('./wellness-library.cjs');
const fail=(status,message)=>Object.assign(new Error(message),{status});
const files={'/':'index.html','/index.html':'index.html','/daily.js':'daily.js','/app.js':'app.js','/styles.css':'styles.css','/storage.js':'storage.js'};
function createServer({fetcher=fetch}={}){
  let active=0;const recent=[];
  return http.createServer(async(req,res)=>{
    const json=(status,value)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(value));};
    try{
      if(!/^(127\.0\.0\.1|localhost):\d+$/.test(req.headers.host||''))throw fail(403,'Open Adapt from its local address.');
      const origin='http://'+req.headers.host,route=new URL(req.url,origin).pathname;
      if(req.method==='GET'&&route==='/api/status')return json(200,{ai:isConfigured(),usda:Boolean(process.env.USDA_API_KEY),garmin:garminConfigured()});
      if(req.method==='GET'&&route==='/api/library')return json(200,library);
      if(req.method==='POST'&&route.startsWith('/api/')){
        if(req.headers.origin!==origin||req.headers['content-type']!=='application/json')throw fail(403,'Use Adapt from the local app page.');
        while(recent[0]<Date.now()-60000)recent.shift();
        if(active>=4||recent.length>=30)throw fail(429,'Please wait a minute before sending another request.');
        recent.push(Date.now());active++;
        try{
          const parts=[];let length=0;
          for await(const chunk of req){length+=chunk.length;if(length>64000)throw fail(413,'That message is too large.');parts.push(chunk);}
          let body;try{body=JSON.parse(Buffer.concat(parts).toString());}catch{throw fail(400,'The request could not be read.');}
          if(route==='/api/chat')return json(200,await askCoach(body,fetcher));
          if(route.startsWith('/api/foods/'))return json(200,await foodApi(route,body,fetcher));
          if(route==='/api/garmin/sync'){if(body.consent!==true)throw fail(400,'Confirm Garmin access first.');return json(200,await syncGarmin(body.date,fetcher));}
          throw fail(404,'Not found.');
        }finally{active--;}
      }
      if(req.method!=='GET'||!files[route])throw fail(404,'Not found.');
      const file=files[route],content=await fs.readFile(path.join(__dirname,file));
      res.writeHead(200,{'Content-Type':file.endsWith('.js')?'text/javascript; charset=utf-8':file.endsWith('.css')?'text/css; charset=utf-8':'text/html; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'"});res.end(content);
    }catch(error){
      if(error.fix)console.error(redact(error.fix));
      json(error.status||502,{error:{message:error.status?redact(error.message):'Could not reach the service. Please check your internet connection and try again.'}});
    }
  });
}
if(require.main===module){const port=Number(process.env.PORT)||8765;const server=createServer();server.on('error',()=>{console.error('Adapt could not start. Another app may be using its port.');process.exitCode=1;});server.listen(port,'127.0.0.1',()=>console.log(`Adapt Version 1: http://127.0.0.1:${port}`));}
module.exports={createServer};
