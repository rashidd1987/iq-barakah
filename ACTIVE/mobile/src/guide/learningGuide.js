// One set of instructions for the first visit and the permanent help tab.
function guideSteps(mini) {
  return [
    { label: 'Урок', heading: 'Прочитайте урок',
      text: 'На главной нажмите «Продолжить». Прочитайте урок. Ориентир — неделя на практику. Двигайтесь в своём темпе.' },
    { label: 'Задания', heading: 'Поставьте галочку',
      text: 'В «Трекере» откройте задания шага. Отметьте главное задание, когда сделаете его. Остальные — по желанию.' },
    { label: 'Тест', heading: 'Ответьте на 3 вопроса',
      text: mini
        ? 'Внизу урока нажмите «Пройти тест шага». В конце — «Показать результат».'
        : 'В конце урока нажмите «Пройти тест шага». Ответьте на вопросы и нажмите «Завершить шаг».' },
    { label: 'Итог', heading: 'Проверьте результат',
      text: 'Нужны хотя бы 2 верных ответа из 3. На главной откройте «Мой прогресс».' },
  ]
}

// Shared by Telegram and the web app. The host owns lesson access and navigation.
export function mountLearningGuide(host, options) {
  const mini = options.platform === 'miniapp'
  // Returning learners who have already dismissed the old tour keep that choice.
  const seenKey = 'iq_nur_intro_v1_' + options.platform
  const style = document.createElement('style')
  style.textContent = guideStyles
  document.head.appendChild(style)
  const launch = document.createElement('button')
  launch.type = 'button'
  launch.className = 'nur-launch'
  launch.setAttribute('aria-haspopup', 'dialog')
  launch.innerHTML = `<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
    <path d="M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5Q16 3 12 6v14"/></svg>
    <span>Как начать обучение</span><span aria-hidden="true">›</span>`
  host.appendChild(launch)

  let dialog = null
  let offered = false
  let dismissed = false

  function close(remember = true) {
    if (!dialog) return
    if (remember) {
      dismissed = true
      try { localStorage.setItem(seenKey, '1') } catch { /* Private browsing */ }
    }
    if (dialog.open && dialog.close) dialog.close()
    dialog.remove()
    dialog = null
    if (remember && launch.isConnected) launch.focus({ preventScroll: true })
  }

  function open() {
    if (dialog) return
    const lesson = options.getLesson()
    const steps = guideSteps(mini)
    dialog = document.createElement('dialog')
    dialog.className = 'nur-guide'
    dialog.lang = 'ru'
    dialog.setAttribute('role', 'dialog')
    dialog.setAttribute('aria-modal', 'true')
    dialog.setAttribute('aria-labelledby', 'nur-heading')
    dialog.innerHTML = `
      <div class="nur-shell">
        <header class="nur-top">
          <span>IQ Barakah</span>
          <button type="button" data-go="skip" class="nur-skip">Закрыть</button>
        </header>
        <div class="nur-scroll" tabindex="0" role="region" aria-labelledby="nur-heading">
          <h2 id="nur-heading" tabindex="-1">Как начать обучение</h2>
          <ol>${steps.map(({heading, text}) => `<li><strong>${heading}</strong><p>${text}</p></li>`).join('')}</ol>
          <details>
            <summary>Как вернуться к первому уроку?</summary>
            <p>Откройте «Уроки», выберите «${mini ? 'IQ Barakah Старт' : 'Старт'}» и нажмите «Намерение (Ният)». Прогресс сохранится.</p>
          </details>
        </div>
        <footer class="nur-footer">
          ${lesson ? '<button type="button" data-go="next" class="nur-next"></button>' : ''}
          <button type="button" data-go="list" class="${lesson ? 'nur-list' : 'nur-next'}">Все уроки</button>
        </footer>
      </div>`
    if (lesson) {
      const next = dialog.querySelector('.nur-next')
      next.textContent = 'Открыть шаг ' + lesson.step
      next.setAttribute('aria-label', next.textContent + ' · ' + lesson.title)
    }
    const details = dialog.querySelector('details')
    details.addEventListener('toggle', () => {
      if (details.open && details.isConnected) details.scrollIntoView({ block: 'nearest' })
    })
    dialog.addEventListener('click', event => {
      const action = event.target.closest('button[data-go]')?.dataset.go
      if (action === 'skip') return close()
      if (action !== 'next' && action !== 'list') return
      close()
      if (action === 'next' && lesson && options.getLesson()?.step === lesson.step) options.openLesson()
      else options.openList()
    })
    dialog.addEventListener('cancel', event => { event.preventDefault(); close() })
    document.body.appendChild(dialog)
    if (dialog.showModal) dialog.showModal()
    else dialog.setAttribute('open', '')
    dialog.querySelector('h2').focus({ preventScroll: true })
  }

  launch.addEventListener('click', open)
  return {
    offer() {
      if (offered || dismissed || dialog || !host.isConnected) return
      offered = true
      try {
        if (localStorage.getItem(seenKey) === '1') return
      } catch { return }
      if (options.getLesson()?.step === 1) open()
    },
    destroy() {
      close(false)
      launch.remove()
      style.remove()
    },
  }
}

