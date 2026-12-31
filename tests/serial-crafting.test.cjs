const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const ctx=vm.createContext({console,localStorage:{getItem(){return null},setItem(){}}});
for(const f of ['data.js','extensions.js','game.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'..',f),'utf8'),ctx,{filename:f});
const H=ctx.HotlisGame,X=ctx.HotlisExtra,plain=x=>JSON.parse(JSON.stringify(x));
test('Craft consumes highest unlocked serials and retains history, including after reload',()=>{
 const p=H.fresh(),k='fatal_error',recipe='gear:glich_power';p.auras[k]=4;p.auras.unknown=15;p.gears.space_power=3;X.serialAdd(p,k,4);X.setSerialLock(p,k,4,true);X.setSerialLock(p,k,1,true);
 assert.equal(H.maxCraft(p,recipe),2);H.craft(p,recipe,2);
 assert.equal(p.auras[k],2);assert.deepEqual(plain(p.extra.serials[k]),[[1,1],[4,4]]);assert.deepEqual(plain(p.extra.craftedSerials[k]),[[2,3]]);
 assert.equal(H.maxCraft(p,recipe),0);assert.throws(()=>H.craft(p,recipe));const q=H.validate(p);
 assert.deepEqual(plain(q.extra.serialLocks[k]),[[1,1],[4,4]]);assert.deepEqual(plain(q.extra.craftedSerials[k]),[[2,3]]);
 q.auras[k]++;X.serialAdd(q,k,1);assert.deepEqual(plain(q.extra.serials[k]),[[1,1],[4,5]]);
 X.setSerialLock(q,k,1,false);assert.equal(H.maxCraft(q,recipe),1);H.craft(q,recipe);assert.deepEqual(plain(q.extra.craftedSerials[k]),[[2,3],[5,5]]);
});
test('crafting final held serial does not erase history',()=>{const p=H.fresh(),k='fatal_error',recipe='gear:glich_power';p.auras[k]=1;p.auras.unknown=5;p.gears.space_power=1;X.serialAdd(p,k,1);H.craft(p,recipe);const q=H.validate(p);assert.deepEqual(plain(q.extra.craftedSerials[k]),[[1,1]]);assert.equal(q.extra.serialCounter[k],1);assert.equal(q.auras[k]||0,0);});
