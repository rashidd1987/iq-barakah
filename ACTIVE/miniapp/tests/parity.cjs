// Pin the date-boundary fixture independently of the runner's time zone.
process.env.TZ = 'Europe/Moscow';
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict'),ts=require('../../mobile/node_modules/typescript');
const html=fs.readFileSync(__dirname+'/../../miniapp.html','utf8');
const script=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(m=>m[1]).find(s=>s.includes('const PROGRAM_CONTENT ='));
new vm.Script(script);
const ast=ts.createSourceFile('mini.js',script,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
function add(c,names){for(const st of ast.statements)if(ts.isFunctionDeclaration(st)&&names.includes(st.name.text))vm.runInNewContext(st.getText(ast),c);}
const tick=()=>new Promise(setImmediate);
(async()=>{
 const nodes={};const document={getElementById:id=>nodes[id]??=( {style:{},classList:{add(){},remove(){}},textContent:'',onclick:null,replaceChildren(){}})};
 const home={
  U:{currentWeek:8,level:'Б',skill:'III',completedSteps:3,completedTaskMarks:19,serverHydrated:true,isActive:true},
  WEEKS:Array.from({length:30},(_,i)=>({title:'Урок '+(i+1)})),LEVEL_LABELS:{'Б':'Сезон 1'},
  document,readUrlParams(){},syncPracticeHome(){},getTgUser(){},computeStreak:()=>0,t:key=>key,lsGet:()=>false,tg:null,
 };
 add(home,['confirmedCompletedSteps','initHome']);
 home.initHome();
 assert.equal(nodes['step-progress-slot'].textContent,'Шаг 8 из 30');
 assert.equal(nodes['confirmed-progress-label'].textContent,'Зачтено 3 из 30');
 assert.equal(nodes['cw-fill'].style.width,'10%');
 assert.equal(nodes.rpct.textContent,'10%');
 assert.equal(nodes['cw-sub'].textContent,'Продолжить');
 assert.equal(nodes['cw-credits'].hidden,false);
 home.U.isActive=false;home.initHome();
 assert.equal(nodes['cw-sub'].textContent,'Просмотреть урок');
 home.U.previewMode=true;home.initHome();
 assert.equal(nodes['cw-credits'].hidden,true);
 home.U.previewMode=false;home.U.serverHydrated=false;home.initHome();
 assert.equal(nodes['cw-credits'].hidden,true);
 const notices=[],requests=[],saved=[];let fail=false;
 const notes=[];
 const c={renderLessonHelp:(_el,state)=>notes.push(state.kind),_stAns:[1,1,1],URLSearchParams,window:{location:{search:''}},U:{level:'Б',currentWeek:8,skill:'I'},tg:{initData:'synthetic'},document,showToast:x=>notices.push(x),haptic(){},closeSheet(){},renderLessons(){},initHome(){},renderTracker(){},rerenderCurrentScreen(){},setCurrentWeek:x=>c.currentWeek=x,_syncDebug(){},lsSet:(...x)=>saved.push(x),_rvSave:(...x)=>saved.push(x),
 trackerRequest:async(path,data)=>{requests.push({path,data});if(fail)throw Error('network');if(path==='/mobile/profile?lessons=true')return{lessons:{Б:[{},{}]},user:{name:'QA'},program:{level:'Б',week:2,vakt_level:'III',is_active:false,weeks_completed:3,tasks_completed:7,acknowledged_steps:[{level:'А',week:1}],muhasaba_count:4}};if(path==='/mobile/wheel')return{scores:{Намаз:8}};return{ok:true}}};
 Object.assign(c,{wheelView:{pending:false,dirty:false,saving:false},AbortController,setTimeout,clearTimeout});
 Object.assign(c,{PROGRAM_CONTENT:{},PROGRAM_TASKS:{},STEP_TESTS:{}});
 add(c,['installSeasonMaterials','renderWheel','confirmedCompletedSteps','stepIsAcknowledged','canonicalTaskId','readUrlParams','weekToLevelIndex','syncRealProgress','_unlockNextStep','_showStepResult','saveWheel','syncWheel','saveMuhasaba']);
 c.initHome=()=>c.readUrlParams();
 await c.syncRealProgress();assert.equal(c.U.completedTaskMarks,7);assert.equal(c.U.skill,'III');assert.equal(c.U.isActive,false);assert.equal(c.confirmedCompletedSteps(),3);assert.equal(c.stepIsAcknowledged(1),true);assert.equal(c.stepIsAcknowledged(2),false);assert.equal(c.canonicalTaskId('Б',2,0),'Б:2:III:0');
 fail=true;await assert.rejects(c._unlockNextStep(8));assert.equal(c.U.currentWeek,8);assert.equal(c.U.completedSteps,3);
 c._stScore=3;c._stQs=[1,2,3];await c._showStepResult(8);assert.match(nodes['st-res-title'].textContent,/не подтверждён/);assert.equal(nodes['st-next-btn'].textContent,'Повторить сохранение');
 assert.equal(notes.at(-1),'error');
 const originalRequest=c.trackerRequest;
 c.trackerRequest=async()=>({ok:false});await c._showStepResult(8);assert.equal(notes.at(-1),'error');
 c._stScore=1;const before=requests.length;await c._showStepResult(8);
 assert.equal(requests.length,before);assert.equal(notes.at(-1),'retry');
 c._stScore=3;c.trackerRequest=originalRequest;
 fail=false;await c._showStepResult(8);assert.equal(notes.at(-1),'saved');assert.match(nodes['st-res-sub'].textContent,/сохранён/);assert.equal(requests.filter(r=>r.path==='/mobile/week-ack').at(-1).data.week,2);
 assert.equal(nodes['st-next-btn'].style.display,'none'); // stale map cannot promise access
 c.trackerRequest=async path=>{if(path==='/mobile/profile?lessons=true')throw Error('network');return {ok:true}};
 await c._showStepResult(8);assert.equal(notes.at(-1),'saved');assert.match(nodes['st-res-sub'].textContent,/Обновите/);
 c.trackerRequest=originalRequest;
 c.SECTORS=[{name:'Намаз',val:5}];c.drawWheel=()=>{};c.buildSliders=()=>{};await c.syncWheel();assert.equal(c.SECTORS[0].val,8);await c.saveWheel();assert.match(notices.at(-1),/сохранена/);
 fail=true;await c.saveWheel();assert.match(notices.at(-1),/не сохранена/);await assert.rejects(c.saveMuhasaba('a','b','c'));fail=false;await c.saveMuhasaba('a','b','c');assert.equal(requests.at(-1).path,'/mobile/muhasaba');assert.equal(requests.at(-1).data.answers.length,3);
 // Opening a wheel must read the latest values, never save defaults.
 const wheel = {
   document, AbortController, setTimeout, clearTimeout, tg:c.tg,
   SCREENS:['home','wheel'], current:'home', haptic(){}, drawWheel(){}, buildSliders(){},
   wheelView:{pending:false,dirty:false,saving:false}, SECTORS:[{name:'Намаз',val:5}],
 };
 add(wheel,['switchScreen','renderWheel','syncWheel','saveWheel']);
 let resolveRead;
 const wheelRequests=[];
 wheel.trackerRequest=(path, data)=>{
   wheelRequests.push([path,data]);
   return new Promise(resolve=>{resolveRead=resolve});
 };
 wheel.switchScreen('wheel');
 wheel.switchScreen('wheel');
 assert.equal(nodes['wheel-controls'].hidden,true);
 await wheel.saveWheel();
 assert.deepEqual(wheelRequests,[['/mobile/wheel',undefined]]);
 resolveRead({scores:{Намаз:9}});
 await tick();
 assert.equal(wheel.SECTORS[0].val,9);
 assert.equal(nodes['wheel-controls'].hidden,false);
 // A delayed response cannot erase an unsaved local adjustment.
 const delayed=wheel.syncWheel();
 wheel.wheelView.dirty=true;
 wheel.SECTORS[0].val=7;
 resolveRead({scores:{Намаз:2}});
 await delayed;
 await wheel.syncWheel();
 assert.equal(wheel.SECTORS[0].val,7);
 assert.equal(wheelRequests.length,2);
 wheel.wheelView.dirty=false;
 wheel.trackerRequest=async()=>{throw Error('offline')};
 await wheel.syncWheel();
 assert.equal(nodes['wheel-retry'].hidden,false);
 assert.equal(nodes['wheel-controls'].hidden,true);
 wheel.trackerRequest=async()=>({scores:{Намаз:12}});
 await wheel.syncWheel();
 assert.equal(wheel.SECTORS[0].val,7);
 assert.equal(nodes['wheel-controls'].hidden,true);
 wheel.trackerRequest=async()=>({scores:null});
 await wheel.syncWheel();
 assert.equal(wheel.SECTORS[0].val,5);
 assert.equal(nodes['wheel-controls'].hidden,false);
 assert.equal(nodes['wheel-retry'].hidden,true);
 console.log('PASS wheel focus, read-only loading, duplicate open, delayed response, draft, retry and empty history');
 // Actual published stat functions, with all false days and a fixed local clock.
 class FixedDate extends Date{constructor(...a){super(...(a.length?a:['2026-12-03T12:00:00+03:00']))}}
 const falseDay={fajr:false,zuhr:false,asr:false,maghrib:false,isha:false};const records={'2026-12-02':falseDay,'2026-12-03':falseDay};
 const stats={Date:FixedDate,checked:records,lsGet:()=>records,todayKey:()=> '2026-12-03',habitCatalog:[
   {id:'fajr',bucket:'namaz',active:false},{id:'custom_1',bucket:'daily',active:true},
   {id:'call',bucket:'weekly',active:true},{id:'letter',bucket:'onetime',active:true}
 ]};
 add(stats,['localDayKey','computeStreak','dailyHabitIds','_getDayStatus']);
 assert.equal(stats.computeStreak(),0);
 assert.equal(stats._getDayStatus('2026-12-03'),'empty');
 assert.deepEqual([...stats.dailyHabitIds()],['custom_1']);
 records['2026-12-03']={fajr:false,custom_1:true};
 assert.equal(stats._getDayStatus('2026-12-03'),'full');
 assert.equal(stats.computeStreak(),1);
 stats.habitCatalog[1].active=false;
 assert.equal(stats._getDayStatus('2026-12-03'),'empty');
 assert.equal(stats.computeStreak(),1,'hiding must not reset a recorded streak');
 records['2026-12-02']={fajr:true};
 assert.equal(stats._getDayStatus('2026-12-02'),'partial','one older mark is not a complete day');
 assert.equal(stats.localDayKey(new Date('2026-12-03T00:30:00+03:00')),'2026-12-03');
 console.log('PASS miniapp syntax, sparse confirmed progress, skill/inactive refresh, failed/successful ack, retry, wheel, muhasaba, false marks and local day');
})().catch(e=>{console.error(e);process.exitCode=1});
