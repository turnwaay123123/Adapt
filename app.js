'use strict';
const $=selector=>document.querySelector(selector);
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const today=AdaptStorage.day;
let state,storageBlocked=false;
try{state=AdaptStorage.load();}catch{state=AdaptStorage.empty();storageBlocked=true;$('#storage-warning').hidden=false;$('#storage-warning').textContent='Your saved entries could not be read. They have not been overwritten. Changes will last for this session only.';}
let page='home',library={moves:[],meals:[],safety:''},status={},messages=[],busy=false,shareContext=false,consent=false,chatError='',draft='',generation=0,controller;
const pageNames={home:'Home',profile:'My profile',calendar:'Calendar',nutrition:'Nutrition',coach:'AI coach',movement:'Movement',preferences:'My needs'};
let toastTimer;
let sharePrefs=false,shareAge=false,shareWeight=false,shareJournal=false;
let foodDraft={},searchDraft='';
function sharingContext(){
  const context={};
  if(sharePrefs)context.preferences={position:state.preferences.position,grip:state.preferences.grip,prep:state.preferences.prep,goal:state.profile?.goal};
  if(shareAge&&state.profile?.age)context.age=state.profile.age;
  if(shareWeight&&state.profile?.weight)context.weight=state.profile.weight+' '+state.profile.unit;
  if(shareJournal){
    context.entries=mealsToday().filter(m=>!m.sample).slice(-15).map(({name,serving,calories,protein,carbs,fat,source,sourceUrl})=>({name,serving,calories,protein,carbs,fat,source,sourceUrl}));
    context.savedMovement=state.savedMoves;
  }
  return Object.keys(context).length?context:null;
}
function sharingControls(){
  const choices=[['prefs','Meal and movement preferences',sharePrefs],['age','Age',shareAge],['weight','Weight',shareWeight],['journal','Today’s food entries and saved exercises',shareJournal]];
  return '<details class="sharing-options"><summary>Choose what to share</summary>'+choices.filter(([key])=>!['age','weight'].includes(key)||state.profile?.[key]).map(([key,label,on])=>`<label class="check"><input type="checkbox" name="share-${key}" ${on?'checked':''} ${busy?'disabled':''}>${label}</label>`).join('')+'</details><p class="privacy-note" id="sharing-preview">'+sharePreview()+'</p>';
}
function sharePreview(){
  const c=sharingContext();
  return 'Sending your question and chat history'+(c?' with '+Object.entries(c).map(([k,v])=>{
    if(k==='preferences')return Object.values(v).filter(Boolean).map(esc).join(', ');
    if(k==='entries')return 'food entries ('+v.map(m=>esc(m.name)+' · '+esc(m.serving)+' · '+portionPreview({macros:m},1)+' · '+esc(m.source)).join(', ')+')';
    if(k==='savedMovement')return 'saved exercises ('+v.map(id=>esc(library.moves.find(m=>m.id===id)?.name||id)).join(', ')+')';
    return k+' '+esc(v);
  }).join('; '):' only')+'.';
}
function resetSharing(){sharePrefs=false;shareAge=false;shareWeight=false;shareJournal=false;}

