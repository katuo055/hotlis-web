// Run with node --test tests/save.test.js. No network or real browser data.
const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const source=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const key='hotlis.web.v1.save';
function setup(){
 const data=new Map(),writes=[];
 let time=1800000000123;
 const storage={
  getItem(k){if(k===this.denyRead)throw Error('Access denied');return data.get(k)??null},
  setItem(k,v){if(k===this.full)throw Error('QuotaExceededError');writes.push(k);data.set(k,v)}
 };
 const ctx=vm.createContext({console,localStorage:storage,Date:class extends Date{static now(){return time}}});
 const run=name=>vm.runInContext(source(name),ctx,{filename:name});
 for(const name of ['data.js','extensions.js','game.js','codes.js'])run(name);
 const H=ctx.HotlisGame;
 function sample(rolls=23456789){
  const p=H.fresh();
  Object.assign(p,{rolls,auras:{anchor:3,common:444},items:{Power:88,'Luck Potion':11},
   gears:{hyperdrive_power:1,cyber_power:1},equipped:'hyperdrive_power',normalPower:'hyperdrive_power',
   cyberPower:'cyber_power',cutsceneOnce:true,cutsceneMinRarity:100000000,cutsceneSeen:{anchor:1}});
  p.extra.serials.anchor=[[2,3],[17,17]];p.extra.serialCounter.anchor=20;
  return p;
 }
 return {ctx,H,data,storage,writes,run,sample,tick:ms=>time+=ms};
}
function progress(p){
 const {rolls,auras,items,gears,equipped,normalPower,cyberPower,cutsceneOnce,cutsceneMinRarity,cutsceneSeen,extra:{serials,serialCounter}}=p;
 return JSON.parse(JSON.stringify({rolls,auras,items,gears,equipped,normalPower,cyberPower,cutsceneOnce,cutsceneMinRarity,cutsceneSeen,serials,serialCounter}));
}
test('first visit, 0.5.4 round trip and exact backup before the first autosave',()=>{
 const {H,data,sample}=setup();
 const fresh=H.saved();assert.equal(fresh.rolls,0);assert.ok(H.save(fresh));
 assert.equal(data.get(key+'.auto1'),data.get(key));
 const old=sample(),raw=JSON.stringify(old,null,2);
 data.clear();data.set(key,raw);
 const p=H.saved();assert.deepEqual(progress(p),progress(old));
 assert.ok(H.save(p));assert.equal(data.get(key+'.auto1'),raw);
 assert.deepEqual(progress(H.saved()),progress(old));
});
test('0.5.1–0.5.3 shape without cutscene settings and earlier optional fields',()=>{
 const {H,data,sample}=setup();
 const old=sample();
 for(const k of ['cutsceneMinRarity','cutsceneOnce','cutsceneSeen'])delete old[k];
 data.set(key,JSON.stringify(old));const p=H.saved();
 assert.ok(H.save(p));
 assert.deepEqual(progress(H.saved()),progress({...old,cutsceneMinRarity:0,cutsceneOnce:false,cutsceneSeen:{}}));
 delete old.extra;data.set(key,JSON.stringify(old));assert.equal(H.saved().rolls,old.rolls);
});
test('invalid JSON, wrong version, partial inventory and invalid serials never become a fresh game',()=>{
 const {H,data,writes,sample}=setup();
 for(const raw of ['', '{','null','{}','{"version":1}',...[{version:2},{rolls:-1},{auras:[]},{items:null},{gears:{unknown:1}},{extra:{serials:{anchor:[[99,100]]}}},{cutsceneSeen:[]}].map(x=>JSON.stringify({...sample(),...x}))]){
  data.set(key,raw);assert.equal(H.saved(),null);assert.ok(H.recovery.error);
  assert.equal(H.save(H.fresh()),false);assert.equal(data.get(key),raw);
 }
 assert.equal(writes.length,0);
});
test('storage access errors and stale tabs cannot change a save',()=>{
 const {H,data,storage,sample,writes}=setup();
 data.set(key,JSON.stringify(sample()));storage.denyRead=key;
 assert.equal(H.saved(),null);assert.equal(H.recovery.available,false);
 assert.throws(()=>H.recovery.replaceSave(null,JSON.stringify(sample())));
 storage.denyRead=null;const p=H.saved();
 data.set(key,'other tab');assert.equal(H.save(p),false);
 assert.throws(()=>H.recovery.replaceSave(p,JSON.stringify(sample())));
 assert.equal(writes.length,0);
});
test('two autosave generations rotate, leaving import backup untouched',()=>{
 const {H,data,sample,tick}=setup();
 data.set(key,JSON.stringify(sample(10)));const p=H.saved();H.save(p);
 data.set(key+'.beforeImport',JSON.stringify(sample(9)));
 for(const n of [20,30]){
  p.rolls=n;tick(2000);assert.ok(H.save(p));tick(298000);assert.ok(H.save(p));
 }
 assert.deepEqual(Array.from(H.recovery.backups(),b=>b.rolls),[30,20,9]);
});
test('missing main or invalid backup never overwrites a good copy, damaged bytes retained on explicit recovery',()=>{
 const {H,data,sample}=setup(),good=JSON.stringify(sample());
 data.set(key+'.auto2',good);data.set(key+'.auto1','broken');
 assert.equal(H.saved(),null);assert.equal(H.save(H.fresh()),false);
 data.set(key,'{bad');assert.equal(H.saved(),null);
 const [bad,ok]=H.recovery.backups();
 assert.equal(bad.valid,false);assert.throws(()=>H.recovery.replaceSave(null,bad.raw,bad.id));
 assert.equal(data.get(key),'{bad');
 H.recovery.replaceSave(null,ok.raw,ok.id);
 assert.equal(data.get(key+'.unreadable'),'{bad');assert.equal(data.get(key+'.auto2'),good);
 assert.deepEqual(progress(H.saved()),progress(sample()));
});
test('import backs up unsaved progress, restore keeps the imported data, obsolete player cannot save',()=>{
 const {H,data,writes,sample}=setup();data.set(key,JSON.stringify(sample()));
 const p=H.saved();p.rolls+=123;
 const next=H.recovery.replaceSave(p,JSON.stringify(sample(500)));
 assert.deepEqual(writes,[key+'.beforeImport',key]);
 assert.equal(H.save(p),false);assert.equal(next.rolls,500);
 const backup=data.get(key+'.beforeImport');
 assert.deepEqual(progress(JSON.parse(backup)),progress(p));
 H.recovery.replaceSave(next,backup,'beforeImport');
 assert.equal(JSON.parse(data.get(key+'.beforeRestore')).rolls,500);
 assert.deepEqual(progress(H.saved()),progress(p));
});
test('invalid import, backup failure, failed replacement write and recovery quota errors',()=>{
 const {H,data,storage,writes,sample}=setup(),raw=JSON.stringify(sample());
 data.set(key,raw);const p=H.saved();
 assert.throws(()=>H.recovery.replaceSave(p,'{}'));assert.equal(writes.length,0);
 for(const slot of ['.beforeImport','']){
  storage.full=key+slot;
  assert.throws(()=>H.recovery.replaceSave(p,JSON.stringify(sample(1))));
  assert.equal(data.get(key),raw);assert.equal(p.rolls,sample().rolls);
 }
 data.set(key,'broken');H.saved();storage.full=key+'.unreadable';
 assert.throws(()=>H.recovery.replaceSave(null,raw));assert.equal(data.get(key),'broken');
});
test('public mode ignores stale debug selection, profile backups are independent',()=>{
 const {H,data,ctx,sample}=setup();
 data.set(key+'.mode','debug');data.set(key,JSON.stringify(sample(222)));data.set(key+'.debug',JSON.stringify(sample(111)));
 const debug=H.saved();assert.equal(debug.rolls,111);assert.ok(H.save(debug));
 ctx.HOTLIS_PUBLIC=true;const main=H.saved();assert.equal(main.rolls,222);assert.ok(H.save(main));
 assert.equal(JSON.parse(data.get(key+'.auto1')).rolls,222);
 assert.equal(JSON.parse(data.get(key+'.debug.auto1')).rolls,111);
});

