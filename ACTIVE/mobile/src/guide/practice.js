// One DOM renderer for Expo web and the generated Telegram page.
// The host provides an authenticated transport for practice and the read-only journey.
import { practicePrompts } from './practicePrompts.js'
import { showJourney, journeyStyles } from './journey.js'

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
  // Count recorded dates separately from entries. Several steps may share a day.
  const dates = new Set(entries.map(e => e.date))
  const results = entries.filter(e => e.status === 'done' && e.answer?.trim())
  const latest = results[0]
  // The paired quotes describe the same exercise, never two different lessons.
  const first = latest && results.slice().reverse().find(e => e.step === latest.step &&
    e.skill === latest.skill && e.date < latest.date)
  const repeated = [...barriers.values()].sort((a, b) => b.dates.size - a.dates.size)[0]
  return {
    entries, totals, start, current, previous, dates, latest, first,
    repeated: repeated && repeated.dates.size >= 2 ? repeated : null,
  }
}

export function mountPractice(host, options) {
  const { step, skill, request } = options
  const topic = practicePrompts[step - 1]
  if (!topic) throw new Error('Invalid practice step')
  if (!document.getElementById('iq-practice-style')) {
    const css = document.createElement('style')
    css.id = 'iq-practice-style'
    css.textContent = practiceStyles + journeyStyles
    document.head.appendChild(css)
  }
  const shell = document.createElement('section')
  shell.className = 'iq-practice'
  shell.lang = 'ru'
  shell.setAttribute('aria-label', 'Личная практика')
  host.appendChild(shell)
  const esc = text => String(text ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  const button = (id, label, style = '') => `<button type="button" class="${style}" data-practice="${id}">${esc(label)}</button>`
  const note = (label, value) => `<div class="jp-note"><strong>${esc(label)}</strong>${esc(value)}</div>`
  const reasonOf = e => e.reason == null ? '' : practicePrompts[e.step - 1].barriers[e.reason][0]
  let snapshot, week, dialog, opener, page, draft
  let busy = false, stopped = false, generation = 0

  function home() {
    const saved = week.current
    const active = snapshot.active
    // The dashboard can be visible in a shared space. Open the journal to see personal text.
    const resume = !saved && week.previous?.next?.trim()
    const card = !active ? ['Моя практика', 'Посмотрите записи за последние семь дней.', 'Открыть записи'] :
      saved?.status === 'done' ? ['Сегодня · Сделал', 'Итог дня сохранён. Его можно перечитать или уточнить.', 'Посмотреть итог'] :
      saved?.status === 'stuck' ? ['Сегодня · Застрял', 'Вернитесь к подсказке или выберите другое действие.', 'Открыть подсказку'] :
      saved?.status === 'continuing' ? ['Сегодня · Продолжаю', 'План сохранён. Вернитесь к нему и запишите результат.', 'Открыть план'] :
      resume ? ['Сегодня', 'У вас есть план с прошлой практики. Проверьте, что удалось сделать.', 'Вернуться к плану'] :
      ['Сегодня', topic.actions[0], 'Открыть практику']
    shell.innerHTML = `<div class="jp-home">
      <button type="button" class="jp-open" data-practice="open" aria-haspopup="dialog">
        <strong>${card[0]}</strong>
        <span>${esc(card[1])}</span>
        <b>${card[2]} <span aria-hidden="true">→</span></b>
      </button>
      <div class="jp-tools">
        <button class="jp-week" type="button" data-practice="week" aria-haspopup="dialog">
          Обзор за 7 дней<span>Дней с записями · ${week.dates.size}</span>
        </button>
        <button class="jm-home" type="button" data-practice="journey" aria-haspopup="dialog">
          Мой прогресс<span>Шаги и баланс</span>
        </button>
      </div>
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

  async function open(target) {
    if (busy || dialog || !snapshot) return
    const ticket = ++generation
    opener = target
    dialog = document.createElement('dialog')
    dialog.className = 'iq-practice jp-dialog'
    dialog.lang = 'ru'
    dialog.setAttribute('aria-labelledby', 'jp-heading')
    dialog.setAttribute('aria-modal', 'true')
    dialog.innerHTML = `<div class="jp-wrap"><header>
      <span>IQ Barakah</span>${button('close','Закрыть','jp-link')}</header>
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
        showJourney(dialog.querySelector('.jp-body'), journey, practicePrompts)
        return
      }
      const data = await request()
      if (stopped || !dialog || ticket !== generation) return
      accept(data)
      resetDraft()
      show(target === 'week' || !snapshot.active ? 'week' : 'today')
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
    const { entries, totals, start, repeated, dates, latest, first } = week
    let result = `<div class="jp-week-summary"><p>${practiceDay(start)} – ${practiceDay(snapshot.today)} · по Москве</p>
      <h3>Дней с записями · ${dates.size} из 7</h3></div>`
    if (!entries.length) return result + note('Здесь появятся ваши записи', snapshot.active
      ? 'В разделе «Сегодня» выберите действие. Вечером запишите, что получилось или что помешало.'
      : 'За последние семь дней записей практики нет.')
    result += `<div class="jp-counts">${Object.keys(totals).map(k =>
      `<span><b>${totals[k]}</b>${practiceLabels[k]}</span>`).join('')}</div>
      <p class="jp-hint">Статусы считаются по записям. За день можно записать несколько шагов.</p>`
    if (latest) {
      const quote = e => `<div><small>${practiceDay(e.date)}</small><p>${esc(e.answer)}</p></div>`
      result += `<section class="jp-results"><h3>Что получилось</h3>
        <p>Шаг ${latest.step} · ${esc(practicePrompts[latest.step - 1].label || practicePrompts[latest.step - 1].title)} · Уровень ${esc(latest.skill)}</p>
        ${first ? quote(first) : ''}${quote(latest)}</section>`
    }
    if (repeated) {
      const barrier = practicePrompts[repeated.step - 1].barriers[repeated.reason]
      result += note('Что повторялось на шаге ' + repeated.step, '«' + barrier[0] +
        '» · ' + [...repeated.dates].map(practiceDay).join(', ') + '. ' + barrier[1])
    }
    const recent = week.current || week.previous
    if (recent?.next?.trim()) {
      result += note('Ваш план от ' + practiceDay(recent.date), recent.next)
    } else if (recent?.status === 'stuck' && recent.reason != null && !repeated) {
      result += note('Что можно попробовать', topic.barriers[recent.reason][1])
    } else if (snapshot.active) {
      result += note('Что дальше', latest
        ? 'Что из сделанного вы хотите повторить? Выберите время для этого в разделе «Сегодня».'
        : 'Какое одно действие вы готовы сделать сегодня? Запишите свой план в разделе «Сегодня».')
    }
    return result + `<details class="jp-history"><summary>Все записи за 7 дней · ${entries.length}</summary>` +
      entries.map(e => `<article>
        <small>${practiceDay(e.date)} · Шаг ${e.step} · ${practiceLabels[e.status]}</small>
        <b>${esc(practicePrompts[e.step - 1].label || practicePrompts[e.step - 1].title)}</b>
        ${[reasonOf(e), e.answer, e.obstacle, e.next && 'Дальше — ' + e.next].filter(Boolean)
          .map(t => '<p>' + esc(t) + '</p>').join('')}
      </article>`).join('') + '</details>'
  }

  function field(name, label, hint = '') {
    return `<label>${label}<textarea name="${name}" rows="2" maxlength="300" placeholder="${hint}">${esc(draft[name])}</textarea></label>`
  }

  function today() {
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
    return `<h3>${esc(topic.question)}</h3>
      ${carry ? note(previous.next ? 'Ваш план от ' + practiceDay(previous.date) : 'В прошлый раз было трудно', carry) : ''}
      ${status}
      ${saved?.status === 'stuck' && saved.reason != null ? note('Подсказка', topic.barriers[saved.reason][1]) : ''}
      ${tools}
      ${task ? `<details class="jp-history"><summary>Задание урока · уровень ${skill}</summary><p>${esc(task)}</p></details>` : ''}
      <p class="jp-hint">Запись останется в личной практике. Задания отмечайте в трекере. Для зачёта шага пройдите тест.</p>
      ${button('week', 'Обзор за 7 дней →', 'jp-link')}`
  }

  function show(next) {
    page = next
    const body = dialog.querySelector('.jp-body')
    dialog.querySelector('.jp-error').replaceChildren()
    let title = 'Сегодня'
    let content
    const save = label => button('save', label, 'jp-primary jp-wide')
    switch (page) {
      case 'today':
        content = today()
        break
      case 'stuck':
        title = 'Что мешает?'
        content = `<p>Выберите, что ближе к вашей ситуации.</p>` +
          topic.barriers.map(([label], i) => button('why' + i, label, 'jp-choice jp-wide')).join('')
        break
      case 'tip': {
        title = 'Попробуйте так'
        const [reason, advice] = topic.barriers[draft.reason]
        content = note(reason, advice) + field('obstacle', 'Что ещё мешает?', 'По желанию') +
          button('try', 'Наметить действие', 'jp-primary jp-wide') + button('save', 'Сохранить «Застрял»', 'jp-wide') +
          button('stuck', 'Другая причина', 'jp-link')
        break
      }
      case 'continuing':
        title = 'Продолжаю'
        content = (draft.reason == null ? '' : note('Подсказка', topic.barriers[draft.reason][1])) +
          field('next', 'Что и когда попробуете?', 'Например, завтра перед работой…') + save('Сохранить план')
        break
      case 'done':
        title = 'Итог дня'
        content = field('answer', 'Что получилось?', 'Что вы сделали и что изменилось?') +
          field('obstacle', 'Что помогло или помешало?', 'По желанию') +
          field('next', 'Что продолжите завтра?', 'По желанию') + save('Сохранить итог')
        break
      case 'week':
        title = 'Обзор за 7 дней'
        content = weekly()
        break
    }
    const subtitle = page === 'week' ? 'Личная практика' : 'Шаг ' + step + ' из 30 · ' + (topic.label || topic.title)
    body.innerHTML = `<div class="jp-scene"><div><small>${esc(subtitle)}</small>
      <h2 id="jp-heading" tabindex="-1">${title}</h2></div></div>
      <div class="jp-content">${content}${page !== 'today' && snapshot.active ? button('today', page === 'week' ? 'Открыть «Сегодня» →' : '← К практике', 'jp-link') : ''}</div>`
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
      const data = await request(entry)
      if (stopped) return
      accept(data)
      if (week.current?.revision !== entry.revision + 1) throw new Error('Unconfirmed')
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
      return retryMap ? open('journey') : refresh()
    }
    if (!dialog) return open(action)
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
.iq-practice{color:var(--iq-text);line-height:1.42;font:16px/1.42 -apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif;text-align:left;overflow-wrap:anywhere}
.iq-practice button,.iq-practice textarea{font:inherit;color:inherit;background:var(--iq-cardRaised);border:1px solid var(--iq-border);border-radius:13px;margin:0}
.iq-practice button{min-height:44px;padding:10px;cursor:pointer;font-weight:650;touch-action:manipulation;line-height:1.28}
.iq-practice button:disabled{opacity:.55;cursor:wait}
.iq-practice button:focus-visible,.iq-practice textarea:focus-visible,.iq-practice summary:focus-visible,.iq-practice select:focus-visible{outline:3px solid var(--iq-gold);outline-offset:1px}
.iq-practice small{font-weight:750;text-transform:uppercase;letter-spacing:1px;color:var(--iq-step);font-size:11px;line-height:1.4}
.iq-practice .jp-home{margin-top:14px;border-radius:18px;overflow:hidden;border:1px solid var(--iq-border);background:var(--iq-card)}
.iq-practice .jp-open,.iq-practice .jp-tools button{display:block;width:100%;text-align:left;background:transparent;border:none;border-radius:0;padding:16px 18px}
.iq-practice .jp-open strong{display:block;font-size:18px;font-weight:700;line-height:1.3}
.iq-practice .jp-open>span{display:block;color:var(--iq-sub);font-weight:400;line-height:1.42;font-size:16px;margin:6px 0 11px}
.iq-practice .jp-open b{display:block;color:var(--iq-accent);font-size:15px;font-weight:650}
.iq-practice .jp-open b span{margin-left:4px}
.iq-practice .jp-tools{display:grid;grid-template-columns:1fr 1fr;background:var(--iq-panel);border-top:1px solid var(--iq-border)}
.iq-practice .jp-tools button{padding:14px 15px;font-size:15px}
.iq-practice .jp-tools button+button{border-left:1px solid var(--iq-border)}
.iq-practice .jp-tools span{display:block;font-size:13px;font-weight:400;margin-top:4px;color:var(--iq-muted)}
.iq-practice .jp-home button:focus-visible{outline-offset:-4px}
.iq-practice .jp-home button:active{background:var(--iq-gpale)}
.jp-week-summary h3{margin-top:7px}
.jp-content .jp-history{border-top:1px solid var(--iq-border)}
.jp-content .jp-history summary{cursor:pointer;font-weight:650;font-size:15px;line-height:1.35;padding:14px 0}
.jp-content .jp-results{margin-top:20px}
.jp-content .jp-results h3{margin-bottom:5px}
.jp-content .jp-results>div{margin-top:12px;padding-left:12px;border-left:3px solid var(--iq-gold)}
.jp-content .jp-results>div p{white-space:pre-wrap;color:var(--iq-text)}
.jp-content .jp-results>div+div{border-color:var(--iq-accent)}
@media(max-width:365px){.iq-practice .jp-tools button{padding:12px 9px;font-size:14px}.iq-practice .jp-tools span{font-size:12px}}
.jp-dialog{width:min(94vw,490px);min-width:0;margin:auto;border:0;border-radius:23px;max-width:none;max-height:90vh;max-height:90dvh;padding:0;background:var(--iq-card);overflow:hidden;box-shadow:0 20px 64px rgba(0,0,0,.24)}
.jp-dialog[open]{display:block}
.jp-dialog::backdrop{background:rgba(0,0,0,.62)}
.jp-wrap{display:flex;flex-direction:column;max-height:90vh;max-height:90dvh}
.jp-wrap header,.jp-scene{display:flex;align-items:center;justify-content:space-between;gap:9px;padding:4px 20px}
.jp-wrap header{flex:none;font-size:14px;font-weight:700}
.jp-body{min-height:0;overflow:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch}
.jp-scene{background:var(--iq-bg);padding:16px 20px}
.jp-scene h2{font:600 clamp(27px,7vw,34px)/1.1 Georgia,serif;margin:5px 0 0;outline:none;color:var(--iq-text)}
.jp-content{padding:19px 20px 16px}
.jp-content h3{margin:0;font-size:20px;line-height:1.25;letter-spacing:-.4px}
.jp-content p{margin:0;font-size:15px;line-height:1.45;color:var(--iq-sub)}
.jp-note{font-size:15px;background:var(--iq-panel);padding:13px 15px;border-radius:14px;white-space:pre-line;margin:14px 0}
.jp-note strong,.jp-content article b{display:block;margin-bottom:4px}
.jp-times,.jp-actions,.jp-counts{display:flex;gap:7px;margin:14px 0;flex-wrap:wrap}
.iq-practice .jp-times button,.iq-practice .jp-actions button,.jp-counts span{font-size:14px;flex:1 1 auto;padding:11px 7px}
.iq-practice .jp-times button[aria-pressed=true]{background:var(--iq-gpale);color:var(--iq-accent);border-color:var(--iq-accent)}
.iq-practice .jp-primary{background:var(--iq-g2);border-color:var(--iq-g2);color:var(--iq-onPrimary)}
.iq-practice .jp-help{background:var(--iq-panel);color:var(--iq-step);border-color:var(--iq-border)}
.iq-practice .jp-wide{width:100%;display:block;margin:11px 0}
.iq-practice .jp-choice{text-align:left;padding:13px}
.iq-practice .jp-link{color:var(--iq-accent);background:transparent;border:0;font-size:15px;padding:9px 0}
.jp-content .jp-hint{font-size:13px;margin-top:10px}
.jp-content label{display:block;font-weight:650;font-size:15px;margin-bottom:13px}
.jp-content textarea{width:100%;font-size:16px;font-weight:400;padding:10px 12px;margin-top:6px;display:block;resize:vertical}
.jp-content textarea::placeholder{color:var(--iq-muted);opacity:1}
.jp-content article{padding:11px 0;border-top:1px solid var(--iq-border)}
.jp-content article p{white-space:pre-wrap}
.jp-content .jp-link{display:block}
.jp-content article p+p{margin-top:5px}
.jp-counts span{text-align:center;background:var(--iq-panel);border-radius:14px}
.jp-counts b{display:block;font-size:24px}
.jp-error:not(:empty),.iq-practice .jp-alert{background:var(--iq-dangerSoft);color:var(--iq-danger);font-size:14px;padding:12px 16px;max-height:30vh;overflow-y:auto}
.jp-error button{margin-top:7px;color:var(--iq-text)}
@media(max-width:365px){.jp-content{padding:15px}.jp-scene{padding-left:14px}.jp-actions,.jp-counts{gap:4px}.iq-practice .jp-actions button,.jp-counts span{font-size:13px;padding:10px 5px}}
`