function toast(text){$('#toast').textContent=text;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').textContent='',4500);}
function save(){
  if(storageBlocked){toast('Not saved: browser storage is unavailable. Export your entries to keep them.');return false;}
  try{AdaptStorage.save(state);return true;}catch{storageBlocked=true;$('#storage-warning').hidden=false;$('#storage-warning').textContent='Storage is full or unavailable. New changes are not saved. Export your entries before closing.';toast('Changes are not saved. Please export your entries.');return false;}
}
function applyPreferences(){
  const stored=state.preferences.textSize;
  const size=[100,125,150,175,200].includes(stored)?stored:(state.preferences.large?125:100);
  document.documentElement.dataset.textSize=String(size);
  $('#text-size').value=String(size);
  $('#text-size').setAttribute('aria-valuetext',size+' percent');
  $('#text-percent').textContent=size+'%';
}
$('#text-size').addEventListener('input',event=>{
  state.preferences.textSize=Number(event.target.value);
  applyPreferences();
});
$('#text-size').addEventListener('change',save);
$('#welcome').addEventListener('close',()=>{
  if($('#welcome').returnValue==='guide'){openSiteGuide();return;}
  if($('#welcome').returnValue==='create'){
    navigate('profile');
    $('#daily-profile select').focus();
  }
});
function inviteProfile(){
  if(!state.profile){
    $('#welcome').returnValue='';
    $('#welcome').showModal();
  }
}
const mealsToday=()=>state.meals.filter(m=>m.date===today());
const totals=()=>mealsToday().reduce((a,m)=>{for(const k of ['calories','protein','carbs','fat'])a[k]=a[k]==null||m[k]==null?null:a[k]+m[k];return a;},{calories:0,protein:0,carbs:0,fat:0});
const round=n=>n==null?'unknown':Math.round(n*10)/10;
const dateLabel=()=>new Date().toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'});
const intro=(eyebrow,title,subtitle,action='')=>`<section class="intro"><div>${eyebrow?'<div class="eyebrow">'+eyebrow+'</div>':''}<h1>${title}</h1><p>${subtitle}</p></div>${action}</section>`;
const sourceLink=m=>/^https:\/\/fdc\.nal\.usda\.gov\//.test(m.sourceUrl||'')?`<a class="source" href="${esc(m.sourceUrl)}" target="_blank" rel="noreferrer">USDA source</a>`:`<span class="source">${esc(m.source||'User-entered label')}</span>`;
function summaryCards(){const t=totals();return `<div class="stats">${[['Energy','calories','kcal'],['Protein','protein','g'],['Carbohydrates','carbs','g'],['Fat','fat','g']].map(([label,key,unit])=>`<div class="card stat"><span class="label">${label}</span><strong>${round(t[key]).toLocaleString()} <small>${unit}</small></strong><div class="rule"></div></div>`).join('')}</div>`;}
function nutritionView(){return intro('','Nutrition','Log a label or choose a food from USDA.', '<button class="primary" data-action="add">+ Log food</button>')+
  (state.meals.some(m=>m.sample)?'<div class="notice row"><span>Sample journal · Fictional meals and numbers, not nutrition advice.</span><button class="text-button" data-action="remove-samples">Start my own journal</button></div>':'')+
  `<div class="row"><span class="date">${dateLabel()}</span><span class="small">Daily totals · no calorie targets</span></div>`+summaryCards()+
  `<div class="columns"><div class="stack"><section class="card"><div class="row"><h2>Today’s food journal</h2><span class="tag">${mealsToday().length} ENTRIES</span></div><p class="privacy-note">Serving sizes and sources stay with every entry.</p><div class="journal">${mealsToday().length?mealsToday().map(m=>`<article class="meal"><div class="meal-icon">◒</div><div><h3>${esc(m.name)}</h3><p>${esc(m.serving)}${m.sample?' · Sample':''}</p><p>P ${round(m.protein)} g · C ${round(m.carbs)} g · F ${round(m.fat)} g</p>${sourceLink(m)}</div><div class="meal-actions"><strong>${round(m.calories)} kcal</strong><button data-remove-meal="${esc(m.id)}" aria-label="Remove ${esc(m.name)}">Remove</button></div></article>`).join(''):'<div class="empty">Your next meal can be your first entry.<br>Use a package label or search USDA.</div>'}</div></section><section class="card"><h2>Less chopping. More choice.</h2><p class="privacy-note">Simple meal ideas, with ingredients you can check. Use package labels for nutrition.</p>${library.meals.map(m=>`<details><summary>${esc(m.name)}</summary><ul class="ingredients">${m.ingredients.map(x=>`<li>${esc(x)}</li>`).join('')}</ul><p class="small">${esc(m.steps)}</p><div class="notice">${esc(m.allergens)}</div></details>`).join('')}</section></div><div class="stack"><section class="card"><h2>Built around your abilities</h2><p class="privacy-note">${esc(state.preferences.position)} movement · ${esc(state.preferences.grip)} · ${esc(state.preferences.prep)}</p><button class="secondary" data-page="preferences">Choose my needs</button></section></div></div>`;}
function coachView(){return intro('','AI coach','Ask a question about food or movement.')+`<div class="columns"><section class="card"><div class="row"><h2>Adapt coach</h2><button class="text-button" data-action="new-chat">New chat</button></div><p class="privacy-note">You choose what the coach receives.</p><div class="chat-log" role="log" aria-live="polite" aria-label="Coach conversation">${messages.length?messages.map(m=>`<div class="message ${m.role==='user'?'user':''}"><small>${m.role==='user'?'You':'Adapt · AI'}</small>${esc(m.text)}</div>`).join(''):'<div class="empty"><div class="symbol">✧</div><h2>What would help today?</h2><p>Tell me what feels difficult, or ask about food and movement.</p></div>'}</div><p class="status" role="status">${busy?'Thinking…':''}</p><p class="form-error" role="alert">${esc(chatError)}</p>${chatError&&library.moves.length?'<details open><summary>Matching movement options</summary>'+routineSteps(library.moves.filter(m=>(state.preferences.position==='Mixed'||m.position===state.preferences.position)&&(state.preferences.grip!=='No gripping'||m.grip===state.preferences.grip)).map(m=>m.id))+'</details>':''}<form id="chat-form"><label class="check"><input name="consent" type="checkbox" ${consent?'checked':''} ${busy?'disabled':''} required>Send my question and this conversation to OpenAI. Don’t include names, diagnoses, or other private details.</label>${sharingControls()}<div class="chat-form"><label>My question<textarea name="message" rows="2" maxlength="2000" placeholder="Write your question here…" required ${busy?'disabled':''}>${esc(draft)}</textarea></label><button class="primary green" ${busy?'disabled':''}>${busy?'Thinking…':'Send'}</button></div></form><p class="privacy-note">Chat clears when you reload. Turning sharing off doesn’t remove earlier messages; use New chat to start fresh.</p></section><aside class="stack"><section class="card coach-card"><h2>About your coach</h2><div class="safe"><p class="small">The coach can explain options. It can’t diagnose conditions, guarantee an exercise is safe, or replace your care team.</p></div></section><section class="card"><h2>Sources over guesses</h2><p class="privacy-note">Food numbers come from USDA or your labels. Movement options link to published NHS guidance.</p><button class="secondary" data-page="movement">Explore movement</button></section></aside></div>`;}
function movementView(){const filtered=library.moves.filter(m=>(state.preferences.position==='Mixed'||m.position===state.preferences.position)&&(state.preferences.grip!=='No gripping'||m.grip==='No gripping'));return intro('','Movement','Choose an exercise or create a routine.','<button class="primary" data-action="make-routine"><span aria-hidden="true">＋</span> AI routine</button>')+`<div class="notice">${esc(library.safety||'Loading source guidance…')}</div><div class="row section-head"><h2>${filtered.length} exercises for your preferences</h2><button class="text-button" data-page="preferences">Change preferences</button></div>${routineShelf()}<div class="workout-grid">${filtered.map(m=>`<article class="card"><span class="tag">${esc(m.position)} · ${esc(m.grip)}</span><h2>${esc(m.name)}</h2><p>${esc(m.setup)}</p><button class="secondary" data-move="${m.id}">View instructions</button><button class="primary ${state.savedMoves.includes(m.id)?'green':''}" data-save-move="${m.id}">${state.savedMoves.includes(m.id)?'Saved to my options':'Save to my options'}</button></article>`).join('')}</div>${filtered.length?'':'<div class="card empty">There are no published options in this starter library for your current preferences. Change your preferences or ask your care team for an appropriate option.</div>'}<section class="card section-head"><h2>Saved exercises</h2><p class="privacy-note">Saved does not mean medically cleared. Your care team can help decide what suits you.</p>${state.savedMoves.length?state.savedMoves.map(id=>library.moves.find(m=>m.id===id)).filter(Boolean).map(m=>`<div class="row meal"><div><h3>${esc(m.name)}</h3><p>${state.completed.some(c=>c.id===m.id&&c.date===today())?'Logged today':'Not logged today'}</p></div><button class="secondary" data-move="${m.id}">Open</button></div>`).join(''):'<p class="empty">Save an option above to keep it here.</p>'}</section>`;}
function preferencesView(){return intro('BUILT AROUND YOU','Your needs come first.','No diagnosis required. Choose what makes things easier.')+`<form id="preferences-form" class="columns"><section class="card"><h2>Movement & meals</h2><p class="privacy-note">Preferences guide the library and can be shared with your coach.</p>${select('Movement position','position',['Seated','Standing','Mixed'],state.preferences.position)}${select('Grip preference','grip',['No gripping','Gripping is okay'],state.preferences.grip)}${select('Meal preparation','prep',['Less chopping','No-cook options','No preference'],state.preferences.prep)}<button class="primary">Save my needs</button><p class="privacy-note">Young users should use Adapt with a parent or teacher. No calorie goals or weight-loss plans are provided.</p></section></form>`;}
function select(label,name,options,value){return `<label>${label}<select name="${name}" aria-label="${esc(label)}">${options.map(v=>`<option ${v===value?'selected':''}>${v}</option>`).join('')}</select></label>`;}
function render(){applyPreferences();$('#breadcrumb').textContent='/ '+pageNames[page];document.querySelectorAll('nav [data-page]').forEach(b=>{b.classList.toggle('active',b.dataset.page===page);if(b.dataset.page===page)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});$('#view').innerHTML=({home:homeView,profile:profileView,calendar:calendarView,nutrition:nutritionView,coach:coachView,movement:movementView,preferences:preferencesView}[page])();const log=$('.chat-log');if(log)log.scrollTop=log.scrollHeight;}
function navigate(next){if(!pageNames[next])return;page=next;render();$('#main').focus();window.scrollTo(0,0);}
function modal(html){$('#dialog-content').innerHTML=html;const heading=$('#dialog-content h2');if(heading){heading.id='dialog-title';$('#dialog').setAttribute('aria-labelledby',heading.id);}$('#dialog').showModal();}
async function api(route,body,signal){let response;try{response=await fetch(route,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:signal||AbortSignal.timeout(65000)});}catch{throw Error('Could not reach the service. Check your internet connection and that Adapt is running.');}let data;try{data=await response.json();}catch{throw Error('The service could not answer. Check your internet connection and try again.');}if(!response.ok)throw Error(data.error?.message||'The request could not be completed.');return data;}
function numberInput(label,name,value='',max=20000){return `<label>${label}<input type="number" name="${name}" min="0" max="${max}" step="any" value="${esc(value)}" required></label>`;}
function addFood(mode='label'){
  const tabs=`<h2>Log food</h2><div class="tabs"><button data-food-tab="label" class="${mode==='label'?'selected':''}">From a food label</button><button data-food-tab="search" class="${mode==='search'?'selected':''}">Search USDA</button></div>`;
  const content=mode==='label'?`<p>Copy the numbers from the package for one serving. Unknown values should stay blank; check the label before saving.</p><form id="food-form"><label>Food name<input name="name" maxlength="100" required></label><label>Serving description<input name="serving" placeholder="For example: 1 cup (170 g)" maxlength="120" required></label><div class="form-grid">${numberInput('Calories (kcal)','calories')}${numberInput('Protein (g)','protein')}${numberInput('Carbohydrates (g)','carbs')}${numberInput('Fat (g)','fat')}</div><label>Number of servings<input name="quantity" type="number" min="0.01" max="100" step="any" value="1" required></label><p class="small">Source: your package label. This entry is not independently verified.</p><p class="form-error" id="food-error" role="alert"></p><button class="primary">Save food</button></form>`:`<p>Search USDA FoodData Central, select the matching food, then confirm its weight. Search terms go to USDA, not the AI.</p><form id="search-form" class="inline"><label>Food name<input name="query" minlength="2" maxlength="150" required></label><button class="primary">Search</button></form><div id="food-results" class="results"></div><p class="form-error" id="food-error" role="alert"></p>`;
  if($('#dialog').open)$('#dialog-content').innerHTML=tabs+content;else modal(tabs+content);
  if(mode==='search')$('#search-form').elements.query.value=searchDraft;
  else{
    const f=$('#food-form');
    for(const [key,value] of Object.entries(foodDraft))if(f.elements[key])f.elements[key].value=value;
    if(!f.elements.name.value)f.elements.name.value=searchDraft;
  }
}
let selectedFood=null;
function showFood(food){selectedFood=food;$('#dialog-content').innerHTML=`<h2>${esc(food.name)}</h2><p>${esc(food.brand)} · ${esc(food.type)}</p><a href="${esc(food.sourceUrl)}" target="_blank" rel="noreferrer">USDA source record</a><p class="privacy-note">Values per 100 g: ${Object.entries(food.per100).map(([k,v])=>`${k}: ${v??'unknown'}`).join(' · ')}</p>${food.missing.length?`<div class="notice">This record is missing ${food.missing.map(esc).join(', ')}. Use a complete food record or a package label.</div><button class="secondary" data-food-tab="label">Enter from a label</button>`:`<form id="usda-form"><label>Amount eaten (grams)<input name="grams" type="number" min="0.1" max="20000" step="any" value="100" required></label><p class="small">Check the food name and preparation match what you ate. Values are estimates, not allergy or medication guidance.</p><p class="form-error" id="food-error" role="alert"></p><button class="primary">Save this portion</button></form>`}`;}
function showMove(id){const m=library.moves.find(m=>m.id===id);if(!m)return;modal(`<h2>${esc(m.name)}</h2><p>${esc(m.position)} · ${esc(m.grip)} · ${esc(m.setup)}</p><ol class="steps">${m.steps.map(s=>`<li>${esc(s)}</li>`).join('')}</ol><a href="${m.source}" target="_blank" rel="noreferrer">${m.sourceName}</a><div class="notice">${esc(library.safety)}</div><button class="primary" data-complete="${m.id}">Log that I tried this today</button> <button class="secondary" data-action="close">Skip for now</button>`);}
async function sendChat(form){
  if(busy)return;
  const d=new FormData(form),message=String(d.get('message')).trim();if(!message)return;
  consent=d.get('consent')==='on';shareContext=Boolean(sharingContext());draft=message;
  const current=++generation,history=messages.slice(-12).map(({role,text})=>({role,text}));
  const context=sharingContext();
  busy=true;chatError='';messages.push({role:'user',text:message});draft='';controller=new AbortController();const timeout=setTimeout(()=>controller?.abort(),65000);render();
  try{const result=await api('/api/chat',{message,history,consent,shareContext,context},controller.signal);if(current===generation){messages.push({role:'assistant',text:result.reply});recordOnce('Asked the AI coach');save();}}
  catch(error){if(current===generation){messages.pop();draft=message;chatError=error.message;}}
  finally{clearTimeout(timeout);if(current===generation){busy=false;controller=null;render();}}
}
document.addEventListener('input',e=>{if(e.target.name==='message')draft=e.target.value;});
document.addEventListener('change',e=>{if(e.target.name==='consent'&&e.target.closest('#chat-form'))consent=e.target.checked;if(e.target.name?.startsWith('share-')){
    const f=e.target.form;
    sharePrefs=!!f.elements['share-prefs']?.checked;shareAge=!!f.elements['share-age']?.checked;
    shareWeight=!!f.elements['share-weight']?.checked;shareJournal=!!f.elements['share-journal']?.checked;
    $('#sharing-preview').innerHTML=sharePreview();
  }});
