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
  for (const [key, name] of [['sprite', 'jarvas-traveller'], ['backdrop', 'dawn']]) {
    assert.ok(entry.includes("'./guide/" + name + ".webp'"), 'PWA guide asset mismatch for ' + key)
    const file = path.resolve(__dirname, '../public/guide/' + name + '.webp')
    assert.equal(images[key], 'data:image/webp;base64,' + fs.readFileSync(file).toString('base64'))
  }
  assert.doesNotMatch(html, /id="ob-overlay"/)
  assert.equal(html.match(/id="nur-entry"/g).length, 1)
})

test('Jarvas introduces himself by the same name on the home card and every guide page', () => {
  assert.match(inline, /Джарвас покажет на примере/)
  assert.match(inline, /Я Джарвас, ваш проводник/)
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

const traveller = read('src/guide/traveller.js').replaceAll('export function ', 'function ')
const message = vm.runInNewContext(traveller + '\ntravellerMessage')

test('one shared reflection per step, with the actual practice for each of 90 lesson variants', () => {
  assert.ok(inline.includes(traveller))
  assert.doesNotMatch(traveller, /\b(?:fetch|weekAck|localStorage|trackerQueue|sendData)\b/)
  const prompts = new Set()
  let step = 0
  for (const level of ['А','Б','В','Г']) {
    for (const lesson of JSON.parse(read('../pwa_api/content/' + level + '.json'))) {
      step++
      for (const skill of ['I','II','III']) {
        const task = lesson.tasks[skill][0]
        assert.ok(task)
        const input = { kind: 'lesson', step, current: true, task }
        const mini = message({ ...input, mini: true })
        const pwa = message(input)
        assert.equal(mini.text, pwa.text)
        assert.equal(mini.task, task)
        assert.equal(pwa.task, task)
        assert.match(mini.hint, /Пройти тест шага/)
        assert.match(pwa.hint, /Начать тест/)
        assert.match(message({ ...input, current: false }).hint, /текущему шагу/)
        prompts.add(pwa.text)
      }
    }
  }
  assert.equal(step, 30)
  assert.equal(prompts.size, 30)
  for (const invalid of [0, 31, 1.5, undefined]) assert.equal(message({ kind: 'lesson', step: invalid }), null)
})

test('the reward is reserved for saved steps, including season ends and a sparse final step', () => {
  for (const kind of ['wrong', 'error', 'retry', 'lesson']) {
    assert.notEqual(message({ kind, step: 8 }).pose, 'star')
  }
  for (const step of [6, 14, 22]) {
    const saved = message({ kind: 'saved', step, graduated: true })
    assert.equal(saved.pose, 'star')
    assert.match(saved.text, /куратору/)
    assert.doesNotMatch(saved.text, /открыт/)
  }
  assert.doesNotMatch(message({ kind: 'saved', step: 30, graduated: true }).text, /куратору|все 30/i)
  assert.equal(message({ kind: 'wrong', step: 8, answer: 'test' }).answer, 'test')
})

test('Telegram lesson sheets pass the current platform and actual task and clear the guide on locked lessons', () => {
  const source = html.slice(html.indexOf('function openLessonSheet('), html.indexOf('// ── Lesson content from PROGRAM_CONTENT'))
  const nodes = new Map()
  const ctx = {
    document: { getElementById(id) {
      if (!nodes.has(id)) nodes.set(id, { addEventListener() {}, replaceChildren() { this.state = undefined } })
      return nodes.get(id)
    } },
    U: { serverHydrated: true, isActive: true }, nurImages: { sprite: 'test' },
    haptic() {}, t: s => s, openSheet() {}, _getLessonContent() {},
    _renderLessonContent: () => '', _renderTasksHtml: () => '',
    weekToLevelIndex: () => ({ level: 'Б', levelWeekIndex: 8 }),
    getWeekTasks: () => ['Моя практика'], renderTraveller: (host, _, state) => { host.state = state },
  }
  vm.runInNewContext(source, ctx)
  ctx.openLessonSheet({}, false, true, false, 14)
  const host = nodes.get('sl-traveller')
  assert.equal(host.state.step, 14)
  assert.equal(host.state.task, 'Моя практика')
  assert.match(message(host.state).hint, /Пройти тест шага/)
  ctx.openLessonSheet({}, true, false, false, 1)
  assert.match(message(host.state).hint, /текущему шагу/)
  ctx.openLessonSheet({}, false, false, true, 15)
  assert.equal(host.state, undefined)
})

test('Telegram matches all server quiz questions and correct options for the three skills', () => {
  const start = html.indexOf('const STEP_TESTS =')
  const quizzes = vm.runInNewContext(html.slice(start, html.indexOf('function getStepTest(', start)) + '\nSTEP_TESTS')
  for (const level of ['А','Б','В','Г']) {
    const canonical = JSON.parse(read('../pwa_api/content/quiz_' + level + '.json'))
    canonical.forEach((lesson, index) => {
      for (const skill of ['I','II','III']) {
        assert.deepEqual(JSON.parse(JSON.stringify(quizzes[level][index + 1][skill])), lesson[skill])
      }
    })
  }
})
