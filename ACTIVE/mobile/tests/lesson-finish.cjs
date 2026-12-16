const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),ts=require('typescript');
const source=fs.readFileSync(__dirname+'/../src/screens/LessonDetailScreen.tsx','utf8');
const a=source.indexOf('const finishStep = useCallback(')+'const finishStep = useCallback('.length,b=source.indexOf(', [globalWeek, level, navigation, week])',a);
const js=ts.transpileModule('var finish='+source.slice(a,b),{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText;
async function scenario(platform,fails=false,receipt={ok:true,graduated:false}){const nav=[],alerts=[],state={};
 const c={Platform:{OS:platform},api:{weekAck:async()=>{if(fails)throw Error('network');return receipt}},level:'Б',week:2,globalWeek:8,navigation:{navigate:(r,params)=>{nav.push(r);state.saved=params?.savedStep}},Alert:{alert:(...args)=>alerts.push(args)},Share:{share:async()=>{}},setFinishing:v=>state.busy=v,setFinishError:v=>state.error=v};vm.runInNewContext(js,c);await c.finish();return {nav,alerts,state};}
(async()=>{
 const web=await scenario('web');assert.deepEqual(web.nav,['LessonsList']);assert.equal(web.state.busy,false);assert.equal(web.alerts.length,0);
 assert.equal(web.state.saved.step,8);assert.equal(web.state.saved.graduated,false);
 const graduation=await scenario('web',false,{ok:true,graduated:true});assert.equal(graduation.state.saved.graduated,true);
 for(const receipt of [null,{}, {ok:false}]) {
   const unconfirmed=await scenario('web',false,receipt);
   assert.equal(unconfirmed.nav.length,0);assert.match(unconfirmed.state.error,/Не удалось сохранить/);
 }
 const fail=await scenario('web',true);assert.equal(fail.nav.length,0);assert.match(fail.state.error,/Не удалось сохранить/);assert.equal(fail.state.busy,false);
 const native=await scenario('android');assert.equal(native.nav.length,0);assert.equal(native.alerts.length,1);native.alerts[0][2][1].onPress();assert.deepEqual(native.nav,['LessonsList']);
 console.log('PASS: web completion opens map even without back history; save failure stays visible; native confirmation preserved');
})().catch(e=>{console.error(e);process.exitCode=1});
