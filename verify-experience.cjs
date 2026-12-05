'use strict';
const {chromium}=require('playwright');
const fs=require('node:fs');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.ADAPT_BROWSER_PATH});
  try{
    const p=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'});p.setDefaultTimeout(3500);
    const errors=[],requests=[];p.on('pageerror',e=>errors.push(e.message));
    const files={'/':'index.html','/app.js':'app.js','/daily.js':'daily.js','/storage.js':'storage.js','/styles.css':'styles.css'};
    await p.route('**/*',r=>{
      const u=new URL(r.request().url()),k=u.pathname;
      if(u.origin!=='https://adapt.invalid')return r.abort();
      if(files[k])return r.fulfill({body:fs.readFileSync(files[k]),contentType:k==='/'?'text/html':k.endsWith('.css')?'text/css':'text/javascript'});
      if(k==='/api/library')return r.fulfill({json:require('./wellness-library.cjs')});
      if(k==='/api/chat'){requests.push(r.request().postDataJSON());return r.fulfill({json:{reply:'Test reply'}});}
      return r.fulfill({status:503,json:{error:{message:'Service unavailable.'}}});
    });
    const click=t=>p.getByRole('button',{name:t,exact:true}).click();
    const nav=k=>p.locator('nav [data-page='+k+']').click();
    await p.goto('https://adapt.invalid');assert.equal(await p.evaluate(()=>document.activeElement.textContent),'Try Adapt first');await p.keyboard.press('Enter');
    await p.reload();
    await click('Take the tour');
    const guide=p.locator('#guide');
    assert.match(await guide.ariaSnapshot(),/Find an idea for today/);
    await click('Next');await click('Back');await click('Next');
    await click('Open Nutrition');await p.locator('#view [data-action=add]').waitFor();
    await click('Site guide');
    for(let i=0;i<5;i++)await click('Next');
    await click('Finish guide');
    await nav('profile');await p.getByLabel('Nickname (optional)').fill('Unsaved draft');
    await click('Site guide');assert.match(await guide.ariaSnapshot(),/1 of 7/);
    await p.keyboard.press('Escape');
    assert.equal(await p.getByLabel('Nickname (optional)').inputValue(),'Unsaved draft');
    assert.equal(await p.evaluate(()=>document.activeElement.id),'site-guide');
    await nav('home');
    await p.locator('#text-size').focus();await p.keyboard.press('End');
    await p.getByLabel('Avoid chopping').press('Space');await p.getByRole('button',{name:'Find my idea'}).press('Enter');
    const swap=p.getByRole('button',{name:'Use salsa instead of chopping'});
    await p.keyboard.press('Tab');await p.keyboard.press('Tab');await p.keyboard.press('Tab');
    assert(await swap.evaluate(el=>el===document.activeElement));await p.keyboard.press('Enter');
    assert.match(await p.locator('#daily-idea').ariaSnapshot(),/Undo/);
    assert.match(await p.locator('#toast').innerText(),/Prepared salsa/);await p.keyboard.press('Enter');await swap.press('Enter');
    await p.keyboard.press('Tab');await p.keyboard.press('Enter');
    const card=p.locator('[data-version]').first();assert(await card.getAttribute('open')!==null);
    await click('Add nutrition per serving');
    const rows=p.locator('.ingredient-row');for(let i=0;i<3;i++){
      const r=rows.nth(i);await r.locator('[name=amount]').fill(i===0?'2':'1');
      await r.locator('[name=calories]').fill('100');await r.locator('[name=protein]').fill('2');
      await r.locator('[name=carbs]').fill('11');if(i!==1)await r.locator('[name=fat]').fill('3');
    }
    await click('Save recipe nutrition');await p.getByLabel('Servings eaten',{exact:false}).fill('0.5');
    assert.match(await p.locator('.portion-preview').innerText(),/200.*4.*22.*unknown/);
    await click('Log this portion');await nav('calendar');await p.getByText('Logged meal',{exact:true}).waitFor();
    await nav('home');await card.locator('summary').first().click();assert.equal(await p.getByLabel('Servings eaten',{exact:false}).inputValue(),'0.5');
    await click('Rename');await p.getByLabel('Name',{exact:true}).fill('My lunch');await click('Save name');await p.getByText('My lunch',{exact:true}).waitFor();
    await nav('nutrition');assert.match(await p.locator('.stats').innerText(),/unknown/i);
    await click('+ Log food');await p.locator('#food-form [name=name]').fill('draft meal');await p.locator('[data-food-tab=search]').click();await p.getByLabel('Food name').fill('oats');await click('Search');await click('Continue with a package label');assert.equal(await p.getByLabel('Food name').inputValue(),'draft meal');await p.keyboard.press('Escape');
    await nav('profile');assert.equal(await p.getByLabel('Age in years').count(),0);await click('Create my profile');await nav('profile');await p.getByText('Edit optional age and weight').click();await p.getByLabel('Age in years').fill('25');await p.getByLabel('Weight',{exact:true}).fill('65');await click('Save profile');
    await nav('coach');await p.getByText('Choose what to share').click();await p.getByLabel('Meal and movement preferences',{exact:true}).check();await p.locator('#chat-form [name=consent]').check();await p.locator('textarea').fill('A meal idea?');await click('Send');await p.locator('.message').filter({hasText:'Test reply'}).waitFor();assert.deepEqual(Object.keys(requests[0].context),['preferences']);
    await nav('movement');await p.locator('[data-action=make-routine]').click();await p.getByLabel('Movement position').selectOption('Standing');await p.getByLabel('Focus',{exact:true}).selectOption('Upper body');await p.locator('#routine-form [name=consent]').check();await click('Generate routine');assert.match(await p.locator('#routine-form [role=alert]').innerText(),/No upper body/);
    await p.getByLabel('Movement position').selectOption('Seated');await click('Generate routine');await p.locator('.routine-alternatives button').first().click();await p.locator('[data-complete]').click();
    await nav('calendar');await p.getByText('Tried movement',{exact:true}).waitFor();await p.locator('[data-correct=meals]').first().click();assert.equal(await p.getByText('Logged meal',{exact:true}).count(),0);
    await p.reload();await p.getByText('Your day at a glance').waitFor();await p.getByText('My lunch',{exact:true}).click();await click('Remove saved version');assert.equal(await card.count(),0);
    for(const k of ['home','calendar','nutrition','movement','coach','profile','preferences']){
      await nav(k);const extra=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
      assert(extra<=1,k+' horizontal overflow '+extra);
    }
    assert.deepEqual(errors,[]);console.log('Mobile 200%, keyboard meal flow, accessibility tree, swaps, portions, missing labels, calendar corrections, privacy and service fallback checks passed.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e.message);process.exitCode=1;});

