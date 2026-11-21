const {barcode}=require('./nutrition-engine.js');
const fail=(status,message)=>Object.assign(new Error(message),{status});
const finite=value=>typeof value==='number'&&Number.isFinite(value)&&value>=0?value:null;
function summary(food){return {id:food.fdcId,name:String(food.description||'Unnamed food'),brand:String(food.brandOwner||food.brandName||''),type:String(food.dataType||''),barcode:String(food.gtinUpc||'')}}
function normalizeFood(food){
  const nutrients=Array.isArray(food.foodNutrients)?food.foodNutrients:[];
  const read=(id,unit)=>{const n=nutrients.find(n=>(n.nutrient?.id??n.nutrientId)===id&&String(n.nutrient?.unitName??n.unitName).toUpperCase()===unit);return n?finite(n.amount??n.value):null};
  const per100={calories:read(1008,'KCAL')??read(2048,'KCAL')??read(2047,'KCAL'),protein:read(1003,'G'),carbs:read(1005,'G'),fat:read(1004,'G')};
  if(per100.calories===null){const kj=read(1062,'KJ');if(kj!==null)per100.calories=kj/4.184}
  const portions=[{label:'100 grams',grams:100}];
  if(['g','grm'].includes(String(food.servingSizeUnit).toLowerCase())&&finite(food.servingSize)>0)portions.push({label:`Label serving (${food.servingSize} g)${food.householdServingFullText?' · '+food.householdServingFullText:''}`,grams:food.servingSize});
  for(const p of food.foodPortions||[]){if(finite(p.gramWeight)>0)portions.push({label:`${p.portionDescription||[p.amount,p.measureUnit?.name,p.modifier].filter(Boolean).join(' ')} (${p.gramWeight} g)`,grams:p.gramWeight})}
  return {...summary(food),per100,portions:portions.slice(0,15),source:'USDA FoodData Central',sourceUrl:`https://fdc.nal.usda.gov/food-details/${food.fdcId}/nutrients`,missing:Object.keys(per100).filter(k=>per100[k]===null)};
}
async function usda(endpoint,body,fetcher=fetch){
  const key=process.env.USDA_API_KEY;if(!key)throw fail(503,'Food search needs your USDA_API_KEY in .env. Add it and restart Adapt. You can still enter a food label manually.');
  const response=await fetcher(`https://api.nal.usda.gov/fdc/v1/${endpoint}?api_key=${encodeURIComponent(key)}`,{method:body?'POST':'GET',headers:{'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(20000)});
  if(!response.ok)throw fail(response.status===429?429:502,response.status===429?'USDA request limit reached. Please try again later.':response.status===403?'USDA could not authorize the request. Check the server’s USDA API key.':'Food database is unavailable. Please try again or enter the label manually.');
  return response.json();
}
async function foodApi(route,body,fetcher=fetch){
  if(route==='/api/foods/search'){
    if(typeof body.query!=='string'||body.query.trim().length<2||body.query.length>150)throw fail(400,'Enter a food name between 2 and 150 characters.');
    const types={all:['Foundation','SR Legacy','Survey (FNDDS)','Branded'],ingredients:['Foundation','SR Legacy','Survey (FNDDS)'],packaged:['Branded']};
    if(!types[body.kind])throw fail(400,'Choose a valid food category.');
    const result=await usda('foods/search',{query:body.query.trim(),dataType:types[body.kind],pageSize:15,pageNumber:1},fetcher);
    return {foods:(result.foods||[]).filter(f=>Number.isInteger(f.fdcId)).map(summary)};
  }
  if(route==='/api/foods/barcode'){
    let code;try{code=barcode(body.code)}catch(e){throw fail(400,e.message)}
    const result=await usda('foods/search',{query:code,dataType:['Branded'],pageSize:50,pageNumber:1},fetcher);
    // A search can return similar products; only exact GTIN-equivalent matches qualify.
    return {foods:(result.foods||[]).filter(f=>/^\d+$/.test(String(f.gtinUpc))&&String(f.gtinUpc).padStart(14,'0')===code.padStart(14,'0')).map(summary)};
  }
  if(route==='/api/foods/detail'){
    if(!Number.isSafeInteger(body.id)||body.id<=0)throw fail(400,'Choose a valid food result.');
    const food=await usda(`food/${body.id}`,null,fetcher);
    if(food.fdcId!==body.id||!Array.isArray(food.foodNutrients))throw fail(502,'The database returned incomplete food information.');
    return normalizeFood(food);
  }
  throw fail(404,'Not found');
}
module.exports={foodApi,normalizeFood};