document.addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b||b.disabled)return;
  if(b.dataset.page){navigate(b.dataset.page);return;}

  if(b.dataset.foodTab){
    const label=$('#food-form'),search=$('#search-form');
    if(label)foodDraft=Object.fromEntries(new FormData(label));
    if(search)searchDraft=search.elements.query.value;
    addFood(b.dataset.foodTab);return;
  }
  if(b.dataset.removeMeal){state.meals=state.meals.filter(m=>String(m.id)!==b.dataset.removeMeal);if(save())toast('Entry removed.');render();return;}
  if(b.dataset.food){
    b.disabled=true;
    try{const food=await api('/api/foods/detail',{id:Number(b.dataset.food)});if(b.isConnected&&$('#dialog').open)showFood(food);}
    catch(error){if(b.isConnected){$('#food-error').textContent=error.message;b.disabled=false;}}
    return;
  }
  if(b.dataset.move){if($('#dialog').open)$('#dialog').close();showMove(b.dataset.move);return;}
  if(b.dataset.saveMove){const id=b.dataset.saveMove;state.savedMoves=state.savedMoves.includes(id)?state.savedMoves.filter(x=>x!==id):[...state.savedMoves,id];if(save())toast('Your movement options are saved.');render();return;}
  if(b.dataset.complete){const id=b.dataset.complete;if(!state.completed.some(c=>c.id===id&&c.date===today()))state.completed.push({id,date:today()});if(save())toast('Movement logged. Rest whenever you need.');$('#dialog').close();render();return;}
  switch(b.dataset.action){
    case 'add':foodDraft={};searchDraft='';addFood();break;
    case 'close':$('#dialog').close();break;
    case 'remove-samples':state.meals=state.meals.filter(m=>!m.sample);if(save())toast('Your journal is ready.');render();break;
    case 'new-chat':generation++;controller?.abort();controller=null;busy=false;messages=[];draft='';chatError='';shareContext=false;resetSharing();render();break;
    case 'export':{const a=document.createElement('a');const url=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}));a.href=url;a.download='adapt-entries.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);break;}
    case 'clear':modal('<h2>Clear local data?</h2><p>This deletes Adapt’s entries and preferences in this browser, including the earlier prototype journal. Export first if you want a copy.</p><button class="primary" data-action="confirm-clear">Clear my data</button> <button class="secondary" data-action="close">Keep it</button>');break;
    case 'confirm-clear':try{AdaptStorage.clear();state=AdaptStorage.empty();storageBlocked=false;$('#storage-warning').hidden=true;save();generation++;controller?.abort();busy=false;messages=[];draft='';chatError='';shareContext=false;resetSharing();consent=false;resetDaily();$('#dialog').close();navigate('home');inviteProfile();toast('Local data cleared.');}catch{toast('Could not clear browser storage.');}break;
  }
});
document.addEventListener('submit',async e=>{
  if(e.target.method==='dialog')return;
  e.preventDefault();const f=e.target,d=Object.fromEntries(new FormData(f));
  if(f.id==='chat-form'){await sendChat(f);return;}
  if(f.id==='preferences-form'){Object.assign(state.preferences,{position:d.position,grip:d.grip,prep:d.prep});if(save())toast('Your needs are saved.');render();return;}
  if(f.id==='food-form'||f.id==='usda-form'){
    let meal;
    if(f.id==='food-form'){const quantity=Number(d.quantity);if(!d.name.trim()||!d.serving.trim()||!Number.isFinite(quantity)||quantity<=0)return;meal={name:d.name.trim(),serving:`${quantity} × ${d.serving.trim()}`,source:'User-entered package label',...Object.fromEntries(['calories','protein','carbs','fat'].map(k=>[k,Number(d[k])*quantity]))};}
    else{const grams=Number(d.grams);meal={name:selectedFood.name,serving:`${grams} g`,source:selectedFood.source,sourceUrl:selectedFood.sourceUrl,...Object.fromEntries(Object.entries(selectedFood.per100).map(([k,v])=>[k,v*grams/100]))};}
    meal={...meal,id:crypto.randomUUID(),date:today()};if(!AdaptStorage.validMeal(meal)){$('#food-error').textContent='Check the amounts and serving size before saving.';return;}
    state.meals.push(meal);const saved=save();$('#dialog').close();render();if(saved)toast('Food saved on this computer.');return;
  }
  if(f.id==='search-form'){searchDraft=d.query;const button=f.querySelector('button');button.disabled=true;button.textContent='Searching…';$('#food-error').textContent='';try{const {foods}=await api('/api/foods/search',{query:d.query,kind:'all'});if(!f.isConnected||!$('#dialog').open)return;$('#food-results').innerHTML=foods.length?foods.map(food=>`<button data-food="${food.id}">${esc(food.name)}<small>${esc(food.brand)} · ${esc(food.type)}</small></button>`).join(''):'<p>No matching foods. Try another name or enter a package label.</p>';}catch(error){if(!f.isConnected)return;$('#food-error').textContent=error.message;$('#food-results').innerHTML='<button data-food-tab="label">Continue with a package label</button>';}finally{button.disabled=false;button.textContent='Search';}return;}
  });
