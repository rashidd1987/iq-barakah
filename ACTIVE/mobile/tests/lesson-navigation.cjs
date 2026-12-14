const assert = require('node:assert/strict')
const fs = require('node:fs')
const { test } = require('node:test')
const ts = require('typescript')

function load(name, dependencies = {}) {
  const source = fs.readFileSync(__dirname + '/../src/' + name + '.ts', 'utf8')
  const js = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText
  const exports = {}
  new Function('exports', 'require', js)(exports, id => dependencies[id])
  return exports
}
const weeks = load('data/weeks')
const { lessonParams, lessonRoute, listRoute, firstLessonLink } =
  load('navigation/lessons', { '../data/weeks': weeks })

test('global steps select the original level and week without changing the current lesson', () => {
  assert.deepEqual(lessonParams(1), { level: 'А', week: 1, globalWeek: 1 })
  assert.deepEqual(lessonParams(14), { level: 'Б', week: 8, globalWeek: 14 })
  for (let number = 1; number <= 30; number++) {
    const { level, week } = lessonParams(number)
    assert.equal(weeks.globalWeekIndex(level, week), number)
  }
  for (const n of [0, -1, 1.1, 31, NaN]) assert.throws(() => lessonParams(n), RangeError)
})

test('the link opens only step 1 in reading mode, including after a launch retry', () => {
  for (const query of ['?step=1', '?__iqb_retry=1&step=1&autoStartQuiz=true']) {
    assert.deepEqual(firstLessonLink(query), lessonRoute(lessonParams(1)))
  }
  for (const query of ['', '?step=0', '?step=14', '?step=1&step=2', '?step=1.5']) {
    assert.equal(firstLessonLink(query), undefined)
  }
})

test('lesson and quiz entry keep the list underneath and All Steps returns to it', async () => {
  const { StackRouter, CommonActions } = await import('@react-navigation/routers')
  const options = { routeNames: ['LessonsList', 'LessonDetail'], routeParamList: {}, routeGetIdList: {} }
  const router = StackRouter({ initialRouteName: 'LessonsList' })
  for (const params of [lessonParams(14), { ...lessonParams(14), autoStartQuiz: true }]) {
    const target = lessonRoute(params)
    assert.equal(target.initial, false)
    const list = router.getInitialState(options)
    const detail = router.getStateForAction(list, CommonActions.navigate(target.screen, target.params), options)
    assert.deepEqual(detail.routes.map(r => r.name), ['LessonsList', 'LessonDetail'])
    assert.deepEqual(detail.routes[1].params, params)
    const back = listRoute()
    const result = router.getStateForAction(detail, CommonActions.navigate(back.screen, undefined, { pop: back.pop }), options)
    assert.equal(result.index, 0)
    assert.deepEqual(result.routes.map(r => r.key), [list.routes[0].key])
  }
})