// Telegram and Expo have different global resets.
const guideStyles = `
.nur-launch,.nur-guide,.nur-guide *,.nur-launch *{box-sizing:border-box}
.nur-launch,.nur-guide{
  font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif;
  color:var(--iq-text);text-align:left;line-height:1.35;letter-spacing:normal;white-space:normal;
}
.nur-launch,.nur-guide button,.nur-guide summary{cursor:pointer;touch-action:manipulation}
.nur-launch{
  display:flex;gap:12px;align-items:center;width:100%;min-height:46px;padding:9px 15px;
  border:1px solid var(--iq-border);background:transparent;color:var(--iq-accent);border-radius:14px;font-size:15px;font-weight:600;
}
.nur-launch svg{flex:none}
.nur-launch span:last-child{margin-left:auto;font-size:24px;line-height:1;font-weight:400}
.nur-guide{
  position:fixed;inset:0;z-index:99999;width:min(94vw,464px);max-width:none;margin:auto;
  max-height:92vh;max-height:92dvh;background:var(--iq-card);border:0;border-radius:22px;
  box-shadow:0 22px 80px rgba(0,0,0,.24);padding:0;overflow:hidden;overscroll-behavior:contain;
}
.nur-guide::backdrop{background:rgba(0,0,0,.62)}
.nur-shell{display:flex;flex-direction:column;max-height:92vh;max-height:92dvh;--pad:clamp(16px,5vw,26px)}
.nur-guide button{border:0;min-height:44px;margin:0;padding:8px 0;background:none;color:var(--iq-accent);line-height:1.3;font-family:inherit;font-size:15px;font-weight:600}
.nur-top,.nur-footer{display:flex;align-items:center;flex:none;gap:12px;padding:6px var(--pad)}
.nur-top{justify-content:space-between;color:var(--iq-step);font-size:14px;font-weight:700;letter-spacing:.4px}
.nur-scroll{overflow:auto;overscroll-behavior:contain;padding:0 var(--pad) 6px;min-height:0}
.nur-guide h2{font:600 clamp(24px,6.8vw,31px)/1.16 Georgia,serif;letter-spacing:-.4px;color:var(--iq-text);margin:2px 0 22px;outline:none}
.nur-guide ol{counter-reset:guide;margin:0;padding:0;list-style:none}
.nur-guide li{counter-increment:guide;position:relative;padding:0 0 17px 42px;font-size:17px;line-height:1.28}
.nur-guide li::before{
  content:counter(guide);position:absolute;left:0;top:0;display:grid;place-items:center;
  width:30px;height:30px;border-radius:50%;background:var(--iq-gpale);color:var(--iq-accent);font-size:15px;font-weight:700;
}
.nur-guide p{margin:4px 0 0;font-size:15px;line-height:1.4;color:var(--iq-sub)}
.nur-guide details{border-top:1px solid var(--iq-border);padding-bottom:3px}
.nur-guide summary{padding:12px 0;min-height:44px;font-size:15px;font-weight:600;color:var(--iq-accent)}
.nur-guide details p{margin:0 0 12px}
.nur-footer{border-top:1px solid var(--iq-border);background:var(--iq-panel);padding-block:14px}
.nur-guide .nur-next{flex:1;border-radius:13px;background:var(--iq-g2);color:var(--iq-onPrimary);min-height:50px;padding:10px;font-size:16px}
.nur-guide .nur-list{padding:8px;max-width:40%}
.nur-launch:focus-visible,.nur-guide button:focus-visible,.nur-guide summary:focus-visible,.nur-scroll:focus-visible{outline:3px solid var(--iq-gold);outline-offset:-3px}
.nur-guide .nur-next:focus-visible{outline-color:var(--iq-onPrimary)}
@media(max-height:640px){.nur-top,.nur-footer{padding-block:4px}.nur-guide h2{margin-bottom:14px}.nur-guide li{padding-bottom:12px}}
@media(max-width:355px){.nur-guide li{padding-left:36px}.nur-guide .nur-list{padding-inline:2px}.nur-footer{gap:8px}}
`

