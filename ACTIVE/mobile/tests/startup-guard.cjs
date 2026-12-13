const {test} = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const path = require('node:path')
const html = fs.readFileSync(path.join(__dirname,'../public/startup-guard.html'),'utf8')
const source = html.match(/<script>([\s\S]*?)<\/script>/)[1]

function boot() {
  const primary = {src:'https://test.invalid/pwa/_expo/app.js', id:'iq-main',
    dataset:{fallback:'/pwa/launch-a.js'}, integrity:'sha256-test'}
  const nodes = {'iq-startup':{style:{}}, root:{children:[]}, 'iq-startup-message':{},
    'iq-startup-code':{}, 'iq-startup-retry':{hidden:true}, 'iq-main':primary}
  let callback, stopped = false
  const listeners = {}, timers = new Map(), added = []
  const window = {
    addEventListener:(name,fn)=>listeners[name]=fn,
    removeEventListener:(name)=>delete listeners[name],
  }
  vm.runInNewContext(source,{
    window,
    document:{getElementById:id=>nodes[id], createElement:()=>({}), head:{appendChild:s=>added.push(s)}},
    setTimeout:(fn,ms)=>{timers.set(ms,fn);return ms}, clearTimeout:id=>timers.delete(id),
    setInterval:fn=>(callback=fn,1), clearInterval:()=>stopped=true,
  })
  return {nodes, window, primary, added,
    tick(){if(!stopped)callback()},
    after(ms){for(const [delay,fn] of timers)if(delay<=ms){timers.delete(delay);fn()}},
    mount(){window.__iqbStarted=true;nodes.root.children.push({})},
    error(event){listeners.error?.(event)}, stopped:()=>stopped,
    code:()=>nodes['iq-startup-code'].textContent,
  }
}
test('normal mount stops all startup work',()=>{
  const b=boot(); b.mount(); b.tick(); b.after(30000)
  assert.equal(b.nodes['iq-startup'].style.display,'none')
  assert.equal(b.stopped(),true)
  assert.equal(b.added.length,0)
})
test('slow network tries the exact same build via one other URL and recovers after WAIT',()=>{
  const b=boot(); b.after(11999); assert.equal(b.added.length,0)
  b.after(12000); assert.equal(b.added.length,1)
  assert.equal(b.added[0].src,b.primary.dataset.fallback)
  assert.equal(b.added[0].integrity,b.primary.integrity)
  b.after(20000); assert.equal(b.code(),'Код проверки: WAIT-NET')
  assert.equal(b.stopped(),false); assert.equal(b.nodes['iq-startup-retry'].hidden,false)
  b.error({target:b.primary}); assert.equal(b.added.length,1)
  b.mount(); b.tick()
  assert.equal(b.nodes['iq-startup'].style.display,'none')
  assert.equal(b.stopped(),true)
})
test('app started but no root is a different recoverable delay',()=>{
  const b=boot(); b.window.__iqbStarted=true; b.after(20000)
  assert.equal(b.code(),'Код проверки: WAIT-APP'); assert.equal(b.added.length,0)
  b.mount(); b.tick(); assert.equal(b.nodes['iq-startup'].style.display,'none')
})
test('first load error retries immediately, only two failures stop startup',()=>{
  const b=boot(); b.error({target:b.primary}); assert.equal(b.added.length,1)
  assert.equal(b.stopped(),false); b.after(12000); assert.equal(b.added.length,1)
  b.error({target:b.added[0]}); b.tick(); b.after(20000)
  assert.equal(b.code(),'Код проверки: LOAD'); assert.equal(b.stopped(),true)
  assert.equal(b.nodes['iq-startup'].style.display,'flex')
})
test('failed secondary request cannot hide successful late primary',()=>{
  const b=boot(); b.after(12000); b.error({target:b.added[0]}); b.after(20000)
  assert.equal(b.code(),'Код проверки: WAIT-NET')
  b.mount(); b.tick(); assert.equal(b.nodes['iq-startup'].style.display,'none')
})
test('runtime error remains visible despite root children',()=>{
  const b=boot(); b.after(20000); b.error({filename:b.primary.src,error:{name:'SyntaxError'}})
  b.mount(); b.tick(); assert.equal(b.code(),'Код проверки: JS-SyntaxError')
  assert.equal(b.nodes['iq-startup'].style.display,'flex'); assert.equal(b.stopped(),true)
})
test('unrelated resource errors do not block recovery',()=>{
  const b=boot(); b.error({target:{src:'/icon.png'}}); b.mount(); b.tick()
  assert.equal(b.nodes['iq-startup'].style.display,'none')
})
