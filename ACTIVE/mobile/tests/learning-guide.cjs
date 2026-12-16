const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')

const read = name => fs.readFileSync(path.resolve(__dirname, '..', name), 'utf8')
const html = read('../miniapp.html')
const code = read('src/guide/learningGuide.js').replace('export function mountLearningGuide', 'function mountLearningGuide')
const inline = html.split('<!-- BEGIN NUR')[1].split('<!-- END NUR')[0].split('<script>')[1].split('</script>')[0]

test('Telegram embeds the same guide and illustrations as the web build', () => {
  assert.ok(inline.includes(code), 'Run python3 ACTIVE/miniapp/sync_guide.py')
  const entry = read('src/guide/GuideEntry.web.tsx')
  const images = vm.runInNewContext(inline + '\nnurImages')
  for (const [key, name] of [['sprite', 'jarvas-mentor'], ['backdrop', 'dawn']]) {
    assert.ok(entry.includes(key + ": './guide/" + name + ".webp'"), 'PWA guide asset mismatch for ' + key)
    const file = path.resolve(__dirname, '../public/guide/' + name + '.webp')
    assert.equal(images[key], 'data:image/webp;base64,' + fs.readFileSync(file).toString('base64'))
  }
  assert.doesNotMatch(html, /id="ob-overlay"/)
  assert.equal(html.match(/id="nur-entry"/g).length, 1)
})

test('Jarvas introduces himself by the same name on the home card and every guide page', () => {
  assert.match(inline, /Джарвас покажет на примере/)
  assert.match(inline, /Я Джарвас\./)
  assert.match(inline, /Джарвас\s+·\s+/)
  assert.doesNotMatch(inline, /Нур/)
})

test('the guide quota of two answers out of three matches every lesson and skill', () => {
  let count = 0
  for (const level of ['А','Б','В','Г']) {
    const lessons = JSON.parse(read('../pwa_api/content/quiz_' + level + '.json'))
    for (const lesson of lessons) {
      for (const skill of ['I','II','III']) {
        assert.equal(lesson[skill].length, 3)
        count++
      }
    }
  }
  assert.equal(count, 90)
})

test('the examples have no access to the tracker, quiz submission or account storage', () => {
  assert.doesNotMatch(code, /\b(?:fetch|api|trackerRequest|lsSet|sendData|weekAck|trackerPending|XMLHttpRequest)\b/)
  assert.deepEqual(code.match(/localStorage\..*?\)/g).sort(), [
    'localStorage.getItem(seenKey)', "localStorage.setItem(seenKey, '1')",
  ])
})

test('completed intro or denied storage never blocks the home screen and leaves replay available', () => {
  for (const platform of ['pwa','miniapp']) for (const denied of [false,true]) {
    const keys = []
    const nodes = []
    const document = {
      createElement(tag) {
        assert.ok(['style','button'].includes(tag))
        return {
          tag, style: {setProperty(){}}, setAttribute(){},
          addEventListener(name,fn){ this[name] = fn },
          remove(){nodes.splice(nodes.indexOf(this),1)},
        }
      },
      head:{appendChild(item){nodes.push(item)}},
    }
    const localStorage = { getItem(key){ keys.push(key); if (denied) throw Error('blocked'); return '1' } }
    const mount = vm.runInNewContext(code + '\nmountLearningGuide', {document,localStorage})
    const guide = mount({isConnected:true, appendChild(item){nodes.push(item)}}, {platform})
    guide.offer()
    guide.offer()
    assert.deepEqual(keys, ['iq_nur_intro_v1_' + platform])
    assert.equal(typeof nodes.find(node=>node.tag==='button').click,'function')
    guide.destroy()
    assert.equal(nodes.length,0)
  }
})
