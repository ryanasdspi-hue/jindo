// Run with node check-display.cjs in either the website root or the team repository.
'use strict';
const assert = require('node:assert/strict'),fs = require('node:fs'), path = require('node:path');
const root=fs.existsSync(path.join(__dirname,'visor'))?__dirname:path.join(__dirname,'website/rendered-2026-12-21');
const display=require(path.join(root,'visor/display.js'));
assert.deepEqual([...display.modes],['smile','charging','emergency']);
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
assert.deepEqual([...html.matchAll(/data-face="([^"]+)"/g)].map(x=>x[1]),[...display.modes]);
for(const name of ['face-src','hero-face','shift','visor','inspect']){
 const viewer=fs.readFileSync(path.join(root,'visor',name+'.html'),'utf8');
 assert.match(viewer,/display\.js/);
 assert.doesNotMatch(viewer,/arrived-word|Mochi458-EN|[?&]order=ready|#boat\b/);
}
let count=0;
for(const battery of [null,undefined,NaN,Infinity,'60',-1,101,...Array.from({length:101},(_,i)=>i)]){
 const bars=display.cells(battery);
 assert.equal(bars,Number.isFinite(battery)&&battery>=0&&battery<=100?Math.ceil(battery/20):null);
 for(const emergency of [false,true])for(const charging of [false,true])for(const waiting of [false,true]){
   assert.equal(display.resolve({battery,charging,waiting,emergency}),emergency?'emergency':charging?'charging':'smile');
   count++;
 }
}
console.log('PASS',count,'input combinations, exactly three cards, five viewer entry points.');
