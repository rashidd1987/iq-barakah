// One self-assessment for the PWA and the single-file Telegram app.
// Keep the wheel keys stable. A skipped area has no score, even for the chart.
const balanceAreas = [
  {
    key: 'Вера (Иман)', name: 'Вера',
    icon: 'M20.5 14.2A9 9 0 1 1 9.8 3.5 8 8 0 0 0 20.5 14.2ZM17 3v6m-3-3h6',
    questions: [
      ['Перед важным делом вы вспоминали, ради чего его делаете?', 'Перед первым делом утром остановитесь на несколько секунд и сформулируйте намерение.'],
      ['Вы находили время для благодарности Аллаху?', 'Перед сном вспомните один момент дня, за который хотите поблагодарить Аллаха.'],
    ],
  },
  {
    key: 'Намаз', name: 'Намаз',
    icon: 'M3 21h18M5 21v-9h14v9M5 12c0-5 5-5 7-9 2 4 7 4 7 9M9 21v-4a3 3 0 0 1 6 0v4M12 3V1',
    questions: [
      ['Вы заранее оставляли время для намаза в своём расписании?', 'Утром посмотрите на расписание дня и заранее выберите время и место для ближайшего намаза.'],
      ['Во время намаза вам удавалось сосредоточиться?', 'Перед следующим намазом уберите телефон и дайте себе минуту тишины.'],
    ],
  },
  {
    key: 'Семья', name: 'Семья',
    icon: 'M3 11 12 3l9 8M5 10v11h14V10m-7 7-2.6-2.6a1.8 1.8 0 0 1 2.6-2.5 1.8 1.8 0 0 1 2.6 2.5Z',
    questions: [
      ['В разговоре с близкими вы откладывали телефон и слушали внимательно?', 'Сегодня выделите десять минут на разговор с близким человеком без телефона.'],
      ['Вы предлагали близким помощь, когда она была нужна?', 'Спросите у близкого человека, чем вы можете облегчить его день.'],
    ],
  },
  {
    key: 'Здоровье', name: 'Здоровье',
    icon: 'M20.5 5.5a5.5 5.5 0 0 0-8 .5L12 7l-.5-1a5.5 5.5 0 0 0-8-.5C0 9 4 15 12 21c8-6 12-12 8.5-15.5ZM4 12h5l2-3 2 6 2-3h5',
    questions: [
      ['По утрам вы чувствовали, что выспались?', 'Сегодня вечером отложите телефон за полчаса до сна и посмотрите, как вы будете чувствовать себя утром.'],
      ['Вы находили время для движения в удобном для вас темпе?', 'Выберите удобное время для короткой прогулки или другой привычной активности.'],
    ],
  },
  {
    key: 'Финансы', name: 'Финансы',
    icon: 'M20 9V6H5a2 2 0 0 1 0-4h12v4M3 4v14a2 2 0 0 0 2 2h15v-4m1-6h-5a3 3 0 0 0 0 6h5Z M16 13h.2',
    questions: [
      ['Вы понимали, сколько можете потратить до следующего поступления денег?', 'Выделите десять минут, чтобы записать ближайшие обязательные расходы и остаток на неделю.'],
      ['Перед покупкой вы проверяли, вписывается ли она в ваши планы?', 'Перед следующей незапланированной покупкой сделайте паузу и сверьтесь со списком расходов.'],
    ],
  },
  {
    key: 'Знание', name: 'Знание',
    icon: 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1Zm0 0v14',
    questions: [
      ['Вы выделяли время, чтобы узнать что-то полезное?', 'Запланируйте десять минут на чтение или один фрагмент урока.'],
      ['Вы применяли на практике то, что узнали?', 'Выберите одну мысль из последнего урока и попробуйте применить её сегодня.'],
    ],
  },
  {
    key: 'Ахляк (нрав)', name: 'Нрав',
    icon: 'M5 18C0 7 13 6 20 3c1 13-5 19-15 15ZM3 21 15 10m-6 5v-4',
    questions: [
      ['Когда вас что-то задевало, вам удавалось сделать паузу перед ответом?', 'Когда захочется ответить резко, сделайте паузу на один спокойный вдох.'],
      ['Вы выполняли обещания в оговорённый срок?', 'Вспомните одно обещание и запишите, когда вы его выполните.'],
    ],
  },
  {
    key: 'Умма', name: 'Община',
    icon: 'M15 21v-2a6 6 0 0 0-12 0v2m18 0v-2a6 6 0 0 0-4-5.7M9 11a4 4 0 1 0 0-8 4 4 0 1 0 0 8Zm7-8a4 4 0 0 1 0 8',
    questions: [
      ['Вы сами выходили на связь с людьми из своей общины?', 'Напишите человеку из общины, с которым давно не говорили, и узнайте, как у него дела.'],
      ['Когда была возможность, вы помогали кому-то за пределами семьи?', 'Предложите кому-нибудь из знакомых конкретную помощь, которая вам по силам.'],
    ],
  },
]

