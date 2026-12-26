const { test } = require('node:test')
const assert = require('node:assert/strict')
const { createHash } = require('node:crypto')
const fs = require('node:fs/promises')
const os = require('node:os')
const path = require('node:path')
const vm = require('node:vm')
const { execFileSync } = require('node:child_process')

for (const base of ['/pwa', '/pwav']) {
  test('built startup assets are independent, integrity checked and run only once at ' + base, async t => {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), 'iqb-boot-'))
    t.after(() => fs.rm(root, { recursive: true, force: true }))
    const dist = path.join(root,'dist-pwa')
    const entry = '/_expo/static/js/web/index-abc123.js'
    await fs.mkdir(path.join(dist, path.dirname(entry)), { recursive:true })
    await fs.mkdir(path.join(root,'assets'))
    await fs.writeFile(path.join(root,'assets/icon.png'), '')
    await fs.cp(path.join(__dirname,'../scripts'), path.join(root,'scripts'), { recursive:true })
    await fs.cp(path.join(__dirname,'../public'), path.join(root,'public'), { recursive:true })
    for (const name of ['manifest.webmanifest','registerSW.js','sw.js','sw-native-v2.js']) {
      await fs.copyFile(path.join(root,'public',name), path.join(dist,name))
    }
    const original = 'window.mountCount += 1;'
    await fs.writeFile(path.join(dist,entry), original)
    await fs.writeFile(path.join(dist,'index.html'),
      '<head></head><div id="root"></div><script src="'+base+entry+'" defer></script>')
    execFileSync(process.execPath, [path.join(root,'scripts/prepare-pwa.mjs')],
      {env:{...process.env,PWA_BASE_PATH:base}})
    const html = await fs.readFile(path.join(dist,'index.html'),'utf8')
    const registration = html.match(/<script [^>]*registerSW\.js[^>]*>/)[0]
    assert.match(registration,/ async>/)
    assert.doesNotMatch(registration,/defer/)
    const [,main,backup,sri] = html.match(/id="iq-main" src="([^"]+)" data-fallback="([^"]+)" integrity="([^"]+)"/)
    assert.ok(main.startsWith(base+'/_expo/'))
    assert.ok(backup.startsWith(base+'/launch-'))
    assert.notEqual(main,base+entry)
    const bytes = await fs.readFile(path.join(dist,main.slice(base.length)),'utf8')
    assert.equal(await fs.readFile(path.join(dist,backup.slice(base.length)),'utf8'),bytes)
    assert.equal(sri, 'sha256-'+createHash('sha256').update(bytes).digest('base64'))
    assert.equal(await fs.readFile(path.join(dist,entry),'utf8'),original)
    const context = vm.createContext({window:{mountCount:0}})
    vm.runInContext(bytes,context)
    vm.runInContext(bytes,context)
    assert.equal(context.window.mountCount,1)
    const registrationJS = await fs.readFile(path.join(dist,'registerSW.js'),'utf8')
    const version = registration.match(/\?v=([^"]+)/)[1]
    assert.ok(registrationJS.includes(base+'/sw-native-v2.js?v='+version))
    const worker = await fs.readFile(path.join(dist,'sw-native-v2.js'),'utf8')
    assert.match(version,/^[a-f0-9]{20}$/)
    assert.ok(worker.includes(version) && worker.includes(main))
    assert.ok(html.includes('name="iq-release" content="'+version+'"'))
    assert.equal(await fs.readFile(path.join(dist,'sw.js'),'utf8'),worker)
    assert.doesNotMatch(worker+html+registrationJS, /__IQB_(MAIN|RELEASE)__/)
    async function rebuild(code, extra='') {
      await fs.writeFile(path.join(dist,entry), code)
      await fs.writeFile(path.join(dist,'index.html'),
        '<head></head><div id="root"></div><script src="'+base+entry+'" defer></script>')
      for (const name of ['manifest.webmanifest','registerSW.js','sw-native-v2.js']) {
        await fs.copyFile(path.join(root,'public',name), path.join(dist,name))
      }
      await fs.appendFile(path.join(dist,'sw-native-v2.js'), extra)
      execFileSync(process.execPath, [path.join(root,'scripts/prepare-pwa.mjs')],
        {env:{...process.env,PWA_BASE_PATH:base}})
      return (await fs.readFile(path.join(dist,'index.html'),'utf8')).match(/name="iq-release" content="([^"]+)"/)[1]
    }
    assert.equal(await rebuild(original),version)
    assert.notEqual(await rebuild(original+'\n//new entry'),version)
    assert.notEqual(await rebuild(original,'\n//new worker'),version)
  })
}
test('unexpected export format fails the build', async ()=>{
  const {prepareEntry}=await import('../scripts/startup-entry.mjs')
  await assert.rejects(prepareEntry('<script type="module"></script>','/tmp','/pwa'), /one Expo web entry/)
})
