const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const base=fs.existsSync(path.join(__dirname,'../dist/game.js'))?'../dist':'..',src=f=>fs.readFileSync(path.join(__dirname,base,f),'utf8');
const key='hotlis.web.v1.save';
function setup(sandbox=false,data=new Map()){
 const writes=[],events={},ctx=vm.createContext({console,Date:class extends Date{static now(){return 1800000000123}},HOTLIS_PUBLIC:true,HOTLIS_SANDBOX:sandbox,localStorage:{getItem:k=>data.get(k)??null,setItem(k,v){writes.push(k);data.set(k,v)}}});
 const run=f=>vm.runInContext(src(f),ctx,{filename:f});['data.js','extensions.js','game.js','codes.js'].forEach(run);
 return {H:ctx.HotlisGame,ctx,data,writes,run,events};
}
function startApp(env){
 const {ctx,run,events}=env,nodes=new Map();
 function node(){return {style:{},dataset:{},classList:{toggle(){},add(){},remove(){}},addEventListener(){},setAttribute(){},querySelector(){return null},remove(){},showModal(){this.open=true},close(){this.open=false}}}
 const get=s=>{if(!nodes.has(s))nodes.set(s,node());return nodes.get(s)};
 const listen=(name,cb)=>events[name]=cb;
 Object.assign(ctx,{window:ctx,addEventListener:listen,document:{body:node(),querySelector:s=>s==='#result'?null:get(s),querySelectorAll:()=>[],addEventListener:listen},matchMedia:()=>({matches:false,addEventListener(){}}),navigator:{},location:{reload(){}},performance:{now:()=>1},setInterval(){},clearTimeout(){},setTimeout(){},confirm:()=>true});
 run('app.js');events.get=get;events.press=dataset=>events.click({target:{closest:()=>({dataset})}});events.field=(id,value)=>{get('#'+id).value=String(value)};return events;
}
test('Admin sandbox uses separate namespace; ordinary main ignores stale debug selection and rejects admin/export import',()=>{
 const data=new Map(),normal=setup(false,data),old=normal.H.fresh();old.rolls=25000000;old.items.Power=140;data.set(key,JSON.stringify(old,null,2));data.set(key+'.auto1',data.get(key));data.set(key+'.mode','debug');
 const before=[...data],main=normal.H.saved();assert.equal(main.rolls,25000000);assert.equal(normal.H.adminAvailable(main),false);assert.throws(()=>normal.H.adminAdjust(main,'Item','Power',1),/sandbox/);
 const sandbox=setup(true,data),p=sandbox.H.saved();assert.equal(p._debug,true);assert.equal(p.rolls,0);assert.ok(sandbox.H.adminAvailable(p));sandbox.H.adminAdjust(p,'Aura','common',10);sandbox.H.adminAdjust(p,'Item','Power',3);sandbox.H.adminAdjust(p,'Gear','finaldrive_power',1);sandbox.H.adminAdjust(p,'Currency','clusters',50);sandbox.H.equip(p,'finaldrive_power');sandbox.H.adminAdjust(p,'Gear','finaldrive_power',1,true);assert.equal(p.equipped,null);sandbox.H.adminAdjust(p,'Aura','common',10,true);assert.equal(p.auras.common,undefined);assert.equal(p.best,null);assert.ok(sandbox.H.save(p));assert.ok(sandbox.writes.every(k=>k.startsWith(key+'.debug')));for(const [k,v]of before)assert.equal(data.get(k),v);assert.throws(()=>normal.H.recovery.replaceSave(main,data.get(key+'.debug')),/DEBUG/);assert.equal(data.get(key),before[0][1]);
 const exit=setup(false,data),m=exit.H.saved();assert.equal(m.rolls,25000000);assert.equal(m.items.Power,140);assert.equal(m.gears.finaldrive_power,undefined);
});
test('actual public UI only displays sandbox link and forged admin actions cannot mutate normal profile',()=>{
 const env=setup(),app=startApp(env);app.press({page:'owner'});assert.match(app.get('#content').innerHTML,/Open Admin Sandbox/);assert.doesNotMatch(app.get('#content').innerHTML,/data-action="debugGrant"/);const before=env.data.get(key);
 app.field('grantCat','Item');app.field('grantKey','Power');app.field('grantN',5);app.press({action:'debugGrant'});app.field('debugRollCount',1000000);app.press({action:'debugRolls'});app.press({action:'eventEnd'});assert.equal(env.data.get(key),before);
});
test('actual sandbox UI: Give / Remove, tabs, AA event and code config save only DEBUG profile',()=>{
 const data=new Map(),env=setup(true,data),baseline=JSON.stringify({...env.H.fresh(),rolls:777});data.set(key,baseline);const app=startApp(env);assert.match(app.get('#content').innerHTML,/Give \/ Remove Rewards/);app.field('grantCat','Item');app.field('grantKey','Power');app.field('grantN',5);app.press({action:'debugGrant'});assert.equal(JSON.parse(data.get(key+'.debug')).items.Power,5);app.press({action:'debugRemove'});assert.equal(JSON.parse(data.get(key+'.debug')).items.Power,undefined);
 app.press({action:'adminTab',id:'events'});assert.match(app.get('#content').innerHTML,/Local Event Administration/);for(const [k,v]of Object.entries({eventLuck:2,eventSpeed:2,eventPotion:2,eventSeconds:300,eventDelay:0,eventBiome:''}))app.field(k,v);app.press({action:'eventStart'});assert.equal(JSON.parse(data.get(key+'.debug')).extra.event.luck,2);
 app.press({action:'adminTab',id:'tools'});app.field('codesJson',JSON.stringify({TEST:{public:true,rewards:[['Item','Power',1]]}}));app.press({action:'importCodes'});assert.ok(JSON.parse(data.get(key+'.debug')).extra.codes.TEST);
 app.press({action:'adminTab',id:'owner'});assert.match(app.get('#content').innerHTML,/Discord-only controls/);app.pagehide();assert.equal(data.get(key),baseline);assert.ok(env.writes.every(k=>k.startsWith(key+'.debug')));
});