// Minimal browser doubles. Exercise the actual app.js handlers without user storage.
function startApp(env){
 const {ctx,run}=env,events={},nodes=new Map();
 function node(){return {style:{},dataset:{},classList:{toggle(){},add(){},remove(){}},
  addEventListener(){},setAttribute(){},querySelector(){return null},remove(){},showModal(){this.open=true},close(){this.open=false}}}
 const get=s=>{if(!nodes.has(s))nodes.set(s,node());return nodes.get(s)};
 const listen=(name,cb)=>{events[name]=cb};
 Object.assign(ctx,{window:ctx,HOTLIS_PUBLIC:true,addEventListener:listen,
  document:{body:node(),querySelector:s=>s==='#result'?null:get(s),querySelectorAll:()=>[],addEventListener:listen},
  matchMedia:()=>({matches:false,addEventListener(){}}),navigator:{},location:{reload(){events.reloaded=true}},performance:{now:()=>1},
  setInterval(fn){events.interval=fn},clearTimeout(){},setTimeout(){},confirm:()=>true});
 run('app.js');
 events.get=get;
 events.press=dataset=>events.click({target:{closest:()=>({dataset})}});
 events.upload=text=>events.change({target:{id:'saveInput',files:[{text:async()=>text,size:text.length}]}});
 return events;
}
test('app recovery blocks timer, keyboard, visibility and pagehide writes, then restores on confirmation',()=>{
 const env=setup(),{data,writes,sample,tick,ctx}=env;
 data.set(key,'bad');data.set(key+'.auto1',JSON.stringify(sample()));
 const app=startApp(env);assert.match(app.get('#content').innerHTML,/自動保存を停止中/);
 for(let i=0;i<4;i++){tick(2100);app.interval()}
 app.keydown({code:'Space',preventDefault(){}});ctx.document.hidden=true;app.visibilitychange();ctx.document.hidden=false;app.visibilitychange();
 app.press({action:'save'});app.press({action:'confirmReset'});
 ctx.confirm=()=>false;app.press({action:'restoreBackup',index:0});assert.equal(writes.length,0);
 ctx.confirm=()=>true;app.press({action:'restoreBackup',index:0});
 assert.ok(app.reloaded);app.pagehide();assert.deepEqual(writes,[key+'.unreadable',key]);
 assert.deepEqual(progress(JSON.parse(data.get(key))),progress(sample()));
});
test('pagehide while blocked and no backups does not create or overwrite anything',()=>{
 const env=setup();env.data.set(key,'broken');
 const app=startApp(env);app.pagehide();assert.deepEqual(env.writes,[]);
});
test('app settings, normal autosave, failed and successful file imports and pagehide',async()=>{
 const env=setup(),{data,sample,tick,storage}=env;
 data.set(key,JSON.stringify(sample(222)));
 const app=startApp(env);app.press({page:'settings'});
 assert.match(app.get('#content').innerHTML,/バックアップと復元/);
 tick(2200);app.interval();const before=data.get(key);
 assert.ok(JSON.parse(before).rolls>222);
 const incoming=JSON.stringify(sample(99));
 storage.full=key+'.beforeImport';await app.upload(incoming);
 assert.equal(data.get(key),before);assert.ok(!app.reloaded);
 storage.full=null;await app.upload(incoming);assert.ok(app.reloaded);
 app.pagehide();assert.equal(JSON.parse(data.get(key)).rolls,99);
 assert.deepEqual(progress(JSON.parse(data.get(key+'.beforeImport'))),progress(JSON.parse(before)));
});
test('a failed final write preserves the previous pre-import backup and active player',()=>{
 const {H,data,sample,storage}=setup(),raw=JSON.stringify(sample(123)),previous=JSON.stringify(sample(12));
 data.set(key,raw);data.set(key+'.beforeImport',previous);
 const p=H.saved();storage.full=key;
 assert.throws(()=>H.recovery.replaceSave(p,JSON.stringify(sample(999))));
 assert.equal(data.get(key),raw);assert.equal(data.get(key+'.beforeImport'),previous);
 storage.full=null;assert.ok(H.save(p));
});
test('automatic backup quota warning clears after retry and invalid runtime data cannot rotate backups',()=>{
 const {H,data,storage,sample,tick}=setup();
 data.set(key,JSON.stringify(sample(50)));storage.full=key+'.auto1';
 const p=H.saved();assert.ok(H.save(p));assert.ok(H.recovery.warning);
 storage.full=null;tick(31000);assert.ok(H.save(p));assert.equal(H.recovery.warning,'');
 const previous=[...data];p.rolls=NaN;tick(310000);assert.equal(H.save(p),false);
 assert.deepEqual([...data],previous);
});
test('import from recovery retains unreadable original, malformed files never prompt',async()=>{
 const env=setup(),{data,ctx,sample}=env;data.set(key,'unreadable');
 const app=startApp(env);let confirmations=0;
 ctx.confirm=()=>{confirmations++;return true};
 await app.upload('{"version":1}');assert.equal(confirmations,0);assert.equal(data.get(key),'unreadable');
 await app.upload(JSON.stringify(sample(101)));assert.equal(confirmations,1);
 assert.equal(data.get(key+'.unreadable'),'unreadable');assert.equal(JSON.parse(data.get(key)).rolls,101);
});
test('settings dialog restore can be cancelled and a confirmed restore can be undone',()=>{
 const env=setup(),{data,ctx,sample,H}=env;data.set(key,JSON.stringify(sample(300)));
 data.set(key+'.auto1',JSON.stringify(sample(100)));
 const app=startApp(env);app.press({page:'settings'});app.press({action:'backups'});
 assert.match(app.get('#modalBody').innerHTML,/100 Rolls/);
 ctx.confirm=()=>false;app.press({action:'restoreBackup',index:0});assert.equal(JSON.parse(data.get(key)).rolls,300);
 ctx.confirm=()=>true;app.press({action:'restoreBackup',index:0});app.pagehide();
 assert.equal(JSON.parse(data.get(key)).rolls,100);
 const p=H.saved();H.recovery.replaceSave(p,data.get(key+'.beforeRestore'),'beforeRestore');
 assert.equal(JSON.parse(data.get(key)).rolls,300);assert.equal(JSON.parse(data.get(key+'.undo')).rolls,100);
});

