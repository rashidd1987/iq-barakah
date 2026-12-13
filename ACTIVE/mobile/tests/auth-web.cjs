const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const ts = require(process.env.TYPESCRIPT_PATH || 'typescript');
const source = fs.readFileSync(require('node:path').join(__dirname, '../src/utils/auth.web.ts'), 'utf8');
const js = ts.transpileModule(source, {compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
async function scenario(errorStatus) {
 const statuses=[], data=new Map(); let checks=0, stored=null, listener;
 class ApiError extends Error {constructor(status){super('test');this.status=status}}
 const api={tgInit:async()=>({session_id:'test'}),tgCheck:async()=>{checks++; await new Promise(r=>setTimeout(r,5));if(errorStatus)throw new ApiError(errorStatus);return {status:'ok',access_token:'test-token'}}};
 const exports={};
 const context={exports,require:()=>({api,ApiError,setToken:async t=>{stored=t}}),process:{env:{}},setTimeout,clearTimeout,Date,
 window:{setTimeout,clearTimeout,open:()=>({}),localStorage:{getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)}},
 document:{visibilityState:'visible',addEventListener:(name,fn)=>{listener=fn},removeEventListener:()=>{listener=null}}};
 vm.runInNewContext(js,context);
 const pending=exports.loginWithTelegram({onStatus:s=>statuses.push(s),timeoutMs:20,pollIntervalMs:1});
 await new Promise(r=>setTimeout(r,1)); listener();listener();
 const ok=await pending;
 assert.equal(ok,!errorStatus);assert.equal(data.size,0);assert.equal(listener,null);
 assert.equal(statuses.at(-1),errorStatus===403?'not_active':errorStatus===410||errorStatus===404?'expired':errorStatus===500?'timeout':errorStatus?'error':'success');
 if(errorStatus!==500)assert.equal(checks,1,'visibility events must not duplicate in-flight requests');
 assert.equal(stored,errorStatus?null:'test-token');
}
(async()=>{for(const status of [0,403,404,410,401,429,500])await scenario(status);console.log('PASS: success, access denied, missing/expired session, auth/rate errors, server retries, visibility concurrency, cleanup')})().catch(e=>{console.error(e);process.exitCode=1});
