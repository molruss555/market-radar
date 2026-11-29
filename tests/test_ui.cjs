const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const code=fs.readFileSync(__dirname+'/../public/app.js','utf8').split("$('language').addEventListener")[0];
class Elem{constructor(tag){this.tagName=tag.toUpperCase();this.children=[];this.textContent=''}append(...nodes){this.children.push(...nodes)}addEventListener(){}setAttribute(){}replaceChildren(...nodes){this.children=nodes}}
const elements={};const ctx=vm.createContext({Intl,Date,URL,console,localStorage:{getItem:()=>null},navigator:{language:'ru-RU'},document:{createElement:tag=>new Elem(tag),createTextNode:s=>String(s),getElementById:id=>elements[id]||(elements[id]=new Elem('div'))}});
vm.runInContext(code,ctx);const run=s=>vm.runInContext(s,ctx);
run(`const original={title:{en:'Factory is not closed'},summary:{en:'Original text'},translations:{ru:{title:'Завод закрыт',summary:'Неверно'}},category:'companies',aiCategory:'energy',market:'equities',status:'published',source:'test',url:'https://example.org',facts:[],quality:'ai_unreviewed'};`);
assert.equal(run("value(original,'title')"),'Factory is not closed');assert.equal(run('effectiveCategory(original)'),'companies');assert.equal(run("value({...original,reviewed:true},'title')"),'Завод закрыт');assert.equal(run('effectiveCategory({...original,reviewed:true})'),'energy');
// Fixed test fixture; never read the mutable production feed.
ctx.demo={"items":[{"id":"demo-0","category":"technology","market":"technology","title":{"ru":"Остановка завода полупроводников","en":"Semiconductor factory shutdown","es":"Cierre de fábrica de semiconductores"},"summary":{},"facts":[{"label":{"ru":"Доля в мировом производстве","en":"Share of global production","es":"Cuota de producción mundial"},"value":"7%"},{"label":{"ru":"Остановленные мощности","en":"Capacity halted","es":"Capacidad detenida"},"value":"40%"},{"label":{"ru":"Продолжительность","en":"Duration","es":"Duración"},"value":{"ru":"5 дней","en":"5 days","es":"5 días"}}],"status":"occurred","eventDate":"2026-11-29","eventTime":null,"publishedAt":null,"updatedAt":null,"source":"Demo","quality":"source","demo":true,"priority":3},{"id":"demo-1","category":"politics","market":"trade","title":{"ru":"США — Китай: торговые переговоры","en":"US–China trade talks","es":"Negociaciones EE. UU.–China"},"summary":{},"facts":[{"label":{"ru":"Место","en":"Location","es":"Lugar"},"value":{"ru":"Пекин","en":"Beijing","es":"Pekín"}},{"label":{"ru":"Тема","en":"Subject","es":"Tema"},"value":{"ru":"Импортные пошлины","en":"Import tariffs","es":"Aranceles"}}],"status":"scheduled","eventDate":"2026-12-03","eventTime":null,"publishedAt":null,"updatedAt":null,"source":"Demo","quality":"source","demo":true,"priority":3},{"id":"demo-2","category":"agriculture","market":"agriculture","title":{"ru":"Бразилия — засуха","en":"Brazil — drought","es":"Brasil — sequía"},"summary":{},"facts":[{"label":{"ru":"Доля региона в мировом производстве кофе","en":"Share of global coffee production","es":"Cuota de producción mundial de café"},"value":"18%"},{"label":{"ru":"Дефицит осадков","en":"Rainfall deficit","es":"Déficit de lluvia"},"value":"35%"},{"label":{"ru":"Продолжительность","en":"Duration","es":"Duración"},"value":{"ru":"45 дней","en":"45 days","es":"45 días"}}],"status":"occurred","eventDate":"2026-11-29","eventTime":null,"publishedAt":null,"updatedAt":null,"source":"Demo","quality":"source","demo":true,"priority":3}]};
assert.equal(run('topNews(demo.items).length'),3);assert.equal(run('match(demo.items[0],"полупроводников")'),true);assert.equal(run('card(demo.items[0]).children.some(x=>x.className==="facts")'),true);run('marketStatus()');assert.match(elements['market-timer'].textContent,/^(?:\d+:\d\d:\d\d|--:--:--)$/);assert.equal(run('validLink("javascript:alert(1)")'),false);assert.equal(run('validLink("https://example.org")'),true);console.log('10 UI unit checks passed');

// Verify the live-feed behavior with synthetic records relative to the current time.
ctx.liveFixture=Array.from({length:55},(_,i)=>({id:'test-'+i,status:'published',publishedAt:new Date(Date.now()-60000*(i+1)).toISOString(),priority:3}));
ctx.liveFixture.push({id:'old',status:'published',publishedAt:new Date(Date.now()-48*3600000).toISOString(),priority:5},{id:'future',status:'scheduled',publishedAt:new Date().toISOString(),priority:5});
assert.equal(run('topNews(liveFixture).length'),50);
assert.equal(run('topNews(liveFixture).some(x=>x.id==="old"||x.id==="future")'),false);
assert.equal(run('topNews([]).length'),0);
console.log('3 live-feed checks passed');

// Automatic translations are displayed as unreviewed, with the original visible.
assert.equal(run("draftTranslation(original,'title')"),'Завод закрыт');
assert.equal(run("draftTranslation({...original,title:{en:'Factory is not closed',ru:'Завод не закрыт'}},'title')"),'');
assert.equal(run("draftTranslation({...original,reviewed:true},'title')"),'');
assert.equal(run("draftTranslation({...original,quality:'source'},'title')"),'');
assert.equal(run("draftTranslation({...original,demo:true},'title')"),'');
assert.equal(run("draftTranslation({...original,translations:{}},'title')"),'');
assert.equal(run("card(original).children.some(e=>e.tagName==='H2'&&e.textContent==='Завод закрыт')"),true);
assert.equal(run("card(original).children.some(e=>e.textContent.includes('не проверен редактором'))"),true);
assert.equal(run("card(original).children.some(e=>e.textContent.includes('Factory is not closed'))"),true);
assert.equal(run("card(original).children.some(e=>e.textContent.includes('Original text'))"),true);
assert.equal(run("card(original).children.some(e=>e.textContent==='Компании')"),true);
assert.equal(run("lang='en';draftTranslation(original,'title')"),'');
assert.equal(run("card(original).children.some(e=>e.tagName==='H2'&&e.textContent==='Factory is not closed')"),true);
run("lang='ru'");
console.log('13 automatic-translation display checks passed');
