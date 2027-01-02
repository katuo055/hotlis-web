const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const ctx=vm.createContext({console,localStorage:{getItem(){return null},setItem(){}}});
for(const f of ['data.js','extensions.js','game.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'..',f),'utf8'),ctx,{filename:f});
const H=ctx.HotlisGame,start=Date.parse('2026-12-31T22:43:00+09:00')/1000,end=Date.parse('2027-01-04T00:00:00+09:00')/1000;
test('present milestones are atomic, locked, and persist through old-save validation',()=>{
 const p=H.fresh();p.rolls=21000000;p.clusters=123;p.fragments=9;p.auras.anchor=3;p.items['Luck Potion']=10;p.holiday.rolls={progress:50,claimed:true};p.winter.rolls=p.rolls;
 const result=H.winterClaim(p,start);assert.equal(result.auras.length,6);assert.equal(result.endless,140);assert.equal(result.items['Frozen Potion'],209);assert.equal(result.items['Small Present'],685);assert.equal(result.items['Eternal Potion II'],160);assert.equal(H.winterClaim(p,start).auras.length,0);assert.equal(H.winterClaim(p,start).endless,0);
 const q=H.validate(p);assert.equal(q.winter.rolls,p.rolls);assert.equal(q.winter.claimed.length,6);assert.equal(q.winter.endless,140);assert.equal(q.auras.anchor,3);assert.equal(q.holiday.rolls.claimed,true);assert.equal(q.items['Frozen Potion'],209);assert.equal(q.items['Small Present'],685);assert.equal(q.items['Luck Potion'],10);assert.equal(q.clusters,123);assert.equal(q.fragments,9);assert.equal(q.auras.winter_sweetsland,1);assert.equal(q.auras.winter_snowycliffside,undefined);
});
test('7.5M box unlocks for old saves once, without re-granting earlier rewards',()=>{
 const p=H.fresh();p.rolls=10000000;p.auras.anchor=2;p.items['Small Present']=7;p.winter={rolls:7499999,claimed:[10000,100000,500000,1000000,3000000],endless:49};
 assert.equal(H.winterClaim(p,start).auras.length,0);p.winter.rolls=7958300;p.winter.endless=53;const q=H.validate(p),r=H.winterClaim(q,start);
 assert.equal(r.auras.join(','),'winter_sweetsland');assert.equal(r.items['Frozen Potion'],30);assert.equal(r.items['Small Present'],100);assert.equal(r.items['Eternal Potion II'],75);assert.equal(r.endless,0);assert.equal(q.auras.anchor,2);assert.equal(q.auras.winter_sweetsland,1);assert.equal(q.items['Small Present'],107);assert.equal(q.rolls,10000000);assert.equal(q.winter.claimed.join(','),'10000,100000,500000,1000000,3000000,7500000');assert.equal(q.winter.endless,53);assert.equal(H.winterClaim(q,start).auras.length,0);assert.equal(H.WINTER_BOXES[20000000],null);
});
test('frozen potion has its exact marginal special probabilities; no Small Present consume',()=>{
 const p=H.fresh();p.items['Frozen Potion']=2;p.items['Small Present']=3;H.use(p,'Frozen Potion',2,start);assert.equal(p.buffs['Frozen Potion'].luck,250000);assert.equal(p.buffs['Frozen Potion'].remaining,2);
 assert.throws(()=>H.use(p,'Small Present',1,start));assert.equal(p.items['Small Present'],3);
 const expected={winter_glacialis:1/250,winter_snowlege:1/30,winter_polarstar:1/10};
 for(const t of [start,end]){const d=H.pool(p,t,p.buffs['Frozen Potion']);for(const [id,prob] of Object.entries(expected)){const i=d.ids.indexOf(id);assert.ok(i>=0);assert.ok(Math.abs(d.threshold[i]-(d.threshold[i-1]||0)-prob)<1e-10);}}
 const regular=H.pool(p,start,null);for(const k of Object.keys(expected))assert.ok(!regular.ids.includes(k));
 assert.ok(!H.pool(p,start-1,null).ids.includes('winter_fimbulwinter'));assert.ok(H.pool(p,start,null).ids.includes('winter_fimbulwinter'));assert.ok(!H.pool(p,end,null).ids.includes('winter_fimbulwinter'));
});
test('event counts only during its release window',()=>{const p=H.fresh();H.bulkRoll(p,10,start-1,()=>.9);assert.equal(p.winter.rolls,0);H.bulkRoll(p,10,start,()=>.9);assert.equal(p.winter.rolls,10);H.bulkRoll(p,10,end,()=>.9);assert.equal(p.winter.rolls,10);});

test('all 18 Christmas 2026 Auras are Special only while keeping drop types',()=>{
 const winter=H.D.auras.filter(a=>(a.tags||[]).includes('Christmas 2026'));assert.equal(winter.length,18);
 for(const a of winter){assert.equal(H.inventoryRoleMatches(a,'special'),true,a.id);assert.equal(H.inventoryRoleMatches(a,'normal'),false,a.id);}
 assert.equal(H.inventoryRoleMatches(H.A.common,'normal'),true);assert.equal(H.inventoryRoleMatches(H.A.common,'special'),false);assert.equal(H.A.winter_glacialis.roll_type,'frozen_potion');assert.equal(H.A.winter_winterfantasy.roll_type,'normal');
});

test('craft pins preserve old saves, section ordering, unpin and three messages',()=>{
 const p=H.fresh();delete p.craftPins;p.rolls=1000000;p.auras.common=10;const q=H.validate(p);
 const keys=Object.keys(H.D.recipes),pot=keys.filter(k=>!k.startsWith('gear:')),gears=keys.filter(k=>k.startsWith('gear:'));
 const a=pot.at(-1),b=gears.at(-1);assert.equal(H.craftPinOrder(q,pot).join(),pot.join());assert(H.toggleCraftPin(q,a));assert(H.toggleCraftPin(q,b));
 const saved=H.validate(q);assert.equal(H.craftPinOrder(saved,pot)[0],a);assert.equal(H.craftPinOrder(saved,gears)[0],b);assert.equal(saved.rolls,1000000);assert.equal(saved.auras.common,10);
 assert(!H.toggleCraftPin(saved,a));assert.equal(H.craftPinOrder(saved,pot).join(),pot.join());
 saved.extra.profile.name='Player';assert.equal(H.X.acquisitionMessage(saved,'pixelhero_sky_world'),"Player has set out on a hero's journey.");assert.equal(H.X.acquisitionMessage(saved,'e_blast'),'Player has LOCK IN');assert.equal(H.X.acquisitionMessage(saved,'the_hot_s_eden_equilibrium'),'Player Beyond the Limit [Equilibrium]');
});
