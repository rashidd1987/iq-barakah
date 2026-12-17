// These views read one authenticated server snapshot. Selecting a node or a
// chart changes only the local view, never the learner's position or marks.
import { renderRewards, travellerRank } from './rewards.js'

const mapStages = [
  ['Старт', 1, 6], ['Сезон 1', 7, 14], ['Сезон 2', 15, 22], ['Сезон 3', 23, 30],
]
const mapSpheres = ['Вера (Иман)', 'Намаз', 'Семья', 'Здоровье', 'Финансы', 'Знание', 'Ахляк (нрав)', 'Умма']
const mapMetrics = [
  ['all', 'Все отметки трекера'], ['namaz', 'Намаз'], ['daily', 'Ежедневные'], ['weekly', 'Еженедельные'],
  ['onetime', 'Разовые'], ['tasks', 'Задания'], ['reflections', 'Мухасаба'], ['done', 'Практика · Сделал'],
  ['continuing', 'Практика · Продолжаю'], ['stuck', 'Практика · Застрял'],
]
const shortMapDate = value => /^(\d{4})-(\d{2})-(\d{2})$/.test(value) ? value.slice(8) + '.' + value.slice(5, 7) : ''
const mapCount = n => Number.isSafeInteger(n) && n >= 0 ? n : 0
const mapTotal = numbers => numbers.reduce((sum, n) => sum + n, 0)
const mapDelta = diff => diff > 0 ? '+' + diff : String(diff).replace('-', '−')

export function mapProgress(data) {
  const passed = new Set(data.completed.filter(x => Number.isInteger(x) && x >= 1 && x <= 30))
  const stages = mapStages.map(([title, from, to]) => {
    const steps = Array.from({ length: to - from + 1 }, (_, i) => i + from)
    return { title, steps, count: steps.filter(n => passed.has(n)).length }
  })
  return { passed, stages, percent: Math.round(passed.size * 100 / 30) }
}

export function mapSeries(days, key) {
  const counts = days.map(d => key === 'all'
    ? mapTotal(['namaz', 'daily', 'weekly', 'onetime', 'tasks'].map(k => mapCount(d[k])))
    : mapCount(d[key]))
  const now = counts.slice(7)
  const previous = counts.slice(0, 7)
  return { now, previous, sum: mapTotal(now), before: mapTotal(previous), peak: Math.max(1, ...counts) }
}

export function mapBalance(wheel) {
  function value(index, key) {
    const score = wheel[index]?.scores?.[key]
    return Number.isFinite(score) && score >= 1 && score <= 10 ? score : null
  }
  return mapSpheres.map(key => ({ key, score: value(0, key), before: value(1, key) }))
}

function routeView(data) {
  const rank = travellerRank(data.growth)
  const { passed, stages, percent } = mapProgress(data)
  const stageRows = stages.map(({ title, count, steps }) => {
    const complete = count === steps.length
    return `<div class="jm-stage"><div><strong>${title}</strong>
      <span>${complete ? 'Готово · ' : ''}${count} из ${steps.length}</span></div>
      <div class="jm-nodes" style="--nodes:${steps.length}">${steps.map(n =>
        `<button type="button" data-node="${n}" class="${passed.has(n) ? 'is-passed' : ''}"
          aria-label="Шаг ${n}, ${passed.has(n) ? 'зачтён' : 'без зачёта'}"
          ${data.step === n && data.active ? 'aria-current="step"' : ''}>${n}</button>`
      ).join('')}</div></div>`
  }).join('')
  return `<section class="jm-route">
    <div class="jm-summary"><div class="jm-medal" style="--arc:${percent}%"><b>${percent}%</b></div>
    <div><strong>Зачтено ${passed.size} из 30</strong><p>${passed.size === 30 ? 'Весь путь пройден' :
      (data.active ? 'Текущий шаг ' : 'Позиция в программе · ') + data.step} · Уровень ${data.skill}</p></div></div>
    ${rank ? `<button type="button" class="jr-link" data-rewards>
      <span>Джарвас · ур. ${rank.level}</span><small>Награды ${rank.level - 1} из 5 →</small>
    </button>` : ''}
    <div class="jm-legend"><span>Зачтено</span>${data.active ? '<span>Текущий</span>' : ''}<span>Без зачёта</span></div>
    ${stageRows}
    <div class="jm-detail" role="status"></div>
    <p class="jm-help">Нажмите на номер, чтобы увидеть тему и статус шага.</p>
    <h3>За всё время</h3>
    <div class="jm-lifetime">${[['Отметки заданий', data.tasks], ['Дни в трекере', data.tracker_days],
      ['Самоотчёты', data.reflections]].map(([name, value]) => `<div><b>${mapCount(value)}</b>${name}</div>`).join('')}</div>
  </section>`
}

