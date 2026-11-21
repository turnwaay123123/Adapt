'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const original={...process.env};
process.env.KEYGEN_URL='https://key-test.example';process.env.KEYGEN_TOKEN='test-token';delete process.env.GARMIN_PERSONAL_API_KEY;
const {createServer}=require('./server-v1.cjs');
const {askCoach,systemInstructions,MODEL}=require('./ai-coach.cjs');
const {syncGarmin}=require('./garmin-api.cjs');
const {normalizeFood}=require('./nutrition-api.cjs');
const response=(value,status=200)=>new Response(JSON.stringify(value),{status});
let requests=[];
async function mock(url,options){requests.push({url,options});if(url.startsWith('https://key-test.example'))return response({apiKey:'test-api-key',expiresAt:Date.now()+60000});return response({status:'completed',output:[{content:[{type:'output_text',text:'Use the food label for serving information.'}]}]});}
async function run(){
  const memory=new Map();const context={localStorage:{getItem:key=>memory.get(key)||null,setItem:(key,value)=>memory.set(key,value),removeItem:key=>memory.delete(key)},Date,JSON,Number};context.globalThis=context;vm.createContext(context);vm.runInContext(fs.readFileSync('storage.js','utf8'),context);
  const store=context.AdaptStorage;let state=store.load();assert.equal(state.meals.length,2);assert(state.meals.every(m=>m.sample));
  state.meals.push({id:'test',date:store.day(),name:'Test meal',serving:'1 label portion',calories:123,protein:4,carbs:5,fat:6});state.preferences.grip='Gripping is okay';state.savedMoves=['neck'];store.save(state);
  vm.runInContext(fs.readFileSync('storage.js','utf8'),context);state=context.AdaptStorage.load();assert.equal(state.meals.at(-1).calories,123);assert.equal(state.savedMoves[0],'neck');assert.equal(state.preferences.grip,'Gripping is okay');
  memory.set('adapt-v1','broken');assert.throws(()=>store.load());assert.equal(memory.get('adapt-v1'),'broken');store.clear();assert.equal(memory.size,0);
  memory.set('adapt-health-v1',JSON.stringify({meals:[{id:1,day:store.day(),name:'Earlier entry',calories:5,protein:1,carbs:1,fat:1}]}));assert.equal(store.load().meals[0].name,'Earlier entry');store.clear();
  assert(systemInstructions().includes('Facts it must use: Verified nutrition facts'));
  assert(systemInstructions().includes('Never give weight-loss targets'));
  await assert.rejects(askCoach({message:'Hello',consent:false},mock),/agree/);assert.equal(requests.length,0);
  const result=await askCoach({message:'How do I check protein on a food label?',consent:true,shareContext:false,context:{private:'not shared'},history:[]},mock);assert.equal(result.model,'gpt-5.6-luna');
  const sent=JSON.parse(requests.at(-1).options.body);assert.equal(sent.model,MODEL);assert.equal(sent.store,false);assert(!sent.input.at(-1).content.includes('not shared'));assert(sent.instructions.includes('No body shaming'));
  const incomplete=normalizeFood({fdcId:1,foodNutrients:[]});assert.equal(incomplete.per100.protein,null);assert.equal(incomplete.missing.length,4);
  await assert.rejects(syncGarmin('2026-11-21',mock),/not connected/);
  process.env.GARMIN_PERSONAL_API_KEY='fake-garmin-key';
  const g=await syncGarmin('2026-11-21',async url=>{
    if(url.includes('personal-api-key/token'))return response({access_token:'fake-access'});
    if(url.includes('dailyHeartRate'))return response({restingHeartRate:62});
    if(url.includes('/stress/'))return response([{calendarDate:'2026-11-21',values:{overallStressLevel:27}}]);
    return response([{date:'2026-11-21',bodyBatteryValueDescriptorDTOList:[{key:'bodyBattery',index:1}],bodyBatteryValuesArray:[[1,60],[2,55]]}]);
  });assert.equal(g.restingHeartRate,62);assert.equal(g.stress,27);assert.equal(g.bodyBattery,55);assert(!JSON.stringify(g).includes('fake-access'));
  const server=createServer({fetcher:mock});await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const base=`http://127.0.0.1:${server.address().port}`;
  try{
    const home=await fetch(base);assert.equal(home.status,200);assert(home.headers.get('content-security-policy').includes("script-src 'self'"));
    for(const file of ['.env','minddo-key.cjs','ai-coach.cjs','BRIEF.md','NOTES.md','.git/config'])assert.equal((await fetch(base+'/'+file)).status,404);
    assert.equal((await fetch(base+'/api/chat',{method:'POST',headers:{Origin:'https://other.example','Content-Type':'application/json'},body:'{}'})).status,403);
    const reply=await fetch(base+'/api/chat',{method:'POST',headers:{Origin:base,'Content-Type':'application/json'},body:JSON.stringify({message:'What are carbs?',consent:true})});const data=await reply.json();assert.equal(reply.status,200);assert.equal(data.reply,result.reply);assert(!JSON.stringify(data).includes('test-api-key'));
    const bad=await fetch(base+'/api/chat',{method:'POST',headers:{Origin:base,'Content-Type':'application/json'},body:'broken'});assert.equal(bad.status,400);assert.equal(typeof(await bad.json()).error.message,'string');
    assert.equal((await fetch(base+'/api/status')).status,200);
  }finally{await new Promise(resolve=>server.close(resolve));}
  console.log('Version 1 checks passed: save/reload, legacy import, corrupt-storage protection, AI consent/system prompt, key secrecy, nutrition missing values, Garmin mapping, and server boundaries.');
}
run().catch(e=>{console.error(e.message);process.exitCode=1;}).finally(()=>{process.env=original;});