render();
inviteProfile();
fetch('/api/library').then(r=>{if(!r.ok)throw Error();return r.json();}).then(l=>{library=l;if(['movement','nutrition','calendar'].includes(page))render();}).catch(()=>toast('Movement guidance could not load. Reload to try again. Meal logging is still available.'));

function routineName(r){return r.customName||r.position+' '+r.focus.toLowerCase()+' routine';}
function routineShelf(){
  if(!state.routines.length||!library.moves.length)return '';
  return '<section class="card section-head routine-list"><h2>My AI routines</h2>'+state.routines.map((r,i)=>
    '<details><summary>'+esc(routineName(r))+'</summary>'+routineSteps(r.ids)+manageButtons('routine',String(i))+'</details>'
  ).join('')+'</section>';
}
function routineSteps(ids){
  return '<ol class="steps">'+ids.map(id=>{
    const m=library.moves.find(item=>item.id===id);
    return m?'<li><button class="text-button" data-move="'+esc(m.id)+'">'+esc(m.name)+'</button><p>'+esc(m.position)+' · '+esc(m.grip)+' · '+esc(m.setup)+'</p></li>':'';
  }).join('')+'</ol>';
}
document.addEventListener('click',e=>{
  if(!e.target.closest('[data-action="make-routine"]'))return;
  modal('<h2>Create an AI routine</h2><form id="routine-form">'+
    select('Movement position','position',['Seated','Standing','Mixed'],state.preferences.position)+
    select('Grip preference','grip',['No gripping','Gripping is okay'],state.preferences.grip)+
    select('Focus','focus',['Variety','Upper body','Lower body'],'Variety')+
    '<label class="check"><input type="checkbox" name="consent" required>Send these choices to the AI to select exercises for my routine.</label><p class="form-error" role="alert"></p><button class="primary">Generate routine</button></form>');
});
document.addEventListener('submit',async e=>{
  const f=e.target;if(f.id!=='routine-form')return;
  e.preventDefault();
  const button=f.querySelector('button');if(button.disabled)return;
  const data=Object.fromEntries(new FormData(f));
  f.querySelector('.routine-alternatives')?.remove();
  const matches=library.moves.filter(m=>(data.position==='Mixed'||m.position===data.position)&&(data.grip!=='No gripping'||m.grip===data.grip)&&(data.focus==='Variety'||m.focus===data.focus));
  if(!library.moves.length){f.querySelector('[role="alert"]').textContent='The exercise library has not loaded. Close this dialog and reload to try again.';return;}
  if(!matches.length){f.querySelector('[role="alert"]').textContent='No '+data.focus.toLowerCase()+' exercise matches '+data.position.toLowerCase()+' movement with '+data.grip.toLowerCase()+'. Change a choice above to try again.';return;}
  button.disabled=true;button.textContent='Creating routine…';
  try{
    const {ids}=await api('/api/routine',{...data,consent:data.consent==='on'});
    if(!f.isConnected||!$('#dialog').open)return;
    if(!state.routines.some(r=>r.focus===data.focus&&r.position===data.position&&r.ids.join()===ids.join())){
      state.routines.push({focus:data.focus,position:data.position,ids});
    }
    const saved=save();$('#dialog').close();render();
    const routines=document.querySelectorAll('.routine-list details');
    const index=state.routines.findIndex(r=>r.focus===data.focus&&r.position===data.position&&r.ids.join()===ids.join());
    if(routines[index]){routines[index].open=true;routines[index].querySelector('summary').focus();}
    if(saved)toast('Your routine is ready in My AI routines.');
  }catch(err){if(f.isConnected){f.querySelector('[role="alert"]').textContent=err.message;
    f.insertAdjacentHTML('beforeend','<section class="routine-alternatives"><h3>Matching library exercises</h3>'+routineSteps(matches.map(m=>m.id))+'</section>');
    button.disabled=false;button.textContent='Generate routine';}}
});

