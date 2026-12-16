const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')

const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8')
const guide = file => read('src/guide/' + file)
const prompts = guide('practicePrompts.js').replace('export const ', 'const ')
const renderer = guide('practice.js')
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
  assert.doesNotMatch(renderer, /localStorage|fetch\(|week-ack|trackerRequest|innerHTML\s*=\s*draft/)
  const web = guide('GuideEntry.web.tsx').split('export function PracticeEntry')[1].split('export function Traveller')[0]
  const mini = html.split('function syncPracticeHome()')[1].split('function initHome()')[0]
  for (const host of [web, mini]) {
    assert.match(host, /mountPractice\(/)
    assert.deepEqual(host.match(/\/mobile\/[a-z-]+/g), ['/mobile/practice'])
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