const balanceScale = ['Никогда', 'Редко', 'Иногда', 'Часто', 'Всегда']

export function balanceReport(answers) {
  return balanceAreas.map((area, i) => {
    const pair = answers[i]
    const complete = [0, 1].every(k => Number.isInteger(pair?.[k]) && pair[k] >= 1 && pair[k] <= 5)
    if (!complete) return { ...area, score: null, action: null }
    const score = Math.round(1 + (pair[0] + pair[1] - 2) * 9 / 8)
    return { ...area, score, action: area.questions[pair[1] < pair[0] ? 1 : 0][1] }
  })
}

function balanceIcon(area) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${area.icon}"/></svg>`
}

function balanceRose() {
  const petals = Array.from({ length: 8 }, (_, i) => `<g transform="rotate(${45 * i})">
    <path d="M0 -85Q57 -37 0 0Q-57 -37 0 -85Z" fill="none" stroke="currentColor"/>
    <path d="M0 -60L12 -31 0 0 -12 -31Z" fill="currentColor" fill-opacity=".14"/>
    <circle cy="-85" r="2.8" fill="currentColor"/></g>`).join('')
  return `<svg class="bc-rose" aria-hidden="true" viewBox="-100 -100 200 200"><circle r="85" stroke="currentColor" opacity=".47" fill="none"/><circle r="67" stroke="currentColor" opacity=".5" fill="none"/>${petals}<circle r="6" fill="currentColor"/></svg>`
}

function balanceButton(action, text, cls = '', disabled = false) {
  return `<button type="button" data-bc="${action}" class="${cls}" ${disabled ? 'disabled' : ''}>${text}</button>`
}

function balanceStart() {
  return `<div class="bc-hero">${balanceRose()}
    <div class="bc-kicker">5–10 минут · 16 вопросов</div>
    <h2 tabindex="-1">Где я сейчас?</h2>
    <p>Вспомните последние семь дней. Что получалось регулярно, а чему не хватало внимания?</p>
  </div>
  <div class="bc-card">
    <h3>Восемь сфер жизни</h3>
    <div class="bc-grid">${balanceAreas.map(area => `<div>${balanceIcon(area)}${area.name}</div>`).join('')}</div>
    <p class="bc-caption">В конце вы увидите свой баланс и сможете выбрать одно действие на неделю.</p>
  </div>
  ${balanceButton('start', 'Начать диагностику <span aria-hidden="true">→</span>', 'bc-main')}
  <p class="bc-foot">Ответы останутся здесь до закрытия приложения. Вы сами решите, сохранять ли оценки.</p>`
}

function balanceLabel(value) {
  return value > 1 && value < 5 ? balanceScale[value - 1] : ''
}

