'use strict';
const $=selector=>document.querySelector(selector);
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const today=AdaptStorage.day;
let state,storageBlocked=false;
try{state=AdaptStorage.load();}catch{state=AdaptStorage.empty();storageBlocked=true;$('#storage-warning').hidden=false;$('#storage-warning').textContent='Your saved entries could not be read. They have not been overwritten. Changes will last for this session only.';}
let page='home',library={moves:[],meals:[],safety:''},status={},messages=[],busy=false,shareContext=false,consent=false,chatError='',draft='',generation=0,controller;
const pageNames={home:'Home',profile:'My profile',calendar:'Calendar',nutrition:'Nutrition',coach:'AI coach',movement:'Movement',preferences:'My needs'};
let toastTimer;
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
  if($('#welcome').returnValue==='create'){
    navigate('profile');
    $('#daily-profile input').focus();
  }
});
function inviteProfile(){
  if(!state.profile){
    $('#welcome').returnValue='';
    $('#welcome').showModal();
  }
}
const mealsToday=()=>state.meals.filter(m=>m.date===today());
const totals=()=>mealsToday().reduce((a,m)=>{for(const k of ['calories','protein','carbs','fat'])a[k]+=m[k];return a;},{calories:0,protein:0,carbs:0,fat:0});
const round=n=>Math.round(n*10)/10;
const dateLabel=()=>new Date().toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'});
const intro=(eyebrow,title,subtitle,action='')=>`<section class="intro"><div><div class="eyebrow">${eyebrow}</div><h1>${title}</h1><p>${subtitle}</p></div>${action}</section>`;
const sourceLink=m=>/^https:\/\/fdc\.nal\.usda\.gov\//.test(m.sourceUrl||'')?`<a class="source" href="${esc(m.sourceUrl)}" target="_blank" rel="noreferrer">USDA source</a>`:`<span class="source">${esc(m.source||'User-entered label')}</span>`;
function summaryCards(){const t=totals();return `<div class="stats">${[['Energy','calories','kcal'],['Protein','protein','g'],['Carbohydrates','carbs','g'],['Fat','fat','g']].map(([label,key,unit])=>`<div class="card stat"><span class="label">${label}</span><strong>${round(t[key]).toLocaleString()} <small>${unit}</small></strong><div class="rule"></div></div>`).join('')}</div>`;}
function nutritionView(){return intro('NOURISH YOUR EVERYDAY','Good food. Your way.','A little less guesswork. A little more support.', '<button class="primary" data-action="add">+ Log food</button>')+
  (state.meals.some(m=>m.sample)?'<div class="notice row"><span>Sample journal · Fictional meals and numbers, not nutrition advice.</span><button class="text-button" data-action="remove-samples">Start my own journal</button></div>':'')+
  `<div class="row"><span class="date">${dateLabel()}</span><span class="small">Daily totals · no calorie targets</span></div>`+summaryCards()+
  `<div class="columns"><div class="stack"><section class="card"><div class="row"><h2>Today’s food journal</h2><span class="tag">${mealsToday().length} ENTRIES</span></div><p class="privacy-note">Serving sizes and sources stay with every entry.</p><div class="journal">${mealsToday().length?mealsToday().map(m=>`<article class="meal"><div class="meal-icon">◒</div><div><h3>${esc(m.name)}</h3><p>${esc(m.serving)}${m.sample?' · Sample':''}</p><p>P ${round(m.protein)} g · C ${round(m.carbs)} g · F ${round(m.fat)} g</p>${sourceLink(m)}</div><div class="meal-actions"><strong>${round(m.calories)} kcal</strong><button data-remove-meal="${esc(m.id)}" aria-label="Remove ${esc(m.name)}">Remove</button></div></article>`).join(''):'<div class="empty">Your next meal can be your first entry.<br>Use a package label or search USDA.</div>'}</div></section><section class="card"><h2>Less chopping. More choice.</h2><p class="privacy-note">Simple meal ideas, with ingredients you can check. Use package labels for nutrition.</p>${library.meals.map(m=>`<details><summary>${esc(m.name)}</summary><ul class="ingredients">${m.ingredients.map(x=>`<li>${esc(x)}</li>`).join('')}</ul><p class="small">${esc(m.steps)}</p><div class="notice">${esc(m.allergens)}</div></details>`).join('')}</section></div><div class="stack"><section class="card coach-card"><div class="symbol">✧</div><h2>Support that starts<br>with you.</h2><p>Ask about easy meals or movement that fits your needs. Your coach listens, then helps you find a next step.</p><button class="primary green" data-page="coach">Talk to my coach</button><p class="privacy-note">AI can make mistakes. You stay in control.</p></section><section class="card"><h2>Built around your abilities</h2><p class="privacy-note">${esc(state.preferences.position)} movement · ${esc(state.preferences.grip)} · ${esc(state.preferences.prep)}</p><button class="secondary" data-page="preferences">Choose my needs</button></section><section class="card"><h2>Why Adapt?</h2><p class="privacy-note">Food logging and accessible movement in one place, with a coach that considers your preferences.</p><a class="source" href="https://www.cdc.gov/disability-and-health/conditions/obesity.html" target="_blank" rel="noreferrer">Read the CDC evidence</a></section></div></div>`;}
