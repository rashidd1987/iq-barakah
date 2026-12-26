const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')

const read = name => fs.readFileSync(path.resolve(__dirname, '..', name), 'utf8')
const html = read('../miniapp.html')
const inline = html.split('<!-- BEGIN NUR')[1].split('<!-- END NUR')[0].split('<script>')[1].split('</script>')[0]

const lessonHelp = read('src/guide/lessonHelp.js').replaceAll('export function ', 'function ')
const message = vm.runInNewContext(lessonHelp + '\nlessonMessage')

test('one shared reflection per step, with the actual practice for each of 90 lesson variants', () => {
  assert.ok(inline.includes(lessonHelp))
  assert.doesNotMatch(lessonHelp, /Джарвас|путник|sprite|background-image|<img/i)
  assert.doesNotMatch(lessonHelp, /\b(?:fetch|weekAck|localStorage|trackerQueue|sendData)\b/)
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
        assert.match(pwa.hint, /Пройти тест шага/)
        assert.match(message({ ...input, current: false }).hint, /текущему шагу/)
        prompts.add(pwa.text)
      }
    }
  }
  assert.equal(step, 30)
  assert.equal(prompts.size, 30)
  for (const invalid of [0, 31, 1.5, undefined]) assert.equal(message({ kind: 'lesson', step: invalid }), null)
})

test('only saved steps get a confirmation, including season ends and a sparse final step', () => {
  for (const kind of ['wrong', 'error', 'retry', 'lesson']) {
    assert.doesNotMatch(message({ kind, step: 8 }).text, /зачтён/)
  }
  for (const step of [6, 14, 22]) {
    const saved = message({ kind: 'saved', step, graduated: true })
    assert.ok(saved.text.startsWith('Шаг ' + step + ' зачтён.'))
    assert.match(saved.text, step === 6 ? /после оплаты/ : /куратору/)
    assert.doesNotMatch(saved.text, /открыт/)
  }
  const final = message({ kind: 'saved', step: 30, graduated: true })
  assert.match(final.text, /Шаг 30 зачтён/)
  assert.doesNotMatch(final.text, /куратору|все 30/i)
  assert.match(message({ kind: 'error', step: 8 }).text, /Повторить сохранение/)
  assert.match(message({ kind: 'retry', step: 8 }).text, /два верных ответа из трёх/)
  assert.equal(message({ kind: 'wrong', step: 8, answer: 'test' }).answer, 'test')
})

function seasonResponse() {
  return Object.fromEntries(['Б','В','Г'].map(level => {
    const lessons = JSON.parse(read('../pwa_api/content/' + level + '.json'))
    const quizzes = JSON.parse(read('../pwa_api/content/quiz_' + level + '.json'))
    return [level, lessons.map(({ text, hadith, tasks }, i) => ({ text, hadith, tasks, quiz: quizzes[i] }))]
  }))
}

function lessonSheet(skill, fullAccess = true) {
  // Load Start from the shipped HTML, then use the real server response installer.
  function node(tag) {
    return {
      tag, children: [], addEventListener() {}, setAttribute() {},
      appendChild(child) { this.children.push(child) },
      replaceChildren() { this.children = []; this.state = undefined },
      set innerHTML(value) { this.replaceChildren(); this.markup = value },
    }
  }
  const elements = new Map()
  const get = id => {
    if (!elements.has(id)) elements.set(id, node('div'))
    return elements.get(id)
  }
  const ctx = {
    document: { getElementById: get, createElement: node },
    U: Object.freeze({ skill, level: fullAccess ? 'Г' : 'А', currentWeek: fullAccess ? 30 : 6, serverHydrated: true, isActive: true }),
    haptic() {}, openSheet() {},
    renderLessonHelp: (host, state) => { host.state = state },
  }
  const section = (start, end) => html.slice(html.indexOf(start), html.indexOf(end, html.indexOf(start)))
  vm.runInNewContext([
    lessonHelp.split("function renderLessonHelp")[0],
    section('const TEXT =', 'const EXTRA_TEXT'),
    "let currentLang = 'ru'",
    section('function t(key)', 'function tf(key'),
    section('const WEEKS =', 'const PHASE_LABELS'),
    section('const PROGRAM_TASKS =', '// --- utils/crm_adapter.js'),
    section('const STEP_TESTS =', 'function getStepTest('),
    section('function installSeasonMaterials(', 'async function syncRealProgress('),
    section('function getWeekTasks(', '// ── Render lessons list'),
    section('function weekToLevelIndex(', '// ── All done celebration'),
    'function open(step, done, current, locked) { openLessonSheet(WEEKS[step - 1], done, current, locked, step) }',
  ].join('\n'), ctx)
  const data = vm.runInNewContext('({quiz: STEP_TESTS, tasks: PROGRAM_TASKS, lessons: PROGRAM_CONTENT})', ctx)
  for (const values of Object.values(data)) assert.deepEqual(Object.keys(values), ['А'])
  if (fullAccess) ctx.installSeasonMaterials(seasonResponse(), {level: 'Г', week: 8})
  return { get, open: ctx.open, data, install: ctx.installSeasonMaterials }
}

