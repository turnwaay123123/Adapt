'use strict';

const quotes = [
  'A small change can make room for something you enjoy.',
  'You get to decide what progress looks like today.',
  'A pause can be part of your plan.',
  'There is more than one way to do something worthwhile.',
  'Making something easier is a skill.',
  'You can begin with the part that feels possible.',
  'Your pace belongs to you.'
];
const nutrients = ['calories','protein','carbs','fat'];
let selectedDay, checkIn;
const swappedSteps=new Set();
function resetDaily(){selectedDay=null;checkIn=null;swappedSteps.clear();}
function recordOnce(text){
  if(!state.activity.some(a=>a.date===today() && a.text===text))state.activity.push({date:today(),text});
}
function profileView(){
  const p=state.profile||{};
  return intro('MY PROFILE',state.profile?'Your profile':'Welcome to Adapt','Choose what you’d like Adapt to remember on this device. All personal details are optional.')+
    `<form class="card profile-panel" id="daily-profile"><h2>Your preferences</h2>
    ${select('What would you like to focus on?','goal',['Easy meals','Accessible movement','Both'],p.goal||'Both')}
    ${select('Movement position','position',['Seated','Standing','Mixed'],state.preferences.position)}
    ${select('Meal preparation','prep',['Less chopping','No-cook options','No preference'],state.preferences.prep)}
    <label>Nickname (optional)<input name="nickname" maxlength="40" value="${esc(p.nickname)}"></label>
    ${state.profile?`<details><summary>Edit optional age and weight</summary><div class="form-grid"><label>Age in years<input name="age" type="number" min="1" max="125" value="${esc(p.age)}"></label><label>Weight<input name="weight" type="number" min="0.1" step="0.1" value="${esc(p.weight)}"></label>${select('Weight unit','unit',['lb','kg'],p.unit)}</div></details>`:''}
    <p class="privacy-note">Your profile stays in this browser. In the coach, you can choose to share your age, weight and preferences with each question. Use a private device.</p>
    <button class="primary">${state.profile?'Save profile':'Create my profile'}</button></form>`;
}
const wrapSteps=[
  {label:'Tortilla',options:[['1 soft tortilla','Lay the tortilla on a plate.'],['1 tortilla cut into pieces','Place ready-cut tortilla pieces in a bowl.']]},
  {label:'Beans',options:[['Ready-to-eat beans','Spoon drained, ready-to-eat beans onto the tortilla.'],['Ready-to-eat bean dip','Spread ready-to-eat bean dip on the tortilla.']]},
  {label:'Topping',options:[['Tomato','Dice the tomato and add it on top.'],['Prepared salsa','Spoon prepared salsa on top.']]}
];
function titleOf(plan){
  if(plan.kind==='move')return plan.customName||plan.name;
  if(plan.customName)return plan.customName;
  return (plan.parts[2]?'No-chop bean':'Tomato bean')+(plan.parts[1]?' dip':'')+(plan.parts[0]?' bowl':' wrap');
}
function dailyChoice(){
  if(!checkIn || checkIn.date!==today()){
    swappedSteps.clear();
    const previous=state.lastCheckIn?.date===today()?state.lastCheckIn:null;
    checkIn=previous||{date:today(),kind:state.profile?.goal==='Accessible movement'?'move':'meal',seated:state.preferences.position==='Seated',noChop:state.preferences.prep==='Less chopping',quick:false,plan:null};
  }
  return checkIn;
}
function checkFields(c){
  return `<form id="daily-check"><label>Find an idea for<select name="kind"><option value="meal">A meal</option><option value="move" ${c.kind==='move'?'selected':''}>Movement</option></select></label>
    ${[['seated','Stay seated'],['noChop','Avoid chopping'],['quick','I have five minutes']].map(([k,label])=>`<label class="check"><input type="checkbox" name="${k}" ${c[k]?'checked':''}>${label}</label>`).join('')}
    <button class="primary">Find my idea</button></form>`;
}
function planDetails(plan,editable){
  if(plan.kind==='move')return `<p>${esc(plan.position||library.moves.find(m=>m.name===plan.name)?.position||'Seated')} · ${esc(plan.grip||library.moves.find(m=>m.name===plan.name)?.grip||'See setup')} · ${esc(plan.setup)}</p><ol class="steps">${plan.steps.map((s,i)=>`<li>${esc(i===2&&plan.short&&plan.steps.length===3?'Try one comfortable repetition, then rest.':s)}</li>`).join('')}</ol>${plan.short&&plan.steps.length<3?'<p>Try one comfortable repetition, then rest.</p>':''}
    ${plan.short?'<p>Short option: one comfortable repetition, with time to rest.</p>':''}
    ${editable?`<button class="secondary" data-adjust="pace">${swappedSteps.has('pace')?'Undo':plan.short?'Use the full instructions':'Try one repetition'}</button>`:''}
    <p class="privacy-note">${esc(library.safety||plan.safety)}</p><a href="${esc(library.moves.find(m=>m.name===plan.name)?.source||'https://www.nhs.uk/live-well/exercise/sitting-exercises/')}" target="_blank" rel="noreferrer">${esc(plan.sourceName||'NHS sitting exercises')}</a>`;
  return `<p>${plan.seated?'Prepare seated with ingredients and a stable work surface within reach. ':''}${plan.quick?'Five-minute option if your ingredients are open and ready to eat.':''}</p>
    ${plan.noChop?'<p>Prepared salsa and ready-to-eat beans keep this recipe knife-free.</p>':''}<h3>Ingredients</h3><p>${wrapSteps.map((s,i)=>s.options[plan.parts[i]][0]).join(' · ')}</p>
    <ol class="steps">${wrapSteps.map((s,i)=>`<li>${s.options[plan.parts[i]][1]} ${editable&&!(i===2&&(plan.noChop||plan.quick))?`<button class="text-button" data-adjust="${i}">${swapLabel(plan,i)}</button>`:''}</li>`).join('')}</ol>
    <p class="privacy-note">Check each package for allergens, including wheat in tortillas.</p>`;
}
function openVersion(id){
  const details=[...document.querySelectorAll('[data-version]')].find(el=>el.dataset.version===id);
  if(details){details.open=true;details.querySelector('summary').focus();}
}
function savedCard(p){
  const id=esc(p.id);
  return `<details data-version="${id}"><summary>${esc(titleOf(p))}</summary>
    <form class="portion-form" data-log-plan="${id}">${p.kind==='meal'?`<label>Servings eaten (one serving = one prepared recipe)<input type="number" name="portion" step="any" min="0.01" max="100" value="${esc(p.usualPortion||1)}" required></label><p class="portion-preview" aria-live="polite">${portionPreview(p,p.usualPortion||1)}</p>`:''}
    <button class="primary">Log ${p.kind==='meal'?'this portion':'this movement'}</button></form>
    ${p.kind==='meal'?`<button class="text-button" data-label-plan="${id}">${p.macros?'Edit':'Add'} nutrition per serving</button><p class="privacy-note">${p.macros?'Your package-label totals will scale with the portion.':'Missing label values appear as unknown.'}</p>`:''}<details><summary>${p.kind==='meal'?'Ingredients and instructions':'Setup and instructions'}</summary>${planDetails(p,false)}</details>${manageButtons('plan',p.id)}</details>`;
}
function dailyQuote(){
  const ordinal=Math.floor(Date.parse(today()+'T00:00:00Z')/86400000);
  return quotes[ordinal%quotes.length];
}
function homeView(){
  const c=dailyChoice(),p=c.plan;
  return `<section class="home-hero"><div class="eyebrow">${esc(dateLabel())}</div><h1>${state.profile?.nickname?'Welcome back, '+esc(state.profile.nickname):'Your day at a glance'}</h1><blockquote>“${dailyQuote()}”</blockquote></section>
    <div class="home-grid"><div class="stack"><section class="card"><h2>What works for me today?</h2>${checkFields(c)}</section>
    ${p?`<section class="card idea" id="daily-idea" tabindex="-1"><h2>${esc(titleOf(p))}</h2>${planDetails(p,true)}<button class="primary green" data-keep-plan>Use this again</button></section>`:''}</div>
    <aside class="stack"><section class="card"><div class="row"><h2>Today’s activity</h2><button class="text-button" data-page="calendar">Calendar</button></div>${activityList(today())}</section>
    <section class="card"><h2>My saved versions</h2>${state.plans.map(savedCard).join('')||'<p>Your meal and movement versions will appear here.</p>'}</section>
    </aside></div>`;
}
function activityByDay(){
  const days=new Map();
  function add(date,kind,text,collection,index){
    if(!days.has(date))days.set(date,[]);
    days.get(date).push({kind,text,collection,index});
  }
  state.activity.forEach((a,i)=>add(a.date,a.text.startsWith('Checked in')?'Checked in':a.text.startsWith('Tried ')?'Tried movement':a.text.includes('prepared recipe')?'Logged meal':'Coach',a.text,'activity',i));
  state.meals.forEach((m,i)=>{if(!m.sample)add(m.date,'Logged meal',m.name+' · '+m.serving,'meals',i);});
  state.completed.forEach((c,i)=>add(c.date,'Tried movement',c.name||library.moves.find(m=>m.id===c.id)?.name||c.id,'completed',i));
  return days;
}
function activityList(date,days=activityByDay()){
  return days.has(date)?'<ul class="activity-list">'+days.get(date).map(a=>`<li><small>${a.kind}</small><span>${esc(a.text)}</span>${page==='calendar'?`<button class="text-button" data-correct="${a.collection}" data-index="${a.index}" aria-label="Remove ${esc(a.text)}">Remove</button>`:''}</li>`).join('')+'</ul>':'<p>No activity logged for this day.</p>';
}
function dateKey(d){return d.toLocaleDateString('en-CA');}
function calendarView(){
  selectedDay||=today();
  const d=new Date(selectedDay+'T12:00:00'),y=d.getFullYear(),m=d.getMonth(),days=activityByDay();
  const month=d.toLocaleDateString(undefined,{month:'long',year:'numeric'});
  let cells='<span></span>'.repeat(new Date(y,m,1).getDay());
  for(let i=1;i<=new Date(y,m+1,0).getDate();i++){
    const key=dateKey(new Date(y,m,i)),count=days.get(key)?.length||0;
    const kinds=[...new Set((days.get(key)||[]).map(a=>a.kind))];
    const marks={'Checked in':'✓','Logged meal':'●','Tried movement':'▲','Coach':'✧'};
    cells+=`<button class="day ${count?'logged':''}" data-day="${key}" aria-pressed="${key===selectedDay}" aria-label="${key}, ${count} activities ${kinds.join(', ')}">${i}${count?'<small aria-hidden="true">'+kinds.map(k=>marks[k]).join(' ')+'</small>':''}</button>`;
  }
  return intro('MY ACTIVITY','Calendar','Days with activity · '+days.size)+
    `<div class="home-grid"><section class="card"><div class="row"><button class="secondary" data-month="-1" aria-label="Previous month">‹</button><h2>${month}</h2><button class="secondary" data-month="1" aria-label="Next month">›</button></div>
    <div class="calendar-grid">${['Su','Mo','Tu','We','Th','Fr','Sa'].map(s=>'<b>'+s+'</b>').join('')}${cells}</div><p class="privacy-note">✓ Check-in　● Meal　▲ Movement　✧ Coach</p></section>
    <section class="card"><h2>${d.toLocaleDateString(undefined,{month:'long',day:'numeric',year:'numeric'})}</h2>${activityList(selectedDay,days)}</section></div>`;
}

