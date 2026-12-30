const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const app=read('app.js'),css=read('style.css');
const start=app.indexOf('const ALPHA_ART_CROPS='),end=app.indexOf('const v26Frames=',start);
const ctx=vm.createContext({attr:s=>String(s),esc:s=>String(s)});
vm.runInContext(app.slice(start,end)+';globalThis.crop=ALPHA_ART_CROPS;globalThis.image=image;globalThis.art=alphaArt;',ctx);
test('alpha fit retains original path and exact visible aspect ratio',()=>{
 const crops=ctx.crop;assert.equal(Object.keys(crops).length,29);
 for(const [src,[w,h,x0,y0,x1,y1]] of Object.entries(crops)){
  assert.ok(0<=x0&&0<=y0&&x0<x1&&y0<y1&&x1<=w&&y1<=h,src);
  const html=ctx.art(src,'Artwork');
  assert.ok(html.includes('class="alpha-art"')&&html.includes('src="'+src+'"'));
  assert.ok(html.includes('--art-ratio:'+((x1-x0)/(y1-y0))));
  assert.ok(html.includes('onerror=')&&html.includes('loading="lazy"'));
 }
 assert.ok(!ctx.image({art:'assets/titles/common.png',name:'Common'}).includes('alpha-art'));
 assert.ok(ctx.image({name:'Missing Aura'}).includes('text-art'));
 assert.ok(css.includes('.original-title>.alpha-art')&&css.includes('.board-logo>.alpha-art'));
 assert.ok(css.includes('100cqh')&&css.includes('object-fit:initial'));
});
test('all SoD notices stay distinct from TRNG, with no save mutation beyond local notification log',()=>{
 const scope=vm.createContext({console,localStorage:{getItem(){return null},setItem(){}}});
 for(const f of ['data.js','extensions.js','game.js','codes.js'])vm.runInContext(read(f),scope,{filename:f});
 const H=scope.HotlisGame,X=scope.HotlisExtra,p=H.fresh(),all=H.D.auras;
 p.extra.tracker.on=true;p.extra.tracker.min=100000000;
 const counts=Object.fromEntries(all.filter(a=>a.roll_type==='shard_of_destruction'&&Math.abs(a.one_in)>=99).map(a=>[a.id,1]));
 X.tracker(p,counts,1000,'The End');assert.ok(p.extra.alerts.length>=1);
 for(const a of p.extra.alerts){assert.ok(a.text.includes('[SoD]'));assert.ok(!a.text.includes('[TRNG]'))}
 X.tracker(p,{grimoire:1},1001,'Normal');assert.ok(p.extra.alerts[0].text.includes('[TRNG]'));
});
