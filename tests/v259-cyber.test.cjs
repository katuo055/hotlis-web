const test=require('node:test'),assert=require('node:assert/strict');require('../data.js');require('../extensions.js');require('../game.js');const H=HotlisGame;
const t=1700000000;
test('all non-Cyber consumables blocked without consuming, two drinks allowed',()=>{
 const p=H.fresh();p.world='cyberpunk';p.rolls=20_000_000;
 for(const k of [...Object.keys(H.TIMED),...Object.keys(H.CHARGED),...Object.keys(H.SPEED_POTIONS),'Biome Selector',"Soul's Fate"]){p.items[k]=2;if(['Lucky Drink','Eternal Drink'].includes(k))continue;const before=JSON.stringify(p);assert.throws(()=>H.use(p,k,1,t),/World/);assert.equal(JSON.stringify(p),before)}
 for(const k of ['Lucky Drink','Eternal Drink']){H.use(p,k,1,t);assert.equal(p.items[k],1)}
});
test('active incompatible potions and power suppressed; charges preserved in bulk and individual rolls',()=>{
 const p=H.fresh();p.levelLuck=false;p.gears.finaldrive_power=1;H.equip(p,'finaldrive_power');
 for(const k of ['Luck Potion','Magic Potion','Unlucky Potion','Multi Potion','Single Multi Potion','Eternal Potion I','Ephemeral Potion I']){p.items[k]=1;H.use(p,k,1,t)}
 const effects=JSON.stringify(p.buffs);H.switchWorld(p,t);assert.equal(p.equipped,null);assert.deepEqual(H.effects(p,t),{luck:1,speed:10});assert.throws(()=>H.equip(p,'finaldrive_power'));assert.equal(JSON.stringify(p.buffs),effects);
 H.bulkRoll(p,10,t);H.roll(p,10,t);assert.equal(JSON.stringify(p.buffs),effects);assert.equal(Object.values(p.auras).reduce((a,b)=>a+b,0),20);
 H.switchWorld(p,t);assert.equal(p.equipped,'finaldrive_power');assert.equal(H.effects(p,t).speed,650);
});
test('manually paused regular potion cannot resume in Cyberpunk; stale gear inert',()=>{
 const p=H.fresh();p.items['Magic Potion']=1;H.use(p,'Magic Potion',1,t);H.effectAction(p,'Magic Potion','pause',t);H.switchWorld(p,t);const before=JSON.stringify(p);assert.throws(()=>H.effectAction(p,'Magic Potion','resume',t));assert.equal(JSON.stringify(p),before);
 p.gears.finaldrive_power=1;p.equipped='finaldrive_power';assert.equal(H.effects(p,t).speed,10);
});
test('reproduction: 62M roll account with active Unlucky Potion has a nonzero Cyberpunk pool',()=>{
 const p=H.fresh();p.world='cyberpunk';p.rolls=62625326;p.buffs['Unlucky Potion']={luck:-1,until:t+600};assert.ok(H.effects(p,t).luck>=1);assert.ok(H.pool(p,t).ids.includes('heart_cybernetic'));assert.ok(H.pool(p,t).ids.includes('epic_cybernetic'));
});
test('Soul: daily rollover, seven weights, extra charges and world isolation',()=>{
 const p=H.fresh();assert.equal(Object.values(H.SOULS).reduce((a,[w])=>a+w,0),1000);
 p.world='cyberpunk';p.levelLuck=false;p.rolls=500000;
 for(const soul of Object.keys(H.SOULS)){p.soul=soul;const base=H.effects(p,t).luck;assert.equal(base,soul==='Cyber Soul'?1.75:1);assert.equal(H.effects(p,t,{type:'cyber_drink',luck:1000000}).luck-base,soul==='Cyber Soul'?2000000:1000000)}
 p.world='normal';p.soul='Truly Soul';assert.deepEqual(H.soulEffects(p),{trng:3});p.soulExtra=1;assert.equal(H.soulRemaining(p,t),3);H.rollSoul(p,t,()=>0);H.rollSoul(p,t,()=>.9999);assert.equal(p.soul,'Brilliance Soul');assert.equal(H.soulRemaining(p,t),1);H.rollSoul(p,t,()=>0);assert.throws(()=>H.rollSoul(p,t));assert.equal(H.soulRemaining(p,t+86400),2);assert.equal(H.validate(p).soul,p.soul)
});
