// One DOM renderer for Expo web and the generated Telegram page.
// The host provides an authenticated transport for practice and the read-only journey.
import { practicePrompts } from './practicePrompts.js'
import { showJourney, journeyStyles } from './journey.js'
import { rankNotice, rewardStyles, travellerRank } from './rewards.js'

const practiceLabels = { continuing: 'Продолжаю', stuck: 'Застрял', done: 'Сделал' }
const practiceDay = day => day.slice(8) + '.' + day.slice(5, 7)

// Dates are server calendar dates (Moscow). Never classify a missed day as failure.
export function practiceWeek(snapshot) {
  const end = Date.parse(snapshot.today + 'T00:00:00Z')
  const start = new Date(end - 6 * 86400000).toISOString().slice(0, 10)
  // Retain the API's last-edited order within the same date.
  const entries = snapshot.entries.filter(e => e.date >= start && e.date <= snapshot.today)
    .sort((a, b) => b.date.localeCompare(a.date))
  const same = entries.filter(e => e.step === snapshot.step && e.skill === snapshot.skill)
  const current = same.find(e => e.date === snapshot.today)
  const previous = same.find(e => e.date < snapshot.today)
  const totals = { done: 0, continuing: 0, stuck: 0 }
  const barriers = new Map()
  for (const e of entries) {
    totals[e.status]++
    if (e.reason == null) continue
    const key = [e.step, e.reason].join('/')
    if (!barriers.has(key)) barriers.set(key, { step: e.step, reason: e.reason, dates: new Set() })
    barriers.get(key).dates.add(e.date)
  }
  const repeated = [...barriers.values()].sort((a, b) => b.dates.size - a.dates.size)[0]
  return {
    entries, totals, start, current, previous,
    repeated: repeated && repeated.dates.size >= 2 ? repeated : null,
  }
}

// Entries arrive newest first. Surface one result per date at the two
// ends of the observed week, without inferring how the learner has changed.
export function personalResults(entries) {
  const byDate = new Map()
  for (const e of entries) {
    if (e.status === 'done' && e.answer?.trim() && !byDate.has(e.date)) byDate.set(e.date, e)
  }
  const results = [...byDate.values()]
  return results.length < 2 ? results : [results[results.length - 1], results[0]]
}