test('old Lv100 save migrates Lv300 rewards without rejecting or losing an existing EP II balance',()=>{
 const {H,data,sample}=setup();const old=sample(H.levelXP(300));old.levelRewarded=100;old.items['Eternal Potion II']=12;old.gears.etemal_power=1; data.set(key,JSON.stringify(old));const p=H.saved();assert.ok(p);assert.equal(p.rolls,old.rolls);assert.equal(p.items['Eternal Potion II'],1012);assert.equal(p.levelRewarded,300);assert.ok(H.save(p));assert.equal(H.saved().items['Eternal Potion II'],1012);
});
test('latest save keeps Finaldrive, Misconception, mini multi and serial/cutscene history',()=>{
 const {H,data,sample}=setup();const old=sample();old.gears.finaldrive_power=1;old.equipped=old.normalPower='finaldrive_power';old.auras.misconception=1;old.extra.serials.misconception=[[1,1]];old.extra.serialCounter.misconception=1;old.items['Mini Multi Potion II']=2;old.cutsceneSeen.misconception=1;data.set(key,JSON.stringify(old));const p=H.saved();assert.ok(p);assert.deepEqual(progress(p),progress(old));assert.ok(H.save(p));assert.equal(H.A.misconception.frame,'misconception');assert.equal(H.G.finaldrive_power.rolls_per_second,325);assert.deepEqual(progress(H.saved()),progress(old));
});
