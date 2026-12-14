const {test} = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const path = require('node:path')
const html = fs.readFileSync(path.join(__dirname,'../public/startup-guard.html'),'utf8')
const source = html.match(/<script>([\s\S]*?)<\/script>/)[1]

function boot(href='https://test.invalid/pwa/?v=old%20name&q=%2B#tgWebAppData=fixture%26ok') {
  const primary = {src:'https://test.invalid/pwa/_expo/app.js', id:'iq-main',
    dataset:{fallback:'/pwa/launch-a.js'}, integrity:'sha256-test'}
  const nodes = {'iq-startup':{style:{}}, root:{children:[]}, 'iq-startup-message':{},
    'iq-startup-code':{}, 'iq-startup-retry':{hidden:true}, 'iq-main':primary}
  let callback, stopped = false
  const listeners = {}, timers = new Map(), added = []
  const navigations = [], history = [], docListeners = {}
  const document = {
    getElementById:id=>nodes[id], createElement:()=>({}), head:{appendChild:s=>added.push(s)},
    hidden:false, addEventListener:(name,fn)=>docListeners[name]=fn,
    removeEventListener:name=>delete docListeners[name],
  }
  const window = {
    location:{href,replace:url=>navigations.push(url)},navigator:{onLine:true},
    history:{state:{route:1},replaceState:(...args)=>history.push(args)},
    addEventListener:(name,fn)=>listeners[name]=fn,
    removeEventListener:(name)=>delete listeners[name],
  }
  vm.runInNewContext(source,{
    window, document, URL,
    setTimeout:(fn,ms)=>{timers.set(ms,fn);return ms}, clearTimeout:id=>timers.delete(id),
    setInterval:fn=>(callback=fn,1), clearInterval:()=>stopped=true,
  })
  return {nodes, window, document, primary, added, navigations, history,
    emit(name){listeners[name]?.();docListeners[name]?.()},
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
test('a stalled launch gets one fresh document; raw params, hash and history survive',()=>{
  const b=boot()
  b.after(31000); assert.equal(b.navigations.length,0)
  b.after(32000); b.emit('online'); b.emit('pageshow'); b.after(90000)
  assert.equal(b.navigations.length,1)
  const url=b.navigations[0]
  assert.match(url,/^https:\/\/test\.invalid\/pwa\/\?v=old%20name&q=%2B&__iqb_retry=\d+#tgWebAppData=fixture%26ok$/)
  const next=boot(url)
  next.after(40000); next.emit('online')
  assert.equal(next.navigations.length,0)
  assert.match(next.added[0].src,/^\/pwa\/launch-a\.js\?__iqb_retry=\d+$/)
  assert.equal(next.added[0].integrity,next.primary.integrity)
  next.mount(); next.tick()
  assert.deepEqual(next.history,[[next.window.history.state,'',b.window.location.href]])
  assert.equal(next.nodes['iq-startup'].style.display,'none')
})
test('both copies failing triggers early recovery once, then an explicit retry only',()=>{
  const fail=b=>{b.error({target:b.primary}); b.error({target:b.added[0]}); b.after(2500)}
  const b=boot('https://test.invalid/pwav/#init')
  fail(b)
  assert.equal(b.navigations.length,1)
  assert.match(b.nodes['iq-startup-message'].textContent,/Пробуем/)
  assert.match(b.navigations[0],/\/pwav\/\?__iqb_retry=\d+#init$/)
  const next=boot(b.navigations[0]); fail(next)
  next.after(60000);next.emit('online');next.emit('pageshow')
  assert.equal(next.code(),'Код проверки: LOAD')
  assert.equal(next.navigations.length,0)
  next.nodes['iq-startup-retry'].onclick()
  assert.equal(next.navigations.length,1)
  assert.equal(next.navigations[0].split('__iqb_retry=').length,2)
  assert.notEqual(next.navigations[0],b.navigations[0])
})
test('no background or offline navigation; a late mount cancels pending recovery',()=>{
  const b=boot(); b.document.hidden=true; b.window.navigator.onLine=false
  b.after(35000); b.emit('pageshow')
  b.window.navigator.onLine=true; b.emit('online')
  assert.equal(b.navigations.length,0)
  b.document.hidden=false; b.mount(); b.emit('visibilitychange');b.tick()
  assert.equal(b.navigations.length,0)
  const c=boot(); c.document.hidden=true; c.window.navigator.onLine=false
  c.error({target:c.primary}); c.error({target:c.added[0]}); c.after(5000)
  c.document.hidden=false; c.emit('visibilitychange')
  assert.equal(c.navigations.length,0)
  c.window.navigator.onLine=true; c.emit('online'); c.emit('pageshow')
  assert.equal(c.navigations.length,1)
})
test('no automatic navigation after an app screen exists, even between ticks',()=>{
  const b=boot();b.after(20000);b.mount();b.after(40000);b.tick();b.emit('online')
  assert.equal(b.navigations.length,0)
  const c=boot();c.mount();c.error({filename:c.primary.src,error:{name:'Error'}});c.after(40000)
  assert.equal(c.navigations.length,0)
})
test('waits beyond 29 seconds and recovers a stuck pre-render once without executing the bundle twice',()=>{
  const b=boot();b.window.__iqbStarted=true;b.after(29000)
  assert.equal(b.navigations.length,0)
  b.after(32000)
  assert.equal(b.added.length,0)
  assert.equal(b.navigations.length,1)
})