// The example has no account, tracker or quiz callbacks. Only the final link leaves it.
export function mountHowTo(host, platform, openList) {
  const steps = guideSteps(platform === 'miniapp')
  const illustrations = [
    '<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/>',
    '<rect x="3" y="4" width="18" height="17" rx="3"/><path d="M8 2v4m8-4v4M3 9h18M8 15l3 3 5-6"/>',
    '<rect x="5" y="4" width="14" height="18" rx="2"/><rect x="9" y="2" width="6" height="4" rx="1" fill="var(--iq-card)"/><path d="M9 11h6m-6 5h4"/>',
    '<path d="M5 21V4c5-5 9 5 15 0v10c-6 5-10-5-15 0"/>',
  ]
  const icon = n => `<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${illustrations[n]}</svg>`
  const root = document.createElement('section')
  root.className = 'how-guide'
  root.setAttribute('aria-label', 'Как пройти шаг')
  root.innerHTML = `<style>${howToStyles}</style>
    <h1>Как пройти шаг</h1>
    <p class="how-lead">Это пример. Прогресс не изменится.</p>
    <div class="how-stages" role="group" aria-label="Выберите часть подсказки">
      ${steps.map(({label}, i) => `<button type="button" data-page="${i}"><span>${icon(i)}</span>${label}</button>`).join('')}
    </div>
    <div class="how-card">
      <div class="how-count"></div>
      <h2 tabindex="-1"></h2><p class="how-instruction"></p>
      <div class="how-example"></div>
      <div class="how-actions">
        <button type="button" data-how="back">Назад</button>
        <button type="button" data-how="next" class="how-primary">Дальше →</button>
      </div>
    </div>
    <button type="button" data-how="lessons">Перейти к урокам →</button>`
  host.appendChild(root)
  const find = selector => root.querySelector(selector)
  const example = find('.how-example')
  const back = find('[data-how="back"]')
  const next = find('[data-how="next"]')
  const lessons = find('[data-how="lessons"]')
  let page = 0, marked = false, answer = ''

  function render(index, focus = true) {
    page = index
    const step = steps[page]
    const last = page === steps.length - 1
    root.querySelectorAll('[data-page]').forEach((button, i) => {
      if (i === page) button.setAttribute('aria-current', 'step')
      else button.removeAttribute('aria-current')
    })
    find('.how-count').textContent = `Тренировка · ${page + 1} из ${steps.length}`
    find('h2').textContent = step.heading
    find('.how-instruction').textContent = step.text
    if (page === 0) {
      example.innerHTML = `<strong>Пример урока</strong><p>За день случается много хорошего. Вспомните, что вас сегодня порадовало.</p>`
    } else if (page === 1) {
      example.innerHTML = `<strong>Попробуйте здесь</strong>
        <button type="button" data-how="mark" role="checkbox" aria-checked="${marked}">
          <span class="how-tick" aria-hidden="true">✓</span>Вспомнить, что сегодня порадовало</button>
        <p role="status"></p>`
      showMark()
    } else if (page === 2) {
      example.innerHTML = `<strong>Пример вопроса</strong><p>Где отметить задание?</p>
        <div class="how-answers"><button type="button" data-how="tracker">В трекере</button>
        <button type="button" data-how="balance">В балансе</button></div><p role="status"></p>`
      showAnswer()
    } else {
      example.innerHTML = `<strong>Что дальше?</strong>
        <p>Шаг зачтён? Выберите следующий в «Уроках».</p>
        <p>Не получилось? Нажмите «Повторить тест».</p>`
    }
    back.hidden = page === 0
    next.textContent = last ? 'Перейти к урокам →' : 'Дальше →'
    lessons.textContent = last ? 'Показать ещё раз' : 'Перейти к урокам →'
    if (focus) {
      host.scrollTop = 0
      find('h2').focus({ preventScroll: true })
    }
  }

  function showMark() {
    find('[data-how="mark"]').setAttribute('aria-checked', String(marked))
    find('[role="status"]').textContent = marked ? 'Ещё одно нажатие снимет галочку.' : 'Нажмите на задание.'
  }

  function showAnswer() {
    for (const option of ['tracker', 'balance']) {
      find(`[data-how="${option}"]`).setAttribute('aria-pressed', String(answer === option))
    }
    find('[role="status"]').textContent = !answer ? '' : answer === 'tracker'
      ? 'Верно! В трекере.' : 'Попробуйте ещё раз.'
  }

  root.addEventListener('click', event => {
    const button = event.target.closest('button')
    if (!button) return
    const { how, page: target } = button.dataset
    if (target !== undefined) return render(Number(target))
    if (how === 'back' && page > 0) return render(page - 1)
    if (how === 'mark') { marked = !marked; return showMark() }
    if (how === 'tracker' || how === 'balance') { answer = how; return showAnswer() }
    if (how === 'next' && page < steps.length - 1) return render(page + 1)
    if (how === 'lessons' && page === steps.length - 1) {
      marked = false
      answer = ''
      return render(0)
    }
    if (how === 'next' || how === 'lessons') openList()
  })
  render(0, false)
  return () => root.remove()
}

