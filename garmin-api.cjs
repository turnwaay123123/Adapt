'use strict';
// Personal/local use only. All Garmin credentials stay in this process.
const BASE='https://personal.connectapi.garmin.com';
const configured=()=>Boolean(process.env.GARMIN_PERSONAL_API_KEY?.trim());
const fail=message=>Object.assign(new Error(message),{status:503});
async function syncGarmin(date,fetcher=fetch,personalKey=process.env.GARMIN_PERSONAL_API_KEY){
  if(!personalKey?.trim())throw fail('Garmin is not connected. Follow the Garmin setup link, add your personal API key to .env locally, and restart Adapt.');
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date)))throw fail('Choose a valid date.');
  let token;
  try{
    const r=await fetcher(BASE+'/personalapitoken-service/personal-api/personal-api-key/token',{method:'POST',headers:{Authorization:'ApiKey '+personalKey},redirect:'error',signal:AbortSignal.timeout(15000)});
    if(!r.ok)throw Error();
    const data=await r.json();token=data.access_token||data.accessToken;
    if(typeof token!=='string'||!token)throw Error();
  }catch{throw fail('Garmin could not authorize this connection. Check your personal API key and internet connection.');}
  const paths=[`/wellness-service/wellness/dailyHeartRate?date=${date}`,`/usersummary-service/stats/stress/daily/${date}/${date}`,`/wellness-service/wellness/bodyBattery/reports/daily?startDate=${date}&endDate=${date}`];
  const results=await Promise.all(paths.map(async path=>{
    try{const r=await fetcher(BASE+path,{headers:{Authorization:'Bearer '+token},redirect:'error',signal:AbortSignal.timeout(15000)});return r.ok&&r.status!==204?await r.json():null;}catch{return null;}
  }));
  if(results.every(x=>x===null))throw fail('Garmin readings could not be loaded. Sync your watch in Garmin Connect, check access, and try again.');
  const [heart,stress,battery]=results;
  const bb=Array.isArray(battery)?battery.find(x=>x.date===date):null;
  const descriptor=bb?.bodyBatteryValueDescriptorDTOList?.find(x=>/bodybattery/i.test(x.key));
  const rows=bb?.bodyBatteryValuesArray||[];
  const last=Number.isInteger(descriptor?.index)?rows.map(row=>row[descriptor.index]).filter(v=>typeof v==='number'&&v>=0&&v<=100).at(-1):null;
  const number=(v,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=max?v:null;
  return {date,syncedAt:new Date().toISOString(),source:'Garmin Connect',restingHeartRate:number(heart?.restingHeartRate,300),stress:number(Array.isArray(stress)?stress.find(x=>x.calendarDate===date)?.values?.overallStressLevel:null,100),bodyBattery:number(last,100),partial:results.some(x=>x===null)};
}
module.exports={syncGarmin,configured};
