const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')

const read = name => fs.readFileSync(path.resolve(__dirname, '..', name), 'utf8')
const html = read('../miniapp.html')
const code = read('src/guide/learningGuide.js').replaceAll('export function ', 'function ')
const inline = html.split('<!-- BEGIN NUR')[1].split('<!-- END NUR')[0].split('<script>')[1].split('</script>')[0]

test('Telegram and PWA share a plain guide with no character, portrait or external assets', () => {
  assert.ok(inline.includes(code), 'Run python3 ACTIVE/miniapp/sync_guide.py')
  assert.doesNotMatch(html, /id="ob-overlay"/)
  assert.equal(html.match(/id="nur-entry"/g).length, 1)
  for (const source of [html, read('../miniapp/index.html'), read('../miniapp/src/i18n.js'),
    read('src/guide/GuideEntry.web.tsx'), read('src/screens/MuhasabaScreen.tsx')]) {
    assert.doesNotMatch(source, /Джарвас|jarvas|jarwas|جروَاس|nurImages|jp-avatar|nur-figure|traveller/i)
  }
  assert.doesNotMatch(inline, /<img\b|url\(|data:image\//i)
})

function fixture(platform, initialStep = 1, storage) {
  const nodes = []
  const writes = []
  const visits = []
  let currentStep = initialStep
  function node(tag) {
    const children = new Map()
    return {
      tag, isConnected: true, attributes: {}, focus() {},
      setAttribute(key, value) { this.attributes[key] = value },
      removeAttribute(key) { delete this.attributes[key] },
      appendChild(item) { nodes.push(item) },
      remove() { nodes.splice(nodes.indexOf(this), 1) },
      querySelector(key) {
        if (!children.has(key)) children.set(key, node(key))
        return children.get(key)
      },
      querySelectorAll(key) {
        assert.equal(key, '[data-page]')
        return [0, 1, 2, 3].map(i => this.querySelector('[data-page="' + i + '"]'))
      },
      addEventListener(name, fn) { this[name] = fn },
      press(go) { this.click({ target: { closest: () => ({ dataset: { go } }) } }) },
    }
  }
  const document = { head: node('head'), body: node('body'), createElement: node }
  const localStorage = storage || { getItem() {}, setItem(...args) { writes.push(args) } }
  const mount = vm.runInNewContext(code + '\nmountLearningGuide', { document, localStorage })
  const guide = mount(node('host'), {
    platform, getLesson: () => currentStep ? { step: currentStep, title: '<b>lesson</b>' } : null,
    openLesson: () => visits.push('lesson'), openList: () => visits.push('list'),
  })
  return {
    mountTab() {
      const start = vm.runInNewContext(code + '\nmountHowTo', { document })
      return start(node('host'), platform, () => visits.push('list'))
    },
    ...guide, writes, visits, nodes, setStep(step) { currentStep = step },
    launch: nodes.find(n => n.tag === 'button'), dialog: () => nodes.find(n => n.tag === 'dialog'),
  }
}

for (const platform of ['miniapp', 'pwa']) {
  test(platform + ' rehearses a task and a quiz locally, with back, retry and replay', () => {
    const guide = fixture(platform)
    const unmount = guide.mountTab()
    const root = guide.nodes.find(n => n.tag === 'section')
    const get = key => root.querySelector(key)
    const tap = how => root.click({ target: { closest: () => ({ dataset: { how } }) } })
    const checked = () => get('[data-how="mark"]').attributes['aria-checked']
    assert.equal(get('h2').textContent, 'Прочитайте урок')
    assert.equal(get('[data-how="back"]').hidden, true)
    tap('next')
    assert.equal(checked(), 'false')
    tap('mark')
    assert.equal(checked(), 'true')
    tap('mark')
    assert.equal(checked(), 'false')
    tap('mark')
    tap('next')
    assert.match(get('.how-instruction').textContent, platform === 'miniapp'
      ? /Пройти тест шага.*Показать результат/ : /Начать тест.*Завершить шаг/)
    tap('balance')
    assert.match(get('[role="status"]').textContent, /Попробуйте/)
    tap('tracker')
    assert.match(get('[role="status"]').textContent, /Верно/)
    assert.equal(get('[data-how="balance"]').attributes['aria-pressed'], 'false')
    tap('back')
    assert.equal(checked(), 'true')
    const go = page => root.click({ target: { closest: () => ({ dataset: { page } }) } })
    go('3')
    assert.match(get('.how-instruction').textContent, /2 верных ответа из 3/)
    assert.equal(get('[data-how="lessons"]').textContent, 'Показать ещё раз')
    tap('lessons')
    assert.equal(get('[data-page="0"]').attributes['aria-current'], 'step')
    go('1')
    assert.equal(checked(), 'false')
    go('2')
    assert.equal(get('[role="status"]').textContent, '')
    assert.deepEqual(guide.visits, [])
    assert.deepEqual(guide.writes, [])
    tap('next')
    tap('next')
    assert.deepEqual(guide.visits, ['list'])
    unmount()
    assert.ok(!guide.nodes.includes(root))
  })

  test(platform + ' explains the real controls, opens the current lesson and remembers dismissal only', () => {
    const guide = fixture(platform)
    guide.offer()
    guide.offer()
    const dialog = guide.dialog()
    assert.ok(dialog)
    assert.equal(guide.nodes.filter(n => n.tag === 'dialog').length, 1)
    assert.equal(dialog.innerHTML.match(/<li>/g).length, 4)
    assert.match(dialog.innerHTML, /Трекер.*задания/)
    assert.match(dialog.innerHTML, /2 верных ответа из 3/)
    assert.match(dialog.innerHTML, /Мой прогресс/)
    assert.match(dialog.innerHTML, platform === 'miniapp' ? /Пройти тест шага/ : /Начать тест.*Завершить шаг/)
    assert.doesNotMatch(dialog.innerHTML, platform === 'miniapp' ? /Начать тест/ : /Пройти тест шага/)
    assert.doesNotMatch(dialog.innerHTML, /<b>lesson/)
    assert.equal(dialog.querySelector('.nur-next').textContent, 'Открыть шаг 1')
    assert.deepEqual(guide.writes, [])
    dialog.press('next')
    assert.deepEqual(guide.visits, ['lesson'])
    assert.deepEqual(guide.writes, [['iq_nur_intro_v1_' + platform, '1']])
    guide.offer()
    assert.equal(guide.dialog(), undefined)
    guide.launch.click()
    guide.dialog().press('list')
    assert.deepEqual(guide.visits, ['lesson', 'list'])
    guide.destroy()
    assert.deepEqual(guide.nodes, [])
  })

  test(platform + ' has manual help later and no shortcut to a revoked or changed lesson', () => {
    const guide = fixture(platform, 14)
    guide.offer()
    assert.equal(guide.dialog(), undefined)
    guide.launch.click()
    assert.equal(guide.dialog().querySelector('.nur-next').textContent, 'Открыть шаг 14')
    guide.setStep(null)
    guide.dialog().press('next')
    assert.deepEqual(guide.visits, ['list'])
    guide.launch.click()
    assert.doesNotMatch(guide.dialog().innerHTML, /data-go="next"/)
    guide.dialog().press('skip')
    assert.deepEqual(guide.visits, ['list'])
    guide.launch.click()
    guide.destroy()
    assert.equal(guide.writes.length, 2)
  })

  test(platform + ' keeps replay after earlier dismissal or denied browser storage', () => {
    for (const denied of [false, true]) {
      const keys = []
      const guide = fixture(platform, 1, {
        getItem(key) { keys.push(key); if (denied) throw Error('blocked'); return '1' },
        setItem() { if (denied) throw Error('blocked') },
      })
      guide.offer()
      guide.offer()
      assert.deepEqual(keys, ['iq_nur_intro_v1_' + platform])
      assert.equal(guide.dialog(), undefined)
      guide.launch.click()
      guide.dialog().cancel({ preventDefault() {} })
      assert.equal(guide.dialog(), undefined)
      assert.deepEqual(guide.visits, [])
      guide.destroy()
    }
  })
}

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

test('the instructions have no access to the tracker, quiz submission or account storage', () => {
  assert.doesNotMatch(code, /\b(?:fetch|api|trackerRequest|lsSet|sendData|weekAck|trackerPending|XMLHttpRequest)\b/)
  assert.deepEqual(code.match(/localStorage\..*?\)/g).sort(), [
    'localStorage.getItem(seenKey)', "localStorage.setItem(seenKey, '1')",
  ])
})