function balanceQuestions(index, pair, last) {
  const area = balanceAreas[index]
  return `<div class="bc-head">
    <h2 tabindex="-1">${balanceIcon(area)}${area.name}</h2><span>Сфера ${index + 1} из 8</span>
  </div>
  <div class="bc-progress" aria-hidden="true">${balanceAreas.map((_, i) =>
    `<i class="${i <= index ? 'bc-filled' : ''}"></i>`).join('')}</div>
  <p class="bc-instruction">Как часто за последние 7 дней?</p>
  ${area.questions.map(([text], q) => `<div class="bc-card">
    <div class="bc-prompt" id="bc-q-${q}">${text}</div>
    <div class="bc-options" role="group" aria-labelledby="bc-q-${q}">${balanceScale.map((label, n) =>
      `<button type="button" data-bc="answer" data-question="${q}" data-value="${n + 1}" aria-label="${n + 1} — ${label}" aria-pressed="${pair[q] === n + 1}">${n + 1}</button>`).join('')}</div>
    <div class="bc-legend"><span>Никогда</span><strong aria-live="polite">${balanceLabel(pair[q])}</strong><span>Всегда</span></div>
  </div>`).join('')}
  <div class="bc-actions">
    ${balanceButton('back', 'Назад', 'bc-soft')}
    ${balanceButton('next', last ? 'Мой результат' : 'Дальше →', 'bc-main', !pair[0] || !pair[1])}
  </div>
  ${balanceButton('skip', 'Пропустить сферу', 'bc-link')}`
}

function balanceResult(report, choice) {
  const rated = report.filter(row => row.score !== null).sort((a, b) => a.score - b.score)
  if (!rated.length) return `<div class="bc-card"><h2 tabindex="-1">Пока нет оценок</h2>
    <p>Чтобы увидеть результат, ответьте на оба вопроса хотя бы в одной сфере.</p></div>
    ${balanceButton('review', 'Вернуться к вопросам', 'bc-main')}`
  const highest = rated[rated.length - 1].score
  const equal = highest === rated[0].score
  const strengths = rated.filter(row => row.score === highest).map(row => row.name)
  const selected = report[choice]?.score ? report[choice] : rated[0]
  const summary = rated.length === 1 ? 'Есть ответы по одной сфере.' :
    equal ? 'Во всех оценённых сферах одинаковый результат.' :
    highest >= 7 ? 'Ваша опора на этой неделе — ' + strengths.join(', ') + '.' :
    'Начните с одной сферы, которой хочется уделить чуть больше внимания.'
  return `<div class="bc-card bc-report">
    <div class="bc-head"><h2 tabindex="-1">Ваша неделя</h2><span>${rated.length} из 8 сфер</span></div>
    <p>${summary}</p>
    <p class="bc-caption">Выберите сферу, чтобы увидеть совет.</p>
    <div class="bc-bars">${report.map((row, i) => `<button type="button" data-bc="pick" data-index="${i}"
      aria-pressed="${row === selected}" ${row.score === null ? 'disabled' : ''}>
      <span>${row.name}</span><span class="bc-rail"><i style="width:${(row.score || 0) * 10}%"></i></span>
      <strong>${row.score === null ? '—' : row.score + '/10'}</strong></button>`).join('')}</div>
  </div>
  <div class="bc-tip" aria-live="polite">
    <div class="bc-kicker">Одно действие на неделю</div>
    <h3>${selected.name}</h3><p>${selected.action}</p>
  </div>
  <details class="bc-info"><summary>Как получились оценки?</summary>
    <p>Средний ответ по каждой паре вопросов переводится со шкалы от 1 до 5 на шкалу от 1 до 10 и округляется. Пропущенные сферы остаются без оценки.</p>
    <p>Цифры показывают, как часто вы замечали эти действия за неделю. По ним нельзя судить о силе веры или ценности человека.</p>
  </details>
  ${rated.length === 8 ? balanceButton('transfer', 'Перенести оценки в колесо', 'bc-main') :
    balanceButton('missing', 'Ответить на пропущенные вопросы', 'bc-main')}
  <div class="bc-actions">${balanceButton('review', 'Мои ответы', 'bc-soft')}${balanceButton('reset', 'Пройти заново', 'bc-link')}</div>`
}

