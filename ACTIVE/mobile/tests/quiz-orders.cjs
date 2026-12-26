const {test} = require('node:test')
const assert = require('node:assert/strict')
const fs = require('fs')
const vm = require('node:vm')
const helpers = fs.readFileSync(__dirname + '/../src/guide/lessonHelp.js', 'utf8')
const order = vm.runInNewContext(helpers.replaceAll('export function ', 'function ') + '\nquizOrders')

test('each quiz uses three distinct correct slots, preserving canonical answers on retry', () => {
  for (const level of ['А','Б','В','Г']) {
    const weeks = JSON.parse(fs.readFileSync(__dirname+'/../../pwa_api/content/quiz_'+level+'.json'))
    for (const week of weeks) for (const questions of Object.values(week)) {
      const original = JSON.stringify(questions)
      for (let run = 0; run < 8; run++) {
        const positions = order(questions).map((ids,i) => {
          assert.deepEqual([...ids].sort(), [0,1,2,3])
          return ids.indexOf(questions[i].correct)
        })
        assert.equal(new Set(positions).size, 3)
      }
      assert.equal(JSON.stringify(questions), original)
    }
  }
})
