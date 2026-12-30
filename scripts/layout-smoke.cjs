// Run against a static build in a fresh Chromium profile. No production save,
// actual purchases, crafting, or game-state actions are used.
const {chromium}=require('playwright-core');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||'public');
const ctx=vm.createContext({console,Date});
for(const f of ['data.js','extensions.js','game.js'])vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),ctx);
const H=ctx.HotlisGame,fixture=H.fresh(),t=Date.now();
Object.assign(fixture,{rolls:123456789,clusters:987654321,fragments:1234567,savedAt:t,clockAt:t,levelRewarded:100,cutscenes:false,music:false,last:'common'});
fixture.auras=Object.fromEntries(H.D.auras.map((a,i)=>[a.id,i%10+1]));
fixture.discovered=Object.fromEntries(H.D.auras.map(a=>[a.id,Math.floor(t/1000)]));
fixture.gears=Object.fromEntries(H.D.gears.map(g=>[g.id,1]));
fixture.items=Object.fromEntries([...H.ITEM_NAMES].map(k=>[k,100]));
fixture.equipped=fixture.normalPower='magical_power';
const raw=JSON.stringify(fixture);
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.ttf':'font/ttf','.mp4':'video/mp4'};
const server=http.createServer((req,res)=>{const url=new URL(req.url,'http://127.0.0.1'),rel=url.pathname==='/'?'index.html':decodeURIComponent(url.pathname.slice(1)),file=path.resolve(root,rel);if(!file.startsWith(root+path.sep)||!fs.existsSync(file)){res.writeHead(404);return res.end()}res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});fs.createReadStream(file).pipe(res)});
async function metrics(page){return page.evaluate(()=>{
 const box=e=>{if(!e)return null;const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom}};
 const outer=document.querySelector('#content'),board=document.querySelector('.original-board'),core=board?.closest('.board-scroll'),inside=[...document.querySelectorAll('.board-area')].map(e=>({class:e.className,...box(e),scrollWidth:e.scrollWidth,clientWidth:e.clientWidth,scrollHeight:e.scrollHeight,clientHeight:e.clientHeight}));
 return {page:document.body.dataset.page,vw:innerWidth,vh:innerHeight,docW:document.documentElement.scrollWidth,docH:document.documentElement.scrollHeight,content:box(outer),contentW:outer?.scrollWidth,clientW:outer?.clientWidth,board:box(board),core:box(core),inside,visible:!!outer?.firstElementChild};
})}
const pages=['roll','inventory','index','powers','craft','shop','quests','history','soul','achievements','holiday','automation','profile','level','presets','statistics','potionstats','tracker','codes','event','credits','owner','settings'];
const sizes=[[1920,1080],[1600,900],[1366,768],[1280,720],[1024,768],[390,844]];
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',headless:true,ignoreDefaultArgs:['--hide-scrollbars'],args:['--no-sandbox','--disable-dev-shm-usage']});try{
 for(const [width,height] of sizes){
  const desktop=width>1100&&height>620;
  const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1});
  const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.addInitScript(({raw})=>{localStorage.setItem('hotlis.web.v1.save',raw)}, {raw});
  await page.goto(origin,{waitUntil:'domcontentloaded'});await page.locator('#liveBoard').waitFor({timeout:15000});
  const checks=[],scrollChecks=[];
  async function wheelAt(selector,axis='y',delta=180,targetSelector=selector){
   const loc=page.locator(selector).first();await loc.scrollIntoViewIfNeeded();
   const box=await loc.boundingBox();assert.ok(box,selector+' missing');
   const target=page.locator(targetSelector).first(),prop=axis==='x'?'scrollLeft':'scrollTop';
   const before=await target.evaluate((el,prop)=>el[prop],prop);
   await page.mouse.move(box.x+box.width/2,Math.min(height-15,box.y+box.height/2));
   await page.mouse.wheel(0,delta);
   await page.waitForFunction(({selector,prop,before,delta})=>{const el=document.querySelector(selector);return el&&(delta>0?el[prop]>before:el[prop]<before)},{selector:targetSelector,prop,before,delta},{timeout:4000});
   scrollChecks.push(selector+' '+axis+' wheel');
  }
  async function check(label){
   const m=await metrics(page);assert.ok(m.visible,label+' empty content');assert.ok(m.docW<=m.vw+2,label+' page width '+JSON.stringify(m));
   assert.ok(m.contentW<=m.clientW+3,label+' content width '+JSON.stringify(m));
   if(width>=761)assert.ok(m.docH<=m.vh+2,label+' outer height '+JSON.stringify(m));
   if(desktop&&m.board){
    assert.ok(m.board.bottom<=m.content.bottom+2&&m.board.right<=m.content.right+2&&m.board.y>=m.content.y-2,label+' board outside viewport '+JSON.stringify(m));
    assert.ok(m.board.w>600&&m.board.h>300,label+' board too small '+JSON.stringify(m));
    for(const area of m.inside){assert.ok(area.bottom<=m.board.bottom+1&&area.right<=m.board.right+1&&area.y>=m.board.y&&area.x>=m.board.x,label+' command area outside board '+JSON.stringify(area));assert.ok(area.scrollWidth<=area.clientWidth+3&&area.scrollHeight<=area.clientHeight+3,label+' command area overflow '+JSON.stringify(area));}
   }
   checks.push(label);
  }
  for(const name of pages){
   if(width<=760){const menu=page.locator('#menuToggle');if(await menu.getAttribute('aria-expanded')!=='true')await menu.click();}
   await page.locator('#nav [data-page="'+name+'"]').click();
   await check(name);
   if(name==='roll'&&desktop)for(const selector of ['#result','[data-action="roll"]','#prayButton','[data-to="inventory"]'])assert.equal(await page.locator('.board-live-console '+selector).count(),1);
   if(name==='inventory'||name==='index'){
    if(name==='index'){
     const grid=page.locator('.aura-scroll');
     await wheelAt('.aura-scroll','y',220);
     if(desktop)await wheelAt('.original-aura-rail','y',220,'.aura-scroll');
     const offset=await grid.evaluate(el=>el.scrollTop);
     await page.waitForTimeout(450);
     assert.ok(Math.abs(await grid.evaluate(el=>el.scrollTop)-offset)<4,'Live refresh moved the Aura list');
     await page.locator('#auraSearch').fill('a'); 
     assert.equal(await grid.evaluate(el=>el.scrollTop),0,'Search must reset scroll');
     await page.locator('#auraSearch').fill('');
     scrollChecks.push('live position and filter reset');
    }
    await page.locator('.board-aura').first().click();await check(name+' selected');
    assert.equal(await page.locator('#auraDetail [data-action="favorite"]').count(),1);
    if(desktop)assert.equal(await page.locator('.original-board #auraDetail').count(),1);
   }
   if(name==='craft'){
    for(const id of ['#craftPotionTrack','#craftPowerTrack']){
     await wheelAt(id,'x',200);
     await wheelAt(id,'x',-120);
     assert.equal(await page.locator(id).evaluate(el=>getComputedStyle(el).scrollSnapType),'none','Horizontal snap must not fight the wheel');
    }
    for(const selector of ['#craftPotionTrack .craft-tile','#craftPowerTrack .craft-tile']){
     await page.locator(selector).first().click();await check(name+' '+selector);
    }
    for(const action of ['craft','craftMax','toggleCraft'])assert.equal(await page.locator((desktop?'.original-board ':'.responsive-board ')+'[data-action="'+action+'"]').count(),1);
   }
   if(name==='powers'){
    await page.locator('[data-action="selectItem"]').first().click();await check(name+' selected');
    await page.locator('.tab[data-id="items"]').click();await page.locator('[data-action="selectItem"][data-id="Biome Selector"]').click();await check('Biome Selector');
    await page.locator('[data-action="selectItem"][data-id="Luck Potion"]').click();await check('Luck Potion');
    assert.equal(await page.locator('.inline-use [type="submit"]').count(),1);
    await page.locator('.tab[data-id="effects"]').click();await check('effects');
   }
   if(name==='shop'){
    const item=page.locator('[data-action="shopSelect"]').first();if(await item.count()){await item.click();await check('shop selected');if(desktop)assert.equal(await page.locator('.original-board [data-action="buy"]').count(),1)}
    await page.locator('.tab[data-id="magical_doctor"]').click();await check('magical doctor');assert.equal(await page.locator((desktop?'.original-board ':'.responsive-board ')+'[data-action="autobuy"]').count(),1);
   }
  }
  assert.deepEqual(errors,[],width+'x'+height+' JavaScript errors');
  console.log(width+'x'+height+': '+checks.length+' screens/states and '+scrollChecks.length+' scroll checks passed');
  await context.close();
 }
}finally{await browser.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exitCode=1})
