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
    const steps = [
      ['Откройте урок', mini
        ? 'На главной выберите карточку текущего шага и прочитайте урок.'
        : 'На главной нажмите «Продолжить» и прочитайте урок.'],
      ['Выполните задания', 'В «Трекере» раскройте «Задания шага» и отметьте выполненные задания. Личные привычки добавляйте по желанию.'],
      ['Пройдите тест', mini
        ? 'Когда отметите все задания, в «Трекере» появится кнопка «Пройти тест шага».'
        : 'В конце урока нажмите «Начать тест». Ответьте на вопросы и нажмите «Завершить шаг».'],
      ['Проверьте результат', 'Для зачёта нужны хотя бы 2 верных ответа из 3. Дождитесь сохранения и откройте «Мой прогресс» на главной.'],
    ]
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
          <ol>${steps.map(([heading, text]) => `<li><strong>${heading}</strong><p>${text}</p></li>`).join('')}</ol>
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