function makeSuggestion(c){
  if(c.kind==='meal')return {kind:'meal',parts:[0,0,c.noChop||c.quick?1:0],seated:c.seated,quick:c.quick,noChop:c.noChop};
  const position=c.seated?'Seated':state.preferences.position;
  const move=library.moves.find(m=>(position==='Mixed'||position===m.position)&&(state.preferences.grip!=='No gripping'||m.grip==='No gripping'));
  if(!move)return null;
  return {kind:'move',id:move.id,name:move.name,setup:move.setup,steps:[...move.steps],safety:library.safety,source:move.source,sourceName:move.sourceName,position:move.position,grip:move.grip,short:c.quick};
}
function saveCheckIn(){
  state.lastCheckIn=checkIn;
  return save();
}
document.addEventListener('submit',e=>{
  const form=e.target;
  if(!['daily-profile','daily-check','daily-label'].includes(form.id)&&!form.dataset.logPlan)return;
  e.preventDefault();
  const data=Object.fromEntries(new FormData(form));
  if(form.id==='daily-profile'){
    state.profile={nickname:data.nickname.trim(),age:data.age?Number(data.age):null,weight:data.weight?Number(data.weight):null,unit:data.unit,goal:data.goal};
    state.preferences.position=data.position;state.preferences.prep=data.prep;
    checkIn=null;delete state.lastCheckIn;save();navigate('home');return;
  }
  if(form.id==='daily-check'){
    const c={kind:data.kind,seated:!!data.seated,noChop:!!data.noChop,quick:!!data.quick,date:today()};
    c.plan=makeSuggestion(c);checkIn=c;swappedSteps.clear();
    recordOnce('Checked in for '+(c.kind==='meal'?'a meal':'movement'));
    saveCheckIn();render();
    if(c.plan)$('#daily-idea').focus();
    else toast(library.moves.length?'No movement fits these choices. Change a preference or choose a meal.':'Movement guidance is loading. Try again in a moment.');
    return;
  }
  const plan=state.plans.find(p=>p.id===(form.dataset.logPlan||form.dataset.plan));
  if(!plan)return;
  if(form.id==='daily-label'){
    const rows=readIngredientRows(form);
    plan.ingredients=rows;plan.macros=recipeTotals(rows);
    const saved=save();$('#dialog').close();render();openVersion(plan.id);if(saved)toast('Recipe nutrition saved.');return;
  }
  const name=titleOf(plan);
  if(plan.kind==='move'){
    recordOnce('Tried '+name+(plan.short?' · one repetition':''));
  }else{
    const portion=Number(data.portion),serving=portion+' × prepared recipe';
    const meal={id:crypto.randomUUID(),recipeLabel:true,name,date:today(),serving,source:plan.macros?'User-entered package labels for this recipe':'Recipe ingredients without nutrition labels'};
    for(const k of nutrients)meal[k]=plan.macros?.[k]==null?null:plan.macros[k]*portion;
    if(!AdaptStorage.validMeal(meal)){toast('Check the serving amount and label totals.');return;}
    state.meals.push(meal);
    plan.usualPortion=portion;
  }
  const saved=save();render();if(saved)toast('Added to today’s calendar.');
});
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.day){selectedDay=b.dataset.day;render();document.querySelector('[data-day="'+selectedDay+'"]').focus();return;}
  if(b.dataset.month){
    const d=new Date(selectedDay+'T12:00:00');d.setDate(1);d.setMonth(d.getMonth()+Number(b.dataset.month));
    selectedDay=dateKey(d);render();document.querySelector('[data-month="'+b.dataset.month+'"]').focus();return;
  }
  if(b.hasAttribute('data-adjust')){
    const plan=dailyChoice().plan;
    if(plan.kind==='move')plan.short=!plan.short;
    else{const i=Number(b.dataset.adjust);plan.parts[i]=1-plan.parts[i];}
    const undo=swappedSteps.has(b.dataset.adjust);
    if(undo)swappedSteps.delete(b.dataset.adjust);else swappedSteps.add(b.dataset.adjust);
    saveCheckIn();render();document.querySelector('[data-adjust="'+b.dataset.adjust+'"]')?.focus();
    toast((undo?'Restored. ':'Changed. ')+(plan.kind==='meal'?wrapSteps[Number(b.dataset.adjust)].options[plan.parts[Number(b.dataset.adjust)]][0]:plan.short?'One repetition':'Full instructions'));return;
  }
  if(b.hasAttribute('data-keep-plan')){
    const plan=dailyChoice().plan;
    const signature=JSON.stringify(plan);
    if(state.plans.some(p=>p.signature===signature)){toast('This version is already in My saved versions.');return;}
    state.plans.push({...structuredClone(plan),signature,id:crypto.randomUUID()});
    const saved=save();render();openVersion(state.plans.at(-1).id);if(saved)toast('Added to My saved versions.');return;
  }
  if(b.dataset.labelPlan){
    const p=state.plans.find(p=>p.id===b.dataset.labelPlan);if(!p)return;
    editIngredients(p);
  }
});

