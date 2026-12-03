const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
function load(file,extras={}){const exports={};const js=ts.transpileModule(fs.readFileSync(path.join(__dirname,'../src/utils',file),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;vm.runInNewContext(js,{exports,process:{env:{}},AbortController,...extras});return exports}
(async()=>{
 const session=load('session.ts');let events=0;const off=session.onSessionExpired(()=>events++);let token='old',pending=[];
 const client=load('api.web.ts',{require:()=>session,window:{setTimeout,clearTimeout,localStorage:{getItem:()=>token,setItem:(_,v)=>{token=v},removeItem:()=>{token=null}}},fetch:()=>new Promise(r=>pending.push(r))});
 const response=status=>({ok:status===200,status,text:async()=>'',json:async()=>({ok:true})});
 async function reject(status,route='/mobile/participant'){const req=client.api.get(route);await Promise.resolve();pending.shift()(response(status));await assert.rejects(req,e=>e.status===status)}
 const a=client.api.participant(),b=client.api.tracker();await Promise.resolve();pending.splice(0).forEach(r=>r(response(401)));await Promise.allSettled([a,b]);assert.equal(token,null);assert.equal(events,1);
 await client.setToken('old');const stale=client.api.profile();await Promise.resolve();await client.setToken('new');pending.shift()(response(401));await assert.rejects(stale);assert.equal(token,'new');assert.equal(events,1);
 for(const code of [403,404,500,503])await reject(code);
 await reject(401,'/mobile/auth/tg-check?session_id=test');await reject(401,'/auth/email/verify');assert.equal(token,'new');assert.equal(events,1);
 off();await reject(401);assert.equal(token,null);assert.equal(events,1);
 console.log('PASS: concurrent 401, stale response/new login race, 403/404/5xx preservation, auth endpoint isolation, unsubscribe');
})().catch(e=>{console.error(e);process.exitCode=1});