function activityView(data, metric) {
  const days = data.days
  const { now, previous, sum, before, peak } = mapSeries(days, metric)
  const day = index => shortMapDate(days[index].date)
  const columns = now.map((value, i) => {
    function bar(n) {
      return `<span style="height:${n * 100 / peak}%">${n ? '<b>' + n + '</b>' : ''}</span>`
    }
    return `<div role="img" aria-label="${day(i)} — ${previous[i]}, ${day(i+7)} — ${value}">
      <div class="jm-bars">${bar(previous[i])}${bar(value)}</div>
      <span>${day(i+7)}</span></div>`
  }).join('')
  const stats = mapMetrics.slice(1).map(([key, label]) => {
    const totals = mapSeries(days, key)
    return `<div><span>${label}</span><b>${totals.before}</b><b>${totals.sum}</b></div>`
  }).join('')
  return `<section class="jm-activity">
    <label>Показатель<select data-metric>${mapMetrics.map(([key, label]) =>
      `<option value="${key}" ${metric === key ? 'selected' : ''}>${label}</option>`).join('')}</select></label>
    <div class="jm-summary"><strong>${sum} за 7 дней</strong><span>${before === sum ? 'Без изменений' : mapDelta(sum - before) + ' за неделю'}</span></div>
    <div class="jm-comp"><span>${day(0)} – ${day(6)}</span><span>${day(7)} – ${day(13)}</span></div>
    <div class="jm-plot">${columns}</div>
    <p class="jm-help">${sum + before === 0 ? 'Записей по этому показателю пока нет. ' : ''}Сравнение по дням недели, включая сегодня. Даты по Москве.</p>
    <div class="jm-table"><div><strong>За 7 дней</strong><span>Было</span><span>Сейчас</span></div>${stats}</div>
    <p class="jm-help">В отметки трекера входят только поставленные галочки. Самоотчёты и личная практика считаются отдельно.</p>
  </section>`
}

function balanceView(data) {
  const rows = mapBalance(data.wheel)
  const currentDate = shortMapDate(data.wheel[0]?.date)
  const previousDate = shortMapDate(data.wheel[1]?.date)
  return `<section class="jm-balance"><h3>Колесо жизни</h3>
    <p class="jm-help">${currentDate
      ? 'Ваша самооценка от ' + currentDate + (previousDate ? '. Изменения с предыдущей оценки от ' + previousDate : '. Для сравнения нужна вторая оценка') + '.'
      : 'Сохраните первую оценку в разделе «Колесо жизни». Здесь появятся восемь шкал.'}</p>
    ${rows.map(({ key, score, before }) => {
      const diff = score != null && before != null ? score - before : null
      return `<div class="jm-sphere"><div><strong>${key}</strong>
        <span>${score == null ? 'Нет данных' : score + ' из 10'}${diff == null ? '' :
          ' <b aria-label="Изменение ' + mapDelta(diff) + '">' + (diff ? mapDelta(diff) : '=') + '</b>'}</span></div>
        <div class="jm-gauge" aria-hidden="true"><i style="width:${(score ?? 0)*10}%"></i>
        ${before == null ? '' : `<em style="left:${before*10}%"></em>`}</div>
      </div>`
    }).join('')}
    ${previousDate ? '<p class="jm-help">Золотая черта показывает прошлую оценку.</p>' : ''}
    </section>`
}

