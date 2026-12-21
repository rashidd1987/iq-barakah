const { test } = require('node:test')
const assert = require('node:assert/strict')
const vm = require('node:vm')
const fs = require('node:fs')
const path = require('node:path')
const ts = require('typescript')
const colors = require('../src/theme/linen.json')

const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8')
const html = read('../miniapp.html')
function load(file, imports = {}) {
  const { outputText } = ts.transpileModule(read('src/' + file), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  })
  const exports = {}
  vm.runInNewContext(outputText, { exports, require: key => imports[key] })
  return exports
}
const wheel = load('utils/wheel.ts')
const { drawWheel } = load('components/drawWheel.web.ts', { '../utils/wheel': wheel })
const labels = wheel.SECTORS.map(s => s.key)

test('empty, partial and invalid wheel data cannot shift scores between sectors', () => {
  assert.deepEqual(Object.values(wheel.wheelScores(null)), Array(8).fill(5))
  const partial = wheel.wheelScores({ Умма: 1, Намаз: 10, unknown: 7 })
  assert.deepEqual(Object.values(partial), [5,10,5,5,5,5,5,1])
  for (const bad of [undefined, [], false, ...[0, 11, 1.1, NaN].map(n => ({ Намаз: n }))]) {
    assert.throws(() => wheel.wheelScores(bad), /Invalid/)
  }
})

function trace() {
  const calls = []
  const ctx = new Proxy({}, {
    get: (_, op) => (...args) => calls.push([op, ...args.map(String)]),
    set: (_, prop, value) => { calls.push([prop,value]); return true },
  })
  return { calls, ctx }
}

test('canvas drawing commands match the published Telegram algorithm and sector order', () => {
  const source = html.slice(html.indexOf('const SECTORS = ['), html.indexOf('function buildSliders()'))
  for (const values of [Array(8).fill(5), [1, 2, 3, 4, 7, 8, 9, 10]]) {
    const web = trace(), mini = trace()
    vm.runInNewContext(source + '\nSECTORS.forEach((s,i)=>s.val=values[i]); drawWheel()', {
      document: { getElementById: () => ({ getContext: () => mini.ctx }) },
      getComputedStyle: () => ({ getPropertyValue: token => colors[token.slice(5)] }),
      values,
    })
    drawWheel(web.ctx, Object.fromEntries(labels.map((key, i) => [key, values[i]])), colors)
    assert.equal(web.calls.filter(([op]) => op === 'fillText').length, 16)
    const chartLabels = web.calls.filter(([op]) => op === 'fillText').map(([,label]) => String(label))
    for (const name of ['Вера', 'Нрав', 'Община']) assert.ok(chartLabels.includes(name))
    assert.doesNotMatch(chartLabels.join(' '), /Ахляк|Иман|Умма/)
    assert.deepEqual(web.calls, mini.calls)
  }
})

test('web menu matches miniapp order, keeps profile off the bar and respects handled lesson presses', () => {
  const jsx = (type,props) => ({type,props})
  const TabBar = load('navigation/TabBar.web.tsx', {
    'react/jsx-runtime': { jsx, jsxs: jsx },
    '../context/ThemeContext': { useTheme: () => ({ colors }) },
  }).default
  const source = read('src/navigation/RootNavigator.tsx')
  const routes = Array.from(source.matchAll(/<Tab.Screen\s+name="(\w+)"/g), m => ({ key: m[1], name: m[1] }))
  const unique = routes.filter((r,i) => routes.findIndex(other => other.name === r.name) === i)
  const descriptors = Object.fromEntries(unique.map(r => [r.key, {options:{title:r.name}}]))
  const events = [], opened = []
  const navigation = {
    emit: e => { events.push(e.target); return { defaultPrevented: e.target === 'Lessons' } },
    navigate: name => opened.push(name),
  }
  const bar = TabBar({ state: {routes:unique,index:0}, descriptors, navigation })
  const buttons = Array.from(bar.props.children).filter(Boolean)
  const expected = Array.from(html.matchAll(/class="nb[^"]*" id="nb-(\w+)"/g), m=>m[1])
  assert.deepEqual(expected, ['home','tracker','lessons','wheel','guide'])
  assert.deepEqual(buttons.map(b=>b.props.children[1].toLowerCase()),expected)
  buttons.forEach(b=>b.props.onClick())
  assert.deepEqual(events,['Home','Tracker','Lessons','Wheel','Guide'])
  assert.deepEqual(opened,['Tracker','Wheel','Guide'])
})
