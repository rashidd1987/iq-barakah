const {test} = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const path = require('node:path')
const code = fs.readFileSync(path.join(__dirname,'../public/registerSW.js'),'utf8')
const version = '0123456789abcdef0123'

function page() {
  const events = {}, buttons = [], requests = []
  let reloads = 0
  const on = (name,fn) => { events[name] = fn }
  const location = { pathname:'/pwa/', reload(){ reloads++ } }
  const document = { readyState:'complete', addEventListener:on, createElement:()=>({style:{}}),
    body:{appendChild:b=>buttons.push(b)} }
  const window = {addEventListener:on}
  const navigator = {standalone:true, onLine:true}
  const fetch = async (url,options) => {
    requests.push([url,options.cache])
    return new Response('<meta name="iq-release" content="'+version+'">',{headers:{'Content-Type':'text/html'}})
  }
  vm.runInNewContext(code,{location,navigator,window,document,fetch})
  return {events,navigator,buttons,location,requests,get reloads(){return reloads}}
}

test('a restored untouched app can refresh once, offline or normal startup cannot trigger a loop',async()=>{
  const p = page()
  p.events.pageshow({persisted:false})
  p.navigator.onLine = false
  p.events.visibilitychange()
  assert.equal(p.requests.length,0)
  p.navigator.onLine = true
  await p.events.online()
  await p.events.online()
  assert.equal(p.requests.length,1)
  assert.equal(p.requests[0][1],'no-store')
  assert.equal(p.reloads,1)
})

test('new version never interrupts a test or Telegram login, even on repeated resume',async()=>{
  for (const mode of ['input','pointerdown','keydown','search','hash']) {
    const p = page()
    if (p.events[mode]) p.events[mode]()
    else p.location[mode] = 'in-progress'
    p.events.pageshow({persisted:true})
    await new Promise(resolve=>setImmediate(resolve))
    await p.events.online()
    assert.equal(p.reloads,0)
    assert.equal(p.buttons.length,1)
    p.buttons[0].onclick()
    assert.equal(p.reloads,1)
  }
})