// This view has no persistence or navigation callbacks. Its inputs are validated
// numbers, fixed labels and lesson titles from the bundled curriculum.
export function showJourney(container, data, topics, rewards = false) {
  if (!Number.isInteger(data.step) || !topics[data.step - 1] || !['I', 'II', 'III'].includes(data.skill)
      || !Array.isArray(data.days) || data.days.length !== 14 || !Array.isArray(data.completed)
      || !Array.isArray(data.wheel)) throw new Error('Incomplete journey')
  const progress = mapProgress(data)
  const root = document.createElement('div')
  root.className = 'jm'
  root.innerHTML = `<div class="jm-hero"><div><small>Пройдено ${progress.stages.filter(s => s.count === s.steps.length).length} из 4 этапов</small>
    <h2 id="jp-heading" tabindex="-1">Мой прогресс</h2></div><span class="jp-avatar ${progress.passed.size === 30 ? 'jp-star' : ''}" aria-hidden="true"></span></div>
    <div class="jm-nav">${['Путь','Неделя','Баланс','Награды'].map((label, i) =>
      `<button type="button" data-view="${i}">${label}</button>`).join('')}</div><div class="jm-pane"></div>`
  const pane = root.querySelector('.jm-pane')
  const select = n => {
    const status = progress.passed.has(n) ? 'Зачтён' : 'Без зачёта'
    pane.querySelector('.jm-detail').textContent = `Шаг ${n} · ${topics[n - 1].title} · ${status}`
    pane.querySelectorAll('[data-node]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.node === n)))
  }
  const tab = index => {
    root.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.view === index)))
    root.querySelector('.jm-hero').classList.toggle('jr-open', index === 3)
    if (index === 3) renderRewards(pane, data)
    else pane.innerHTML = index === 0 ? routeView(data) : index === 1 ? activityView(data, 'all') : balanceView(data)
    if (!index) select(data.step)
    container.scrollTop = 0
  }
  root.addEventListener('click', e => {
    const btn = e.target.closest('button')
    if (btn?.hasAttribute('data-view')) tab(+btn.dataset.view)
    if (btn?.hasAttribute('data-rewards')) {
      tab(3)
      root.querySelector('[data-view="3"]').focus({ preventScroll: true })
    }
    if (btn?.hasAttribute('data-node')) {
      select(+btn.dataset.node)
      pane.querySelector('.jm-detail').scrollIntoView({ block: 'nearest' })
    }
  })
  root.addEventListener('change', e => {
    if (!e.target.matches('[data-metric]')) return
    pane.innerHTML = activityView(data, e.target.value)
    pane.querySelector('select').focus({ preventScroll: true })
  })
  container.replaceChildren(root)
  tab(rewards ? 3 : 0)
  root.querySelector(rewards ? '[data-view="3"]' : 'h2').focus({ preventScroll: true })
}

