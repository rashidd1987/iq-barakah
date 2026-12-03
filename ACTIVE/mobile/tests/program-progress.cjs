const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const source = fs.readFileSync(__dirname + '/../src/hooks/useProgramProgress.ts', 'utf8');
const js = ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return {promise,resolve,reject}};
function fixture(){
 const calls={profile:[],participant:[]}, states=[], refs=[];let focus,si=0,ri=0;
 const api=Object.fromEntries(Object.keys(calls).map(k=>[k,()=>{const d=deferred();calls[k].push(d);return d.promise}]));
 const react={useState(initial){const i=si++;states[i]=initial;return [initial,x=>{states[i]=x}]},useRef(initial){const i=ri++;return refs[i]={current:initial}},useCallback:x=>x};
 const exports={};vm.runInNewContext(js,{exports,require:id=>id==='react'?react:id==='@react-navigation/native'?{useFocusEffect:f=>{focus=f}}:id.includes('weeks')?{TOTAL_STEPS:30,globalWeekIndex:(level,week)=>({А:0,Б:6,В:14,Г:22}[level]||0)+week}:{api},Number,Math,Error});
 const hook=exports.default();return {exports,hook,states,calls,focus:()=>focus()};
}
const profile=n=>({program:{weeks_completed:n,level:'А',week:1}});
const participant={level:'Б',week:2,vakt_level:'III'};
const tick=async()=>{for(let i=0;i<6;i++)await Promise.resolve()};
(async()=>{
 for(const first of ['profile','participant']){
  const f=fixture(),pending=f.hook.refresh();
  f.calls[first][0].resolve(first==='profile'?profile(3):participant);await tick();assert.equal(f.states[0],null,'never publish a partial snapshot');
  const other=first==='profile'?'participant':'profile';f.calls[other][0].resolve(other==='profile'?profile(3):participant);await pending;
  assert.equal(f.states[0].completedSteps,3);assert.equal(f.states[0].progressPct,10);assert.equal(f.states[0].globalWeek,8);assert.equal(f.states[0].participant.level,'Б');
 }
 for(const n of [0,1,29,30]){const f=fixture(),p=f.hook.refresh();f.calls.profile[0].resolve(profile(n));f.calls.participant[0].resolve(participant);await p;assert.equal(f.states[0].completedSteps,n);assert.equal(f.states[0].progressPct,Math.round(n/30*100))}
 for(const n of [-1,31,NaN,1.5]){const f=fixture(),p=f.hook.refresh();f.calls.profile[0].resolve(profile(n));f.calls.participant[0].resolve(participant);await p;assert.equal(f.states[2],true);assert.equal(f.states[0],null)}
 const f=fixture(),old=f.hook.refresh(),fresh=f.hook.refresh();
 f.calls.profile[1].resolve(profile(4));f.calls.participant[1].resolve(participant);await fresh;
 f.calls.profile[0].resolve(profile(3));f.calls.participant[0].resolve(participant);await old;assert.equal(f.states[0].completedSteps,4,'old response must not overwrite new progress');
 const staleError=f.hook.refresh(),newer=f.hook.refresh();f.calls.profile[3].resolve(profile(5));f.calls.participant[3].resolve(participant);await newer;f.calls.profile[2].reject(Error('old failure'));await staleError;assert.equal(f.states[2],false);assert.equal(f.states[0].completedSteps,5);
 const gone=fixture(),cleanup=gone.focus();cleanup();gone.calls.profile[0].resolve(profile(9));gone.calls.participant[0].resolve(participant);await tick();assert.equal(gone.states[0],null,'blur/unmount must ignore in-flight results');
 const failure=fixture(),pending=failure.hook.refresh();failure.calls.profile[0].reject(Error('offline'));await pending;assert.equal(failure.states[2],true);assert.equal(failure.states[1],false);assert.equal(failure.states[0],null);
 console.log('PASS: atomic progress, both response orders, sparse completions, 0/30 and 30/30, invalid data, stale responses/errors, blur cleanup, network failure');
})().catch(e=>{console.error(e);process.exitCode=1});
