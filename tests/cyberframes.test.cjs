const test=require('node:test'),assert=require('node:assert/strict');require('../data.js');
test('Cyberpunk V2.6 frames follow thresholds with dedicated Suspended',()=>{
 const counts={};
 for(const a of HOTLIS_DATA.auras){
  if(a.world!=='cyberpunk'){assert.ok(!a.frame.startsWith('cyber_'));continue}
  const n=a.one_in,f=a.id==='suspended'?'frame_suspended':n>=1e9?'cyber_high':n>=1e8?'cyber_mid':n>=1e6?'cyber_low':'cyber_common';
  assert.equal(a.frame,f,a.name);counts[f]=(counts[f]||0)+1;
 }
 assert.deepEqual(counts,{cyber_common:7,cyber_high:5,frame_suspended:1,cyber_low:7,cyber_mid:4});
});
test('V2.6 keeps Negative and The End thresholds and dedicated frames',()=>{
 const {auras}=HOTLIS_DATA;
 for(const a of auras){
  if(a.id==='ephemeral'){assert.equal(a.frame,'frame_ephemeral');continue}
  if(a.id==='abandoned'){assert.equal(a.frame,'frame_abandoned');continue}
  if(a.id==='existencex'){assert.equal(a.frame,'end_existence');continue}
  if(a.id==='darkheart_illumina'){assert.equal(a.frame,'frame_darkheart_illumina');continue}
  if(a.biome==='The End')assert.equal(a.frame,Math.abs(a.one_in)>=1e8?'end_high':'end_low',a.name);
  if(a.one_in<=-1e6)assert.equal(a.frame,a.one_in<=-1e9?'frame_negative_1b':a.one_in<=-1e8?'frame_negative_100m':'frame_negative_1m',a.name);
 }
});
