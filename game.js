/* Hotlis Web Edition: independent, browser-local game state. */
(() => {
'use strict';
const X=globalThis.HotlisExtra,D=globalThis.HOTLIS_DATA,A=Object.fromEntries(D.auras.map(a=>[a.id,a])),G=Object.fromEntries(D.gears.map(g=>[g.id,g])),S=D.settings;
const CYBER=new Set(['cyber_power','cyber_power_v2','cyber_power_v3']),ETERNAL=new Set(['Eternal Potion I','Eternal Potion II','Eternal Potion III','Eternal Potion IV','Eternal Potion V']);
const SPEED_POTIONS={'Multi Potion':43200,'Mini Multi Potion':1800,'Mini Multi Potion II':7200};
const TIMED={'Luck Potion':[1,60],'Magic Potion':[3,120],'Unlucky Potion':[-1,600],'Lucky Drink':[1,60]};
const CHARGED={'Eternal Potion I':[100000,'normal'],'Eternal Potion II':[1250000,'normal'],'Eternal Potion III':[12500000,'normal'],'Eternal Potion IV':[150000000,'normal'],'Eternal Potion V':[750000000,'normal'],'Shard of Destruction':[3000000,'shard_of_destruction'],'Ephemeral Potion I':[-300000,'negative'],'Ephemeral Potion II':[-5000000,'negative'],'Eclipse Potion':[240000,'eclipse_potion'],'Eternal Drink':[1000000,'cyber_drink'],'Single Multi Potion':[0,'single_multi'],'Frozen Potion':[250000,'frozen_potion']};
const MIN_ROLLS={'Eternal Drink':500000,'Eternal Potion V':15000000,'Eternal Potion IV':10000000,'Shard of Destruction':3500000};
const ITEM_NAMES=new Set([...Object.keys(TIMED),...Object.keys(CHARGED),'Small Present','Power','Multi Potion','Mini Multi Potion','Mini Multi Potion II','Biome Selector',"Soul's Fate",...Object.keys(D.recipes).filter(k=>!k.startsWith('gear:')),...Object.values(D.recipes).flatMap(r=>Object.keys(r).filter(k=>k.startsWith('item:')).map(k=>k.slice(5)))]);
const SOULS={'Lucky Soul':[439,{final:1.07}],'Eternal Soul':[250,{ep:1.25}],'Negative Soul':[150,{negative:1.2}],'Cyber Soul':[100,{cyber:1.75,drink:2}],'Truly Soul':[50,{trng:3}],'Decaying Soul':[10,{sod_luck:1.5,sod_chance:1.5}],'Brilliance Soul':[1,{final:1.2,trng:1.75,ep:1.5}]};
const CHRISTMAS_START=Date.parse('2026-12-25T00:00:00+09:00')/1000,CHRISTMAS_END=Date.parse('2027-01-04T00:00:00+09:00')/1000;
const WINTER_START=Date.parse('2026-12-31T22:43:00+09:00')/1000,WINTER_END=CHRISTMAS_END,WINTER_ENDLESS=150000;
const WINTER_BOXES={10000:['winter_santa_hat',1,5,0],100000:['winter_festival_periastron',3,10,0],500000:['winter_merriment',5,25,10],1000000:['winter_glacialfisher',10,50,25],3000000:['winter_winterfall',20,75,50],7500000:['winter_sweetsland',30,100,75],20000000:null};
const winterActive=t=>t>=WINTER_START&&t<WINTER_END;
const CHRISTMAS_SALE={'Eternal Potion I':35000,'Eternal Potion II':60000,'Eternal Potion III':425000,'Shard of Destruction':100000};
const CHRISTMAS_QUESTS={rolls:[1000000,'Base rolls (all worlds)',{'Eternal Potion II':25,'Eternal Potion III':1}],craft_potions:[50,'Potions crafted',{'Eternal Potion II':15,'Eclipse Potion':5}],rare_aura:[5,'Roll 5 Auras of 100M+ positive rarity',{'Eternal Potion II':30,'Eternal Potion III':2,'Ephemeral Potion II':1}],billion_aura:[1,'Roll an Aura of 1B+ positive rarity',{'Eternal Potion II':50,'Eternal Potion IV':1}]};
const POTIONS=new Set(['Luck Potion','Magic Potion','Unlucky Potion','Mini Multi Potion','Mini Multi Potion II','Multi Potion','Single Multi Potion','Eternal Potion I','Eternal Potion II','Eternal Potion III','Eternal Potion IV','Eternal Potion V','Ephemeral Potion I','Ephemeral Potion II','Eclipse Potion']);
const ACHIEVEMENTS={paradox_collapse:'Time Of Collapse',the_vast_universe:'Vast Universe',the_promised_skies_v2:'The Promise',chronoxus:'Time God',neptune:'God Of The Sea',constellation:'The Stars Shine',catastrophe:'Catastrophic Summer',misconception:'Beyond Misconception'};
const DESTRUCTION=['duskryn','pixelhero_decayed','vanquished','voidspace','nightbringer'];
const key='hotlis.web.v1.save'; const now=()=>Math.floor(Date.now()/1000), rarity=k=>Math.abs(A[k]?.one_in||0), MAX_LEVEL=300, level=x=>Math.min(MAX_LEVEL,Math.floor(Math.cbrt(Math.max(0,x)/200)+1.000000001)), levelXP=l=>200*(l-1)**3;
const levelLuckEarned=x=>(Math.floor(Math.min(90,level(x))/10)+Math.floor(Math.max(0,level(x)-100)/10))*.5,cyberLevelLuckEarned=x=>Math.floor(Math.max(0,level(x)-100)/20)*.5;
const clampInt=(val,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(val)&&val>=0?Math.min(max,val):0;
const add=(obj,k,n)=>{obj[k]=Math.max(0,(obj[k]||0)+n);if(!obj[k])delete obj[k];};
const clone=x=>JSON.parse(JSON.stringify(x));
const fresh=()=>({version:1,rolls:0,clusters:0,fragments:0,auras:{},items:{},gears:{},equipped:null,normalPower:null,cyberPower:null,world:'normal',biome:'Normal',biomeUntil:0,biomeSince:0,biomeForced:false,biomeChecked:0,buffs:{},playUntil:0,playReady:0,playLuck:0,discovered:{},favorites:[],locks:[],wishlist:[],history:[],levelRewarded:1,quests:{},shops:{},autobuy:false,doctorCycle:-1,music:true,cutscenes:true,cutsceneMinRarity:0,cutsceneOnce:false,cutsceneSeen:{},levelLuck:true,seconds:0,last:null,best:null,soul:null,soulDay:-1,soulDaily:2,soulExtra:0,inversion:true,autocraft:[],craftPins:[],autoPotions:[],pausedBuffs:{},giftClaims:[],holiday:{},winter:{rolls:0,claimed:[],endless:0},prayClaims:{rareStreak:0,rareEarned:0,rareClaimed:0,marvelousEarned:0,marvelousClaimed:0},achClaimed:[],obtained:{},savedAt:Date.now(),clockAt:Date.now(),clockCarry:0,clockAutoAt:0,clockBiome:"",biomeRareAt:0,sessionRolls:0,sessionFinds:{},extra:X.shape()});
function mapCounts(raw,valid){const out={};if(raw&&typeof raw==='object'&&!Array.isArray(raw))for(const [k,v] of Object.entries(raw))if(valid(k)&&clampInt(v)>0)out[k]=clampInt(v);return out;}
function cycle(kind,t){const day=Math.floor((t+32400)/86400);return kind==='weekly'?day-((day+3)%7):day;}
function validate(raw,migrateLevels=true){
 if(!raw||raw.version!==1||typeof raw!=='object'||Array.isArray(raw))throw Error('Hotlis Webのセーブファイルではありません。');
 const p=fresh();for(const k of ['rolls','clusters','fragments','seconds','playUntil','playReady','playLuck','biomeUntil','biomeSince','biomeChecked','savedAt'])p[k]=clampInt(raw[k]);
 p.clockAt=clampInt(raw.clockAt)||clampInt(raw.savedAt)||Date.now();p.clockCarry=Number.isFinite(raw.clockCarry)?Math.max(0,Math.min(.999999999,raw.clockCarry)):0;p.clockAutoAt=clampInt(raw.clockAutoAt);p.clockBiome=String(raw.clockBiome||'').slice(0,40);p.biomeRareAt=clampInt(raw.biomeRareAt);p.sessionRolls=clampInt(raw.sessionRolls);p.sessionFinds=mapCounts(raw.sessionFinds,k=>Object.hasOwn(A,k));
 p.auras=mapCounts(raw.auras,k=>Object.hasOwn(A,k));p.items=mapCounts(raw.items,k=>ITEM_NAMES.has(k));p.gears=mapCounts(raw.gears,k=>Object.hasOwn(G,k));p.discovered=mapCounts(raw.discovered,k=>Object.hasOwn(A,k));for(const k of Object.keys(p.auras))p.discovered[k]||=now();
 for(const k of ['favorites','locks','wishlist'])p[k]=Array.isArray(raw[k])?[...new Set(raw[k].filter(x=>Object.hasOwn(A,x)))]:[];
 p.world=raw.world==='cyberpunk'?'cyberpunk':'normal';p.biome=raw.biome==='Normal'||Object.hasOwn(S.biomes,raw.biome)?raw.biome:'Normal';p.biomeForced=raw.biomeForced===true;
 for(const k of ['equipped','normalPower','cyberPower'])p[k]=p.gears[raw[k]]?raw[k]:null;if(p.world==='cyberpunk'&&!CYBER.has(p.equipped))p.equipped=null;
 for(const k of ['music','cutscenes','levelLuck'])p[k]=raw[k]!==false;p.autobuy=raw.autobuy===true;
 p.cutsceneMinRarity=clampInt(raw.cutsceneMinRarity);p.cutsceneOnce=raw.cutsceneOnce===true;p.cutsceneSeen=Object.fromEntries(Object.keys(mapCounts(raw.cutsceneSeen,k=>Object.hasOwn(A,k))).map(k=>[k,1]));
 p.levelRewarded=Math.min(level(p.rolls),Math.max(1,clampInt(raw.levelRewarded,MAX_LEVEL)));
 p.doctorCycle=Number.isSafeInteger(raw.doctorCycle)?raw.doctorCycle:-1;
 p.soul=Object.hasOwn(SOULS,raw.soul)?raw.soul:null;p.soulDay=Number.isSafeInteger(raw.soulDay)?raw.soulDay:-1;p.soulDaily=clampInt(raw.soulDaily??2,2);p.soulExtra=clampInt(raw.soulExtra);p.inversion=raw.inversion!==false;
 p.autocraft=Array.isArray(raw.autocraft)?[...new Set(raw.autocraft.filter(k=>Object.hasOwn(D.recipes,k)))]:[];
 p.craftPins=Array.isArray(raw.craftPins)?[...new Set(raw.craftPins.filter(k=>typeof k==='string'&&Object.hasOwn(D.recipes,k)))]:[];
 p.autoPotions=Array.isArray(raw.autoPotions)?raw.autoPotions.filter(r=>r&&ITEM_NAMES.has(r.item)&&r.item!=='Biome Selector'&&(r.biome==='Normal'||r.biome==='Cyberpunk'||Object.hasOwn(S.biomes,r.biome))&&typeof r.id==='string').slice(0,20).map(r=>({id:r.id,item:r.item,biome:r.biome,amount:Math.max(1,clampInt(r.amount,1000)),remaining:clampInt(r.remaining,100000),unlimited:r.unlimited===true,useMax:r.useMax===true,enabled:r.enabled!==false,lastBiome:typeof r.lastBiome==='string'?r.lastBiome:null})):[];
 p.giftClaims=Array.isArray(raw.giftClaims)?[...new Set(raw.giftClaims.filter(day=>D.gifts?.days.some(r=>r.date===day)))]:[];
 p.achClaimed=Array.isArray(raw.achClaimed)?[...new Set(raw.achClaimed.filter(k=>Object.hasOwn(ACHIEVEMENTS,k)||k==='sod_collection'))]:[];
 p.obtained=mapCounts(raw.obtained,k=>Object.hasOwn(A,k));for(const [k,n]of Object.entries(p.auras))p.obtained[k]=Math.max(n,p.obtained[k]||0);
 p.winter=winterStatus(raw);p.winter.rolls=Math.min(p.rolls,p.winter.rolls);p.winter.endless=Math.min(p.winter.endless,Math.floor(p.winter.rolls/WINTER_ENDLESS));
 for(const [k,[goal]]of Object.entries(CHRISTMAS_QUESTS))p.holiday[k]={progress:clampInt(raw.holiday?.[k]?.progress,goal),claimed:raw.holiday?.[k]?.claimed===true};
 for(const k of Object.keys(p.prayClaims))p.prayClaims[k]=clampInt(raw.prayClaims?.[k],k==='rareStreak'?1:Number.MAX_SAFE_INTEGER);
 if(raw.pausedBuffs&&typeof raw.pausedBuffs==='object')for(const [k,v]of Object.entries(raw.pausedBuffs)){if(!v||!Object.hasOwn(TIMED,k)&&!Object.hasOwn(CHARGED,k)&&k!=='Multi Potion')continue;if(clampInt(v.seconds)>0)p.pausedBuffs[k]={seconds:clampInt(v.seconds,31536000),luck:TIMED[k]?.[0]||0,speed:k==='Multi Potion'?2:undefined};else if(Object.hasOwn(CHARGED,k)&&clampInt(v.remaining)>0)p.pausedBuffs[k]={remaining:clampInt(v.remaining),luck:CHARGED[k][0],type:CHARGED[k][1],eternal:ETERNAL.has(k)};}
 
 const t=Math.floor(p.clockAt/1000);
 if(raw.buffs&&typeof raw.buffs==='object')for(const [k,v] of Object.entries(raw.buffs)){
  if(!v||typeof v!=='object')continue;
  if(Object.hasOwn(TIMED,k)&&clampInt(v.until)>t)p.buffs[k]={luck:TIMED[k][0],until:Math.min(v.until,t+31536000)};
  else if(k==='Multi Potion'&&clampInt(v.until)>t)p.buffs[k]={until:Math.min(v.until,t+31536000),speed:2};
  else if(Object.hasOwn(CHARGED,k)&&clampInt(v.remaining)>0)p.buffs[k]={luck:CHARGED[k][0],type:CHARGED[k][1],remaining:clampInt(v.remaining),eternal:ETERNAL.has(k)};
 }
 if(Array.isArray(raw.history))p.history=raw.history.filter(x=>x&&Object.hasOwn(A,x.id)&&clampInt(x.count)>0).slice(0,100).map(x=>({id:x.id,count:clampInt(x.count),at:clampInt(x.at),biome:String(x.biome||'Normal').slice(0,50),fresh:!!x.fresh}));
 p.last=Object.hasOwn(A,raw.last)?raw.last:null;p.best=Object.hasOwn(A,raw.best)?raw.best:null;
 if(raw.quests&&typeof raw.quests==='object')for(const kind of ['daily','weekly']){
  const q=raw.quests[kind];if(!q||!Array.isArray(q.slots)||q.slots.length!==3||!Number.isSafeInteger(q.cycle))continue;
  const slots=[];for(const r of q.slots){const template=D.quests[kind].find(x=>x.id===r?.id);if(template)slots.push({...clone(template),progress:Math.min(template.goal,clampInt(r.progress)),claimed:!!r.claimed});}
  if(slots.length===3)p.quests[kind]={cycle:q.cycle,slots,rerolls:clampInt(q.rerolls,kind==='daily'?3:2),fragment:!!q.fragment};
 }
 if(raw.shops&&typeof raw.shops==='object')for(const kind of ['daily_shop','magical_doctor']){
  const q=raw.shops[kind];if(!q||!Array.isArray(q.rows)||!Number.isSafeInteger(q.cycle))continue;
  const valid=[...(D.shops[kind].items_examples||D.shops[kind].items||[]),...(D.shops[kind].rotating_items||[])];
  p.shops[kind]={cycle:q.cycle,rows:q.rows.map(r=>{const v=valid.find(x=>x.item===r?.item);return v?{...v,stock:clampInt(r.stock,10000)}:null;}).filter(Boolean)};
 }
 p.extra=X.sanitize(raw.extra);X.repairSerials(p);if(migrateLevels&&p.levelRewarded>=100)awardLevels(p);return p;
}
// Save files remain plain v1 JSON. Only a successfully opened profile may autosave.
const backupNames={
 auto1:'自動バックアップ 1',auto2:'自動バックアップ 2',beforeImport:'インポート前',
 beforeRestore:'復元前',undo:'復元の取り消し前',unreadable:'読み込めなかった原本'
};
const backupInterval=5*60*1000;
let session=null,loadError='',backupError='';
function decode(text,debug){
 const raw=JSON.parse(text);
 if(!debug&&raw?._debug===true)throw Error('DEBUG save cannot be imported into the main profile.');
 const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
 const invalid=()=>{throw Error('セーブの形式または所持データに異常があります。')};
 // validate() fills missing optional fields for older saves. Reject damaged core
 // data instead of letting normalization turn it into an empty inventory.
 if(!record(raw)||!Number.isSafeInteger(raw.rolls)||raw.rolls<0)invalid();
 for(const k of ['auras','items','gears'])if(!record(raw[k]))invalid();
 if('extra' in raw&&!record(raw.extra))invalid();
 const player=validate(raw,false);
 for(const k of ['auras','items','gears','cutsceneSeen']){
  if(k in raw&&(!record(raw[k])||Object.entries(raw[k]).some(([id,n])=>player[k][id]!==n)))invalid();
 }
 for(const k of ['equipped','normalPower','cyberPower'])if(k in raw&&raw[k]!==player[k])invalid();
 for(const k of ['serialCounter','serials','craftedSerials','serialLocks']){
  const map=raw.extra?.[k];
  if(map===undefined)continue;
  if(!record(map))invalid();
  for(const [id,value] of Object.entries(map)){
   if(JSON.stringify(player.extra[k][id])!==JSON.stringify(value))invalid();
  }
 }
 if(player.levelRewarded>=100)awardLevels(player);
 player._debug=debug;
 if(debug){player.extra.serials={};player.extra.serialCounter={};player.extra.craftedSerials={};player.extra.serialLocks={};player.extra.alerts=[]}
 return player;
}
function backupKey(id){return session.key+'.'+id}
function saved(){
 session=null;loadError='';backupError='';
 try{
  const debug=globalThis.HOTLIS_SANDBOX===true||(globalThis.HOTLIS_PUBLIC!==true&&localStorage.getItem(key+'.mode')==='debug');
  const slot=key+(debug?'.debug':'');
  const raw=localStorage.getItem(slot);
  const missing=raw===null&&Object.keys(backupNames).some(id=>localStorage.getItem(slot+'.'+id)!==null);
  session={key:slot,debug,raw,player:null,nextBackup:0};
  if(missing){loadError='メインセーブが見つかりません。バックアップを確認してください。';return null}
  if(raw===null){session.player=fresh();session.player._debug=debug}
  else session.player=decode(raw,debug);
  return session.player;
 }catch{
  loadError=session?'セーブを読み込めません。元のデータは変更していません。':'ブラウザの保存領域を読み取れません。アクセス設定を確認してください。';
  return null;
 }
}
function readBackup(id){
 if(!session||!Object.hasOwn(backupNames,id))return null;
 const raw=localStorage.getItem(backupKey(id));
 if(raw===null)return null;
 let player=null;
 try{player=decode(raw,session.debug)}catch{/* Keep the original available for download. */}
 return {id,label:backupNames[id],raw,valid:!!player,rolls:player?.rolls,savedAt:player?.savedAt};
}
function backups(){return Object.keys(backupNames).map(readBackup).filter(Boolean)}
function checkCurrent(player){
 if(!session||session.player!==player||localStorage.getItem(session.key)!==session.raw)
  throw Error('保存データが変更されました。再読み込みしてください。');
}
function writeBackup(id,raw){
 const slot=backupKey(id);
 localStorage.setItem(slot,raw);
 if(localStorage.getItem(slot)!==raw)throw Error('バックアップの保存を確認できません。');
}
function autoBackup(time){
 if(time<session.nextBackup)return;
 try{
  const slots=['auto1','auto2'].map(readBackup).sort((a,b)=>(a?.savedAt||0)-(b?.savedAt||0));
  const newest=slots[1];
  if(!newest?.valid||newest.savedAt>time||time-newest.savedAt>=backupInterval){
   // The previous payload was validated at load or before the last successful write.
   const id=slots[0]?.id||(newest?.id==='auto1'?'auto2':'auto1');
   writeBackup(id,session.raw);
   session.nextBackup=time+backupInterval;
  }else session.nextBackup=newest.savedAt+backupInterval;
  backupError='';
 }catch{
  backupError='自動バックアップに失敗しました。空き容量を確認し、Export save で保存してください。';
  session.nextBackup=time+30000;
 }
}
function snapshot(player,time){
 const text=JSON.stringify({...player,savedAt:time});
 decode(text,session.debug);
 return text;
}
function save(player){
 if(!player||!session||session.debug!==player._debug)return false;
 try{
  checkCurrent(player);
  const time=Date.now(),text=snapshot(player,time),first=session.raw===null;
  if(!first)autoBackup(time);
  checkCurrent(player);
  localStorage.setItem(session.key,text);
  session.raw=text;player.savedAt=time;
  if(first)autoBackup(time);
  return true;
 }catch{return false}
}
// Import/restore is the only way out of recovery besides reloading. Commit
// the replacement last, so a quota error cannot switch the running player.
function replaceSave(player,text,source=null){
 checkCurrent(player);
 const next=decode(text,session.debug),time=Date.now();
 if(source!==null&&readBackup(source)?.raw!==text)throw Error('バックアップが変更されました。');
 const replacement=snapshot(next,time);
 const id=!player?'unreadable':source===null?'beforeImport':source==='beforeRestore'?'undo':'beforeRestore';
 const backup=player?snapshot(player,time):session.raw;
 const slot=backupKey(id),previous=localStorage.getItem(slot);
 try{
  if(backup!==null)writeBackup(id,backup);
  checkCurrent(player);
  localStorage.setItem(session.key,replacement);
 }catch(err){
  // If the final write failed, preserve the previous restore point too.
  if(previous!==null&&backup!==null&&localStorage.getItem(slot)===backup&&previous!==backup)
   localStorage.setItem(slot,previous);
  if(err.name==='QuotaExceededError')throw Error('空き容量が不足しています。セーブの変更を中止しました。');
  throw err;
 }
 next.savedAt=time;
 session.raw=replacement;session.player=next;session.nextBackup=0;
 loadError='';backupError='';
 return next;
}
function reset(player){
 if(!player)throw Error('セーブを読み込めません。');
 checkCurrent(player);
 const next=fresh();next._debug=session.debug;
 const raw=snapshot(next,next.savedAt);
 localStorage.setItem(session.key,raw);
 session.player=next;session.raw=raw;
 return next;
}
function switchProfile(p){
 if(globalThis.HOTLIS_PUBLIC||!save(p))throw Error('プロファイルを変更できません。');
 localStorage.setItem(key+'.mode',p._debug?'main':'debug');
 return saved();
}
function adminAvailable(p){return !!(session?.debug&&session.player===p&&p?._debug===true&&(globalThis.HOTLIS_SANDBOX===true||globalThis.HOTLIS_PUBLIC!==true))}
function adminAdjust(p,c,k,n,remove=false){
 if(!adminAvailable(p))throw Error('DEBUG sandbox only.');checkCurrent(p);
 if(!Number.isSafeInteger(n)||n<1||n>1e9)throw Error('Invalid quantity.');
 const map=c==='Aura'?p.auras:['Gear','Power'].includes(c)?p.gears:['Potion','Item'].includes(c)?p.items:c==='Currency'?p:null;
 const valid=c==='Aura'?Object.hasOwn(A,k):['Gear','Power'].includes(c)?Object.hasOwn(G,k):['Potion','Item'].includes(c)?ITEM_NAMES.has(k):c==='Currency'&&['clusters','fragments'].includes(k);
 if(!map||!valid)throw Error('Unknown reward.');
 const current=map[k]||0;
 if(remove){if(current<n)throw Error('Not enough owned.');if(c==='Currency')map[k]=current-n;else add(map,k,-n);
  if(c==='Aura'&&p.best===k&&!map[k])p.best=bestOwned(p);
  if(['Gear','Power'].includes(c))for(const k1 of ['equipped','normalPower','cyberPower'])if(p[k1]&&!p.gears[p[k1]])p[k1]=null;
 }else{if(!Number.isSafeInteger(current+n))throw Error('Quantity limit.');X.grant(p,c,k,n,globalThis.HotlisGame)}
}
const recovery={
 backups,replaceSave,reset,
 previewRolls(text){return decode(text,session.debug).rolls},
 get available(){return !!session},
 get original(){return session?.raw??null},
 get error(){return loadError},
 get warning(){return backupError}
};
function loadTest(){return fresh()}
function gear(p){return (p.world==='cyberpunk'&&!CYBER.has(p.equipped))?{}:G[p.equipped]||{}}
function biome(p,t=now()){if(p.world==='cyberpunk')return 'Cyberpunk';const forced=X.activeEvent(p,t)?.biome;if(forced)return forced;return p.biome==='Inverted'&&p.biomeUntil<=t?'Normal':p.biome}
function paused(p,item){const cyberItem=item==='Eternal Drink'||item==='Lucky Drink';return p.world==='cyberpunk'?!cyberItem:cyberItem}
function active(p,k,t){return !paused(p,k)&&p.buffs[k]?.until>t}
function unluckyActive(p,t){return active(p,'Unlucky Potion',t)&&!(p.pausedBuffs?.['Unlucky Potion']?.seconds>0)}
function negativeLuckSources(p,t=now(),special=null){if(p.world==='cyberpunk')return [];const out=[];if((gear(p).luck_percent||0)<0)out.push('Negative Power');if(biome(p,t)==='Inverted'&&p.inversion)out.push('Inverted');if(unluckyActive(p,t))out.push('Unlucky Potion');if(special?.type==='negative'&&special.luck<0)out.push('Ephemeral Potion');return out}

function christmas(t){return t>=CHRISTMAS_START&&t<CHRISTMAS_END}
function holidayRecord(p,k,n,t){if(k==='rolls'&&winterActive(t)&&n>0){p.winter=winterStatus(p);p.winter.rolls+=n;}if(!christmas(t)||n<=0)return;const r=p.holiday[k]||{progress:0,claimed:false};r.progress=Math.min(CHRISTMAS_QUESTS[k][0],r.progress+n);p.holiday[k]=r}
function rewards(p,bundle){for(const [k,n]of Object.entries(bundle))if(k==='clusters'||k==='fragments')p[k]+=n;else add(p.items,k,n);}
// Inventory category only: preserve original drop type, event window and rarity.
function winterAura(a){return !!(a.winter_event||a.winter_present||a.roll_type==='frozen_potion'||(a.tags||[]).includes('Christmas 2026'));}
function inventoryRoleMatches(a,role){if(role==='normal')return a.world==='normal'&&!a.negative&&a.roll_type==='normal'&&!winterAura(a);if(role==='special')return winterAura(a)||!['normal','negative'].includes(a.roll_type)||!!a.retired;return true;}
function winterStatus(p){const r=p.winter||{},rolls=clampInt(r.rolls);return {rolls,claimed:Array.isArray(r.claimed)?[...new Set(r.claimed.filter(n=>typeof n==='number'&&Object.hasOwn(WINTER_BOXES,n)))]:[],endless:Math.min(clampInt(r.endless),Math.floor(rolls/WINTER_ENDLESS))}}
function winterClaim(p,t=now()){const s=winterStatus(p),items={},auras=[],give=(k,n)=>{if(n)items[k]=(items[k]||0)+n;};for(const [goal,box] of Object.entries(WINTER_BOXES)){if(!box||s.rolls<Number(goal)||s.claimed.includes(Number(goal)))continue;const [id,frozen,small,ep]=box;add(p.auras,id,1);add(p.obtained,id,1);p.discovered[id]||=t;X.serialAdd(p,id,1);auras.push(id);give('Frozen Potion',frozen);give('Small Present',small);give('Eternal Potion II',ep);s.claimed.push(Number(goal));}
 const cycles=Math.floor(s.rolls/WINTER_ENDLESS)-s.endless;if(cycles){give('Frozen Potion',cycles);give('Small Present',cycles*3);s.endless+=cycles;}rewards(p,items);p.winter=s;return {items,auras,endless:cycles};}
function holidayClaim(p,k){const q=CHRISTMAS_QUESTS[k],r=p.holiday[k];if(!q||!r||r.claimed||r.progress<q[0])throw Error('まだ受け取れません。');r.claimed=true;rewards(p,q[2]);}
function giftStatus(p,r,t=now()){if(p.giftClaims.includes(r.date))return 'OPENED';const day=new Date((t+32400)*1000).toISOString().slice(0,10);return day>D.gifts.end?'EXPIRED':day<r.date?'LOCKED':day>r.date?'MISSED':'READY'}
function giftClaim(p,date,t=now()){const r=D.gifts.days.find(x=>x.date===date);if(!r||giftStatus(p,r,t)!=='READY')throw Error('このギフトは受け取れません。');p.giftClaims.push(date);rewards(p,r.rewards);}
function soulEffects(p){return p.world==='cyberpunk'&&p.soul!=='Cyber Soul'?{}:SOULS[p.soul]?.[1]||{}}
function soulRemaining(p,t=now()){const d=cycle('daily',t);if(p.soulDay!==d){p.soulDay=d;p.soulDaily=2;}return p.soulDaily+p.soulExtra}
function rollSoul(p,t=now(),rng=Math.random){if(!soulRemaining(p,t))throw Error('Soulのリロール回数がありません。');if(p.soulDaily)p.soulDaily--;else p.soulExtra--;return p.soul=weighted(Object.entries(SOULS).map(([k,[w]])=>[k,w]),rng)}
function claimPray(p){const c=p.prayClaims;const out={'Eternal Potion V':c.rareEarned-c.rareClaimed,'Eternal Potion IV':c.marvelousEarned-c.marvelousClaimed};if(Object.values(out).every(n=>n<=0))throw Error('現在受け取れるPray報酬はありません。');for(const [k,n]of Object.entries(out))if(n>0)add(p.items,k,n);c.rareClaimed=c.rareEarned;c.marvelousClaimed=c.marvelousEarned;return out}
function selectorBiomes(){return Object.keys(S.biomes).filter(k=>S.biomes[k][0]<S.biomes.Collapse[0]&&!['Violet','Solubility'].includes(k))}
function effectAction(p,k,mode,t=now()){const b=p.buffs[k],f=p.pausedBuffs[k];if(mode==='pause'){if(!b||!(b.remaining>0||b.until>t))throw Error('この効果は有効ではありません。');p.pausedBuffs[k]={...b,seconds:b.until?b.until-t:undefined};delete p.pausedBuffs[k].until;delete p.buffs[k]}else if(mode==='resume'){if(!f)throw Error('停止中の効果がありません。');if(paused(p,k))throw Error('このWorldでは効果を再開できません。');p.buffs[k]={...f,until:f.seconds?t+f.seconds:undefined};delete p.buffs[k].seconds;delete p.pausedBuffs[k]}else if(mode==='remove'){delete p.buffs[k];delete p.pausedBuffs[k]}}
function achievements(p){const list=Object.entries(ACHIEVEMENTS).map(([id,name])=>({id,name,earned:!!p.discovered[id],claimed:p.achClaimed.includes(id)}));list.push({id:'sod_collection',name:'Power of Destruction',earned:DESTRUCTION.every(k=>p.discovered[k]),claimed:p.achClaimed.includes('sod_collection')});return list}
function claimAchievement(p,id){const row=achievements(p).find(x=>x.id===id);if(!row?.earned||row.claimed)throw Error('報酬を受け取れません。');p.achClaimed.push(id);if(id==='sod_collection')add(p.gears,'power_of_destruction',1);else add(p.items,'Eternal Potion II',100)}
function bestOwned(p){return Object.keys(p.auras).filter(k=>p.auras[k]>0).sort((a,b)=>rarity(b)-rarity(a))[0]||null}
function runAuto(p,t=now()){const b=biome(p,t);for(const r of p.autoPotions){if(r.biome!==b&&!(b==='Solubility'&&S.biomes[r.biome]?.[0]<=30000&&!seasons.includes(r.biome))){r.lastBiome=null;continue}if(!r.enabled||r.lastBiome===b)continue;const n=Math.min(r.useMax?(p.items[r.item]||0):Math.min(r.amount,p.items[r.item]||0),r.unlimited?Number.MAX_SAFE_INTEGER:r.remaining);if(n>0)try{use(p,r.item,n,t);if(!r.unlimited)r.remaining-=n;r.lastBiome=b}catch{}}
 for(const k of p.autocraft){let n=maxCraft(p,k);if(k.startsWith('gear:'))n=p.gears[k.slice(5)]?0:Math.min(n,1);if(n>0)try{craft(p,k,n,t)}catch{}}}
function seeded(label){let h=2166136261;for(const c of label)h=Math.imul(h^c.charCodeAt(0),16777619);return ()=>{h|=0;h=h+0x6D2B79F5|0;let t=Math.imul(h^h>>>15,1|h);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}

function effects(p,t=now(),special=null){
 const g=gear(p),sf=soulEffects(p),negative=p.world==='normal'&&(g.luck_percent||0)<0,inv=biome(p,t)==='Inverted'&&p.inversion;let luck=1+(g.luck_percent||0)/100;
 const pauseLv=negative||inv||unluckyActive(p,t)||(p.world!=='cyberpunk'&&special?.type==='negative'&&special.luck<0);
 if(negative)luck=Math.min(-1,luck);else if(!pauseLv&&p.levelLuck)luck+=levelLuckEarned(p.rolls)+(p.world==='cyberpunk'?cyberLevelLuckEarned(p.rolls):0);
 if(p.world==='cyberpunk')luck+=(g.cyber_luck_percent||0)/100;
 if(!negative&&p.playUntil>t)luck+=Math.max(0,p.playLuck)/100;
 for(const [item,b] of Object.entries(p.buffs))if(item!=='Unlucky Potion'&&b.until>t&&!paused(p,item)&&!negative)luck+=Math.max(0,b.luck||0);
 if(inv)luck=p.equipped==='nullity_power'&&luck<0?luck-1:Math.min(-1,luck);
 if(unluckyActive(p,t))luck=Math.min(0,luck)-1;
 luck*=(sf.final||1)*(p.world==='cyberpunk'?(sf.cyber||1):1);
 if(special&&(special.type==='cyber_drink')===(p.world==='cyberpunk')){let extra=(special.luck||0)*(X.activeEvent(p,t)?.potionLuck||1);if(special.type!=='negative')extra=Math.max(0,extra);if(special.eternal)extra*=(g.eternal_multiplier||1)*(sf.ep||1);if(special.type==='shard_of_destruction')extra*=(g.sod_luck_multiplier||1)*(sf.sod_luck||1);if(special.type==='cyber_drink')extra*=sf.drink||1;if(inv)extra=Math.min(0,extra);luck+=extra;}
 if(christmas(t)&&p.world==='normal')luck+=(luck<0?-.5:.5)*(sf.final||1);
 if(inv&&p.soul==='Negative Soul')luck*=1.5;if(luck<0)luck*=sf.negative||1;
 if(biome(p,t)==='Solubility')luck*=1.5;if(p.world==='cyberpunk')luck=Math.max(0,luck);
 let speed=Math.max(1,Math.min(Math.max(S.max_speed,g.max_speed_override||0),g.rolls_per_second||S.base_speed));if(active(p,'Multi Potion',t))speed*=2;
 const event=X.activeEvent(p,t);if(event){luck*=event.luck;speed=Math.floor(speed*event.speed)}return {luck,speed};
}
function awardLevels(p){
 const lv=level(p.rolls);
 for(let l=p.levelRewarded+1;l<=lv;l++){if(l>100)add(p.items,'Eternal Potion II',5);else if(l===100)add(p.gears,'etemal_power',1);else if(l%10!==0){const [item,qty]=l<10?['Eternal Potion I',5]:l<50?['Eternal Potion II',5]:l<80?['Eternal Potion III',2]:['Eternal Potion IV',1];add(p.items,item,qty);}}
 p.levelRewarded=lv;
}
function weighted(options,rng=Math.random){let total=options.reduce((s,x)=>s+x[1],0),r=rng()*total;for(const [k,w] of options){if((r-=w)<0)return k}return options.at(-1)?.[0]}
const common=S.continuous_common_biomes||[],seasons=S.seasonal_biomes||[];
let survival=1;const commonWeights={},rareWeights=[];for(const [k,[o,d]] of Object.entries(S.biomes)){if(seasons.includes(k)||k==='Snowflake')continue;const mass=survival/o;survival-=mass;if(common.includes(k))commonWeights[k]=mass;else rareWeights.push([k,mass]);}
const rareFactor=1/(1+common.reduce((sum,k)=>sum+(commonWeights[k]||0)*S.biomes[k][1],0)),snowMass=survival/2500;
const hazard=rareWeights.reduce((x,y)=>x+y[1],0)*rareFactor;const rareHazard=t=>hazard+(winterActive(t)?snowMass*rareFactor:0),rareAt=t=>winterActive(t)?[...rareWeights,['Snowflake',snowMass]]:rareWeights;
function setBiome(p,b,t,forced=false){p.biome=b;p.biomeSince=t;p.biomeUntil=t+(S.biomes[b]?.[1]||0);p.biomeForced=forced;p.biomeRareAt=0;}
function rotateBiome(p,t,rng){const w=seasons.map(k=>[k,1/S.biomes[k][0]]);w.push([null,Math.max(0,1-w.reduce((s,x)=>s+x[1],0))]);let b=weighted(w,rng);if(!b){let pool=common.filter(k=>k!==p.biome);if(!pool.length)pool=common;b=weighted(pool.map(k=>[k,commonWeights[k]||1]),rng)||'Normal'}setBiome(p,b,t);}
function tickBiome(p,t,rng=Math.random){if(p.world==='cyberpunk')return false;if(t<=p.biomeChecked)return false;const old=p.biome;p.biomeChecked=t;if(p.biome==='Normal'||p.biomeUntil<=t){const next=p.extra.biomeQueue.shift();if(next){setBiome(p,next.biome,t,true);p.biomeUntil=t+next.seconds}else rotateBiome(p,t,rng);}else if(!p.biomeForced&&[...common,...seasons].includes(p.biome)&&rng()<rareHazard(t))setBiome(p,weighted(rareAt(t),rng),t);return old!==p.biome;}
const poolCache=new Map();
function pool(p,t,special,boost=1){
 const {luck}=effects(p,t,special),b=biome(p,t),g=gear(p),sf=soulEffects(p),requires=Object.entries(p.buffs).filter(([k,v])=>v.until>t&&!paused(p,k)).map(([k])=>k).sort().join('|'),cacheKey=[p.world,b,p.equipped,p.soul,luck,special?.type,boost,requires,winterActive(t)].join('~');
 if(poolCache.has(cacheKey))return poolCache.get(cacheKey);
 const activeBiomes=b==='Solubility'?['Normal',...Object.keys(S.biomes).filter(k=>S.biomes[k][0]<=30000&&!seasons.includes(k))]:[b];
 const rows=[];
 for(const a of D.auras){
  const n=rarity(a.id);if(!n||a.retired||a.enabled===false||a.world!==p.world||a.event&&!S.enabled_events.includes(a.event)||a.winter_event&&!winterActive(t))continue;
  if(a.required_equipped_gear&&(a.required_equipped_gear!==p.equipped||p.world==='cyberpunk'&&!CYBER.has(p.equipped)))continue;
  if(a.biome&&!activeBiomes.some(x=>x.toLowerCase()===a.biome.toLowerCase())&&!(b==='Cyberpunk'&&['cyberspace','cyberpunk'].includes(a.biome.toLowerCase())))continue;
  if(a.requires_item&&!active(p,a.requires_item,t))continue;
  let q,priority=0;
  switch(a.roll_type){
   case 'normal':if(luck<=0)continue;q=luck/n;break;
   case 'negative':if(luck>=0&&!(b==='Solubility'&&activeBiomes.includes('Inverted')))continue;q=(luck<0?Math.abs(luck):1.5)/n;break;
   case 'trng':q=boost*(sf.trng||1)/n;priority=1;break;
   case 'shard_of_destruction':if(special?.type!==a.roll_type)continue;q=(g.sod_chance_multiplier||1)*(sf.sod_chance||1)/n;priority=2;break;
   case 'eclipse_potion':case 'frozen_potion':if(special?.type!==a.roll_type)continue;q=1/n;priority=2;break;
   default:continue;
  }rows.push([priority,n,a.id,Math.min(1,q)]);
 }
 rows.sort((a,b)=>b[0]-a[0]||b[1]-a[1]||b[2].localeCompare(a[2]));let left=1,cumulative=0;
 const ids=[],threshold=[];
 for(let [priority,n,id,q] of rows){if(left<=1e-16)break;if(priority===2)q=Math.min(1,q/left);const mass=left*q;if(mass>0){cumulative+=mass;ids.push(id);threshold.push(cumulative)}left*=1-q;}
 ids.push(p.world==='cyberpunk'?'common_cybernetic':luck<0?'common_inverted':'common');threshold.push(1);
 const out={ids,threshold};if(poolCache.size>=64)poolCache.delete(poolCache.keys().next().value);poolCache.set(cacheKey,out);return out;
}
function draw(distribution,rng){
 const r=rng();let lo=0,hi=distribution.threshold.length-1;while(lo<hi){let mid=(lo+hi)>>1;if(r<distribution.threshold[mid])hi=mid;else lo=mid+1}return distribution.ids[lo];
}
function quests(p,kind,t=now()){
 const c=cycle(kind,t),old=p.quests[kind];if(old?.cycle===c)return old;
 if(old){for(const r of old.slots)if(r.progress>=r.goal&&!r.claimed)for(const [k,n]of Object.entries(r.rewards))add(p.items,k,n);}
 const choices=D.quests[kind].slice();const slots=[];while(slots.length<3){const i=Math.floor(Math.random()*choices.length);slots.push({...clone(choices.splice(i,1)[0]),progress:0,claimed:false});}
 return p.quests[kind]={cycle:c,slots,rerolls:kind==='daily'?3:2,fragment:false};
}
function qProgress(p,kind,value,amount,t){
 for(const k of ['daily','weekly']){
  const q=quests(p,k,t);
  for(const row of q.slots)if(row.kind===kind&&(row.target==null||row.target===value)&&(!row.minimum||value>=row.minimum))row.progress=Math.min(row.goal,row.progress+amount);
  if(!q.fragment&&q.slots.every(r=>r.progress>=r.goal)){q.fragment=true;p.fragments+=k==='daily'?1:7;}
 }
}
function claim(p,kind,index,t=now()){const q=quests(p,kind,t),r=q.slots[index];if(!r||r.claimed||r.progress<r.goal)throw Error('まだ受け取れません。');r.claimed=true;for(const [k,n]of Object.entries(r.rewards))add(p.items,k,n);return r.text;}
function rerollQuest(p,kind,index,t=now()){const q=quests(p,kind,t),r=q.slots[index];if(!r||r.claimed||q.rerolls<=0)throw Error('リロールできません。');const used=new Set(q.slots.map(x=>x.id));const choices=D.quests[kind].filter(x=>!used.has(x.id));q.slots[index]={...clone(choices[Math.floor(Math.random()*choices.length)]),progress:0,claimed:false};q.rerolls--;}
// Continuous settlement clock. Like the Python bot, time is settled in batches,
// split at changes to biome, event, potion, daily quest and doctor state.
function normalSample(rng){let u=Math.max(Number.MIN_VALUE,rng()),v=rng();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)}
function gammaSample(a,rng){if(a<1)return gammaSample(a+1,rng)*Math.pow(Math.max(Number.MIN_VALUE,rng()),1/a);const d=a-1/3,c=1/Math.sqrt(9*d);for(let i=0;i<200;i++){const z=normalSample(rng);let v=1+c*z;if(v<=0)continue;v=v*v*v;const u=rng();if(u<1-.0331*z*z*z*z||Math.log(Math.max(Number.MIN_VALUE,u))<.5*z*z+d*(1-v+Math.log(v)))return d*v}return a}
function binomial(n,p,rng=Math.random){n=Math.floor(n);if(n<=0||p<=0)return 0;if(p>=1)return n;if(p>.5)return n-binomial(n,1-p,rng);if(n<=32){let count=0;for(let i=0;i<n;i++)if(rng()<p)count++;return count}
 if(n*p<24){let x=0,count=0,log=Math.log1p(-p);while(x<n){const u=Math.max(Number.MIN_VALUE,Math.min(1-Number.EPSILON,rng()));x+=1+Math.floor(Math.log(u)/log);if(x<=n)count++}return count}
 // Exact binomial decomposition via the kth order statistic (Beta).
 const k=Math.max(1,Math.min(n,Math.floor((n+1)*p))),a=gammaSample(k,rng),b=gammaSample(n-k+1,rng),x=a/(a+b);
 return x<=p?k+binomial(n-k,(p-x)/(1-x),rng):binomial(k-1,p/x,rng)
}
function distributionCounts(dist,n,rng){let left=n,previous=0,out={};for(let i=0;i<dist.ids.length&&left>0;i++){const cdf=dist.threshold[i],q=i===dist.ids.length-1?1:Math.max(0,Math.min(1,(cdf-previous)/Math.max(Number.MIN_VALUE,1-previous)));const count=binomial(left,q,rng);if(count)add(out,dist.ids[i],count);left-=count;previous=cdf;}if(left>0)add(out,dist.ids.at(-1),left);return out}
function effectSources(p,t,item){const keys=Object.keys(p.buffs).filter(k=>p.buffs[k].until>t&&!paused(p,k)).map(k=>k==='Multi Potion'?'Multi effect (combined)':k);if(item)keys.push(item);return [...new Set(keys)]}
function bulkRoll(p,count,t=now(),rng=Math.random){count=Math.floor(count);if(!Number.isSafeInteger(count)||count<=0)return {found:{},newIds:new Set(),best:null,levelUp:false};const found={},newIds=new Set(),oldLv=level(p.rolls),start=p.rolls,g=gear(p),b=biome(p,t),n=count;let remaining=n;
 const merge=counts=>{for(const [k,v]of Object.entries(counts))add(found,k,v)};
 function batch(size,special=null,source=null,bonus=false){if(!size)return;const result={};const interval=g.trng_bonus_interval||0,boosted=!bonus&&interval?Math.floor((p.rolls+size)/interval)-Math.floor(p.rolls/interval):0;
  for(const [amount,mult]of [[size-boosted,1],[boosted,1+(g.trng_bonus_percent||0)/100]])if(amount){const counts=distributionCounts(pool(p,t,special,mult),amount,rng);for(const [k,v]of Object.entries(counts))add(result,k,v)}
  X.potionResults(p,effectSources(p,t,source),result);merge(result);if(!bonus){p.rolls+=size;p.clusters+=size*(S.clusters_per_roll||1);}}
 for(const [item,buff]of Object.entries(p.buffs)){if(!remaining)break;if(item==='Single Multi Potion'||paused(p,item)||buff.remaining<=0||!buff.remaining||p.rolls<(MIN_ROLLS[item]||0))continue;const amount=Math.min(remaining,buff.remaining);batch(amount,buff,item);buff.remaining-=amount;remaining-=amount;if(!buff.remaining)delete p.buffs[item]}
 if(remaining)batch(remaining);
 const interval=g.bonus_roll_interval||0,window=g.bonus_roll_count||0;if(interval&&window){const done=x=>{x=Math.max(0,x-interval);return Math.floor(x/interval)*window+Math.min(x%interval,window)};batch(done(start+n)-done(start),null,null,true)}
 const single=p.buffs['Single Multi Potion'];if(single?.remaining>0&&!paused(p,'Single Multi Potion')){const used=Math.min(n,single.remaining);batch(used*99999,null,'Single Multi Potion',true);single.remaining-=used;if(!single.remaining)delete p.buffs['Single Multi Potion']}
 for(const [id,qty]of Object.entries(found)){X.serialAdd(p,id,qty);add(p.obtained,id,qty);if(A[id].one_in>=100000000)holidayRecord(p,'rare_aura',qty,t);if(A[id].one_in>=1000000000)holidayRecord(p,'billion_aura',qty,t);if(!p.discovered[id]){newIds.add(id);p.discovered[id]=t||1;}add(p.auras,id,qty);qProgress(p,'aura',id,qty,t);if(rarity(id))qProgress(p,'rarity',rarity(id),qty,t);if(!p.best||rarity(id)>rarity(p.best))p.best=id;add(p.sessionFinds,id,qty)}
 qProgress(p,'roll',null,n,t);qProgress(p,'world',p.world,n,t);holidayRecord(p,'rolls',n,t);p.sessionRolls+=n;awardLevels(p);
 const results=Object.entries(found).sort((a,b)=>rarity(b[0])-rarity(a[0])||b[1]-a[1]);const rows=results.map(([id,count])=>({id,count,at:t,biome:b,fresh:newIds.has(id)}));p.last=rows[0]?.id||p.last;p.extra.latest=rows;
 // Notable history mirrors the Bot, without flooding it with Common every tick.
 const notable=rows.filter(r=>rarity(r.id)>=1000000||X.serialEligible(A[r.id])||p.wishlist.includes(r.id)||r.fresh);if(notable.length)p.history=[...notable,...p.history].slice(0,100);
 X.tracker(p,found,t,b);return {found,newIds,best:p.last,rows,levelUp:level(p.rolls)>oldLv}
}
function nextRare(p,at,rng){const hazard=rareHazard(at);p.biomeRareAt=0;if(p.biomeForced||p.extra.biomeQueue.length||![...common,...seasons].includes(p.biome)||hazard<=0)return;const u=Math.min(1-Number.EPSILON,Math.max(0,rng()));p.biomeRareAt=at+1+Math.floor(Math.log1p(-u)/Math.log1p(-hazard))}
function chooseBiome(p,at,rng){const old=p.biome,queued=p.extra.biomeQueue.shift();if(queued){setBiome(p,queued.biome,at,true);p.biomeUntil=at+queued.seconds}else rotateBiome(p,at,rng);nextRare(p,at,rng);p.biomeChecked=at;return old!==p.biome}
function clockBiome(p,at,rng){if(p.world==='cyberpunk')return false;if(winterActive(p.biomeChecked)!==winterActive(at))p.biomeRareAt=0;let changed=false;if(p.biome==='Normal'){if(!p.biomeSince||p.biomeSince>at)p.biomeSince=at;if(p.extra.biomeQueue.length||at>=p.biomeSince+1)changed=chooseBiome(p,at,rng)}else if(p.biomeUntil<=at)changed=chooseBiome(p,at,rng);else if(!p.biomeForced&&!p.extra.biomeQueue.length&&[...common,...seasons].includes(p.biome)){if(!p.biomeRareAt)nextRare(p,at,rng);if(p.biomeRareAt&&p.biomeRareAt<=at){let old=p.biome;setBiome(p,weighted(rareAt(at),rng),at);nextRare(p,at,rng);changed=old!==p.biome}}
 p.biomeChecked=at;return changed}
function advanceClock(p,endMs=Date.now(),maxSegments=600,rng=Math.random){endMs=Math.floor(endMs);if(!p.clockAt||p.clockAt<1)p.clockAt=endMs;if(endMs<=p.clockAt)return {done:true,rolls:0,found:{},newIds:new Set(),best:null};const base=p.rolls,found={},newIds=new Set();let best=null,levelUp=false,count=0;
 while(p.clockAt<endMs&&count++<maxSegments){const start=p.clockAt,t=Math.floor(start/1000),before=p.clockBiome||biome(p,t);clockBiome(p,t,rng);const bm=biome(p,t);
  if(bm!==before){qProgress(p,'biome',bm,1,t);if(p.extra.tracker.biomes.includes(bm))X.alert(p,'Biome','Biome: '+bm,t)}p.clockBiome=bm;
  // Time-dependent automation runs once per real second, at the correct historical time.
  if(p.clockAutoAt!==t){p.clockAutoAt=t;runAuto(p,t);const warning=autoDoctor(p,t);if(warning)X.alert(p,'Magical Doctor',warning,t);if(p.extra.tracker.doctor&&doctorPresent(t)&&!doctorPresent(t-1))X.alert(p,'Magical Doctor','Magical Doctor has appeared!',t)}
  const stop=[endMs,start+60000,(Math.floor((t+32400)/86400)+1)*86400000-32400000];
  const boundaries=[CHRISTMAS_START,CHRISTMAS_END,WINTER_START,WINTER_END,p.playUntil,...Object.values(p.buffs).map(x=>x.until),p.extra.event?.start,p.extra.event?.end];
  if(p.world!=='cyberpunk'){if(p.biome==='Normal')boundaries.push(p.biomeSince+1);else boundaries.push(p.biomeUntil,p.biomeRareAt)}
  if(p.autobuy||p.extra.tracker.doctor)boundaries.push((Math.floor(t/S.doctor_interval)+1)*S.doctor_interval);
  for(const b of boundaries)if(Number.isFinite(b)&&b*1000>start)stop.push(b*1000);
  // AutoCraft or a not-yet-triggered AutoPotion may become possible during this segment.
  if(p.autocraft.length||p.autoPotions.some(r=>r.enabled&&r.lastBiome!==bm))stop.push((t+1)*1000);
  let next=Math.min(...stop.filter(x=>x>start));if(!Number.isFinite(next))next=endMs;
  const elapsed=(next-start)/1000,speed=effects(p,t).speed,total=elapsed*speed+(p.clockCarry||0),rolls=Math.floor(total+1e-9);p.clockCarry=Math.max(0,total-rolls);
  if(rolls){const r=bulkRoll(p,rolls,t,rng);for(const [k,n]of Object.entries(r.found))add(found,k,n);for(const k of r.newIds)newIds.add(k);if(!best||rarity(r.best)>rarity(best))best=r.best;levelUp||=r.levelUp}
  const seconds=Math.floor(next/1000)-Math.floor(start/1000);if(seconds){p.seconds+=seconds;qProgress(p,'seconds',null,seconds,t);qProgress(p,'biome',bm,1,t)}p.clockAt=next;
 }
 return {done:p.clockAt>=endMs,rolls:p.rolls-base,found,newIds,best,levelUp};
}

function roll(p,count=1,t=now(),rng=Math.random){
 count=Math.max(1,Math.min(2500,Math.floor(count)));const found={},newIds=new Set(),g=gear(p),oldLv=level(p.rolls);let boostInterval=g.trng_bonus_interval||0;let nBonus=0;const timed=Object.keys(p.buffs).filter(k=>p.buffs[k].until>t&&!paused(p,k)).map(k=>k==='Multi Potion'?'Multi effect (combined)':k),telemetry={};const track=(id,source)=>{for(const k of [...new Set([...timed,...(source?[source]:[])])]){const row=telemetry[k]||={};row[id]=(row[id]||0)+1}};
 for(let i=0;i<count;i++){
  let special=null,source=null;
  for(const [item,b] of Object.entries(p.buffs))if(b.remaining>0&&b.type!=='single_multi'&&!paused(p,item)&&p.rolls>=(MIN_ROLLS[item]||0)){source=item;special=b;b.remaining--;if(!b.remaining)delete p.buffs[item];break;}
  const boost=boostInterval&&(p.rolls+1)%boostInterval===0?1+(g.trng_bonus_percent||0)/100:1;
  const id=draw(pool(p,t,special,boost),rng);add(found,id,1);if(timed.length||source)track(id,source);p.rolls++;p.clusters+=S.clusters_per_roll||1;
  const interval=g.bonus_roll_interval||0,window=g.bonus_roll_count||0;if(interval&&p.rolls>=interval&&(p.rolls-interval-1+interval)%interval<window)nBonus++;
  const single=p.buffs['Single Multi Potion'];if(single?.remaining>0&&!paused(p,'Single Multi Potion')){single.remaining--;if(!single.remaining)delete p.buffs['Single Multi Potion'];const dist=pool(p,t,null);for(let n=0;n<99999;n++){const id=draw(dist,rng);add(found,id,1);track(id,'Single Multi Potion')}}
 }
 if(nBonus){const dist=pool(p,t,null);for(let n=0;n<nBonus;n++){const id=draw(dist,rng);add(found,id,1);if(timed.length)track(id,null)}}
 for(const [id,n] of Object.entries(found)){X.serialAdd(p,id,n);add(p.obtained,id,n);if(A[id].one_in>=100000000)holidayRecord(p,'rare_aura',n,t);if(A[id].one_in>=1000000000)holidayRecord(p,'billion_aura',n,t);if(!p.discovered[id]){newIds.add(id);p.discovered[id]=t||1;}add(p.auras,id,n);qProgress(p,'aura',id,n,t);if(rarity(id))qProgress(p,'rarity',rarity(id),n,t);if(!p.best||rarity(id)>rarity(p.best))p.best=id;}
 qProgress(p,'roll',null,count,t);qProgress(p,'world',p.world,count,t);qProgress(p,'biome',biome(p),1,t);holidayRecord(p,'rolls',count,t);awardLevels(p);
 const results=Object.entries(found).sort((a,b)=>rarity(b[0])-rarity(a[0])||b[1]-a[1]);p.last=results[0]?.[0]||p.last;
 p.extra.latest=results.map(([id,count])=>({id,count,at:t,biome:biome(p,t)}));for(const [item,counts]of Object.entries(telemetry))X.potionResults(p,[item],counts);X.tracker(p,found,t,biome(p,t));const rows=results.slice(0,Math.min(8,results.length)).map(([id,count])=>({id,count,at:t,biome:biome(p),fresh:newIds.has(id)}));p.history=[...rows,...p.history].slice(0,100);
 
 return {best:p.last,found,rows,newIds,levelUp:level(p.rolls)>oldLv};
}
function pray(p,t=now(),rng=Math.random){if(p.playReady>t)throw Error('Prayのクールダウン中です。');const draw=rng();p.playLuck=draw<S.play_marvelous_chance?S.play_marvelous_luck_percent:draw<S.play_marvelous_chance+S.play_rare_chance?S.play_rare_luck_percent:S.play_luck_percent;p.playUntil=t+S.play_seconds;p.playReady=t+S.play_cooldown;const c=p.prayClaims;if(p.playLuck===S.play_rare_luck_percent){c.rareStreak++;if(c.rareStreak===2){c.rareStreak=0;c.rareEarned++}}else{c.rareStreak=0;if(p.playLuck===S.play_marvelous_luck_percent)c.marvelousEarned++}return p.playLuck;}
function use(p,item,n=1,t=now(),selectedBiome=null){
 if(item==='Small Present')throw Error('Small Present rewards are not released yet. No item consumed.');
 n=clampInt(n);if(n<1||n>(p.items[item]||0))throw Error('アイテムが不足しています。');if(paused(p,item))throw Error('このWorldでは使用できません。');if(p.rolls<(MIN_ROLLS[item]||0))throw Error((MIN_ROLLS[item]||0).toLocaleString()+' Rollsが必要です。');
 if(p.pausedBuffs[Object.hasOwn(SPEED_POTIONS,item)?'Multi Potion':item])throw Error('停止中の効果を再開してください。');if(item==="Soul's Fate"){p.soulExtra+=n;}else if(item==='Biome Selector'){if(!selectedBiome||!selectorBiomes().includes(selectedBiome)||p.world==='cyberpunk')throw Error('バイオームを選択してください。');if(n!==1)throw Error('1個ずつ使用してください。');if(X.activeEvent(p,t)?.biome||p.biome===selectedBiome&&p.biomeUntil>t)throw Error('そのBiomeは選択できません。');setBiome(p,selectedBiome,t,true);}
 else if(Object.hasOwn(SPEED_POTIONS,item)){const dur=SPEED_POTIONS[item];const b=p.buffs['Multi Potion'];p.buffs['Multi Potion']={until:Math.max(t,b?.until||0)+dur*n,speed:2};}
 else if(Object.hasOwn(TIMED,item)){const [luck,dur]=TIMED[item];p.buffs[item]={luck,until:Math.max(t,p.buffs[item]?.until||0)+dur*n};}
 else if(Object.hasOwn(CHARGED,item)){const [luck,type]=CHARGED[item];p.buffs[item]={luck,type,remaining:(p.buffs[item]?.remaining||0)+n,eternal:ETERNAL.has(item)};}
 else throw Error('このアイテムは素材、またはWeb未実装の効果です。');
 add(p.items,item,-n);X.potionUse(p,item,n);return true;
}
function material(p,k){if(k.startsWith('item:'))return p.items[k.slice(5)]||0;if(k.startsWith('gear:'))return p.gears[k.slice(5)]||0;return p.locks.includes(k)?0:Math.max(0,(p.auras[k]||0)-X.lockedSerialCount(p,k))}
function maxCraft(p,k){if(k==='Lucky Drink'&&p.world!=='cyberpunk')return 0;const r=D.recipes[k];return r?Math.min(...Object.entries(r).map(([m,v])=>Math.floor(material(p,m)/v))):0}
function craftPinOrder(p,keys){const pins=(p.craftPins||[]).filter(k=>keys.includes(k));return [...new Set([...pins,...keys])]}
function toggleCraftPin(p,k){if(!Object.hasOwn(D.recipes,k))throw Error('Recipe no longer available.');const pins=p.craftPins||=[];const i=pins.indexOf(k);if(i>=0)pins.splice(i,1);else pins.unshift(k);return i<0;}
function craft(p,k,n=1,t=now()){if(k==='Lucky Drink'&&p.world!=='cyberpunk')throw Error('Lucky DrinkはCyberpunkでのみ作成できます。');n=clampInt(n);if(!n||n>maxCraft(p,k))throw Error('素材が不足しています。');for(const [m,v] of Object.entries(D.recipes[k])){if(m.startsWith('gear:'))add(p.gears,m.slice(5),-v*n);else if(m.startsWith('item:'))add(p.items,m.slice(5),-v*n);else{X.consumeCraftSerials(p,m,v*n);add(p.auras,m,-v*n);}}
 if(k.startsWith('gear:'))add(p.gears,k.slice(5),n);else{add(p.items,k,n);if(k!=='Power')qProgress(p,'craft_any',null,n,t);if(POTIONS.has(k))holidayRecord(p,'craft_potions',n,t);}qProgress(p,'craft',k,n,t);for(const a of ['equipped','normalPower','cyberPower'])if(!p.gears[p[a]])p[a]=null;if(p.best&&!p.auras[p.best])p.best=bestOwned(p);
}
function equip(p,k){if(k&&!p.gears[k])throw Error('Powerを所持していません。');if(p.world==='cyberpunk'&&k&&!CYBER.has(k))throw Error('Cyber Powerのみ装備可能です。');p.equipped=k||null;}
function switchWorld(p,t=now()){if(p.world==='cyberpunk'){p.cyberPower=p.equipped;p.equipped=p.gears[p.normalPower]?p.normalPower:null;p.world='normal';}else{p.normalPower=p.equipped;p.world='cyberpunk';p.equipped=CYBER.has(p.cyberPower)&&p.gears[p.cyberPower]?p.cyberPower:null;}p.biomeChecked=0;p.biomeRareAt=0;}
function shopCycle(kind,t){return kind==='daily_shop'?cycle('daily',t):Math.floor(t/S.doctor_interval)}
function doctorPresent(t=now()){return t%S.doctor_interval<S.doctor_duration}
function stock(p,kind,t=now()){
 if(kind==='magical_doctor'&&!doctorPresent(t))return [];
 const c=shopCycle(kind,t),old=p.shops[kind],data=D.shops[kind];let rows;
 if(old?.cycle===c)rows=old.rows;
 else{const rng=seeded(kind+':'+c),rotation=seeded(kind+':'+c+':rotation-v1'),quantities=seeded(kind+':'+c+':quantities-v1'),base=(data.items_examples||data.items).slice();if(kind==='daily_shop'){for(let i=base.length-1;i>0;i--){let j=Math.floor(rng()*(i+1));[base[i],base[j]]=[base[j],base[i]]}base.length=Math.min(base.length,S.daily_items)}
 rows=base.map(r=>{const n=kind==='daily_shop'?S.daily_stock[r.item]||1:r.example_stock;return{...r,stock:Math.max(1,n+Math.floor(rng()*(2*Math.max(1,Math.floor(n/5))+1))-Math.max(1,Math.floor(n/5)))}})
 if(kind==='magical_doctor')for(const r of data.rotating_items||[])if(Math.floor(rotation()*r.chance_one_in)===0)rows.push({...r,stock:r.stock_min+Math.floor(quantities()*(r.stock_max-r.stock_min+1))});
 p.shops[kind]={cycle:c,rows};}
 if(kind==='magical_doctor')for(const r of rows){const base=[...data.items,...data.rotating_items].find(x=>x.item===r.item);if(base){r.price=christmas(t)&&Object.hasOwn(CHRISTMAS_SALE,r.item)?CHRISTMAS_SALE[r.item]:base.price;r.currency=base.currency}}
 return rows;
}
function buy(p,kind,item,n=1,t=now()){const r=stock(p,kind,t).find(x=>x.item===item);n=clampInt(n);if(!r||!n||n>r.stock)throw Error('在庫が不足しています。');if(p[r.currency]<r.price*n)throw Error('資金が不足しています。');p[r.currency]-=r.price*n;r.stock-=n;add(p.items,item,n*(r.quantity_per_purchase||1))}
function autoDoctor(p,t=now()){if(!p.autobuy||!doctorPresent(t))return null;const c=shopCycle('magical_doctor',t);if(p.doctorCycle===c)return null;p.doctorCycle=c;const rows=stock(p,'magical_doctor',t),costs={clusters:0,fragments:0};for(const r of rows)costs[r.currency]+=r.price*r.stock;if(p.clusters<costs.clusters||p.fragments<costs.fragments){p.autobuy=false;return '資金不足 — AutoBuyを停止しました。';}let n=0;for(const r of rows){if(r.stock){n+=r.stock;buy(p,'magical_doctor',r.item,r.stock,t)}}return n?'Magical Doctor AutoBuy: '+n+'個購入':null}
globalThis.HotlisGame={D,A,G,S,X,adminAvailable,adminAdjust,SPEED_POTIONS,switchProfile,advanceClock,bulkRoll,binomial,distributionCounts,fresh,saved,save,recovery,validate,now,rarity,MAX_LEVEL,level,levelXP,levelLuckEarned,cyberLevelLuckEarned,effects,negativeLuckSources,biome,tickBiome,roll,pray,use,material,maxCraft,craft,craftPinOrder,toggleCraftPin,equip,switchWorld,stock,buy,autoDoctor,quests,claim,rerollQuest,qProgress,ITEM_NAMES,TIMED,CHARGED,MIN_ROLLS,paused,key,loadTest,pool,SOULS,soulRemaining,rollSoul,soulEffects,christmas,CHRISTMAS_QUESTS,holidayClaim,winterActive,winterStatus,winterClaim,inventoryRoleMatches,WINTER_BOXES,WINTER_ENDLESS,giftStatus,giftClaim,claimPray,selectorBiomes,effectAction,achievements,claimAchievement,runAuto,doctorPresent};
})();
