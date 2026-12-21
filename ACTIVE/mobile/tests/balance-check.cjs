const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const path = require('node:path')

const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8')
const code = read('src/guide/balanceCheck.js').replaceAll('export function ', 'function ')
const html = read('../miniapp.html')
const { balanceReport, balanceResult } = vm.runInNewContext(code + '\n;({balanceReport, balanceResult})')
const all = (a, b) => Array.from({ length: 8 }, () => [a, b])

test('both clients use one read-only check, with one question pair for each existing wheel key', () => {
  assert.ok(html.includes(code))
  assert.doesNotMatch(code, /\b(fetch|trackerRequest|saveWheel|localStorage|sessionStorage|sendData|api|weekAck)\b/)
  const report = balanceReport(all(3, 4))
  const keys = Array.from(read('src/utils/wheel.ts').matchAll(/\{ key: '([^']+)'/g), m => m[1])
  assert.deepEqual(Array.from(report, r => r.key), keys)
  assert.equal(report.length, 8)
  assert.deepEqual(Array.from(report, r => r.name), ['Вера', 'Намаз', 'Семья', 'Здоровье', 'Финансы', 'Знание', 'Нрав', 'Община'])
  assert.doesNotMatch(balanceResult(report, -1), /Ахляк|Иман|Умма/)
  assert.equal(new Set(report.flatMap(r => r.questions.map(q => q[0]))).size, 16)
})

test('scores are monotone on the wheel scale and the suggested action follows the lower answer', () => {
  assert.equal(balanceReport(all(1, 1))[0].score, 1)
  assert.equal(balanceReport(all(5, 5))[0].score, 10)
  for (let a = 1; a <= 5; a++) {
    let last = 0
    for (let b = 1; b <= 5; b++) {
      const input = all(a,b)
      const report = balanceReport(input)
      assert.deepEqual(input, all(a,b))
      for (const row of report) {
        assert.ok(Number.isInteger(row.score) && row.score >= last && row.score <= 10)
        assert.equal(row.action, row.questions[a > b ? 1 : 0][1])
      }
      last = report[0].score
    }
  }
})

test('skips never receive a default score or generate an incomplete wheel draft', () => {
  for (const value of [null, undefined, NaN, 0, 6, '3', 2.5]) {
    const report = balanceReport(all(value, 4))
    assert.ok(report.every(r => r.score === null && r.action === null))
    assert.match(balanceResult(report, -1), /Пока нет оценок/)
  }
  const data = all(5, 5)
  data[1] = [null, null]
  data[4] = [1, 2]
  const report = balanceReport(data)
  const result = balanceResult(report, -1)
  assert.match(result, /7 из 8 сфер/)
  assert.ok(result.includes(report[4].action))
  assert.ok(balanceResult(report, 0).includes(report[0].action))
  assert.match(result, /data-bc="missing"/)
  assert.doesNotMatch(result, /data-bc="transfer"/)
  const even = balanceResult(balanceReport(all(3,3)), -1)
  assert.match(even, /одинаковый результат/)
  assert.match(even, /data-bc="transfer"/)
})