const guideStops=[
  {page:'home',title:'Find an idea for today',copy:'Start on Home with what feels doable right now.',steps:['Under “What works for me today?”, choose a meal or movement and any needs that apply.','Choose “Find my idea”. For a meal, use a swap beside a difficult step, then “Use this again” to save your version.']},
  {page:'nutrition',title:'Log the portion you ate',copy:'Nutrition keeps your food journal and daily totals.',steps:['Choose “Log food” and enter a package label or search USDA.','Check the serving size and amount before saving. For a saved recipe, open it on Home to log your usual portion or change it.']},
  {page:'movement',title:'Choose an exercise',copy:'Each exercise lists its position, grip needs and setup.',steps:['Open “View instructions” to read the steps. Log an exercise after you try it.','For a routine, choose “＋ AI routine”, pick your preferences and confirm what you want to send.']},
  {page:'calendar',title:'See what you did',copy:'Calendar brings your meals, movement and check-ins together by day.',steps:['Select a date to see its entries. Use the arrows to change months.','If you logged something by mistake, choose “Remove” beside that entry.']},
  {page:'coach',title:'Ask the AI coach',copy:'Ask a food or movement question in your own words.',steps:['Open “Choose what to share” if you want the coach to use your preferences or journal.','Review the sharing summary, enter your question, and select “Send” when ready.']},
  {page:'preferences',title:'Set your everyday needs',copy:'My needs saves the choices you use most often.',steps:['Choose the movement position, grip and meal preparation that suit you. Select “Save my needs”.','Use the Text size slider at the top of any page to make the site easier to read.']},
  {page:'profile',title:'Make the space yours',copy:'A profile is optional and stays in this browser.',steps:['In My profile, choose a focus and add a nickname if you like.','After creating a profile, you can edit optional details. Reopen “Site guide” anytime to revisit these steps.']}
];
let guideIndex=0;
function showGuideStop(){
  const stop=guideStops[guideIndex];
  $('#guide-count').textContent='Site guide · '+(guideIndex+1)+' of '+guideStops.length;
  $('#guide-title').textContent=stop.title;
  $('#guide-copy').textContent=stop.copy;
  $('#guide-actions').replaceChildren(...stop.steps.map(text=>{
    const item=document.createElement('li');item.textContent=text;return item;
  }));
  $('#guide-visit').textContent='Open '+pageNames[stop.page];
  $('#guide-back').disabled=guideIndex===0;
  $('#guide-next').textContent=guideIndex===guideStops.length-1?'Finish guide':'Next';
  $('#guide-title').focus();
}
function openSiteGuide(){
  $('#guide').showModal();showGuideStop();
}
$('#site-guide').addEventListener('click',openSiteGuide);
$('#guide-close').addEventListener('click',()=>$('#guide').close());
$('#guide-back').addEventListener('click',()=>{guideIndex--;showGuideStop();});
$('#guide-next').addEventListener('click',()=>{
  if(guideIndex===guideStops.length-1){guideIndex=0;$('#guide').close();return;}
  guideIndex++;showGuideStop();
});
$('#guide-visit').addEventListener('click',()=>$('#guide').close('visit'));
$('#guide').addEventListener('close',()=>{
  const visit=$('#guide').returnValue==='visit';
  $('#guide').returnValue='';
  if(visit){
    const destination=guideStops[guideIndex].page;
    if(destination!==page)navigate(destination);else $('#main').focus();
  }else $('#site-guide').focus();
});