function coachView(){return intro('A LITTLE SUPPORT','Meet your everyday coach.','Ask a fitness or food question. We’ll take it one step at a time.')+`<div class="columns"><section class="card"><div class="row"><h2>Adapt coach</h2><button class="text-button" data-action="new-chat">New chat</button></div><p class="privacy-note">Only sent questions trigger AI. No background monitoring or unsolicited advice.</p><div class="chat-log" role="log" aria-live="polite" aria-label="Coach conversation">${messages.length?messages.map(m=>`<div class="message ${m.role==='user'?'user':''}"><small>${m.role==='user'?'You':'Adapt · AI'}</small>${esc(m.text)}</div>`).join(''):'<div class="empty"><div class="symbol">✧</div><h2>What would help today?</h2><p>Tell me what feels difficult, or ask about food and movement.</p></div>'}</div><p class="status" role="status">${busy?'Thinking…':''}</p><p class="form-error" role="alert">${esc(chatError)}</p><form id="chat-form"><label class="check"><input name="consent" type="checkbox" ${consent?'checked':''} ${busy?'disabled':''} required>Send my question and this conversation to OpenAI. Don’t include names, diagnoses, or other private details.</label><label class="check"><input name="sharing" type="checkbox" ${shareContext?'checked':''} ${busy?'disabled':''}>Also share my optional age, weight, goal, preferences, today’s non-sample food entries, and saved movement choices.</label><div class="chat-form"><label>My question<textarea name="message" rows="2" maxlength="2000" placeholder="Write your question here…" required ${busy?'disabled':''}>${esc(draft)}</textarea></label><button class="primary green" ${busy?'disabled':''}>${busy?'Thinking…':'Send'}</button></div></form><p class="privacy-note">Chat clears when you reload. Turning sharing off doesn’t remove earlier messages; use New chat to start fresh.</p></section><aside class="stack"><section class="card coach-card"><h2>Care, without pressure.</h2><p>Kind words. No body comparisons. No weight-loss targets.</p><div class="safe"><p class="small">The coach can explain options. It can’t diagnose conditions, guarantee an exercise is safe, or replace your care team.</p></div></section><section class="card"><h2>Sources over guesses</h2><p class="privacy-note">Food numbers come from USDA or your labels. Movement options link to published NHS guidance.</p><button class="secondary" data-page="movement">Explore movement</button></section></aside></div>`;}
function movementView(){const filtered=library.moves.filter(m=>(state.preferences.position==='Mixed'||m.position===state.preferences.position)&&(state.preferences.grip!=='No gripping'||m.grip==='No gripping'));return intro('MOVE AT YOUR PACE','Find what works for you.','Save options you want to discuss or try. Rest counts, too.','<button class="primary" data-action="make-routine"><span aria-hidden="true">＋</span> AI routine</button>')+`<div class="notice">${esc(library.safety||'Loading source guidance…')}</div><div class="row section-head"><h2>${filtered.length} exercises for your preferences</h2><button class="text-button" data-page="preferences">Change preferences</button></div>${routineShelf()}<div class="workout-grid">${filtered.map(m=>`<article class="card"><div class="movement-art" aria-hidden="true">${m.id==='neck'?'◡':m.id==='chest'?'╰ ◯ ╯':'⌁'}</div><span class="tag">${esc(m.position)} · ${esc(m.grip)}</span><h2>${esc(m.name)}</h2><p>${esc(m.setup)}</p><button class="secondary" data-move="${m.id}">View instructions</button><button class="primary ${state.savedMoves.includes(m.id)?'green':''}" data-save-move="${m.id}">${state.savedMoves.includes(m.id)?'Saved to my options':'Save to my options'}</button></article>`).join('')}</div>${filtered.length?'':'<div class="card empty">There are no published options in this starter library for your current preferences. Change your preferences or ask your care team for an appropriate option.</div>'}<section class="card section-head"><h2>My movement options</h2><p class="privacy-note">Saved does not mean medically cleared. Your care team can help decide what suits you.</p>${state.savedMoves.length?state.savedMoves.map(id=>library.moves.find(m=>m.id===id)).filter(Boolean).map(m=>`<div class="row meal"><div><h3>${esc(m.name)}</h3><p>${state.completed.some(c=>c.id===m.id&&c.date===today())?'Logged today':'Not logged today'}</p></div><button class="secondary" data-move="${m.id}">Open</button></div>`).join(''):'<p class="empty">Save an option above to keep it here.</p>'}</section>`;}
function preferencesView(){return intro('BUILT AROUND YOU','Your needs come first.','No diagnosis required. Choose what makes things easier.')+`<form id="preferences-form" class="columns"><section class="card"><h2>Movement & meals</h2><p class="privacy-note">Preferences guide the library and can be shared with your coach.</p>${select('Movement position','position',['Seated','Standing','Mixed'],state.preferences.position)}${select('Grip preference','grip',['No gripping','Gripping is okay'],state.preferences.grip)}${select('Meal preparation','prep',['Less chopping','No-cook options','No preference'],state.preferences.prep)}<button class="primary">Save my needs</button><p class="privacy-note">Young users should use Adapt with a parent or teacher. No calorie goals or weight-loss plans are provided.</p></section></form>`;}
function select(label,name,options,value){return `<label>${label}<select name="${name}">${options.map(v=>`<option ${v===value?'selected':''}>${v}</option>`).join('')}</select></label>`;}
function render(){applyPreferences();$('#breadcrumb').textContent='/ '+pageNames[page];document.querySelectorAll('nav [data-page]').forEach(b=>{b.classList.toggle('active',b.dataset.page===page);if(b.dataset.page===page)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});$('#view').innerHTML=({home:homeView,profile:profileView,calendar:calendarView,nutrition:nutritionView,coach:coachView,movement:movementView,preferences:preferencesView}[page])();const log=$('.chat-log');if(log)log.scrollTop=log.scrollHeight;}
function navigate(next){if(!pageNames[next])return;page=next;render();$('#main').focus();window.scrollTo(0,0);}
function modal(html){$('#dialog-content').innerHTML=html;$('#dialog').showModal();}
async function api(route,body,signal){let response;try{response=await fetch(route,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:signal||AbortSignal.timeout(65000)});}catch{throw Error('Could not reach the service. Check your internet connection and that Adapt is running.');}let data;try{data=await response.json();}catch{throw Error('The service could not answer. Check your internet connection and try again.');}if(!response.ok)throw Error(data.error?.message||'The request could not be completed.');return data;}
function numberInput(label,name,value='',max=20000){return `<label>${label}<input type="number" name="${name}" min="0" max="${max}" step="any" value="${esc(value)}" required></label>`;}
function addFood(mode='label'){
  const tabs=`<h2>Log food</h2><div class="tabs"><button data-food-tab="label" class="${mode==='label'?'selected':''}">From a food label</button><button data-food-tab="search" class="${mode==='search'?'selected':''}">Search USDA</button></div>`;
  const content=mode==='label'?`<p>Copy the numbers from the package for one serving. Unknown values should stay blank; check the label before saving.</p><form id="food-form"><label>Food name<input name="name" maxlength="100" required></label><label>Serving description<input name="serving" placeholder="For example: 1 cup (170 g)" maxlength="120" required></label><div class="form-grid">${numberInput('Calories (kcal)','calories')}${numberInput('Protein (g)','protein')}${numberInput('Carbohydrates (g)','carbs')}${numberInput('Fat (g)','fat')}</div><label>Number of servings<input name="quantity" type="number" min="0.01" max="100" step="any" value="1" required></label><p class="small">Source: your package label. This entry is not independently verified.</p><p class="form-error" id="food-error" role="alert"></p><button class="primary">Save food</button></form>`:`<p>Search USDA FoodData Central, select the matching food, then confirm its weight. Search terms go to USDA, not the AI.</p><form id="search-form" class="inline"><label>Food name<input name="query" minlength="2" maxlength="150" required></label><button class="primary">Search</button></form><div id="food-results" class="results"></div><p class="form-error" id="food-error" role="alert"></p>`;
  if($('#dialog').open)$('#dialog-content').innerHTML=tabs+content;else modal(tabs+content);
}
let selectedFood=null;
function showFood(food){selectedFood=food;$('#dialog-content').innerHTML=`<h2>${esc(food.name)}</h2><p>${esc(food.brand)} · ${esc(food.type)}</p><a href="${esc(food.sourceUrl)}" target="_blank" rel="noreferrer">USDA source record</a><p class="privacy-note">Values per 100 g: ${Object.entries(food.per100).map(([k,v])=>`${k}: ${v??'unknown'}`).join(' · ')}</p>${food.missing.length?`<div class="notice">This record is missing ${food.missing.map(esc).join(', ')}. Use a complete food record or a package label.</div><button class="secondary" data-food-tab="label">Enter from a label</button>`:`<form id="usda-form"><label>Amount eaten (grams)<input name="grams" type="number" min="0.1" max="20000" step="any" value="100" required></label><p class="small">Check the food name and preparation match what you ate. Values are estimates, not allergy or medication guidance.</p><p class="form-error" id="food-error" role="alert"></p><button class="primary">Save this portion</button></form>`}`;}
function showMove(id){const m=library.moves.find(m=>m.id===id);if(!m)return;modal(`<h2>${esc(m.name)}</h2><p>${esc(m.setup)}</p><ol class="steps">${m.steps.map(s=>`<li>${esc(s)}</li>`).join('')}</ol><a href="${m.source}" target="_blank" rel="noreferrer">${m.sourceName}</a><div class="notice">${esc(library.safety)}</div><button class="primary" data-complete="${m.id}">Log that I tried this today</button> <button class="secondary" data-action="close">Skip for now</button>`);}
async function sendChat(form){
  if(busy)return;
  const d=new FormData(form),message=String(d.get('message')).trim();if(!message)return;
  consent=d.get('consent')==='on';shareContext=d.get('sharing')==='on';draft=message;
  const current=++generation,history=messages.slice(-12).map(({role,text})=>({role,text}));
  const context=shareContext?{profile:coachProfile(),preferences:state.preferences,entries:mealsToday().filter(m=>!m.sample).slice(-15).map(({name,serving,calories,protein,carbs,fat,source,sourceUrl})=>({name,serving,calories,protein,carbs,fat,source,sourceUrl})),savedMovement:state.savedMoves}:null;
  busy=true;chatError='';messages.push({role:'user',text:message});draft='';controller=new AbortController();const timeout=setTimeout(()=>controller?.abort(),65000);render();
  try{const result=await api('/api/chat',{message,history,consent,shareContext,context},controller.signal);if(current===generation){messages.push({role:'assistant',text:result.reply});recordOnce('Asked the AI coach');save();}}
  catch(error){if(current===generation){messages.pop();draft=message;chatError=error.message;}}
  finally{clearTimeout(timeout);if(current===generation){busy=false;controller=null;render();}}
}
document.addEventListener('input',e=>{if(e.target.name==='message')draft=e.target.value;});
document.addEventListener('change',e=>{if(e.target.name==='consent'&&e.target.closest('#chat-form'))consent=e.target.checked;if(e.target.name==='sharing')shareContext=e.target.checked;});
document.addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b||b.disabled)return;
  if(b.dataset.page){navigate(b.dataset.page);return;}

  if(b.dataset.foodTab){addFood(b.dataset.foodTab);return;}
  if(b.dataset.removeMeal){state.meals=state.meals.filter(m=>String(m.id)!==b.dataset.removeMeal);if(save())toast('Entry removed.');render();return;}
  if(b.dataset.food){b.disabled=true;try{showFood(await api('/api/foods/detail',{id:Number(b.dataset.food)}));}catch(error){$('#food-error').textContent=error.message;b.disabled=false;}return;}
  if(b.dataset.move){showMove(b.dataset.move);return;}
  if(b.dataset.saveMove){const id=b.dataset.saveMove;state.savedMoves=state.savedMoves.includes(id)?state.savedMoves.filter(x=>x!==id):[...state.savedMoves,id];if(save())toast('Your movement options are saved.');render();return;}
  if(b.dataset.complete){const id=b.dataset.complete;if(!state.completed.some(c=>c.id===id&&c.date===today()))state.completed.push({id,date:today()});if(save())toast('Movement logged. Rest whenever you need.');$('#dialog').close();render();return;}
  switch(b.dataset.action){
    case 'add':addFood();break;
    case 'close':$('#dialog').close();break;
    case 'remove-samples':state.meals=state.meals.filter(m=>!m.sample);if(save())toast('Your journal is ready.');render();break;
    case 'new-chat':generation++;controller?.abort();controller=null;busy=false;messages=[];draft='';chatError='';shareContext=false;render();break;
    case 'export':{const a=document.createElement('a');const url=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}));a.href=url;a.download='adapt-entries.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);break;}
    case 'clear':modal('<h2>Clear local data?</h2><p>This deletes Adapt’s entries and preferences in this browser, including the earlier prototype journal. Export first if you want a copy.</p><button class="primary" data-action="confirm-clear">Clear my data</button> <button class="secondary" data-action="close">Keep it</button>');break;
    case 'confirm-clear':try{AdaptStorage.clear();state=AdaptStorage.empty();storageBlocked=false;$('#storage-warning').hidden=true;save();generation++;controller?.abort();busy=false;messages=[];draft='';chatError='';shareContext=false;consent=false;resetDaily();$('#dialog').close();navigate('home');inviteProfile();toast('Local data cleared.');}catch{toast('Could not clear browser storage.');}break;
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
  if(f.id==='search-form'){const button=f.querySelector('button');button.disabled=true;button.textContent='Searching…';$('#food-error').textContent='';try{const {foods}=await api('/api/foods/search',{query:d.query,kind:'all'});$('#food-results').innerHTML=foods.length?foods.map(food=>`<button data-food="${food.id}">${esc(food.name)}<small>${esc(food.brand)} · ${esc(food.type)}</small></button>`).join(''):'<p>No matching foods. Try another name or enter a package label.</p>';}catch(error){$('#food-error').textContent=error.message;}finally{button.disabled=false;button.textContent='Search';}return;}
  });
render();
inviteProfile();
Promise.all([fetch('/api/status').then(r=>r.json()),fetch('/api/library').then(r=>r.json())]).then(([s,l])=>{status=s;library=l;if(!['home','profile','calendar'].includes(page))render();}).catch(()=>toast('Adapt could not load its services. Check your internet connection and reload.'));

function routineShelf(){
  if(!state.routines.length||!library.moves.length)return '';
  return '<section class="card section-head routine-list"><h2>My AI routines</h2>'+state.routines.map(r=>
    '<details><summary>'+esc(r.focus)+' · '+esc(r.position)+'</summary>'+routineSteps(r.ids)+'</details>'
  ).join('')+'</section>';
}
function routineSteps(ids){
  return '<ol class="steps">'+ids.map(id=>{
    const m=library.moves.find(item=>item.id===id);
    return m?'<li><button class="text-button" data-move="'+esc(m.id)+'">'+esc(m.name)+'</button></li>':'';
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
  }catch(err){if(f.isConnected){f.querySelector('[role="alert"]').textContent=err.message;button.disabled=false;button.textContent='Generate routine';}}
});
