const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const path = require('node:path')
const ts = require('typescript')

function moduleFactory(file) {
  const source = fs.readFileSync(path.join(__dirname, '../src/utils', file), 'utf8')
  return new vm.Script(ts.transpileModule(source, {
    compilerOptions: {module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022},
  }).outputText)
}
const client = moduleFactory('api.web.ts')
const login = moduleFactory('auth.web.ts')

function fixture(status, payload, open = true) {
  const data = new Map(), events = []
  const window = {
    Telegram:{ WebApp:{ initData:'fixture' } },
    open:()=>open, location:{assign:()=>{}},setTimeout,clearTimeout,
    localStorage:{getItem:key=>data.get(key), setItem:(key,value)=>data.set(key,value),removeItem:key=>data.delete(key)},
  }
  const document = {addEventListener(){}, removeEventListener(){}}
  let checks=0
  const fetch = async url => {
    if (url.endsWith('/tg-init')) return {ok:true,status:200,json:async()=>({session_id:'fixture'})}
    checks++
    return {ok:status===200, status, text:async()=>JSON.stringify(payload),json:async()=>payload}
  }
  const common = {window,document,setTimeout,clearTimeout,fetch,AbortController,process:{env:{}}}
  const api={}, auth={}
  client.runInNewContext({...common,exports:api,require:()=>({})})
  login.runInNewContext({...common,exports:auth,require:()=>api})
  const report = status=>events.push(status)
  return {events, data, checks:()=>checks, report, auth, api}
}

for (const [code,payload,expected] of [
  [404,{code:'registration_required'},'registration_required'],
  [404,{detail:'Сессия не найдена'},'expired'],
  [410,{},'expired'],[403,{},'not_active']
]) {
  test('Telegram response maps to '+expected+' on polling and Safari resume ('+code+')',async()=>{
    for(const open of [true,false]) {
      const b=fixture(code,payload,open)
      assert.equal(await b.auth.loginWithTelegram({onStatus:b.report}),false)
      if(!open) {
        assert.equal(b.events.at(-1),'waiting_confirmation')
        await Promise.all([b.auth.resumePendingTelegramLogin(b.report),b.auth.resumePendingTelegramLogin(b.report)])
      }
      assert.equal(b.events.at(-1),expected)
      assert.equal(b.checks(),1)
      assert.equal(b.data.size,0)
    }
  })
}
test('signed WebApp distinguishes registration and activation without granting access',async()=>{
  for (const [code,expected] of [[404,'registration_required'],[403,'not_active']]) {
    const b=fixture(code,{})
    assert.equal(await b.auth.loginWithTelegramWebApp(b.report),false)
    assert.deepEqual(b.events,[expected])
    assert.equal(b.data.size,0)
  }
})
test('rechecking after activation requires a new successful server response',async()=>{
  const b=fixture(200,{status:'ok',access_token:'fixture-only'})
  assert.equal(await b.auth.loginWithTelegram({onStatus:b.report}),true)
  assert.equal(await b.api.getToken(),'fixture-only')
  assert.equal(b.events.at(-1),'success')
})