// No storage, network calls or account identifiers. The optional transfer
// only stages a complete draft. The existing wheel owns the separate save.
export function mountBalanceCheck(host, manual, stageDraft) {
  let page = 'intro'
  let index = 0
  let choice = -1
  let missingOnly = false
  let answers = balanceAreas.map(() => [null, null])
  host.innerHTML = `<style>${balanceStyles}</style><div class="bc">
    <div class="bc-tabs" role="tablist" aria-label="Баланс">
      <button type="button" id="bc-manual-tab" data-bc="manual" aria-controls="bc-manual" role="tab">Мои оценки</button>
      <button type="button" id="bc-test-tab" data-bc="test" aria-controls="bc-test" role="tab">Диагностика</button>
    </div>
    <div id="bc-test" role="tabpanel" aria-labelledby="bc-test-tab" hidden></div>
  </div>`
  const tabs = [...host.querySelectorAll('[role="tab"]')]
  const panel = host.querySelector('#bc-test')
  function activate(test) {
    manual.hidden = test
    panel.hidden = !test
    tabs.forEach((tab, n) => {
      const selected = n === Number(test)
      tab.setAttribute('aria-selected', String(selected))
      tab.tabIndex = selected ? 0 : -1
    })
  }
  function nextIndex() {
    return answers.findIndex((pair, i) => i > index && (!missingOnly || !pair.every(Boolean)))
  }
  function render(focus = true) {
    if (page === 'intro') panel.innerHTML = balanceStart()
    if (page === 'questions') panel.innerHTML = balanceQuestions(index, answers[index], nextIndex() === -1)
    if (page === 'result') panel.innerHTML = balanceResult(balanceReport(answers), choice)
    if (page === 'transfer' || page === 'reset') {
      const transfer = page === 'transfer'
      panel.innerHTML = `<div class="bc-card"><h2 tabindex="-1">${transfer ? 'Перенести все 8 оценок?' : 'Начать заново?'}</h2>
        <p>${transfer ? 'Новые значения заменят текущие на экране, включая несохранённые правки. Проверьте их и нажмите «Сохранить оценку», если хотите записать их в аккаунт.' : 'Ответы этой диагностики будут очищены. Оценки в колесе останутся прежними.'}</p>
        <p role="alert" hidden>Колесо пока недоступно. Откройте «Мои оценки» и проверьте загрузку.</p></div>
        <div class="bc-actions">${balanceButton('result', 'Отмена', 'bc-soft')}
        ${balanceButton(transfer ? 'apply' : 'restart', transfer ? 'Перенести' : 'Начать заново', 'bc-main')}</div>`
    }
    if (focus) {
      panel.querySelector('h2').focus({ preventScroll: true })
      host.scrollIntoView({ block: 'nearest' })
      if (host.getBoundingClientRect().top < 0) host.scrollIntoView({ block: 'start' })
    }
  }
  function advance() {
    const next = nextIndex()
    if (next === -1) page = 'result'
    else index = next
    choice = -1
    render()
  }
  function click(event) {
    const button = event.target.closest('button[data-bc]')
    if (!button || button.disabled) return
    const { bc, question, value } = button.dataset
    switch (bc) {
      case 'manual': case 'test': activate(bc === 'test'); return
      case 'start': case 'restart':
        if (bc === 'restart') answers = balanceAreas.map(() => [null, null])
        missingOnly = false
        page = 'questions'
        index = 0
        break
      case 'answer': {
        answers[index][question] = Number(value)
        const card = button.closest('.bc-card')
        card.querySelectorAll('button').forEach(other => other.setAttribute('aria-pressed', String(other === button)))
        card.querySelector('strong').textContent = balanceLabel(Number(value))
        panel.querySelector('[data-bc="next"]').disabled = !answers[index].every(Boolean)
        return
      }
      case 'back':
        if (missingOnly) page = 'result'
        else if (index === 0) page = 'intro'
        else index--
        break
      case 'next':
        if (answers[index].every(Boolean)) advance()
        return
      case 'skip':
        answers[index] = [null, null]
        advance()
        return
      case 'pick': {
        choice = Number(button.dataset.index)
        const row = balanceReport(answers)[choice]
        panel.querySelectorAll('[data-bc="pick"]').forEach(other => other.setAttribute('aria-pressed', String(other === button)))
        panel.querySelector('.bc-tip h3').textContent = row.name
        panel.querySelector('.bc-tip p').textContent = row.action
        panel.querySelector('.bc-tip').scrollIntoView({ block: 'nearest' })
        return
      }
      case 'missing': case 'review':
        missingOnly = bc === 'missing'
        index = missingOnly ? answers.findIndex(pair => !pair.every(Boolean)) : 0
        page = 'questions'
        break
      case 'reset': case 'result': case 'transfer': page = bc; break
      case 'apply': {
        const report = balanceReport(answers)
        if (report.some(row => row.score === null)) return
        if (!stageDraft(Object.fromEntries(report.map(row => [row.key, row.score])))) {
          panel.querySelector('[role="alert"]').hidden = false
          return
        }
        page = 'result'
        render(false)
        activate(false)
        tabs[0].focus()
        return
      }
    }
    render()
  }
  function keyboard(event) {
    if (!tabs.includes(event.target) || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
    event.preventDefault()
    activate(event.key === 'End' || (event.key !== 'Home' && event.target === tabs[0]))
    tabs[manual.hidden ? 1 : 0].focus()
  }
  host.addEventListener('click', click)
  host.addEventListener('keydown', keyboard)
  activate(false)
  render(false)
  return () => {
    host.removeEventListener('click', click)
    host.removeEventListener('keydown', keyboard)
    host.replaceChildren()
    manual.hidden = false
  }
}

const balanceStyles = `
#bc-manual[hidden],.bc [hidden]{display:none!important}
.bc,.bc *{box-sizing:border-box}
.bc{position:relative;max-width:600px;margin:-14px auto 0;padding:0 16px;color:var(--iq-text);font:15px/1.42 -apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",sans-serif}
.bc :is(h2,h3,p){margin:0}
.bc :is(h2,h3){line-height:1.2;letter-spacing:-.35px}
.bc h2{font-size:21px;font-weight:800}
.bc h2[tabindex]:focus{outline:none!important}
.bc h3{font-size:17px}
.bc button{appearance:none;border:0;background:none;cursor:pointer;padding:0 10px;border-radius:12px;font:inherit;font-weight:700;font-size:14px;color:var(--iq-accent);min-height:46px;touch-action:manipulation}
.bc button:focus-visible{outline:2px solid var(--iq-accent);outline-offset:2px}
.bc button:disabled{cursor:default}
.bc-tabs,.bc-actions{display:flex;align-items:center;gap:8px}
.bc-tabs{background:var(--iq-track);border-radius:15px;padding:4px;gap:4px}
.bc-tabs button{flex:1;color:var(--iq-sub);min-height:42px}
.bc-tabs button[aria-selected=true]{color:var(--iq-accent);background:var(--iq-card);box-shadow:0 1px 5px var(--iq-overlay)}
#bc-test{display:grid;gap:12px;padding:14px 0 calc(36px + env(safe-area-inset-bottom,0px))}
.bc-hero,.bc-tip{border-radius:20px;padding:21px;position:relative;overflow:hidden;background:var(--iq-g2);color:var(--iq-onPrimary)}
.bc-rose{position:absolute;width:168px;right:-48px;top:-30px;color:#e8cb8a;opacity:.62;pointer-events:none}
.bc-kicker{color:#f2d799;font-size:11px;font-weight:750;letter-spacing:.8px;text-transform:uppercase}
.bc-hero h2{font-size:27px;letter-spacing:-.6px;margin:13px 0 8px}
.bc-hero p{max-width:78%;color:#f0f6ef;font-size:14px}
.bc-card{background:var(--iq-card);padding:17px;border-radius:18px;border:1px solid var(--iq-border);box-shadow:0 3px 12px var(--iq-overlay)}
.bc-card p,.bc-tip p,.bc-info p{margin-top:8px;font-size:14px;line-height:1.46}
.bc-grid{display:grid;grid-template-columns:1fr 1fr;gap:15px 12px;margin:19px 0}
.bc-grid div,.bc-head h2{display:flex;align-items:center;gap:9px}
.bc-grid div{font-weight:600;font-size:14px}
.bc svg:not(.bc-rose){flex:none;color:var(--iq-accent)}
.bc-grid + .bc-caption{border-top:1px solid var(--iq-border);padding-top:12px}
.bc .bc-caption{font-size:13px;color:var(--iq-sub)}
.bc .bc-main{background:var(--iq-g2);color:var(--iq-onPrimary);font-size:15px;min-height:50px;border-radius:14px}
.bc-main span{font-size:18px;margin-left:6px;line-height:1}
.bc .bc-main:disabled{color:var(--iq-muted);background:var(--iq-track)}
.bc .bc-soft{background:var(--iq-gpale)}
.bc .bc-link{font-weight:600;color:var(--iq-sub)}
.bc-foot{font-size:12px;text-align:center;color:var(--iq-muted);padding:0 8px}
.bc-head{display:flex;align-items:center;justify-content:space-between;gap:6px}
.bc-head span{font-size:13px;font-weight:600;color:var(--iq-step)}
.bc-progress{display:flex;gap:5px}
.bc-progress i{background:var(--iq-border);border-radius:3px;height:5px;flex:1}
.bc-progress .bc-filled,.bc-rail i{background:var(--iq-accent)}
.bc-instruction{font-size:14px;color:var(--iq-sub)}
.bc-prompt{font-size:16px;line-height:1.35;font-weight:650}
.bc-options,.bc-legend{display:flex;align-items:center;justify-content:space-between;gap:7px}
.bc-options{margin-top:14px}
.bc-options button{flex:1;min-width:0;padding:0;min-height:46px;font-size:17px;border:1px solid var(--iq-border);background:var(--iq-bg);color:var(--iq-text)}
.bc-options button[aria-pressed=true]{border-color:var(--iq-g2);background:var(--iq-g2);color:var(--iq-onPrimary)}
.bc-legend{margin-top:6px;font-size:12px;color:var(--iq-muted)}
.bc-legend strong{color:var(--iq-accent)}
.bc-actions button{flex:1;min-height:48px}
.bc-actions .bc-main{flex:2}
.bc .bc-report{padding-bottom:10px}
.bc-bars{margin:8px -7px 0}
.bc-bars button{border-radius:10px;display:grid;grid-template-columns:5.5em 1fr 3.2em;align-items:center;gap:10px;width:100%;text-align:left;padding:0 8px;color:var(--iq-text);font-size:14px;font-weight:600;min-height:44px}
.bc-bars strong{text-align:right;font-variant-numeric:tabular-nums}
.bc-bars button[aria-pressed=true]{background:var(--iq-goldpale);color:var(--iq-step)}
.bc-bars button:disabled{color:var(--iq-muted)}
.bc-rail{height:7px;background:var(--iq-track);border-radius:8px;overflow:hidden}
.bc-rail i{display:block;height:100%;border-radius:8px}
.bc-bars [aria-pressed=true] i{background:var(--iq-gold)}
.bc-tip{padding:17px;scroll-margin-bottom:100px}
.bc-tip h3{margin-top:6px}
.bc-info{font-size:14px;color:var(--iq-sub);padding:0 4px}
.bc-info summary{padding:12px 0;color:var(--iq-accent);font-weight:600;cursor:pointer}
@media(max-width:360px){
  .bc{padding:0 12px}
  .bc-hero,.bc-card{padding:14px}
  .bc-hero h2{font-size:24px}
  .bc-rose{right:-52px;top:-25px;width:139px}
  .bc-grid{gap:13px 5px}
  .bc-grid div{gap:7px;font-size:13px}
  .bc-options{gap:5px}
  .bc-head h2{font-size:19px}
  .bc-head span{font-size:12px}
}
`
