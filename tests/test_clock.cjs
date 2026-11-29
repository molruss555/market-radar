const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const src=fs.readFileSync(__dirname+'/../public/app.js','utf8').split("$('language').addEventListener")[0];
const ctx=vm.createContext({Intl,Date,localStorage:{getItem:()=>null},navigator:{language:'ru-RU'},console});
vm.runInContext(src,ctx);
const market=(s)=>vm.runInContext(`marketInfo(new Date(${JSON.stringify(s)}))`,ctx);
assert.equal(market('2026-11-27T17:30:00Z').time,'13:00');assert.equal(market('2026-11-27T18:01:00Z').date,'2026-11-30');assert.equal(market('2026-11-26T16:00:00Z').date,'2026-11-27');assert.equal(market('2027-07-06T13:31:00Z').kind,'open');assert.equal(market('2029-01-03T16:00:00Z').kind,'unknown');assert.equal(market('2026-11-30T14:00:00Z').minutes,30);assert.equal(market('2026-11-30T14:29:59Z').seconds,1);assert.equal(market('2026-11-30T14:30:00Z').kind,'open');assert.equal(market('2026-11-27T18:00:00Z').seconds,246600);assert.equal(market('2027-03-12T21:00:00Z').seconds,232200);assert.equal(market('2027-11-05T20:00:00Z').seconds,239400);assert.equal(vm.runInContext('countdown(90061)',ctx),'25:01:01');console.log('12 clock scenarios passed');
