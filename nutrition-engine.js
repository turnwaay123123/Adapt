(function(root){
  const keys=['calories','protein','carbs','fat'];
  const round=n=>Math.round((n+Number.EPSILON)*10)/10;
  function validNutrients(n){return n&&keys.every(k=>Number.isFinite(n[k])&&n[k]>=0&&n[k]<=(k==='calories'?20000:5000))}
  function scale(per100,grams){if(!validNutrients(per100)||!Number.isFinite(grams)||grams<=0||grams>20000)throw Error('Enter a valid amount and all four nutrient values.');return Object.fromEntries(keys.map(k=>[k,per100[k]*grams/100]))}
  function itemTotal(item){if(item.food.perServing){if(!validNutrients(item.food.perServing)||!Number.isFinite(item.servings)||item.servings<=0||item.servings>100)throw Error('Enter valid nutrients and servings.');return Object.fromEntries(keys.map(k=>[k,item.food.perServing[k]*item.servings]))}return scale(item.food.per100,item.grams)}
  function total(items){const result=Object.fromEntries(keys.map(k=>[k,0]));for(const item of items){const n=itemTotal(item);for(const k of keys)result[k]+=n[k]}return result}
  function recipePortion(recipe,servings){if(!Number.isFinite(recipe.servings)||recipe.servings<=0||!Number.isFinite(servings)||servings<=0||servings>100)throw Error('Enter a valid number of servings.');const n=total(recipe.items);return Object.fromEntries(keys.map(k=>[k,round(n[k]*servings/recipe.servings)]))}
  function barcode(value){const code=String(value).replace(/[\s-]/g,'');if(!/^\d{8}$|^\d{12,14}$/.test(code)||code.length===11)throw Error('Enter an 8, 12, 13, or 14 digit barcode.');if(![8,12,13,14].includes(code.length))throw Error('Unsupported barcode length.');let sum=0;for(let i=code.length-2,weight=3;i>=0;i--,weight=4-weight)sum+=Number(code[i])*weight;if((10-sum%10)%10!==Number(code.at(-1)))throw Error('The barcode check digit does not match. Check the number and try again.');return code}
  const api={keys,round,validNutrients,scale,itemTotal,total,recipePortion,barcode};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NutritionEngine=api;
})(globalThis);
