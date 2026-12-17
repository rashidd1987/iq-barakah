const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')

const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8')
const guide = file => read('src/guide/' + file)
const prompts = guide('practicePrompts.js').replace('export const ', 'const ')
const journey = guide('journey.js').replaceAll('export function ', 'function ').replace('export const ', 'const ')
const renderer = guide('practice.js')
  .replace("import { showJourney, journeyStyles } from './journey.js'", '')
  .replace("import { practicePrompts } from './practicePrompts.js'", '')
  .replaceAll('export function ', 'function ')
const html = read('../miniapp.html')
const inline = html.split('<!-- BEGIN NUR')[1].split('<!-- END NUR')[0].split('<script>')[1].split('</script>')[0]
const { practiceWeek, practicePrompts } = vm.runInNewContext(inline + '\n;({practiceWeek, practicePrompts})')
const snapshot = entries => practiceWeek({ today: '2027-01-03', step: 22, skill: 'II', entries })
const entry = (date, overrides) => ({ date, step: 22, skill: 'II', status: 'stuck', reason: 0, ...overrides })

test('both clients use the same practice renderer and private endpoint', () => {
  assert.ok(inline.includes(prompts))
  assert.ok(inline.includes(renderer))
  assert.ok(inline.includes(journey))
  assert.doesNotMatch(journey, /localStorage|fetch\(|\.post\(|trackerRequest|week-ack/)
  assert.doesNotMatch(renderer, /localStorage|fetch\(|week-ack|trackerRequest|innerHTML\s*=\s*draft/)
  const web = guide('GuideEntry.web.tsx').split('export function PracticeEntry')[1].split('export function LessonHelp')[0]
  const mini = html.split('function syncPracticeHome()')[1].split('function initHome()')[0]
  for (const host of [web, mini]) {
    assert.match(host, /mountPractice\(/)
    assert.deepEqual(host.match(/\/mobile\/[a-z-]+/g).sort(), ['/mobile/journey', '/mobile/practice'])
  }
})

test('all 30 lessons have two different actions and two distinct reasons with advice', () => {
  const titles = [...read('src/data/weeks.ts').matchAll(/num: '(\d+)', title: "([^"]+)"/g)]
  assert.equal(titles.length, 30)
  assert.equal(practicePrompts.length, titles.length)
  const actions = new Set()
  for (const [i, topic] of practicePrompts.entries()) {
    assert.equal(+titles[i][1], i + 1)
    assert.ok(titles[i][2].startsWith(topic.title), topic.title)
    assert.ok(topic.question.endsWith('?'))
    assert.equal(topic.actions.length, 2)
    for (const action of topic.actions) {
      assert.ok(action.length > 15 && action.length <= 300)
      actions.add(action)
    }
    assert.equal(topic.barriers.length, 2)
    for (const [reason, advice] of topic.barriers) {
      assert.ok(reason && advice.length > 20 && advice.length <= 300)
    }
    assert.notEqual(topic.barriers[0][0], topic.barriers[1][0])
    assert.notEqual(topic.barriers[0][1], topic.barriers[1][1])
  }
  assert.equal(actions.size, 60)
})

test('seven Moscow dates cross a year boundary and do not invent reports for skipped days', () => {
  const rows = [
    entry('2026-12-27'), entry('2026-12-28'), entry('2027-01-04'),
    entry('2027-01-02', { status: 'done', reason: null, step: 21 }),
    entry('2027-01-03', { status: 'continuing', reason: null }),
  ]
  const w = snapshot(rows)
  assert.equal(w.start, '2026-12-28')
  assert.equal(w.entries.length, 3)
  assert.deepEqual({ ...w.totals }, { done: 1, continuing: 1, stuck: 1 })
  assert.equal(w.current, rows[4])
  assert.equal(w.previous, rows[1])
  assert.equal(w.repeated, null)
  const empty = snapshot([])
  assert.equal(empty.entries.length, 0)
  assert.equal(empty.repeated, null)
})

test('carry-over respects step and skill, weekly observations require distinct dates for the same reason', () => {
  const rows = [
    entry('2027-01-03', { step: 21 }), entry('2027-01-03', { skill: 'III' }),
    entry('2027-01-02', { reason: 1 }), entry('2027-01-01', { step: 20 }),
  ]
  assert.equal(snapshot(rows).current, undefined)
  assert.equal(snapshot(rows).previous, rows[2])
  assert.equal(snapshot(rows).repeated, null)
  rows.push(entry('2027-01-03'))
  assert.equal(snapshot(rows).repeated, null)
  rows.push(entry('2026-12-28', { status: 'done' }))
  const w = snapshot(rows)
  assert.equal(w.repeated.reason, 0)
  assert.deepEqual([...w.repeated.dates], ['2027-01-03', '2026-12-28'])
})

const { mapProgress, mapSeries, mapBalance } = vm.runInNewContext(inline + '\n;({mapProgress, mapSeries, mapBalance})')
test('journey counts unique credits in their own stages independently of position', () => {
  const completed = Object.freeze([1, 1, 6, 8, 16, 23, 30, 999, -1, 1.1, '2'])
  const { passed, percent, stages } = mapProgress({ step: 22, completed })
  assert.deepEqual([...passed], [1,6,8,16,23,30])
  assert.deepEqual(Array.from(stages, s => s.count), [2,1,1,2])
  assert.equal(percent, 20)
  const all = stages.flatMap(s => s.steps)
  assert.deepEqual([...all], Array.from({length: 30}, (_, i) => i + 1))
  assert.equal(mapProgress({completed: all}).percent, 100)
  assert.equal(mapProgress({completed: []}).percent, 0)
})
test('journey compares seven pairs of days without adding practices or reflections to checks', () => {
  const days = Array.from({length: 14}, () => ({}))
  assert.equal(mapSeries(days, 'all').peak, 1)
  days[6] = {tasks: 2, continuing: 3, done: 1}
  days[7] = {daily: 1, namaz: 2}
  days[13] = {weekly: 1, onetime: 1, tasks: 4, reflections: 5, stuck: 1}
  const series = mapSeries(days, 'all')
  assert.equal(series.before, 2)
  assert.equal(series.sum, 9)
  assert.equal(series.peak, 6)
  assert.deepEqual([...series.now], [3,0,0,0,0,0,6])
  assert.equal(mapSeries(days, 'stuck').sum, 1)
  assert.equal(mapSeries(days, 'reflections').sum, 5)
})
test('balance preserves missing ratings on either observation', () => {
  assert.ok(mapBalance([]).every(row => row.score === null && row.before === null))
  const rows = mapBalance([{scores: {Намаз: 10, Семья: 0}}, {scores: {Намаз: 1, Семья: 5, Умма: 11}}])
  assert.equal(rows.length, 8)
  assert.deepEqual({...rows[1]}, {key: 'Намаз', score: 10, before: 1})
  assert.deepEqual({...rows[2]}, {key: 'Семья', score: null, before: 5})
  assert.equal(rows[7].before, null)
})

test('weekly review counts dates once and only pairs written results for one step and skill', () => {
  const done = (date, answer, extra) => entry(date, { status: 'done', reason: null, answer, ...extra })
  const rows = Object.freeze([
    done('2027-01-03', '   '),
    entry('2027-01-03', { status: 'continuing', next: 'План' }),
    done('2027-01-02', 'Второй результат'),
    done('2027-01-02', 'Другой урок', { step: 20 }),
    done('2026-12-30', 'Первый результат'),
    done('2026-12-29', 'Другой уровень', { skill: 'I' }),
    done('2026-12-28', 'Ещё один урок', { step: 19 }),
    done('2026-12-27', 'За пределами недели'),
  ].map(Object.freeze))
  const w = snapshot(rows)
  assert.equal(w.dates.size, 5)
  assert.equal(w.entries.length, 7)
  assert.equal(w.first, rows[4])
  assert.equal(w.latest, rows[2])
  assert.equal(snapshot([rows[2], rows[3], rows[5], rows[6]]).first, undefined)
  assert.equal(snapshot([rows[0], rows[1]]).latest, undefined)
  assert.equal(snapshot([]).dates.size, 0)
})

test('private text is shown as text in the journal only, with no storage calls during review', async () => {
  const entries = [
    entry('2027-01-03', { status: 'done', reason: null, answer: '<img src=x>', next: 'Завтра & послезавтра' }),
    entry('2027-01-01', { status: 'done', reason: null, answer: 'Первый итог' }),
  ]
  function node() {
    return {
      innerHTML: '', querySelector: () => body, setAttribute() {}, focus() {}, remove() {}, replaceChildren() {},
      appendChild(item) { this.child = item },
      addEventListener(name, fn) { this[name] = fn }, removeEventListener() {},
    }
  }
  const body = node()
  const host = node()
  const document = Object.assign(node(), { body: node(), getElementById() { return true }, createElement: node })
  const mount = vm.runInNewContext(inline + '\nmountPractice', { document, window: node() })
  const calls = []
  const instance = mount(host, {
    step: 22, skill: 'II',
    request: async value => {
      calls.push(value)
      return { active: true, step: 22, skill: 'II', today: '2027-01-03', entries }
    },
  })
  await new Promise(resolve => setImmediate(resolve))
  const shell = host.child
  assert.match(shell.innerHTML, /Посмотреть итог/)
  assert.doesNotMatch(shell.innerHTML, /Первый итог|Завтра|img src/)
  await shell.click({ target: { closest: () => ({ dataset: { practice: 'week' } }) } })
  assert.match(body.innerHTML, /Что получилось/)
  assert.match(body.innerHTML, /Первый итог.*&lt;img src=x&gt;/s)
  assert.doesNotMatch(body.innerHTML, /<img/)
  assert.match(body.innerHTML, /Завтра &amp; послезавтра/)
  assert.deepEqual(calls, [undefined, undefined])
  instance.destroy()
})
