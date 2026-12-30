const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
function setup(){
 let now=1800000000000,callback,paint=0,advance=0,stats=0;
 const storage=new Map(),nodes=new Map();
 const node=()=>({style:{},classList:{toggle(){},add(){},remove(){}},dataset:{},addEventListener(){},setAttribute(){},querySelector(){return null},remove(){},showModal(){this.open=true},close(){this.open=false}});
 const get=s=>{if(!nodes.has(s))nodes.set(s,node());return nodes.get(s)};
 const ctx=vm.createContext({console,Date:class extends Date{static now(){return now}},HOTLIS_PUBLIC:true,HOTLIS_SANDBOX:false,localStorage:{getItem:k=>storage.get(k)??null,setItem(k,v){storage.set(k,v)}},matchMedia:()=>({matches:false,addEventListener(){}}),navigator:{},location:{reload(){}},performance:{now:()=>now},setInterval(fn,ms){assert.equal(ms,50);callback=fn},clearTimeout(){},setTimeout(){},confirm:()=>true,document:{body:node(),querySelector:s=>s==='#result'?null:get(s),querySelectorAll:()=>[],addEventListener(){},hidden:false},addEventListener(){}});
 ctx.window=ctx;
 for(const f of ['data.js','extensions.js','game.js','codes.js'])vm.runInContext(read(f),ctx,{filename:f});
 const H=ctx.HotlisGame,orig=H.advanceClock;
 H.advanceClock=(...args)=>{advance++;return orig(...args)};
 const reset=()=>{paint=0;advance=0;stats=0};
 ctx.__paint=()=>paint++;ctx.__stats=()=>stats++;
 const app=read('app.js').replace('function livePaint(){','function livePaint(){__paint();').replace('function stats(){','function stats(){__stats();').replace('function patchHTML(n,v){const t=document.createElement(\'template\');t.innerHTML=v;patchChildren(n,t.content)}','function patchHTML(n,v){n.innerHTML=v}').replace('})();','globalThis.__testPage=v=>{page=v};globalThis.__testPlayer=()=>p;})();');
 vm.runInContext(app,ctx,{filename:'app.js'});
 return {H,ctx,reset,step(ms=50){now+=ms;callback()},counts:()=>({paint,advance,stats}),saved:()=>storage.get('hotlis.web.v1.save')};
}
test('50ms simulation is preserved while visual refresh is bounded; save cadence remains active',()=>{
 const e=setup();e.reset();
 for(let i=0;i<200;i++)e.step();
 const first=e.counts();assert.equal(first.advance,200);assert.ok(first.paint>=98&&first.paint<=101);assert.ok(first.stats<=101);
 const p=e.ctx.__testPlayer();assert.ok(p.rolls>=100);assert.ok(JSON.parse(e.saved()).rolls>0);
 const start=p.rolls;e.ctx.__testPage('inventory');e.reset();
 for(let i=0;i<200;i++)e.step();
 const second=e.counts();assert.equal(second.advance,200);assert.ok(second.paint>=48&&second.paint<=51);assert.ok(second.stats<=51);assert.ok(p.rolls>start);
 // Hidden tabs must not perform per-tick simulation or rendering; catch-up is separate.
 e.ctx.document.hidden=true;e.reset();for(let i=0;i<10;i++)e.step();assert.deepEqual(e.counts(),{paint:0,advance:0,stats:0});
});
test('Multi variants retain a single x2 effect with extended time and Lucky Drink stays Cyberpunk-only',()=>{
 const {H}=setup(),p=H.fresh(),t=H.now();
 assert.equal(H.SPEED_POTIONS['Mini Multi Potion'],1800);assert.equal(H.SPEED_POTIONS['Mini Multi Potion II'],7200);assert.equal(H.SPEED_POTIONS['Multi Potion'],43200);
 p.rolls=10000000;for(const k of Object.keys(H.SPEED_POTIONS))p.items[k]=1;
 H.use(p,'Mini Multi Potion',1,t);H.use(p,'Mini Multi Potion II',1,t+60);H.use(p,'Multi Potion',1,t+120);
 assert.equal(p.buffs['Multi Potion'].speed,2);assert.equal(p.buffs['Multi Potion'].until,t+1800+7200+43200);
 assert.deepEqual(JSON.parse(JSON.stringify(H.D.recipes['Lucky Drink'])),{common_cybernetic:30,heart_cybernetic:15,epic_cybernetic:1});
 p.auras.common_cybernetic=30;p.auras.heart_cybernetic=15;p.auras.epic_cybernetic=1;assert.equal(H.maxCraft(p,'Lucky Drink'),0);H.switchWorld(p);assert.equal(H.maxCraft(p,'Lucky Drink'),1);H.craft(p,'Lucky Drink',1,t);assert.equal(p.items['Lucky Drink'],1);assert.equal(H.paused(p,'Multi Potion'),true);
});
