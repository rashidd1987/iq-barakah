const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const source = fs.readFileSync(path.join(__dirname, '../src/theme/accountTheme.js'), 'utf8')
  .replaceAll('export function ', 'function ')
const html = fs.readFileSync(path.join(__dirname, '../../miniapp.html'), 'utf8')
const initial = {account: '91', palette: 'classic', mode: 'light', revision: 0}
const tick = () => new Promise(resolve => setImmediate(resolve))

function start(request, legacy) {
  const events = new Map()
  const window = {
    setInterval(fn) { events.set('timer', fn); return 1 },
    clearInterval() { events.delete('timer') },
    addEventListener(event, fn) { events.set(event, fn) },
    removeEventListener(event) { events.delete(event) },
  }
  const view = {}
  const sync = vm.runInNewContext(source + '\nsyncAccountTheme', {window,document:window})
  const controller = sync({
    request, legacy, apply(change) { Object.assign(view, change) },
    migrated() { view.imported = true },
    status(value) { view.status = value },
  })
  return {controller, view, events}
}

test('Telegram embeds the PWA controller and all four identical token sets', () => {
  assert.ok(html.includes(source))
  const variants = require('../src/theme/variants.json')
  const palette = JSON.parse(html.split('const accountThemes = ')[1].split('\n')[0])
  assert.deepEqual(palette, {
    classic: {light:require('../src/theme/linen.json'), dark:variants.classicDark},
    feminine:{light:variants.feminineLight, dark:variants.feminineDark},
  })
})

test('a new session imports only a valid legacy choice, never overwrites an existing account', async () => {
  for (const revision of [0,1]) {
    const writes = []
    const {view} = start(async change => {
      if (change) writes.push({...change})
      return {...initial,revision:1,mode:change ? 'dark':'light', ...(!change && {revision})}
    }, {mode:'dark',palette:'invalid'})
    await tick()
    assert.deepEqual(writes, revision ? [] : [{account:'91',initialize:true,mode:'dark'}])
    assert.equal(view.mode, revision ? 'light':'dark')
    assert.ok(view.imported)
  }
})

test('slow reads and rapid toggles cannot replace a newer choice or submit a stale palette', async () => {
  let read, save
  const writes = []
  const {view,controller} = start(change => {
    if (!change) return new Promise(resolve=>{read=resolve})
    writes.push({...change})
    if (writes.length===1) return new Promise(resolve=>{save=resolve})
    return {...initial,revision:2,palette:'feminine',mode:change.mode}
  })
  controller.change({mode:'dark'})
  read(initial)
  await tick()
  controller.change({mode:'system'})
  controller.change({mode:'light'})
  assert.equal(view.mode,'light')
  save({...initial,mode:'dark',revision:1})
  await tick()
  assert.deepEqual(writes,[{account:'91',mode:'dark'},{account:'91',mode:'light'}])
  assert.equal(view.mode,'light')
  assert.equal(view.palette,'feminine')
})

test('resume and visible polling only read, failed edits retry and logout cancels delayed data', async () => {
  let offline=true, remote=initial, count=0
  const {controller,view,events}=start(async change=>{
    if (!change) return remote
    count++
    if (offline) throw Error()
    return {...remote, ...change, revision:remote.revision+1}
  })
  await tick()
  remote={...initial,revision:1,palette:'feminine'}
  events.get('focus')()
  await tick()
  assert.equal(view.palette,'feminine')
  assert.equal(count,0)
  controller.change({mode:'dark'})
  await tick()
  assert.match(view.status,/Не сохранено/)
  offline=false
  events.get('online')()
  await tick()
  assert.equal(view.mode,'dark')
  assert.equal(view.status,'')
  assert.equal(count,2)
  remote={...initial,revision:3}
  events.get('timer')()
  controller.destroy()
  await tick()
  assert.equal(events.size,0)
  assert.equal(view.mode,'dark')
})
