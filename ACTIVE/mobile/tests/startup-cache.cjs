const {test} = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const path = require('node:path')
const worker = fs.readFileSync(path.join(__dirname, '../public/sw-native-v2.js'), 'utf8')

function boot(base='/pwa/') {
  const origin='https://test.invalid', handlers={}, calls=[], removed=[], stores=new Map()
  let status=200, blocked=false, release='__IQB_RELEASE__'
  const storage = {
    keys: async()=>['other-app','iq-barakah-native-web-v4-registration-20261213',...stores.keys()],
    delete: async key=>{removed.push(key);stores.delete(key)},
    open: async name=>{
      if(blocked) throw Error('storage unavailable')
      if(!stores.has(name))stores.set(name,new Map())
      const store=stores.get(name)
      return {
        match: async req=>store.get(req.url||req)?.clone(),
        put: async (req,value)=>store.set(req.url||req,value),
      }
    }
  }
  const self={location:{origin},clients:{claim:async()=>{}},addEventListener:(name,f)=>handlers[name]=f}
  const fetch=async (req,opts)=>{
    calls.push([req.url,opts?.cache])
    if(!status)throw Error('network unavailable')
    return new Response('server '+calls.length+(req.mode==='navigate'?`<meta name="iq-release" content="${release}">`:''),{status,headers:{'content-type':req.mode==='navigate'?'text/html':'application/javascript'}})
  }
  vm.runInNewContext(worker.replaceAll('/pwa/',base),{self,URL,caches:storage,fetch,Request})
  return {calls,removed,stores,version:v=>release=v,status:n=>status=n,block:()=>blocked=true,
    activate:()=>handlers.activate({waitUntil:promise=>promise}),
    async load(relative='',mode='navigate'){
      let result
      const jobs=[]
      handlers.fetch({request:{method:'GET',url:origin+base+relative,mode},
        respondWith:pending=>result=pending,waitUntil:pending=>jobs.push(pending)})
      const response=await result
      await Promise.all(jobs)
      return (await response?.text())?.split('<meta')[0]
    }}
}

for(const base of ['/pwa/','/pwav/']){
  test(base+' navigation revalidates HTML; an outage cannot replace a good offline shell',async()=>{
    const b=boot(base)
    assert.equal(await b.load(),'server 1')
    assert.equal(b.calls[0][1],'no-store')
    b.status(503)
    assert.equal(await b.load('?__iqb_retry=123'),'server 1')
    b.status(0)
    assert.equal(await b.load(),'server 1')
    assert.equal(b.calls.length,3)
    await b.activate()
    assert.ok(!b.removed.includes('other-app'))
    assert.ok(b.removed.every(key=>key.startsWith('iq-barakah-native-web-')))
  })
  test(base+' recovery bundle skips caches; ordinary hashed files are reusable',async()=>{
    const b=boot(base)
    assert.equal(await b.load('launch-a.js','cors'),'server 1')
    assert.equal(await b.load('launch-a.js','cors'),'server 1')
    assert.equal(await b.load('launch-a.js?__iqb_retry=456','cors'),'server 2')
    assert.equal(b.calls[1][1],'no-store')
    assert.equal(await b.load('launch-a.js?__iqb_retry=456','cors'),'server 3')
    assert.equal(await b.load('launch-a.js','cors'),'server 1')
  })
  test(base+' a different online release does not break the installed offline one',async()=>{
    const b=boot(base)
    assert.equal(await b.load(),'server 1')
    b.version('next')
    assert.equal(await b.load(),'server 2')
    b.status(0)
    assert.equal(await b.load(),'server 1')
  })
  test(base+' mutable resources always bypass both browser and worker caches',async()=>{
    for (const path of ['index.html', 'registerSW.js', 'sw.js', 'sw-native-v2.js', 'manifest.webmanifest']) {
      const b=boot(base)
      assert.equal(await b.load(path,'cors'),'server 1')
      assert.equal(await b.load(path,'cors'),'server 2')
      assert.ok(b.calls.every(([,policy])=>policy==='no-store'))
    }
  })
  test(base+' failed cache storage does not block the network',async()=>{
    const b=boot(base); b.block()
    assert.equal(await b.load(),'server 1')
    assert.equal(await b.load('launch-a.js','cors'),'server 2')
  })
}
