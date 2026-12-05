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
function resetDaily(){selectedDay=null;checkIn=null;}
function recordOnce(text){
  if(!state.activity.some(a=>a.date===today() && a.text===text))state.activity.push({date:today(),text});
}
function coachProfile(){
  const p=state.profile||{};
  return {age:p.age,weight:p.weight,weightUnit:p.weight?p.unit:undefined,goal:p.goal};
}
function profileView(){
  const p=state.profile||{};
  return intro('MY PROFILE',state.profile?'Your profile':'Welcome to Adapt','Choose what you’d like Adapt to remember on this device. All personal details are optional.')+
    `<form class="card profile-panel" id="daily-profile"><h2>About you</h2><label>Nickname<input name="nickname" maxlength="40" value="${esc(p.nickname)}"></label>
    <div class="form-grid"><label>Age in years<input name="age" type="number" min="1" max="125" value="${esc(p.age)}"></label><label>Weight<input name="weight" type="number" min="0.1" step="0.1" value="${esc(p.weight)}"></label>${select('Weight unit','unit',['lb','kg'],p.unit)}</div>
    ${select('What would you like to focus on?','goal',['Easy meals','Accessible movement','Both'],p.goal||'Both')}
    ${select('Movement position','position',['Seated','Standing','Mixed'],state.preferences.position)}
    ${select('Meal preparation','prep',['Less chopping','No-cook options','No preference'],state.preferences.prep)}
    <p class="privacy-note">Your profile stays in this browser. In the coach, you can choose to share your age, weight and preferences with each question. Use a private device.</p>
    <button class="primary">${state.profile?'Save profile':'Create my profile'}</button></form>`;
}
const wrapSteps=[
  {label:'Tortilla',options:[['1 soft tortilla','Lay the tortilla on a plate.'],['1 tortilla cut into pieces','Place ready-cut tortilla pieces in a bowl.']]},
  {label:'Beans',options:[['Ready-to-eat beans','Spoon drained, ready-to-eat beans onto the tortilla.'],['Ready-to-eat bean dip','Spread ready-to-eat bean dip on the tortilla.']]},
  {label:'Topping',options:[['Tomato','Dice the tomato and add it on top.'],['Prepared salsa','Spoon prepared salsa on top.']]}
];
function titleOf(plan){
  if(plan.kind==='move')return plan.name;
  return (plan.parts[2]?'No-chop bean':'Tomato bean')+(plan.parts[0]?' bowl':' wrap');
}
function dailyChoice(){
  if(!checkIn || checkIn.date!==today()){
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
  if(plan.kind==='move')return `<p>${esc(plan.setup)}</p><ol class="steps">${plan.steps.map((s,i)=>`<li>${esc(i===2&&plan.short&&plan.steps.length===3?'Try one comfortable repetition, then rest.':s)}</li>`).join('')}</ol>${plan.short&&plan.steps.length<3?'<p>Try one comfortable repetition, then rest.</p>':''}
    ${editable?'<button class="secondary" data-adjust="pace">Change this part · repetitions</button>':''}
    <p class="privacy-note">${esc(library.safety||plan.safety)}</p><a href="${esc(library.moves.find(m=>m.name===plan.name)?.source||'https://www.nhs.uk/live-well/exercise/sitting-exercises/')}" target="_blank" rel="noreferrer">${esc(plan.sourceName||'NHS sitting exercises')}</a>`;
  return `<p>${plan.seated?'Prepare seated with ingredients and a stable work surface within reach. ':''}${plan.quick?'Five-minute version · start with opened, ready-to-eat ingredients.':''}</p>
    <h3>Ingredients</h3><p>${wrapSteps.map((s,i)=>s.options[plan.parts[i]][0]).join(' · ')}</p>
    <ol class="steps">${wrapSteps.map((s,i)=>`<li>${s.options[plan.parts[i]][1]} ${editable&&!(i===2&&(plan.noChop||plan.quick))?`<button class="text-button" data-adjust="${i}">${i===2&&!plan.parts[i]?'Chopping is hard':'Change this part · '+s.label}</button>`:''}</li>`).join('')}</ol>
    <p class="privacy-note">Check each package for allergens, including wheat in tortillas.</p>`;
}
function savedCard(p){
  const id=esc(p.id);
  return `<details><summary>${esc(titleOf(p))}</summary>${planDetails(p,false)}
    <form class="portion-form" data-log-plan="${id}">${p.kind==='meal'?`<label>Servings eaten (one serving = one prepared recipe)<input type="number" name="portion" step="any" min="0.01" max="100" value="1" required></label>`:''}
    <button class="primary">Log ${p.kind==='meal'?'this portion':'this movement'}</button></form>
    ${p.kind==='meal'?`<button class="text-button" data-label-plan="${id}">${p.macros?'Edit':'Add'} nutrition per serving</button><p class="privacy-note">${p.macros?'Your package-label totals will scale with the portion.':'Without label totals, this meal appears in Calendar only.'}</p>`:''}</details>`;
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
    <section class="card coach-card"><h2>Ask your coach</h2><p>Get help with a meal or movement that fits your needs.</p><button class="secondary" data-page="coach">Open AI coach</button></section></aside></div>`;
}
function activityByDay(){
  const days=new Map();
  function add(date,text){if(!days.has(date))days.set(date,[]);days.get(date).push(text);}
  for(const a of state.activity)add(a.date,a.text);
  for(const m of state.meals)if(!m.sample)add(m.date,m.name+' · '+m.serving);
  for(const c of state.completed)add(c.date,c.name||library.moves.find(m=>m.id===c.id)?.name||c.id);
  return days;
}
function activityList(date,days=activityByDay()){
  return days.has(date)?'<ul class="steps">'+days.get(date).map(s=>'<li>'+esc(s)+'</li>').join('')+'</ul>':'<p>No activity logged for this day.</p>';
}
function dateKey(d){return d.toLocaleDateString('en-CA');}
function calendarView(){
  selectedDay||=today();
  const d=new Date(selectedDay+'T12:00:00'),y=d.getFullYear(),m=d.getMonth(),days=activityByDay();
  const month=d.toLocaleDateString(undefined,{month:'long',year:'numeric'});
  let cells='<span></span>'.repeat(new Date(y,m,1).getDay());
  for(let i=1;i<=new Date(y,m+1,0).getDate();i++){
    const key=dateKey(new Date(y,m,i)),count=days.get(key)?.length||0;
    cells+=`<button class="day ${count?'logged':''}" data-day="${key}" aria-pressed="${key===selectedDay}" aria-label="${key}, ${count} activities">${i}${count?'<small>●</small>':''}</button>`;
  }
  return intro('MY ACTIVITY','Calendar',days.size+' active '+(days.size===1?'day':'days')+' with a check-in or a logged activity.')+
    `<div class="home-grid"><section class="card"><div class="row"><button class="secondary" data-month="-1" aria-label="Previous month">‹</button><h2>${month}</h2><button class="secondary" data-month="1" aria-label="Next month">›</button></div>
    <div class="calendar-grid">${['Su','Mo','Tu','We','Th','Fr','Sa'].map(s=>'<b>'+s+'</b>').join('')}${cells}</div><p class="privacy-note">● Activity logged</p></section>
    <section class="card"><h2>${d.toLocaleDateString(undefined,{month:'long',day:'numeric',year:'numeric'})}</h2>${activityList(selectedDay,days)}</section></div>`;
}

function makeSuggestion(c){
  if(c.kind==='meal')return {kind:'meal',parts:[0,0,c.noChop||c.quick?1:0],seated:c.seated,quick:c.quick,noChop:c.noChop};
  if(!c.seated && state.preferences.position==='Standing')return null;
  const move=library.moves.find(m=>m.id==='chest');
  if(!move)return null;
  return {kind:'move',id:move.id,name:move.name,setup:move.setup,steps:[...move.steps],safety:library.safety,source:move.source,sourceName:move.sourceName,short:c.quick};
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
    c.plan=makeSuggestion(c);checkIn=c;
    recordOnce('Checked in for '+(c.kind==='meal'?'a meal':'movement'));
    saveCheckIn();render();
    if(c.plan)$('#daily-idea').focus();
    else toast(library.moves.length?'No standing option in the current library. Try a meal or choose seated movement if it suits you.':'Movement guidance is loading. Try again in a moment.');
    return;
  }
  const plan=state.plans.find(p=>p.id===(form.dataset.logPlan||form.dataset.plan));
  if(!plan)return;
  if(form.id==='daily-label'){
    plan.macros=Object.fromEntries(nutrients.map(k=>[k,Number(data[k])]));
    const saved=save();$('#dialog').close();render();if(saved)toast('Nutrition saved for this version.');return;
  }
  const name=titleOf(plan);
  if(plan.kind==='move'){
    recordOnce('Tried '+name+(plan.short?' · one repetition':''));
  }else{
    const portion=Number(data.portion),serving=portion+' × prepared recipe';
    if(plan.macros){
      const meal={id:crypto.randomUUID(),name,date:today(),serving,source:'User-entered package-label totals for this recipe'};
      for(const k of nutrients)meal[k]=plan.macros[k]*portion;
      if(!AdaptStorage.validMeal(meal)){toast('Check the serving amount and label totals.');return;}
      state.meals.push(meal);
    }else state.activity.push({date:today(),text:name+' · '+serving+' (nutrition unavailable)'});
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
    saveCheckIn();render();$('#daily-idea').focus();return;
  }
  if(b.hasAttribute('data-keep-plan')){
    const plan=dailyChoice().plan;
    const signature=JSON.stringify(plan);
    if(state.plans.some(p=>p.signature===signature)){toast('This version is already in My saved versions.');return;}
    state.plans.push({...structuredClone(plan),signature,id:crypto.randomUUID()});
    const saved=save();render();if(saved)toast('Added to My saved versions.');return;
  }
  if(b.dataset.labelPlan){
    const p=state.plans.find(p=>p.id===b.dataset.labelPlan);if(!p)return;
    modal(`<h2>Nutrition for ${esc(titleOf(p))}</h2><p>Using the amounts in your recipe and each package label, add up the totals for one prepared recipe. Leave this unset if any number is unknown.</p>
      <form id="daily-label" data-plan="${esc(p.id)}"><div class="form-grid">${nutrients.map((k,i)=>numberInput(['Calories (kcal)','Protein (g)','Carbs (g)','Fat (g)'][i],k,p.macros?.[k]??'')).join('')}</div><button class="primary">Save per-serving totals</button></form>`);
  }
});

function refreshHomeDate(){
  const hero=document.querySelector('.home-hero');
  if(hero){hero.querySelector('.eyebrow').textContent=dateLabel();hero.querySelector('blockquote').textContent='“'+dailyQuote()+'”';}
}
setInterval(refreshHomeDate,60000);
document.addEventListener('visibilitychange',refreshHomeDate);