test('Telegram renders full PWA lessons and tasks, in order, for 30 steps at every skill', () => {
  const lessons = ['А','Б','В','Г'].flatMap(level => JSON.parse(read('../pwa_api/content/' + level + '.json')))
  assert.equal(lessons.length, 30)
  for (const skill of ['I', 'II', 'III']) {
    const { get, open } = lessonSheet(skill)
    lessons.forEach((lesson, index) => {
      const step = index + 1
      open(step, step < 30, step === 30, false)
      const [quote, article, practice] = get('sl-rows').children
      assert.equal(get('sl-title').textContent, lesson.title.replace(/^Шаг\s+\d+\s*[—–:.-]?\s*/i, ''))
      assert.equal(quote.children.at(-1).textContent, lesson.hadith)
      const paragraphs = lesson.text[skill].split('\n').map(line => line.trim()).filter(Boolean)
      assert.deepEqual(article.children.filter(n => n.tag === 'p').map(n => n.textContent), paragraphs, `step ${step} / ${skill}`)
      const main = step === 22 && skill === 'II' ? 1 : 0
      const tasks = lesson.tasks[skill]
      assert.equal(practice.children[0].textContent, 'Главное задание')
      assert.equal(practice.children[1].textContent, tasks[main])
      const extras = practice.children[2]
      assert.equal(extras.tag,'details')
      assert.deepEqual(extras.children.slice(1).map(row => row.children.at(-1).textContent), tasks.filter((_, i) => i !== main))
      assert.equal(get('sl-lesson-help').state.task, tasks[main])
      assert.equal(get('sl-rows').children.some(el=>el.id === 'sl-test'), step === 30)
      assert.equal(get('sl-jump').hidden, false)
      assert.doesNotMatch(get('sl-btns').markup, /fullbot|в боте/i)
    })
  }
})

test('Telegram lesson sheets clear the guide, lesson and jump target on locked steps', () => {
  const { get, open } = lessonSheet('II')
  open(14, false, true, false)
  const host = get('sl-lesson-help')
  assert.equal(host.state.step, 14)
  assert.match(message(host.state).hint, /Пройти тест шага/)
  open(1, true, false, false)
  assert.match(message(host.state).hint, /текущему шагу/)
  open(15, false, false, true)
  assert.equal(host.state, undefined)
  assert.deepEqual(get('sl-rows').children, [])
  assert.match(get('sl-rows').markup, /Трекере.*Пройти тест шага/)
  assert.doesNotMatch(get('sl-rows').markup, /куратор|самоотчёт|в боте/i)
  assert.equal(get('sl-jump').hidden, true)
  assert.equal(get('sl-jump').onclick, null)
  assert.doesNotMatch(get('sl-btns').markup, /sl-calendar/)
})

test('Telegram matches all server quiz questions and correct options for the three skills', () => {
  const quizzes = lessonSheet('I').data.quiz
  for (const level of ['А','Б','В','Г']) {
    const canonical = JSON.parse(read('../pwa_api/content/quiz_' + level + '.json'))
    canonical.forEach((lesson, index) => {
      for (const skill of ['I','II','III']) {
        assert.deepEqual(JSON.parse(JSON.stringify(quizzes[level][index + 1][skill])), lesson[skill])
      }
    })
  }
})

test('Start never loads seasons, even with stale links or a previous paid session', () => {
  const { get, open, install, data } = lessonSheet('II', false)
  const start = { level: 'А', week: 6 }
  assert.throws(() => install(seasonResponse(), start))
  install({}, start)
  open(7, false, true, false)
  assert.deepEqual(get('sl-rows').children, [])
  assert.match(get('sl-rows').markup, /оплата/)
  install({Б: seasonResponse().Б.slice(0, 1)}, {level: 'Б', week: 1})
  assert.equal(data.lessons.Б.length, 1)
  install({}, start)
  for (const values of Object.values(data)) assert.equal(Object.keys(values.Б).length, 0)
})
