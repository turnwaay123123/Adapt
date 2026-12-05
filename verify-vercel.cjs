'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {Readable}=require('node:stream');
const {handler}=require('./api-handler.cjs');
const old={...process.env};
process.env.KEYGEN_URL='https://minddo-test.example';process.env.KEYGEN_TOKEN='fake-vercel-token';process.env.USDA_API_KEY='fake-usda-key';
let lookups=0,aiCalls=0;
const json=(body,status=200)=>new Response(JSON.stringify(body),{status});
const nutrientFood={fdcId:42,description:'Test oats',foodNutrients:[{nutrient:{id:1008,unitName:'KCAL'},amount:300},{nutrient:{id:1003,unitName:'G'},amount:10},{nutrient:{id:1005,unitName:'G'},amount:50},{nutrient:{id:1004,unitName:'G'},amount:5}]};
async function fakeFetch(url,options){
  if(url.startsWith('https://personal.connectapi.garmin.com')){
    if(options.method==='POST'){
      assert.equal(options.headers.Authorization,'ApiKey visitor-test');
      return json({access_token:'visitor-access'});
    }
    assert.equal(options.headers.Authorization,'Bearer visitor-access');
    if(url.includes('dailyHeartRate'))return json({restingHeartRate:65});
    if(url.includes('/stress/'))return json([{calendarDate:'2026-12-04',values:{overallStressLevel:25}}]);
    return json([{date:'2026-12-04',bodyBatteryValueDescriptorDTOList:[{key:'bodyBattery',index:1}],bodyBatteryValuesArray:[[0,72]]}]);
  }
  if(url.startsWith('https://minddo-test.example')){lookups++;assert.equal(options.headers.Authorization,'Bearer fake-vercel-token');return json({apiKey:'fake-openai-secret',expiresAt:Date.now()+60000});}
  if(url.startsWith('https://api.openai.com')){aiCalls++;const body=JSON.parse(options.body);assert.equal(body.model,'gpt-5.6-luna');assert(body.instructions.includes('Verified nutrition facts'));return json({status:'completed',output:[{content:[{type:'output_text',text:'Check the package label for nutrition.'}]}]});}
  if(url.includes('foods/search'))return json({foods:[{fdcId:42,description:'Test oats',gtinUpc:'012345678905'}]});
  if(url.includes('/food/42'))return json(nutrientFood);
  throw Error('Unexpected test URL');
}
let client=0;
async function invoke(route,{method=route==='/api/status'||route==='/api/library'?'GET':'POST',body={},origin='https://adapt-virid.vercel.app',host='adapt-virid.vercel.app',raw=false,contentType='application/json',throwBody=false}={}){
  const req=Readable.from(raw?[body]:[]);req.method=method;req.headers={host,origin,'content-type':contentType,'x-forwarded-for':`test-${client++}`};
  if(throwBody)Object.defineProperty(req,'body',{get(){throw Error('bad json');}});else if(!raw)req.body=body;
  const res={headers:{},setHeader(k,v){this.headers[k]=v;},end(data){this.data=JSON.parse(data);}};
  await handler(route,{fetcher:fakeFetch})(req,res);return res;
}
async function main(){
  for(const route of ['/api/chat','/api/status','/api/library','/api/foods/search','/api/foods/detail','/api/foods/barcode','/api/garmin/sync'])assert.equal(typeof require('.'+route+'.js'),'function');
  let r=await invoke('/api/status');assert.equal(r.statusCode,200);assert.equal(r.data.ai,true);assert.equal(r.data.garmin,true);assert.equal(r.data.hosted,true);
  r=await invoke('/api/library');assert(r.data.moves.length>0);
  for(const body of [{message:'What is protein?',consent:true},JSON.stringify({message:'What is protein?',consent:true})]){r=await invoke('/api/chat',{body});assert.equal(r.statusCode,200);assert.equal(r.data.reply,'Check the package label for nutrition.');assert(!JSON.stringify(r.data).includes('secret'));}
  r=await invoke('/api/chat',{raw:true,body:JSON.stringify({message:'What is protein?',consent:true}),host:'adapt-preview-123.vercel.app',origin:'https://adapt-preview-123.vercel.app'});assert.equal(r.statusCode,200);assert.equal(lookups,1);assert.equal(aiCalls,3);
  for(const body of [null,[],false,'{'])assert.equal((await invoke('/api/chat',{body})).statusCode,400);
  assert.equal((await invoke('/api/chat',{throwBody:true})).statusCode,400);
  assert.equal((await invoke('/api/chat',{body:{large:'x'.repeat(65000)}})).statusCode,413);
  assert.equal((await invoke('/api/chat',{origin:'https://evil.example'})).statusCode,403);
  assert.equal((await invoke('/api/chat',{method:'GET'})).statusCode,405);
  assert.equal((await invoke('/api/chat',{contentType:'text/plain'})).statusCode,415);
  assert.equal((await invoke('/api/chat',{body:{message:'Hi',consent:false}})).statusCode,400);
  r=await invoke('/api/foods/search',{body:{query:'oats',kind:'all'}});assert.equal(r.data.foods[0].id,42);
  r=await invoke('/api/foods/detail',{body:{id:42}});assert.equal(r.data.per100.protein,10);
  r=await invoke('/api/foods/barcode',{body:{code:'012345678905'}});assert.equal(r.data.foods.length,1);
  process.env.GARMIN_PERSONAL_API_KEY='must-never-be-used-publicly';r=await invoke('/api/garmin/sync',{body:{consent:true,date:'2026-12-04'}});assert.equal(r.statusCode,400);
  const body={consent:true,date:'2026-12-04',personalKey:'visitor-test'};
  assert.equal((await invoke('/api/garmin/sync',{body:{...body,consent:false}})).statusCode,400);
  r=await invoke('/api/garmin/sync',{body});assert.equal(r.statusCode,200);
  assert.deepEqual([r.data.restingHeartRate,r.data.stress,r.data.bodyBattery],[65,25,72]);
  assert(!JSON.stringify(r.data).includes('visitor'));
  const config=JSON.parse(fs.readFileSync('vercel.json'));assert.equal(config.outputDirectory,'public');assert.equal(config.functions['api/**/*.js'].includeFiles,'BRIEF.md');
  require('./build.cjs');assert.deepEqual(fs.readdirSync('public').sort(),['app.js','daily.js','index.html','storage.js','styles.css']);
  console.log('Vercel tests passed: all 7 function exports, cached MindDo key, coach, food routes, host/origin handling, malformed/large requests, private Garmin isolation, and public asset allowlist.');
}
main().catch(e=>{console.error(e.message);process.exitCode=1;}).finally(()=>{process.env=old;});
