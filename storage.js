(function(root){
  'use strict';
  const key='adapt-v1';
  const day=()=>new Date().toLocaleDateString('en-CA');
  const empty=()=>({version:1,profile:null,plans:[],activity:[],meals:[],savedMoves:[],completed:[],preferences:{position:'Seated',grip:'No gripping',prep:'Less chopping',textSize:100},lastCheckIn:null,routines:[]});
  const samples=()=>[
    {id:'sample-oats',date:day(),name:'Example oat bowl',serving:'1 fictional bowl',calories:300,protein:10,carbs:45,fat:9,source:'Made-up demonstration label',sample:true},
    {id:'sample-wrap',date:day(),name:'Example lunch wrap',serving:'1 fictional wrap',calories:400,protein:20,carbs:48,fat:14,source:'Made-up demonstration label',sample:true}
  ];
  const validMeal=m=>m&&typeof m.name==='string'&&typeof m.date==='string'&&['calories','protein','carbs','fat'].every(k=>(m.recipeLabel===true&&m[k]===null)||(Number.isFinite(m[k])&&m[k]>=0&&m[k]<=20000));
  function load(){
    const raw=localStorage.getItem(key);
    if(raw){const value=JSON.parse(raw);if(value.version!==1||!Array.isArray(value.meals)||!value.meals.every(validMeal)||!Array.isArray(value.savedMoves)||!Array.isArray(value.completed)||!value.preferences)throw Error('Stored data could not be read. It has not been overwritten.');const current=empty();
      for(const field of Object.keys(current))if(Object.hasOwn(value,field))current[field]=value[field];
      current.activity=current.activity.filter(a=>!/^Synced .* readings$/.test(a.text));
      if(Object.keys(value).some(field=>!Object.hasOwn(current,field))) {
        try{save(current);}catch{} // Keep the readable journal when browser writes are unavailable.
      }
      return current;}
    const initial=empty();
    // Preserve the earlier prototype's journal without modifying its storage.
    const legacy=JSON.parse(localStorage.getItem('adapt-health-v1')||'null');
    if(legacy?.meals?.length){initial.meals=legacy.meals.map(m=>({...m,date:m.date||m.day,serving:m.serving||'Previously logged portion',source:m.source||'Earlier Adapt entry'})).filter(validMeal);}
    else initial.meals=samples();
    return initial;
  }
  function save(value){localStorage.setItem(key,JSON.stringify(value));}
  function clear(){localStorage.removeItem(key);localStorage.removeItem('adapt-health-v1');}
  const api={load,save,clear,empty,samples,day,validMeal};
  if(typeof module!=='undefined')module.exports=api;else root.AdaptStorage=api;
})(globalThis);
