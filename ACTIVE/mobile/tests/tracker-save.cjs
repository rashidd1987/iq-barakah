const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
const source=fs.readFileSync(__dirname+'/../src/screens/TrackerScreen.tsx','utf8');
const code=source.slice(source.indexOf('  const toggle ='),source.indexOf('\n  if (loading)'));
const empty=()=>({namaz:{},daily:{},weekly:{},onetime:{},tasks:{}});
(async()=>{
 const requests=[],state={},loads=[];
 const c={habitsRef:{current:empty()},selectedDate:'2026-12-01',selectedRef:{current:'2026-12-01'},pending:{current:0},reconcile:{current:false},queue:{current:Promise.resolve()},api:{saveTracker(date,habits){return new Promise((resolve,reject)=>requests.push({date,habits,resolve,reject}))}},load:async date=>loads.push(date)};
 for(const key of ['Habits','Saving','SaveError'])c['set'+key]=x=>state[key]=x;
 vm.runInNewContext(ts.transpileModule(code.replace('const toggle','var toggle'),{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText,c);
 c.toggle('namaz','fajr');c.toggle('daily','quran');await Promise.resolve();
 assert.equal(requests.length,1);assert.equal(Object.keys(requests[0].habits.namaz).length,1);
 requests[0].resolve({ok:true});await new Promise(setImmediate);assert.equal(requests.length,2);
 requests[1].resolve({ok:true});await c.queue.current;assert.equal(state.Saving,false);assert.equal(c.habitsRef.current.namaz.fajr,true);assert.equal(c.habitsRef.current.daily.quran,true);
 c.toggle('namaz','fajr');await Promise.resolve();assert.equal(requests[2].habits.namaz.fajr,false);
 requests[2].reject(Error('network'));await c.queue.current;assert.ok(state.SaveError);assert.deepEqual(loads,['2026-12-01']);assert.equal(state.Saving,false);
 console.log('PASS tracker queued rapid taps, delta payload, explicit uncheck, visible error and server reconciliation');
})().catch(e=>{console.error(e);process.exitCode=1});
