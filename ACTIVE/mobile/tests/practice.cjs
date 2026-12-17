const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')

const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8')
const guide = file => read('src/guide/' + file)
const prompts = guide('practicePrompts.js').replace('export const ', 'const ')
const rewards = guide('rewards.js').replaceAll('export function ', 'function ').replace('export const ', 'const ')
const journey = guide('journey.js').replace("import { renderRewards, travellerRank } from './rewards.js'", '').replaceAll('export function ', 'function ').replace('export const ', 'const ')
const renderer = guide('practice.js')
  .replace("import { rankNotice, rewardStyles, travellerRank } from './rewards.js'", '')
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
  assert.ok(inline.includes(rewards))
  assert.doesNotMatch(rewards, /localStorage|fetch\(|\.post\(|trackerRequest|week-ack/)
  assert.doesNotMatch(journey, /localStorage|fetch\(|\.post\(|trackerRequest|week-ack/)
  assert.doesNotMatch(renderer, /localStorage|fetch\(|week-ack|trackerRequest|innerHTML\s*=\s*draft/)
  const web = guide('GuideEntry.web.tsx').split('export function PracticeEntry')[1].split('export function Traveller')[0]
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

const { travellerRank, rankNotice } = vm.runInNewContext(inline + '\n;({travellerRank, rankNotice})')
test('the traveller levels up on distinct days with retained results, independently of course credits', () => {
  for (const [days, level, remaining] of [[0,1,1],[1,2,2],[2,2,1],[3,3,4],[6,3,1],[7,4,7],
    [13,4,1],[14,5,16],[29,5,1],[30,6,0],[150,6,0]]) {
    const rank = travellerRank(Object.freeze({ days, steps: 30 }))
    assert.equal(rank.level, level)
    assert.equal(rank.remaining, remaining)
    assert.ok(rank.percent >= 0 && rank.percent <= 100)
    assert.equal(Boolean(rank.next), level < 6)
  }
  for (const days of [-1, 1.5, '3', undefined]) assert.equal(travellerRank({ days }), null)
  assert.equal(travellerRank(null), null)
})
test('only a confirmed new day reaching a milestone announces a reward', () => {
  for (const n of [1,3,7,14,30]) {
    assert.match(rankNotice({days:n-1},{days:n},'done'), /data-unlocked/)
    assert.equal(rankNotice({days:n},{days:n},'done'), '')
    assert.equal(rankNotice({days:n-1},{days:n},'stuck'), '')
    assert.equal(rankNotice({days:n-1},{days:n},'continuing'), '')
  }
  assert.equal(rankNotice({days:1},{days:2},'done'), '')
  assert.equal(rankNotice({days:0},{days:7},'done'), '')
  assert.equal(rankNotice(undefined,{days:1},'done'), '')
})

test('life results compare only real outcomes on two distinct dates, even after a step change', () => {
  const { personalResults } = vm.runInNewContext(inline + '\n;({personalResults})')
  const result = (date, answer, step) => Object.freeze({date, answer, status:'done', step})
  const latest = result('2026-12-17', '<text>', 9)
  const first = result('2026-12-12', 'Результат', 7)
  const rows = Object.freeze([entry('2026-12-17'), latest, result('2026-12-17', 'Второй шаг', 8),
    result('2026-12-16', 'Запись', 8), first, result('2026-12-11', '  ', 6)])
  assert.deepEqual([...personalResults(rows)], [first, latest])
  assert.deepEqual([...personalResults(rows.slice(0,3))], [latest])
  assert.equal(personalResults([entry('2026-12-17')]).length, 0)
})