export const journeyStyles = `
.iq-practice .jm-home{display:grid;width:100%;grid-template-columns:1fr auto auto;align-items:center;gap:9px;padding:12px 16px 15px;background:#103e31;color:white;border:0;border-radius:0;text-align:left;font-size:15px}
.jm-home span:nth-child(2){font-size:13px;color:#f7de9b;font-weight:500}
.jm-strip,.jm-gauge{display:block;position:relative;height:8px;border-radius:10px;background:#ffffff30;grid-column:1/-1}
.jm-strip i,.jm-gauge i{display:block;border-radius:inherit;height:100%;background:linear-gradient(90deg,#cba454,#ffe8aa)}
.jm-hero,.jm-summary,.jm-stage>div:first-child,.jm-sphere>div:first-child,.jm-legend,.jm-comp{display:flex;align-items:center;justify-content:space-between;gap:8px}
.jm-hero{padding:0 8px 0 20px;background:linear-gradient(90deg,#fff9ec 2%,#fff9ecd6 42%,#fff9ec00 95%),var(--jp-sky) center 60%/cover}
.jm-hero h2{font:600 clamp(24px,7vw,32px)/1.13 Georgia,serif;color:#123e32;margin:4px 0 0;outline:none}
.jm-hero .jp-avatar{width:clamp(80px,24vw,108px)}
.jm-lifetime{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}
.jm-nav{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));margin:10px 12px 0;gap:1px;padding:3px;border-radius:15px;background:#edf2e8}
.iq-practice .jm-nav button{font-size:clamp(12px,3.5vw,14px);border:0;background:none;padding:4px 0}
.iq-practice .jm-nav button[aria-pressed=true]{background:#13503c;color:white;box-shadow:0 2px 4px #132f2224}
.jm-pane{padding:12px 17px 21px;font-size:14px;font-variant-numeric:tabular-nums}
.jm h3{font-size:18px;margin:6px 0}
.jm-summary{padding:12px 16px;border-radius:16px;background:linear-gradient(120deg,#103c32,#19624a);color:white}
.jm-route .jm-summary{justify-content:flex-start;gap:14px}
.jm-summary strong{display:block;font-size:19px}
.jm-summary p,.jm-summary span{margin:2px 0 0;font-size:13px;color:#f9e6b5}
.jm-medal{display:grid;place-items:center;flex:none;width:64px;height:64px;border-radius:100%;background:conic-gradient(#f6d489 var(--arc),#ffffff36 0)}
.jm-medal b{display:grid;place-items:center;background:#124133;border-radius:100%;width:54px;height:54px;color:#ffe5a5;font-size:17px}
.jm-legend,.jm-comp{margin:12px 0 8px;font-size:12px;color:#435b50;justify-content:space-around}
.jm-legend span,.jm-comp span{display:flex;align-items:center;gap:6px}
.jm-legend span:before,.jm-comp span:before{content:"";display:inline-block;width:10px;height:10px;border-radius:50%;background:#156347}
.jm-legend span:nth-child(2):before{background:transparent;box-shadow:0 0 0 2px #bf8e2b}
.jm-legend span:last-child:before{background:#dee5dc;box-shadow:none}
.jm-stage{margin-top:10px}
.jm-stage>div:first-child span,.jm-sphere span{font-size:13px;color:#486753}
.jm-nodes{display:grid;grid-template-columns:repeat(var(--nodes),minmax(0,1fr));margin-top:3px;width:calc(12.5% * var(--nodes));background:linear-gradient(#e2e7dc,#e2e7dc) center/calc(100% - 100% / var(--nodes)) 3px no-repeat}
.iq-practice .jm-nodes button{display:grid;place-items:center;position:relative;margin:auto;width:100%;max-width:46px;height:39px;min-height:0;color:#506357;background:none;border:0;border-radius:10px;font-size:14px;padding:0;isolation:isolate}
.jm-nodes button:after{content:"";position:absolute;z-index:-1}
.jm-nodes button:after{width:min(78%,32px);aspect-ratio:1;background:#e6ebe3;border-radius:50%}
.iq-practice .jm-nodes button.is-passed{color:#fff}
.jm-nodes button.is-passed:after{background:linear-gradient(130deg,#207551,#104432)}
.jm-nodes button[aria-current=step]:after{box-shadow:0 0 0 2px #fffefa,0 0 0 4px #bb892a}
.jm-nodes button[aria-pressed=true]:not([aria-current]):after{box-shadow:0 0 0 2px #fffefa,0 0 0 4px #477f68}
.jm-detail{font-weight:650;margin:11px 0 0;padding:11px 12px;background:#fff5d9;color:#674916;border-radius:12px}
.jm-help{margin:7px 0 13px;font-size:13px;color:#526655}
.jm-lifetime>div{padding:10px 4px;border-radius:12px;text-align:center;font-size:12px;background:#edf4eb}
.jm-lifetime b{display:block;font-size:22px}
.jm-activity label{display:block;font-weight:600;font-size:13px}
.jm-activity select{width:100%;padding:8px 10px;font-size:16px;color:#173f2f;background:white;border:1px solid #c3d3c5;border-radius:12px;height:44px;margin:4px 0 10px}
.jm-comp span:before{border-radius:3px}
.jm-comp span:first-child:before,.jm-bars span:first-child{background:#e3c889}
.jm-plot{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));text-align:center;font-size:11px;padding-top:14px}
.jm-bars{height:100px;border-bottom:1px solid #cad7ca;margin-bottom:5px;background:repeating-linear-gradient(0deg,transparent 0 24px,#ebefe6 24px 25px);display:flex;align-items:flex-end;gap:3px;justify-content:center}
.jm-bars span{width:min(39%,17px);position:relative;border-radius:4px 4px 0 0;background:#186347}
.jm-bars b{position:absolute;top:-16px;left:50%;transform:translateX(-50%);font-size:11px;white-space:nowrap;overflow-wrap:normal}
.jm-table>div{display:grid;grid-template-columns:1fr 16% 19%;padding:7px 0;border-top:1px solid #e7ebe3}
.jm-table>div>:not(:first-child){text-align:right}
.jm-table>div:first-child,.jm-table b:nth-child(2){font-size:13px;color:#576959;font-weight:500}
.jm-sphere{margin:14px 0}
.jm-sphere b{display:inline-block;background:#f7f0dc;color:#715014;border-radius:7px;text-align:center;min-width:32px;padding:1px 4px;margin-left:3px}
.jm-gauge{height:10px;background:#e7ede3;margin:6px 2px 0 0}
.jm-gauge i{background:linear-gradient(90deg,#12513c,#338663)}
.jm-gauge em{position:absolute;top:-3px;height:16px;width:4px;border-radius:2px;background:#cc9a39;box-shadow:0 0 0 1px white;transform:translateX(-50%)}
@media(max-width:365px){
 .iq-practice .jm-home{gap:6px;padding:12px;font-size:14px}.jm-home span:nth-child(2){font-size:12px}
 .jm-hero{padding-left:12px}.jm-hero small{font-size:10px;letter-spacing:.5px}
 .jm-nav{margin:8px 7px 0}.jm-pane{padding:10px 11px 16px;font-size:13px}
 .jm-summary{padding:10px}.jm-summary strong{font-size:16px}.jm-summary span,.jm-summary p{font-size:12px}
 .jm-legend{font-size:11px}.jm-plot,.jm-bars b{font-size:10px}.jm-table>div{grid-template-columns:1fr 15% 22%}
}
`
