const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.join(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const scope=vm.createContext({console,localStorage:{getItem(){return null},setItem(){}}});
for(const f of ['data.js','extensions.js','game.js','codes.js'])vm.runInContext(read(f),scope,{filename:f});
const H=scope.HotlisGame,t=1000;
function fixture(){const p=H.fresh();p.gears.magical_power=1;p.gears.negative_power=1;H.equip(p,'magical_power');return p}
const sources=(p,t1=t,s=null)=>Array.from(H.negativeLuckSources(p,t1,s));
test('Magical Power returns to +6.25 luck after negative power, expired inversion, expired unlucky',()=>{
 const p=fixture();
 assert.equal(H.effects(p,t).luck,6.25);
 H.equip(p,'negative_power');assert.equal(H.effects(p,t).luck,-4);
 H.equip(p,'magical_power');assert.equal(H.effects(p,t).luck,6.25);
 p.biome='Inverted';p.biomeUntil=t+10;assert.equal(H.effects(p,t).luck,-1);assert.deepEqual(sources(p),['Inverted']);
 assert.equal(H.biome(p,t+10),'Normal');assert.equal(H.effects(p,t+10).luck,6.25);
 p.biome='Fantasy';p.buffs['Unlucky Potion']={until:t+20,luck:-1};
 assert.equal(H.effects(p,t).luck,-1);assert.deepEqual(sources(p),['Unlucky Potion']);assert.equal(H.effects(p,t+20).luck,6.25);
});
test('paused legacy duplicate and stale invalid minus do not invert positive Power',()=>{
 const p=fixture();p.buffs={'Unlucky Potion':{until:t+100,luck:-1},'Magic Potion':{until:t+100,luck:-50},'Ephemeral Potion I':{until:t+100,remaining:2,luck:-300000,type:'negative'}};
 p.pausedBuffs['Unlucky Potion']={seconds:50,luck:-1};
 const before=JSON.stringify(p.buffs);assert.equal(H.effects(p,t).luck,6.25);assert.deepEqual(sources(p),[]);
 assert.ok(H.effects(p,t,{type:'negative',luck:-300000}).luck<0);
 assert.equal(H.effects(p,t,{type:'normal',luck:-600}).luck,6.25);
 assert.equal(JSON.stringify(p.buffs),before);
});
test('legitimate Inverted, Unlucky, Ephemeral, Negative power and Cyber isolation preserved',()=>{
 const p=fixture();p.biome='Inverted';p.biomeUntil=t+500;
 assert.equal(H.effects(p,t).luck,-1);p.inversion=false;assert.equal(H.effects(p,t).luck,6.25);
 p.buffs['Unlucky Potion']={until:t+100,luck:-1};
 assert.equal(H.effects(p,t).luck,-1);
 H.equip(p,'negative_power');assert.equal(H.effects(p,t).luck,-5);
 H.switchWorld(p,t);assert.ok(H.effects(p,t).luck>=0);assert.deepEqual(sources(p),[]);
});
test('new Amethyst and Paradox:Collapse assets exact paths, no changed rules',()=>{
 const a=H.A;
 assert.equal(a.amethyst.frame,'frame_amethyst');assert.equal(a.amethyst.roll_type,'shard_of_destruction');assert.equal(a.amethyst.one_in,150);
 assert.equal(a.amethyst_crystallized.frame,'purple');assert.equal(a.paradox.frame,'lightblue');
 assert.equal(a.paradox_collapse.art,'assets/v26/titles/paradox_collapse.webp');assert.equal(a.paradox_collapse.frame,'frame_paradox_collapse');assert.equal(a.paradox_collapse.one_in,10000000000);
 const app=read('app.js');assert.ok(app.includes('"frame_amethyst":"assets/v26/frame_amethyst.webp"'));assert.ok(app.includes('"frame_paradox_collapse":"assets/v26/frame_paradox_collapse.webp"'));
 assert.ok(read('style.css').includes('.paradox-native-title>img'));
});

test('Misconception display zoom only; all three card render paths',()=>{
 const app=read('app.js');
 const helper=app.match(/^const frameZoom=.*;$/m)[0];
 const zoom=vm.runInNewContext(helper+'\nframeZoom');
 assert.equal(H.A.misconception.frame,'misconception');
 assert.equal(zoom(H.A.misconception),'background-size:109.93228% 109.93228%;background-position:center;');
 for(const a of Object.values(H.A))if(a.frame!=='misconception')assert.equal(zoom(a),'');
 assert.equal((app.match(/frameZoom\(a\)/g)||[]).length,3);
});
