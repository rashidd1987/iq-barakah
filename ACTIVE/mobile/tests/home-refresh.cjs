const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(__dirname+'/../src/screens/HomeScreen.tsx','utf8');
const a=source.indexOf('const load = useCallback(')+'const load = useCallback('.length;
const b=source.indexOf(', [snapshot])',a);
const code=source.slice(a,b);
const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return {promise,resolve,reject}};
(async()=>{
 const requests=[],contents=[],state={};
 const context={snapshot:{participant:{level:'Б',week:2,vakt_level:'III'},completedSteps:3},loadGeneration:{current:0},Promise,Date,
  api:{tracker(){const d=deferred();requests.push(d);return d.promise},content(){const d=deferred();contents.push(d);return d.promise},cohortCount:async()=>({count:1})},
  localDateKey:()=> '2026-12-01',computeStreak:records=>records[0]?.streak??0,computeDeeds:()=>0,computeXP:(streak,completed)=>streak+completed};
 for(const key of ['Loading','TodayHabits','Stats','Error','LessonTitle','LessonTasksDone','CohortCount'])context['set'+key]=x=>{state[key]=x};
 vm.runInNewContext(require('typescript').transpileModule('var load='+code,{compilerOptions:{target:require('typescript').ScriptTarget.ES2022}}).outputText,context);
 const old=context.load(),newer=context.load();requests[1].resolve([{streak:2}]);await newer;requests[0].resolve([{streak:1}]);await old;assert.equal(state.Stats.streak,2);assert.equal(contents.length,1);
 const later=context.load();requests[2].resolve([{streak:3}]);await later;
 contents[1].resolve({title:'new content',tasks:{III:[]}});await Promise.resolve();contents[0].resolve({title:'stale content',tasks:{III:[]}});await Promise.resolve();assert.equal(state.LessonTitle,'new content');
 const blurred=context.load();context.loadGeneration.current++;requests[3].resolve([{streak:9}]);await blurred;assert.equal(state.Stats.streak,3);
 const failure=context.load(),success=context.load();requests[5].resolve([{streak:4}]);await success;requests[4].reject(Error('old error'));await failure;assert.equal(state.Error,false);assert.equal(state.Stats.streak,4);
 console.log('PASS: Home tracker/content response ordering, stale error, blur cleanup, confirmed completion XP');
})().catch(e=>{console.error(e);process.exitCode=1});
