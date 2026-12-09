const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const base=process.env.PREVIEW_URL || 'http://127.0.0.1:4175/';
const key='rental-guide-font-size';
const routes=['#owners','#tenants','#plan-ordinary','#plan-public','#plan-social','#plan-personal','#comparison','#faq','#direct-apply','#operation-guide'];
const profiles=[[320,667],[375,812],[390,844],[414,896],[701,920],[768,1024],[1024,768],[1440,900],[844,390]];
const sizes=[90,100,125,150];
const settle=p=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
(async()=>{
  const browser=await chromium.launch({channel:'msedge'});
  const results={base,engine:'Edge Chromium',matrix:[],zoom:[],errors:[]};
  try{
    const context=await browser.newContext();
    await context.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
    const page=await context.newPage();
    page.on('pageerror',e=>results.errors.push(e.message));
    const go=async(route='')=>{await page.goto(base+route);await page.locator('.v2-ready').waitFor();await settle(page);};
    const group=page.getByRole('group',{name:'字級調整'});
    const smaller=group.getByRole('button',{name:'縮小字級'}), reset=group.getByRole('button',{name:'恢復標準字級'}), larger=group.getByRole('button',{name:'放大字級'});
    const status=()=>group.locator('output').innerText();
    await go();
    assert.equal(await status(),'100%');
    await page.locator('.v2-brand').focus();
    for(const [button,keyName,value] of [[smaller,'Enter','90%'],[reset,'Space','100%'],[larger,'Enter','125%']]){
      await page.keyboard.press('Tab');
      assert.ok(await button.evaluate(e=>e===document.activeElement&&getComputedStyle(e).outlineStyle!=='none'));
      await page.keyboard.press(keyName);
      assert.equal(await status(),value);
    }
    const length=await page.evaluate(()=>history.length);
    await page.keyboard.press('Space');
    await page.keyboard.press('Space');
    assert.equal(await status(),'150%');
    assert.equal(await larger.getAttribute('aria-disabled'),'true');
    assert.equal(await page.evaluate(()=>history.length),length);
    await page.locator('.v2-audience [href="#tenants"]').click();
    await page.goBack();await page.reload();await settle(page);
    assert.equal(await status(),'150%');
    await reset.click();await smaller.click();
    await smaller.press('Space');
    assert.equal(await status(),'90%');assert.equal(await smaller.getAttribute('aria-disabled'),'true');
    for(const [width,height] of profiles){
      await page.setViewportSize({width,height});
      for(const preference of [100,200]) for(const scale of sizes){
        await page.evaluate(([key,value])=>localStorage.setItem(key,value),[key,scale]);
        await page.reload();await page.locator('.v2-ready').waitFor();
        await page.evaluate(n=>document.documentElement.style.fontSize=n+'%',preference);
        const dimensions=await group.locator('button').evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect();return [r.width,r.height];}));
        assert.ok(dimensions.every(([w,h])=>w>=44&&h>=44));
        for(const route of routes){
          await go(route);
          const row=await page.evaluate(()=>{
            const box=e=>e.getBoundingClientRect();
            const inside=(a,b)=>a.left>=b.left-1&&a.right<=b.right+1&&a.top>=b.top-1&&a.bottom<=b.bottom+1;
            const title=document.getElementById('income-standard-title');
            const cards=[...document.querySelectorAll('.v2-audience > *')].filter(e=>e.getClientRects().length);
            const bad=[]; const fit=cards.every(card=>[...card.querySelectorAll('strong, small')].every(e=>{
              const range=document.createRange();range.selectNodeContents(e);
              const failed=[...range.getClientRects()].filter(r=>r.width>1&&r.height>1&&!inside(r,box(card))); if(failed.length)bad.push({text:e.textContent,rect:failed[0].toJSON(),card:box(card).toJSON()}); return !failed.length;
            }));
            const header=document.querySelector('.v2-header'),brand=header.querySelector('.v2-brand'),controls=header.querySelector('.v2-font-controls');
            const a=box(brand),b=box(controls);
            const titleFit=!title.getClientRects().length||[...title.children].every(e=>inside(box(e),box(title.closest('.v2-audience-button'))));
            const overlaps=!(a.right<=b.left||a.bottom<=b.top||b.right<=a.left||b.bottom<=a.top);
            const offenders=[...document.querySelectorAll('.v2-site *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1).slice(0,8).map(e=>[e.className,e.textContent.slice(0,80),e.getBoundingClientRect().right]); return {bad,offenders,overflow:document.documentElement.scrollWidth>innerWidth+1,fit:fit&&titleFit,overlaps,headerFit:inside(a,box(header))&&inside(b,box(header)),font:parseFloat(getComputedStyle(document.querySelector('.v2-hero-copy > p')).fontSize),root:parseFloat(getComputedStyle(document.documentElement).fontSize)};
          });
          assert.ok(!row.overflow&&row.fit&&!row.overlaps&&row.headerFit,JSON.stringify({width,height,preference,scale,route,row}));
          assert.ok(Math.abs(row.font-row.root*1.125*scale/100)<.05);
          results.matrix.push({width,height,preference,scale,route,...row});
        }
      }
    }
    for(const [width,height] of [[320,667],[390,844],[844,390],[1440,900]]){
      await page.setViewportSize({width,height});await go('#owners');
      const links=page.locator('.v2-income-standard-action');
      for(const link of await links.all()){
        await link.scrollIntoViewIfNeeded();await settle(page);
        assert.ok(await link.evaluate(e=>{const r=e.getBoundingClientRect();return r.width>=44&&r.height>=44&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}));
      }
      if(width===390||width===1440){await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));await page.screenshot({path:`.preview/header-font/header-${width}.png`});}
      await go('#direct-apply');
      const forms=page.locator('.v2-forms a');
      assert.equal(await forms.count(),6);
      for(const link of await forms.all()){
        await link.scrollIntoViewIfNeeded();await settle(page);
        assert.ok(await link.evaluate(e=>{const r=e.getBoundingClientRect();return r.width>=44&&r.height>=44&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}));
      }
    }
    const restricted=await context.newPage();
    await restricted.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked');}}));
    await restricted.goto(base);
    await restricted.getByRole('button',{name:'放大字級'}).click();
    assert.equal(await restricted.locator('#font-size-status').innerText(),'125%');
    const touch=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
    try{
      await touch.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
      const mobile=await touch.newPage();
      await mobile.goto(base);
      await mobile.getByRole('button',{name:'放大字級'}).tap();
      assert.equal(await mobile.locator('#font-size-status').innerText(),'125%');
    }finally{await touch.close();}
    assert.deepEqual(results.errors,[]);
    const profile=fs.mkdtempSync(path.resolve('.preview/header-font/zoom-'));
    fs.mkdirSync(path.join(profile,'Default'));
    fs.writeFileSync(path.join(profile,'Default/Preferences'),JSON.stringify({
      partition:{default_zoom_level:{x:Math.log(2)/Math.log(1.2)}}
    }));
    const zoom=await chromium.launchPersistentContext(profile,{channel:'msedge',headless:true,viewport:null,args:['--window-size=1440,900']});
    try{
      await zoom.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
      const page=zoom.pages()[0];
      await page.goto(base);
      await page.getByRole('button',{name:'放大字級'}).click();
      await page.getByRole('button',{name:'放大字級'}).click();
      for(const route of routes){
        await page.goto(base+route);await settle(page);
        const row=await page.evaluate(()=>({dpr:devicePixelRatio,width:innerWidth,outerWidth,overflow:document.documentElement.scrollWidth>innerWidth+1,level:document.getElementById('font-size-status').textContent}));
        assert.ok(Math.abs(row.dpr-2)<.01&&row.width<row.outerWidth*.6&&!row.overflow&&row.level==='150%',JSON.stringify(row));
        results.zoom.push({route,...row});
      }
    }finally{await zoom.close();}
    results.keyboardPersistenceAndStorageFallback=true;
    fs.writeFileSync('.preview/header-font/results.json',JSON.stringify(results,null,2));
    console.log('PASS',results.matrix.length,'route/viewport/font combinations, keyboard, history, reload, storage fallback, and income links');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
