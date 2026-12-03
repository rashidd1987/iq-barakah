const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const ts = require('../../mobile/node_modules/typescript');
const source = fs.readFileSync(__dirname + '/../app.js', 'utf8');
const ast = ts.createSourceFile('app.js', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
const context = {short:new Intl.NumberFormat('ru'),panel:(title,subtitle,body)=>title+' '+subtitle+' '+body,
  escapeAttribute:s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x])),
  state:{clients:[]}, totalPaid:rows=>rows.reduce((n,x)=>n+x.paid,0)};
vm.runInNewContext(source.match(/const TRACKER_TASK_NAMES = .*;/)[0], context);
for (const node of ast.statements) if (ts.isFunctionDeclaration(node) && ['trackerHistoryName','clientAccountPanel','clientTrackerDetails','clientGlobalStep','clientLearningStep','referralStats'].includes(node.name.text)) vm.runInNewContext(node.getText(ast),context);
const parent={id:1,telegramId:'1',referralCode:'CURRENT',referralAliases:['OLD']};
context.state.clients=[parent,{id:2,referredBy:'CURRENT',paid:100,deeds:2},{id:3,referredBy:'OLD',paid:0,deeds:0},{...parent,referredBy:'CURRENT'}];
assert.equal(context.referralStats(parent).count,2);
assert.equal(context.referralStats(parent).revenue,100);
assert.equal(context.referralStats(parent).deeds,2);
let html=context.clientAccountPanel(parent,{wheelAvailable:true,wheelScores:null,muhasabaAvailable:true,muhasabaCount:0});
assert.match(html,/Оценка ещё не сохранена/);assert.doesNotMatch(html,/5\.0|PRIVATE/);
html=context.clientAccountPanel(parent,{wheelAvailable:true,wheelScores:{'Вера (Иман)':8,'Намаз':5,'<img>':10},wheelUpdatedAt:'2026-12-03',muhasabaAvailable:true,muhasabaCount:11,muhasabaLastAt:'2026-12-02',deeds:2});
assert.match(html,/Вера \(Иман\): 8/);assert.match(html,/Намаз: 5/);assert.match(html,/>11</);assert.doesNotMatch(html,/<img>/);
assert.match(context.clientAccountPanel(parent,{}),/Данные пока недоступны/);
assert.equal(context.clientAccountPanel({id:2},{}),'');
console.log('PASS canonical/legacy referrals, no self-referrals, saved/empty/unavailable wheel, muhasaba counts and safe rendering');

assert.equal(context.clientGlobalStep({level:"Б",week:2}),8);
assert.equal(context.clientGlobalStep({level:"Г",week:8}),30);
const marks=context.clientTrackerDetails({trackerRecords:[{date:"2026-12-03",habits:{daily:{evening:true,quran:false,"<img>":false}}}]});
assert.match(marks,/✓ Выполнено/);assert.match(marks,/○ Снято/);assert.doesNotMatch(marks,/<img>/);

assert.match(context.trackerHistoryName('tasks','0'), /Задание 1.*урок не сохранён/);
assert.match(context.trackerHistoryName('tasks','Б:2:III:0'), /фитр/);
assert.equal(context.trackerHistoryName('weekly','mirror'),'Зеркало прогресса');