function refreshHomeDate(){
  const hero=document.querySelector('.home-hero');
  if(hero){hero.querySelector('.eyebrow').textContent=dateLabel();hero.querySelector('blockquote').textContent='“'+dailyQuote()+'”';}
}
setInterval(refreshHomeDate,60000);
document.addEventListener('visibilitychange',refreshHomeDate);
function swapLabel(plan,i){
  if(swappedSteps.has(String(i)))return 'Undo';
  return [
    ['Use ready-cut tortilla pieces','Use a whole tortilla'],
    ['Use bean dip instead of whole beans','Use ready-to-eat beans'],
    ['Use salsa instead of chopping','Use diced tomato']
  ][i][plan.parts[i]];
}
const nutrientLabels={calories:'Calories (kcal)',protein:'Protein (g)',carbs:'Carbs (g)',fat:'Fat (g)'};
function portionPreview(plan,amount){
  return nutrients.map(k=>nutrientLabels[k]+' '+(plan.macros?.[k]==null||!(amount>0)?'unknown':round(plan.macros[k]*amount))).join(' · ');
}
function ingredientRow(row={}){
  return `<fieldset class="ingredient-row"><legend>Ingredient</legend>
    <label>Ingredient name<input name="ingredient" value="${esc(row.name)}" maxlength="100" required></label>
    <label>Label servings used in this recipe<input type="number" name="amount" min="0.001" max="1000" step="any" value="${esc(row.amount??1)}" required></label>
    <div class="form-grid">${nutrients.map(k=>`<label>${nutrientLabels[k]} per label serving<input name="${k}" type="number" min="0" max="20000" step="any" placeholder="Unknown" value="${esc(row[k])}"></label>`).join('')}</div>
    <button type="button" class="text-button" data-remove-ingredient>Remove ingredient</button></fieldset>`;
}
function readIngredientRows(form){
  return [...form.querySelectorAll('fieldset')].map(row=>{
    const value=k=>row.querySelector('[name="'+k+'"]').value;
    const item={name:value('ingredient').trim(),amount:Number(value('amount'))};
    for(const k of nutrients)item[k]=value(k)===''?null:Number(value(k));
    return item;
  });
}
function recipeTotals(rows){
  return Object.fromEntries(nutrients.map(k=>[k,rows.length&&rows.every(r=>r[k]!=null&&r.amount>0)?rows.reduce((sum,r)=>sum+r.amount*r[k],0):null]));
}
function editIngredients(plan){
  const rows=plan.ingredients||(plan.macros?[{name:'Previously entered whole-recipe totals',amount:1,...plan.macros}]:wrapSteps.map((s,i)=>({name:s.options[plan.parts[i]][0]})));
  modal(`<h2>Recipe nutrition</h2><p>For each ingredient, copy one serving from its label and enter how many label servings went into the whole recipe. Leave missing numbers blank.</p>
    <form id="daily-label" data-plan="${esc(plan.id)}"><div class="ingredient-rows">${rows.map(ingredientRow).join('')}</div>
    <button type="button" class="secondary" data-add-ingredient>Add ingredient</button><p class="recipe-preview" aria-live="polite"></p><button class="primary">Save recipe nutrition</button></form>`);
  updateRecipePreview();
}
function updateRecipePreview(){
  const f=$('#daily-label');if(f)f.querySelector('.recipe-preview').textContent='Whole recipe · '+portionPreview({macros:recipeTotals(readIngredientRows(f))},1);
}
function manageButtons(kind,id){
  return `<div class="item-tools"><button class="text-button" data-manage="${kind}" data-id="${esc(id)}">Rename</button><button class="text-button" data-delete-version="${kind}" data-id="${esc(id)}">Remove saved version</button></div>`;
}
function savedItem(kind,id){
  return kind==='plan'?state.plans.find(p=>p.id===id):state.routines[Number(id)];
}
document.addEventListener('input',e=>{
  if(e.target.closest('#daily-label'))updateRecipePreview();
  const f=e.target.closest('[data-log-plan]');
  if(f&&e.target.name==='portion')f.querySelector('.portion-preview').textContent=portionPreview(savedItem('plan',f.dataset.logPlan),Number(e.target.value));
});
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.hasAttribute('data-add-ingredient')){
    $('.ingredient-rows').insertAdjacentHTML('beforeend',ingredientRow());
    $('.ingredient-rows fieldset:last-child input').focus();updateRecipePreview();
  }
  if(b.hasAttribute('data-remove-ingredient')){b.closest('fieldset').remove();$('[data-add-ingredient]').focus();updateRecipePreview();}
  if(b.dataset.manage){
    const p=savedItem(b.dataset.manage,b.dataset.id);if(!p)return;
    modal(`<h2>Rename saved version</h2><form id="rename-version" data-kind="${esc(b.dataset.manage)}" data-id="${esc(b.dataset.id)}"><label>Name<input name="title" required maxlength="80" value="${esc(b.dataset.manage==='plan'?titleOf(p):routineName(p))}"></label><button class="primary">Save name</button></form>`);
  }
  if(b.dataset.deleteVersion){
    const collection=b.dataset.deleteVersion==='plan'?'plans':'routines';
    const item=savedItem(b.dataset.deleteVersion,b.dataset.id);
    state[collection]=state[collection].filter(p=>p!==item);if(save())toast('Saved version removed. Your past entries are kept.');render();$('#main').focus();
  }
  if(b.dataset.correct){
    const list=state[b.dataset.correct],index=Number(b.dataset.index);
    if(['activity','completed','meals'].includes(b.dataset.correct)&&list[index]?.date===selectedDay){
      list.splice(index,1);if(save())toast('Entry removed.');render();$('#main').focus();
    }
  }
});
document.addEventListener('submit',e=>{
  const f=e.target;if(f.id!=='rename-version')return;e.preventDefault();
  const item=savedItem(f.dataset.kind,f.dataset.id),name=f.elements.title.value.trim();
  if(!name){f.elements.title.setCustomValidity('Enter a name.');f.elements.title.reportValidity();f.elements.title.setCustomValidity('');return;}
  item.customName=name;const saved=save();$('#dialog').close();render();$('#main').focus();if(saved)toast('Name saved.');
});