const howToStyles = `
.how-guide,.how-guide *{box-sizing:border-box}
.how-guide{width:100%;max-width:540px;margin:auto;padding:clamp(18px,4vh,36px) 16px 20px;color:var(--iq-text);font:16px/1.44 -apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif;text-align:left}
.how-guide h1,.how-guide h2,.how-guide p{margin:0}
.how-guide h1{font:600 clamp(28px,7vw,35px)/1.17 Georgia,serif;letter-spacing:-.6px}
.how-guide .how-lead{margin:8px 0 18px;font-size:15px;color:var(--iq-sub)}
.how-guide button{display:flex;align-items:center;justify-content:center;gap:8px;min-height:46px;font:inherit;font-weight:600;color:var(--iq-accent);background:none;cursor:pointer;touch-action:manipulation;border:0;padding:0}
.how-guide button[hidden]{display:none}
.how-guide button:focus-visible{outline:3px solid var(--iq-gold);outline-offset:2px;border-radius:10px}
.how-stages{display:grid;grid-template-columns:repeat(4,1fr);position:relative;margin:0 -6px 16px}
.how-stages:before{content:"";position:absolute;top:21px;left:12.5%;right:12.5%;border-top:1px solid var(--iq-border)}
.how-stages button{flex-direction:column;font-size:13px;gap:6px;color:var(--iq-muted);position:relative}
.how-stages span{display:grid;place-items:center;width:44px;height:44px;background:var(--iq-card);border:1px solid var(--iq-border);border-radius:50%}
.how-stages [aria-current]{color:var(--iq-accent)}
.how-stages [aria-current] span,.how-guide .how-primary{background:var(--iq-g2);color:var(--iq-onPrimary);border-color:transparent}
.how-card{background:var(--iq-card);border:1px solid var(--iq-border);border-radius:22px;padding:clamp(15px,5vw,24px)}
.how-count,.how-example strong{color:var(--iq-step);font-size:13px;font-weight:700}
.how-card h2{font-size:clamp(21px,5vw,25px);line-height:1.2;letter-spacing:-.35px;margin:6px 0 9px;outline:0}
.how-instruction{color:var(--iq-sub)}
.how-example{background:var(--iq-panel);padding:14px;margin:18px 0;border-radius:14px}
.how-example strong{display:block;margin-bottom:6px;color:var(--iq-accent)}
.how-example p+p{margin-top:10px}
.how-example button,.how-card .how-actions button{border-radius:12px;border:1px solid var(--iq-border);padding:9px 12px;line-height:1.35}
.how-example button{background:var(--iq-card);color:var(--iq-text);font-size:15px}
.how-example [data-how="mark"]{width:100%;text-align:left;justify-content:flex-start;gap:10px}
.how-tick{flex:none;width:24px;height:24px;display:grid;place-items:center;border-radius:50%;border:2px solid var(--iq-muted);color:transparent}
.how-example [aria-checked="true"] .how-tick{background:var(--iq-g2);border-color:var(--iq-g2);color:var(--iq-onPrimary)}
.how-example [role=status]{font-size:14px;color:var(--iq-sub);margin-top:9px}
.how-example [role=status]:empty{margin:0}
.how-answers,.how-actions{display:flex;gap:10px}
.how-answers{margin-top:12px}
.how-answers button,.how-actions .how-primary{flex:1}
.how-answers [aria-pressed="true"]{border-color:var(--iq-accent);background:var(--iq-gpale);color:var(--iq-accent)}
.how-answers [data-how="balance"][aria-pressed="true"]{border-color:var(--iq-step);background:var(--iq-goldpale);color:var(--iq-step)}
.how-guide [data-how="lessons"]{width:100%;margin-top:8px;font-size:15px}
@media(max-height:670px){
  .how-guide{padding:10px 12px 14px;font-size:14px;line-height:1.36}
  .how-guide h1{font-size:23px}
  .how-guide .how-lead{font-size:13px;margin:3px 0 8px}
  .how-stages{margin-bottom:8px}
  .how-stages span{width:34px;height:34px}
  .how-stages button{font-size:12px;gap:3px}
  .how-stages:before{top:16px}
  .how-card{padding:12px}
  .how-card h2{font-size:19px;margin:3px 0 6px}
  .how-example{margin:10px 0;padding:10px}
  .how-example strong{margin-bottom:3px}
  .how-example [role=status]{margin-top:5px;font-size:13px}
  .how-answers{margin-top:6px}
  .how-guide button{min-height:44px}
  .how-guide [data-how="lessons"]{margin-top:0}
}
`