export function mountPractice(host, options) {
  const { step, skill, request } = options
  const topic = practicePrompts[step - 1]
  if (!topic) throw new Error('Invalid practice step')
  if (!document.getElementById('iq-practice-style')) {
    const css = document.createElement('style')
    css.id = 'iq-practice-style'
    css.textContent = practiceStyles + journeyStyles + rewardStyles
    document.head.appendChild(css)
  }
  const shell = document.createElement('section')
  shell.className = 'iq-practice'
  shell.lang = 'ru'
  shell.setAttribute('aria-label', 'Практика с Джарвасом')
  host.appendChild(shell)
  const images = el => {
    el.style.setProperty('--jp-man', 'url("' + options.sprite + '")')
    el.style.setProperty('--jp-sky', 'url("' + options.backdrop + '")')
  }
  images(shell)
  const esc = text => String(text ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  const button = (id, label, style = '') => `<button type="button" class="${style}" data-practice="${id}">${esc(label)}</button>`
  const note = (label, value) => `<div class="jp-note"><strong>${esc(label)}</strong>${esc(value)}</div>`
  const reasonOf = e => e.reason == null ? '' : practicePrompts[e.step - 1].barriers[e.reason][0]
  let snapshot, week, dialog, opener, page, draft, showRewards, view
  let notice = ''
  let busy = false, stopped = false, generation = 0

  function home() {
    const status = week.current?.status
    const rank = travellerRank(snapshot.growth)
    const label = snapshot.active ? (status ? practiceLabels[status] : 'Выбрать действие') : 'Мои записи'
    const count = Math.min(30, Math.max(0, Math.trunc(options.completed) || 0))
    shell.innerHTML = `<div class="jp-home">
      <button type="button" class="jp-open" data-practice="open" aria-haspopup="dialog">
        <span class="jp-avatar ${status === 'done' ? 'jp-star' : ''}" aria-hidden="true"></span>
        <span><small>Джарвас${rank ? ' · ур. ' + rank.level : ''} · ${esc(label)}</small><b>${snapshot.active ? 'Сегодня' : 'Моя практика'}</b></span>
        <span aria-hidden="true">›</span>
      </button>
      <button class="jp-week" type="button" data-practice="week" aria-haspopup="dialog">Обзор за 7 дней <span>→</span></button>
      <button class="jm-home" type="button" data-practice="journey" aria-haspopup="dialog">
        <span>Мой прогресс</span><span>Зачтено ${count} из 30</span><span aria-hidden="true">→</span>
        <span class="jm-strip" aria-hidden="true"><i style="width:${count * 100 / 30}%"></i></span>
      </button>
    </div>`
  }

  function accept(data) {
    if (data.step !== step || data.skill !== skill) throw Object.assign(new Error('step'), { changed: true })
    const nextWeek = practiceWeek(data)
    snapshot = data
    week = nextWeek
    home()
  }

  function dismiss() {
    if (!dialog) return
    if (dialog.open && dialog.close) dialog.close()
    dialog.remove()
    dialog = null
    draft = null
    notice = ''
    if (!stopped) shell.querySelector(`[data-practice="${opener}"]`)?.focus({ preventScroll: true })
  }

  function message(text, reload = false) {
    return `<p class="jp-alert" role="alert">${esc(text)}</p>` +
      (reload ? button('reload', 'Обновить приложение') : button('refresh', 'Загрузить заново'))
  }

  async function refresh() {
    if (busy || stopped || dialog) return
    const ticket = ++generation
    try {
      const data = await request()
      if (!stopped && ticket === generation) accept(data)
    } catch (error) {
      if (stopped || ticket !== generation) return
      snapshot = null
      shell.innerHTML = message(error.changed
        ? 'Текущий шаг изменился. Обновите программу.'
        : 'Не удалось загрузить практику дня.', error.changed)
    }
  }

  async function open(target, rewards = false) {
    if (busy || dialog || !snapshot) return
    const ticket = ++generation
    view = target
    opener = target === 'changes' ? 'journey' : target
    showRewards = rewards
    dialog = document.createElement('dialog')
    dialog.className = 'iq-practice jp-dialog'
    dialog.lang = 'ru'
    dialog.setAttribute('aria-labelledby', 'jp-heading')
    dialog.setAttribute('aria-modal', 'true')
    images(dialog)
    dialog.innerHTML = `<div class="jp-wrap"><header>
      <span>Джарвас · Путник</span>${button('close','Закрыть','jp-link')}</header>
      <div class="jp-body"></div><div class="jp-error"></div></div>`
    dialog.addEventListener('click', onClick)
    dialog.addEventListener('cancel', event => { event.preventDefault(); if (!busy) dismiss() })
    dialog.addEventListener('input', event => {
      if (event.target.matches('textarea')) {
        draft[event.target.name] = event.target.value
        dialog.querySelector('.jp-error').replaceChildren()
      }
    })
    document.body.appendChild(dialog)
    if (dialog.showModal) dialog.showModal()
    else dialog.setAttribute('open', '')
    // A second device can save a result without this tab losing focus.
    dialog.querySelector('.jp-body').innerHTML = '<div class="jp-content" id="jp-heading" role="status">Проверяем записи…</div>'
    try {
      if (target === 'journey') {
        const journey = await options.journey()
        if (stopped || !dialog || ticket !== generation) return
        showJourney(dialog.querySelector('.jp-body'), journey, practicePrompts, rewards)
        return
      }
      const data = await request()
      if (stopped || !dialog || ticket !== generation) return
      accept(data)
      resetDraft()
      show(target === 'changes' ? 'changes' : target === 'week' || !snapshot.active ? 'week' : 'today')
    } catch (error) {
      if (stopped || !dialog || ticket !== generation) return
      dialog.querySelector('.jp-body').innerHTML = message(error.changed
        ? 'Текущий шаг изменился.' : 'Не удалось загрузить записи.', error.changed)
    }
  }

  function resetDraft() {
    draft = {
      date: snapshot.today, step, skill, revision: 0, variant: 0,
      reason: null, answer: '', obstacle: '', next: '',
      ...week.current,
    }
  }

  function weekly() {
    const { entries, totals, start, repeated } = week
    let result = `<p>${practiceDay(start)} — ${practiceDay(snapshot.today)} · время Москвы</p>`
    if (!entries.length) return result + note('За эту неделю пока нет записей',
      'Здесь появятся результаты практики, трудности и планы продолжить. Пропущенные дни не обнуляют ваш путь.')
    result += `<div class="jp-counts">${Object.keys(totals).map(k =>
      `<span><b>${totals[k]}</b>${practiceLabels[k]}</span>`).join('')}</div>`
    if (repeated) {
      const barrier = practicePrompts[repeated.step - 1].barriers[repeated.reason]
      result += note('Джарвас · шаг ' + repeated.step, 'В нескольких записях вы выбрали «' + barrier[0] +
        '» (' + [...repeated.dates].map(practiceDay).join(', ') + '). ' + barrier[1])
    } else {
      const last = entries[0]
      const advice = last.next || (last.reason != null && last.status === 'stuck'
        ? practicePrompts[last.step - 1].barriers[last.reason][1] : '')
      result += advice ? note(last.next ? 'Что вы хотели продолжить' : 'Подсказка Джарваса', advice)
        : note('Джарвас', totals.done ? 'Какой результат вы хотите повторить на следующей неделе?' : 'С какого действия вам легче продолжить?')
    }
    return result + entries.map(e => `<article>
      <small>${practiceDay(e.date)} · Шаг ${e.step} · ${practiceLabels[e.status]}</small>
      <b>${esc(practicePrompts[e.step - 1].title)}</b>
      ${[reasonOf(e), e.answer, e.obstacle, e.next && 'Дальше — ' + e.next].filter(Boolean)
        .map(t => '<p>' + esc(t) + '</p>').join('')}
    </article>`).join('')
  }

  function changes() {
    const entries = personalResults(week.entries)
    const period = `<p>${practiceDay(week.start)} — ${practiceDay(snapshot.today)} · время Москвы</p>`
    if (!entries.length) return period + note('С чего начать', 'Выберите одно действие в «Сегодня». Вечером запишите, что изменилось в вашем поведении или в разговоре с близким человеком.')
    const question = entries.length === 1
      ? 'Что помогло вам сделать это? Выберите одно действие, которое стоит повторить завтра.'
      : 'Сравните свои слова в начале и в конце этого периода. Что стало получаться легче? Что вы хотите сохранить?'
    return period + entries.map(e => note(practiceDay(e.date) + ' · Шаг ' + e.step + ' · ' + practicePrompts[e.step - 1].title, e.answer)).join('') +
      note('Джарвас', question)
  }

  function field(name, label, hint = '') {
    return `<label>${label}<textarea name="${name}" rows="2" maxlength="300" placeholder="${hint}">${esc(draft[name])}</textarea></label>`
  }

  function today() {
    const rank = travellerRank(snapshot.growth)
    const previous = week.previous
    const saved = week.current
    const task = snapshot.task?.replaceAll('*', '').trim()
    const carry = !saved && previous && (previous.next || (previous.status === 'stuck' && reasonOf(previous)))
    const choices = step === 1 ? ['Перед звонком', 'Перед работой'] : ['5 минут', '15 минут']
    const status = saved ? note(practiceLabels[saved.status], [saved.status === 'stuck' && reasonOf(saved),
      saved.answer, saved.obstacle, saved.next && 'Дальше — ' + saved.next].filter(Boolean).join('\n')) : ''
    const tools = saved?.status === 'done' ? button('done', 'Изменить итог', 'jp-wide') :
      `<div class="jp-times">${choices.map((t, i) =>
        `<button type="button" data-practice="time${i}" aria-pressed="${i === draft.variant}">${t}</button>`
      ).join('')}</div><p class="jp-example">${esc(topic.actions[draft.variant])}</p>
      <div class="jp-actions">${button('done', 'Сделал', 'jp-primary')}${button('continuing', 'Продолжаю')}${button('stuck', 'Застрял', 'jp-help')}</div>`
    return `${notice}<h3>${esc(topic.question)}</h3>
      ${carry ? note(previous.next ? 'Ваш план от ' + practiceDay(previous.date) : 'В прошлый раз было трудно', carry) : ''}
      ${status}${task ? note('Практика урока · уровень ' + skill, task) : ''}
      ${tools}<p class="jp-hint">Личная запись. Галочки трекера и зачёт по тесту остаются отдельно.</p>
      ${rank ? button('rewards', 'Джарвас · ' + rank.title + ' · Награды →', 'jr-link') : ''}
      ${button('week', 'Обзор за 7 дней →', 'jp-link')}`
  }

  function show(next) {
    page = next
    const body = dialog.querySelector('.jp-body')
    dialog.querySelector('.jp-error').replaceChildren()
    let title = 'Сегодня'
    let content
    let pose = ''
    const save = label => button('save', label, 'jp-primary jp-wide')
    switch (page) {
      case 'today':
        content = today()
        if (week.current?.status === 'done') pose = 'jp-star'
        break
      case 'stuck':
        title = 'Что мешает?'
        pose = 'jp-book'
        content = `<p>Выберите, что ближе к вашей ситуации.</p>` +
          topic.barriers.map(([label], i) => button('why' + i, label, 'jp-choice jp-wide')).join('')
        break
      case 'tip': {
        title = 'Попробуйте так'
        pose = 'jp-book'
        const [reason, advice] = topic.barriers[draft.reason]
        content = note(reason, advice) + field('obstacle', 'Что ещё мешает?', 'По желанию') +
          button('try', 'Наметить действие', 'jp-primary jp-wide') + button('save', 'Сохранить «Застрял»', 'jp-wide') +
          button('stuck', 'Другая причина', 'jp-link')
        break
      }
      case 'continuing':
        title = 'Продолжаю'
        content = (draft.reason == null ? '' : note('Подсказка Джарваса', topic.barriers[draft.reason][1])) +
          field('next', 'Что и когда попробуете?', 'Укажите один конкретный шаг') + save('Сохранить план')
        break
      case 'done':
        title = 'Итог дня'
        content = field('answer', 'Что получилось?', 'Что вы сделали иначе и что изменилось?') +
          field('obstacle', 'Что помогло или помешало?', 'По желанию') +
          field('next', 'Что продолжите завтра?', 'По желанию') + save('Сохранить итог')
        break
      case 'changes':
        title = 'Мои результаты'
        pose = 'jp-book'
        content = changes() + button('rewards', 'К наградам Джарваса →', 'jr-link')
        break
      case 'week':
        title = 'Обзор за 7 дней'
        pose = 'jp-book'
        content = weekly()
        break
    }
    const subtitle = page === 'week' || page === 'changes' ? 'Личная практика' : 'Шаг ' + step + ' из 30 · ' + topic.title
    body.innerHTML = `<div class="jp-scene"><div><small>${esc(subtitle)}</small>
      <h2 id="jp-heading" tabindex="-1">${title}</h2></div>
      <span aria-hidden="true" class="jp-avatar ${pose}"></span></div>
      <div class="jp-content">${content}${page !== 'today' && snapshot.active ? button('today', '← К практике', 'jp-link') : ''}</div>`
    body.scrollTop = 0
    body.querySelector('h2').focus({ preventScroll: true })
  }

  function errorText(msg, action = '') {
    const box = dialog.querySelector('.jp-error')
    box.innerHTML = `<div role="alert">${esc(msg)}</div>${action}`
  }

  function block(pending) {
    busy = pending
    if (!dialog) return
    dialog.setAttribute('aria-busy', String(pending))
    for (const el of dialog.querySelectorAll('button,textarea')) el.disabled = pending
  }

  async function save() {
    const status = page === 'tip' ? 'stuck' : page
    if (status === 'done' && !draft.answer.trim() || status === 'continuing' && !draft.next.trim()) {
      errorText(status === 'done' ? 'Опишите результат.' : 'Укажите следующее действие.')
      dialog.querySelector('textarea').focus()
      return
    }
    // An unfinished form must not silently submit text from another form.
    const entry = {
      ...draft, status,
      answer: status === 'done' ? draft.answer.trim() : '',
      obstacle: draft.obstacle.trim(),
      next: status === 'stuck' ? '' : draft.next.trim(),
    }
    block(true)
    errorText('Сохраняем…')
    try {
      const previousGrowth = snapshot.growth
      const data = await request(entry)
      if (stopped) return
      accept(data)
      if (week.current?.revision !== entry.revision + 1) throw new Error('Unconfirmed')
      notice = rankNotice(previousGrowth, data.growth, status)
      resetDraft()
      show('today')
    } catch (error) {
      if (stopped) return
      if (error.status === 409) {
        errorText('День, урок или запись изменились. Загрузите актуальные данные. Ваш вариант не записан.',
          button('refresh', 'Загрузить заново'))
      } else if (error.status === 401 || error.status === 403 || error.changed) {
        errorText('Обновите доступ к программе.', button('reload', 'Обновить приложение'))
      } else {
        errorText('Сохранение не подтверждено. Проверьте связь и попробуйте ещё раз.')
      }
    } finally {
      block(false)
    }
  }

  function onClick(event) {
    const target = event.target.closest('button[data-practice]')
    if (!target || busy || stopped) return
    const action = target.dataset.practice
    if (action === 'close') return dismiss()
    if (action === 'reload') return window.location.reload()
    if (action === 'refresh') {
      const retryMap = dialog && opener === 'journey'
      dismiss()
      return retryMap ? open(view, showRewards) : refresh()
    }
    if (!dialog) return open(action)
    if (action === 'changes') {
      dismiss()
      return open('changes')
    }
    if (action === 'rewards') {
      dismiss()
      return open('journey', true)
    }
    if (action === 'save') return save()
    if (action === 'time0' || action === 'time1') {
      draft.variant = Number(action.slice(-1))
      for (const choice of dialog.querySelectorAll('.jp-times button')) {
        choice.setAttribute('aria-pressed', String(choice === target))
      }
      dialog.querySelector('.jp-example').textContent = topic.actions[draft.variant]
      return
    }
    if (action === 'why0' || action === 'why1') {
      draft.reason = Number(action.slice(-1))
      return show('tip')
    }
    if (action === 'try') {
      if (!draft.next) draft.next = topic.barriers[draft.reason][1]
      return show('continuing')
    }
    if (action === 'continuing' && !draft.next) draft.next = topic.actions[draft.variant]
    if (action === 'today') resetDraft()
    show(action)
  }

  const onVisible = () => { if (!document.hidden) refresh() }
  shell.addEventListener('click', onClick)
  window.addEventListener('online', onVisible)
  document.addEventListener('visibilitychange', onVisible)
  refresh()
  return {
    refresh,
    destroy() {
      stopped = true
      generation++
      dismiss()
      shell.remove()
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('online', onVisible)
    },
  }
}

const practiceStyles = `
.iq-practice,.iq-practice *{box-sizing:border-box}
.iq-practice{color:#163c30;line-height:1.42;font:16px/1.42 -apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif;text-align:left;overflow-wrap:anywhere}
.iq-practice button,.iq-practice textarea{font:inherit;color:inherit;background:white;border:1px solid #d5dcd4;border-radius:13px;margin:0}
.iq-practice button{min-height:44px;padding:10px;cursor:pointer;font-weight:650;touch-action:manipulation;line-height:1.28}
.iq-practice button:disabled{opacity:.55;cursor:wait}
.iq-practice button:focus-visible,.iq-practice textarea:focus-visible{outline:3px solid #b99345;outline-offset:1px}
.iq-practice small{font-weight:750;text-transform:uppercase;letter-spacing:1px;color:#78591d;font-size:11px;line-height:1.4}
.iq-practice .jp-home{margin:14px 0;border-radius:18px;overflow:hidden;border:1px solid #dbdeca;background:#fffbef}
.iq-practice .jp-open,.iq-practice .jp-week{display:flex;width:100%;text-align:left;align-items:center;border:none;border-radius:0;background:transparent;gap:12px;padding:9px 16px}
.iq-practice .jp-open b{display:block;font-size:21px;margin-top:2px}
.iq-practice .jp-open span:last-child{margin-left:auto;font-size:26px;font-weight:400}
.iq-practice .jp-week{justify-content:space-between;background:#eff4eb;border-top:1px solid #e0e5d9;font-size:15px}
.jp-avatar{flex:none;width:62px;aspect-ratio:1;display:block;background:var(--jp-man) 0 center/300% auto no-repeat}
.jp-avatar.jp-book{background-position:50% center}.jp-avatar.jp-star{background-position:100% center}
.jp-dialog{width:min(94vw,490px);min-width:0;margin:auto;border:0;border-radius:23px;max-width:none;max-height:90vh;max-height:90dvh;padding:0;background:#fffefa;overflow:hidden;box-shadow:0 20px 64px #072a2033}
.jp-dialog[open]{display:block}
.jp-dialog::backdrop{background:#0b251eca}
.jp-wrap{display:flex;flex-direction:column;max-height:90vh;max-height:90dvh}
.jp-wrap header,.jp-scene{display:flex;align-items:center;justify-content:space-between;gap:9px;padding:4px 20px}
.jp-wrap header{flex:none;font-size:14px;font-weight:700}
.jp-body{min-height:0;overflow:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch}
.jp-scene{background:linear-gradient(90deg,#fffaed 2%,#fffaeee8 44%,#fffaee12 95%),var(--jp-sky) center 60%/cover;min-height:126px;padding-right:4px}
.jp-scene .jp-avatar{width:clamp(98px,31vw,140px)}
.jp-scene h2{font:600 clamp(27px,7vw,34px)/1.1 Georgia,serif;margin:5px 0 0;outline:none;color:#164d3c}
.jp-content{padding:19px 20px 16px}
.jp-content h3{margin:0;font-size:20px;line-height:1.25;letter-spacing:-.4px}
.jp-content p{margin:0;font-size:15px;line-height:1.45;color:#4d6056}
.jp-note{font-size:15px;background:#edf4eb;padding:13px 15px;border-radius:14px;white-space:pre-line;margin:14px 0}
.jp-note strong,.jp-content article b{display:block;margin-bottom:4px}
.jp-times,.jp-actions,.jp-counts{display:flex;gap:7px;margin:14px 0;flex-wrap:wrap}
.iq-practice .jp-times button,.iq-practice .jp-actions button,.jp-counts span{font-size:14px;flex:1 1 auto;padding:11px 7px}
.iq-practice .jp-times button[aria-pressed=true]{background:#edf5eb;border-color:#468164}
.iq-practice .jp-primary{background:#124d3b;border-color:#124d3b;color:white}
.iq-practice .jp-help{background:#fff9eb;color:#735213;border-color:#d7bd84}
.iq-practice .jp-wide{width:100%;display:block;margin:11px 0}
.iq-practice .jp-choice{text-align:left;padding:13px}
.iq-practice .jp-link{color:#215842;background:transparent;border:0;font-size:15px;padding:9px 0}
.jp-content .jp-hint{font-size:13px;margin-top:10px}
.jp-content label{display:block;font-weight:650;font-size:15px;margin-bottom:13px}
.jp-content textarea{width:100%;font-size:16px;font-weight:400;padding:10px 12px;margin-top:6px;display:block;resize:vertical}
.jp-content article{padding:11px 0;border-top:1px solid #e1e1d5}
.jp-content article p{white-space:pre-wrap}
.jp-content .jp-link{display:block}
.jp-content article p+p{margin-top:5px}
.jp-counts span{text-align:center;background:#edf4eb;border-radius:14px}
.jp-counts b{display:block;font-size:24px}
.jp-error:not(:empty),.iq-practice .jp-alert{background:#fff4d9;color:#624619;font-size:14px;padding:12px 16px;max-height:30vh;overflow-y:auto}
.jp-error button{margin-top:7px}
@media(max-width:365px){.jp-content{padding:15px}.jp-scene{padding-left:14px}.jp-actions,.jp-counts{gap:4px}.iq-practice .jp-actions button,.jp-counts span{font-size:13px;padding:10px 5px}}
`
