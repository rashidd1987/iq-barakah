// This module also runs inside the single-file Telegram app. The host only
// supplies navigation and a read-only snapshot. Examples never call the API.
export function mountLearningGuide(host, options) {
  const mini = options.platform === 'miniapp'
  const seenKey = 'iq_nur_intro_v1_' + options.platform
  const style = document.createElement('style')
  style.textContent = guideStyles
  document.head.appendChild(style)
  const launch = document.createElement('button')
  launch.type = 'button'
  launch.className = 'nur-launch'
  launch.setAttribute('aria-haspopup', 'dialog')
  launch.innerHTML = `<span aria-hidden="true" class="nur-figure"></span>
    <span><strong>Как проходить обучение</strong><small>Джарвас покажет на примере</small></span>
    <span aria-hidden="true" class="nur-chevron">›</span>`
  launch.style.setProperty('--nur-sprite', 'url("' + options.sprite + '")')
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
    let page = 0
    let marked = false
    let answer = null
    let time = ''
    const phases = ['Знакомство', 'Урок', 'Практика', 'Трекер', 'Тест', 'Ваш путь']
    dialog = document.createElement('dialog')
    dialog.className = 'nur-guide'
    dialog.lang = 'ru'
    dialog.setAttribute('role', 'dialog')
    dialog.setAttribute('aria-modal', 'true')
    dialog.setAttribute('aria-labelledby', 'nur-heading')
    dialog.style.setProperty('--nur-sprite', 'url("' + options.sprite + '")')
    dialog.style.setProperty('--nur-landscape', 'url("' + options.backdrop + '")')
    dialog.innerHTML = `
      <div class="nur-shell">
        <header class="nur-top">
          <button type="button" data-go="back" aria-label="Назад" class="nur-back">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M20 12H4m7-7-7 7 7 7" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </button>
          <div class="nur-meter" role="progressbar" aria-label="Знакомство с обучением" aria-valuemin="1"
            aria-valuemax="${phases.length}">${phases.map(() => '<i></i>').join('')}</div>
          <button type="button" data-go="skip" class="nur-skip">Пропустить</button>
        </header>
        <div class="nur-scroll">
          <div class="nur-view" aria-hidden="true">
            <div class="nur-name">IQ <em>Barakah</em></div>
            <div class="nur-figure"></div>
          </div>
          <section class="nur-copy">
            <div class="nur-phase"></div>
            <h2 id="nur-heading" tabindex="-1"></h2>
            <p class="nur-speech"></p>
            <div class="nur-example"></div>
          </section>
        </div>
        <footer class="nur-footer">
          <button type="button" data-go="next" class="nur-next"></button>
          <button type="button" data-go="list" class="nur-list">Все уроки</button>
        </footer>
      </div>`
    const select = selector => dialog.querySelector(selector)
    const scroll = select('.nur-scroll')
    const example = select('.nur-example')
    const next = select('.nur-next')
    const meter = select('.nur-meter')
    const last = phases.length - 1

    function render() {
      const lesson = options.getLesson()
      const number = lesson && Number.isInteger(lesson.step) ? lesson.step : 1
      const title = lesson ? lesson.title : 'Намерение (Ният)'
      const practice = mini ? 'Задания шага' : 'Практика'
      const slides = [
        ['Ас-саляму алейкум!', 'Я Джарвас. Покажу, как пройти урок, применить его в жизни и открыть следующий шаг.', 'Начать знакомство'],
        ['Откройте свой урок', mini
          ? 'На главной нажмите карточку с номером шага. Чтобы повторить первый урок, откройте «Уроки» → «IQ Barakah Старт» → «Намерение (Ният)».'
          : 'На главной нажмите «Продолжить». Чтобы повторить первый урок, откройте «Уроки» → «Старт» → «Намерение (Ният)».', 'К практике'],
        ['Выберите одно дело', 'Прочитайте урок. В разделе «' + practice + '» выберите задание, с которого начнёте. Когда вам удобно его выполнить?', 'К трекеру'],
        ['Отметьте сделанное', 'Откройте «Трекер», выберите сегодняшний день и найдите задания своего шага. Нажмите на выполненное задание.', 'Как пройти тест'],
        ['Закрепите урок', mini
          ? 'Когда выполните и отметите все задания шага, в «Трекере» появится кнопка «Пройти тест шага».'
          : 'В конце урока нажмите «Начать тест». Ответьте на все вопросы и нажмите «Завершить шаг» или «Повторить тест».', 'Дальше'],
        ['Можно начинать!', 'После успешного теста дождитесь сохранения результата. В «Уроках» вы увидите галочку у пройденного шага.', lesson ? 'Открыть шаг ' + number : 'К списку уроков'],
      ]
      const [heading, text, button] = slides[page]
      dialog.dataset.page = String(page)
      select('.nur-view .nur-figure').dataset.pose = page === last ? 'star' : [1,2,4].includes(page) ? 'book' : 'hello'
      meter.setAttribute('aria-valuenow', String(page + 1))
      Array.from(meter.children).forEach((dot,i) => dot.classList.toggle('filled', i <= page))
      select('.nur-back').disabled = page === 0
      select('.nur-skip').textContent = page === last ? 'Закрыть' : 'Пропустить'
      select('.nur-phase').textContent = 'Джарвас  ·  ' + phases[page] + '  ·  ' + (page + 1) + ' из ' + phases.length
      select('h2').textContent = heading
      select('.nur-speech').textContent = text
      next.textContent = button
      select('.nur-list').hidden = page !== last || !lesson
      if (page === 0) {
        example.innerHTML = `<div class="nur-note"><strong>Начните с намерения</strong>
          Перед делом остановитесь на три секунды. Задайте себе вопрос «Ради чего я это делаю?»</div>`
      } else if (page === 1) {
        example.innerHTML = `<div class="nur-hint">Попробуйте на примере</div>
          <button type="button" class="nur-sample" data-go="next"><span>
          <small>Шаг ${number} из 30</small><strong></strong></span>
          <b>${mini ? 'Открыть урок' : 'Продолжить'} →</b></button>`
        select('.nur-sample strong').textContent = title
      } else if (page === 2) {
        example.innerHTML = `<div class="nur-note"><strong>Пример · Обновить намерение перед делом</strong>
          <div class="nur-choice">${['Утром','Днём','Вечером'].map(label =>
            '<button type="button" data-go="time" aria-pressed="' + (time === label) + '">' + label + '</button>'
          ).join('')}</div><small>Это пример. Напоминание не создаётся.</small></div>`
      } else if (page === 3) {
        example.innerHTML = `<div class="nur-hint">Тренировка · в трекер не попадёт</div>
          <button type="button" data-go="check" class="nur-check" role="checkbox"><i aria-hidden="true"></i>
          <span>Обновить намерение перед делом<small></small></span></button><div class="nur-feedback" role="status"></div>`
        select('.nur-check small').textContent = time || 'Сегодня'
        showMark()
      } else if (page === 4) {
        example.innerHTML = `<div class="nur-hint">Для зачёта нужны 2 верных ответа из 3.</div>
          <strong>Что нужно для зачёта шага?</strong>
          <div class="nur-choice">
            <button type="button" data-go="marks">Галочки</button>
            <button type="button" data-go="test">Сданный тест</button>
          </div><div class="nur-feedback" role="status"></div>`
        showAnswer()
      } else {
        example.innerHTML = `<div class="nur-note"><strong>«Старт» и три сезона · 30 шагов</strong>
          После зачёта откроется следующий шаг. Когда закончите «Старт» или сезон, обратитесь к куратору за доступом к следующему сезону.</div>`
      }
      scroll.scrollTop = 0
      select('h2').focus({preventScroll:true})
    }

    function showMark() {
      select('.nur-check').setAttribute('aria-checked', String(marked))
      select('.nur-check i').textContent = marked ? '✓' : ''
      select('.nur-feedback').textContent = marked ? 'Готово! Нажмите ещё раз, чтобы снять галочку.' : 'Попробуйте поставить галочку.'
    }
    function showAnswer() {
      for (const item of example.querySelectorAll('button')) {
        item.setAttribute('aria-pressed', String(item.dataset.go === answer))
      }
      select('.nur-feedback').textContent = answer === 'test' ? 'Верно! Теперь вы знаете, как завершить шаг.'
        : answer === 'marks' ? 'Галочки отмечают практику. Для зачёта нужен тест.' : 'Пробный вопрос. Ответ не сохраняется.'
    }
    dialog.addEventListener('click', event => {
      const target = event.target.closest('button[data-go]')
      if (!target || target.disabled) return
      const action = target.dataset.go
      if (action === 'skip') return close()
      if (action === 'back') { page--; render(); return }
      if (action === 'time') {
        time = target.textContent
        for (const item of example.querySelectorAll('button')) item.setAttribute('aria-pressed', String(item === target))
        return
      }
      if (action === 'check') { marked = !marked; showMark(); return }
      if (action === 'test' || action === 'marks') { answer = action; showAnswer(); return }
      if (action === 'next' && page < last) { page++; render(); return }
      const lesson = options.getLesson()
      close()
      if (action === 'next' && lesson) options.openLesson()
      else options.openList()
    })
    dialog.addEventListener('cancel', event => { event.preventDefault(); close() })
    document.body.appendChild(dialog)
    if (dialog.showModal) dialog.showModal()
    else dialog.setAttribute('open', '')
    render()
  }

  launch.addEventListener('click', open)
  return {
    offer() {
      if (offered || dismissed || dialog || !host.isConnected) return
      offered = true
      try {
        if (localStorage.getItem(seenKey) === '1') return
      } catch { return }
      open()
    },
    destroy() {
      close(false)
      launch.remove()
      style.remove()
    },
  }
}

// Keep selectors scoped. Telegram and Expo have different global resets.
const guideStyles = `
.nur-launch,.nur-guide,.nur-guide *,.nur-launch *{box-sizing:border-box}
.nur-launch,.nur-guide{
  font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif;
  color:#133f34;text-align:left;line-height:1.35;letter-spacing:normal;
  -webkit-text-size-adjust:100%;color-scheme:light;
}
.nur-launch,.nur-guide button{cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.nur-launch{
  display:flex;align-items:center;gap:10px;width:100%;padding:7px 17px 7px 9px;
  border-radius:18px;border:1px solid #d9d9bd;background:linear-gradient(105deg,#fdf4d8,#fcfbf3 60%,#f3f8ef);
  box-shadow:0 3px 8px #132e2010;
}
.nur-launch strong{display:block;font-size:15px;font-weight:750;letter-spacing:-.28px}
.nur-launch small{display:block;font-size:13px;color:#516a5c;margin-top:2px}
.nur-launch .nur-chevron{font:26px/1 Arial,sans-serif;margin-left:auto;color:#387363}
.nur-figure{background:var(--nur-sprite) 0 50% / 300% 100% no-repeat;flex:none}
.nur-launch .nur-figure{width:49px;height:49px}
.nur-guide{
  position:fixed;z-index:20000;inset:0;margin:auto;padding:0;border:0;
  width:min(100%,470px);height:min(100%,870px);max-width:none;max-height:none;
  background:#fcfaf3;border-radius:25px;box-shadow:0 24px 90px #001e1855;
  overflow:hidden;font-size:16px;isolation:isolate;
}
.nur-guide:not([open]){display:none}
.nur-guide::backdrop{background:rgba(1,24,21,.65)}
.nur-guide button{font:inherit;border:0;background:none;color:inherit;min-height:44px;padding:0;margin:0}
.nur-guide button:focus-visible,.nur-launch:focus-visible{outline:3px solid #a66c15;outline-offset:2px}
.nur-guide button:active,.nur-launch:active{transform:translateY(1px);filter:brightness(.95)}
.nur-shell{display:flex;flex-direction:column;height:100%;overflow:hidden}
.nur-top{
  display:flex;flex:none;align-items:center;gap:14px;
  background:#fffbf2;padding:calc(7px + env(safe-area-inset-top,0px)) 20px 7px 10px
}
.nur-top .nur-back{display:grid;place-items:center;width:44px;flex:none}
.nur-top .nur-back:disabled{visibility:hidden}
.nur-meter{display:flex;flex:1;gap:5px}
.nur-meter i{height:5px;border-radius:5px;flex:1;background:#dfdfcf}
.nur-meter .filled{background:#1d604d}
.nur-top .nur-skip{font-size:14px;font-weight:600;color:#426355}
.nur-scroll{overflow-y:auto;overscroll-behavior:contain;display:flex;flex-flow:column;flex:auto;min-height:0}
.nur-view{
  position:relative;display:flex;align-items:center;justify-content:end;flex-direction:column;
  flex:1 0 auto;min-height:215px;overflow:hidden;padding:35px 0 39px;
  background:#f9edd1 var(--nur-landscape) center 74% / cover no-repeat;
}
.nur-view:before{content:'';position:absolute;inset:0 0 auto;height:80px;background:linear-gradient(#fffbf2,transparent)}
.nur-view:after{content:'';position:absolute;bottom:34px;width:32%;height:18px;border-radius:50%;
  background:radial-gradient(ellipse,#56381154 0%,transparent 69%)}
.nur-name{position:absolute;top:11px;font-weight:800;font-size:18px;letter-spacing:-.6px;text-shadow:0 1px 6px #fff}
.nur-name em{font-style:normal;color:#886322}
.nur-view .nur-figure{position:relative;z-index:1;filter:drop-shadow(0 6px 7px #693a0926);
  width:clamp(150px,24vh,222px);aspect-ratio:1;animation:nur-arrive .32s ease-out both}
.nur-guide[data-page="0"] .nur-view .nur-figure{width:clamp(180px,31vh,274px)}
.nur-figure[data-pose="book"]{background-position:50% 50%}
.nur-figure[data-pose="star"]{background-position:100% 50%}
@keyframes nur-arrive{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
.nur-copy,.nur-footer{background:#fffdf7;position:relative;flex:none;padding:0 24px}
.nur-copy{
  margin-top:-24px;border-radius:26px 26px 0 0;box-shadow:0 -6px 26px #48381514;
  padding-top:23px;padding-bottom:12px;
}
.nur-phase{font-size:12px;font-weight:750;letter-spacing:1.15px;color:#846322;text-transform:uppercase}
.nur-copy h2{font-size:clamp(24px,6.8vw,29px);font-weight:780;line-height:1.14;letter-spacing:-.8px;
   color:#103c31;margin:9px 0 10px;padding:0;outline:none;text-wrap:balance}
.nur-speech{margin:0;font-size:16px;line-height:1.45;color:#374e45}
.nur-example{margin-top:17px;font-size:15px;line-height:1.4}
.nur-example strong{display:block;font-size:16px;font-weight:700}
.nur-note{border-left:3px solid #ca9e43;border-radius:0 14px 14px 0;background:#f6f3e6;padding:12px 15px;color:#435444}
.nur-note strong{margin-bottom:4px;color:#234c3d}
.nur-guide small,.nur-feedback,.nur-hint{font-size:13px;color:#546655;line-height:1.35}
.nur-guide small,.nur-feedback{margin-top:7px;display:block}
.nur-hint{margin-bottom:7px}
.nur-feedback{min-height:18px}
.nur-example .nur-sample,.nur-example .nur-check{
  display:flex;align-items:center;gap:13px;text-align:left;width:100%;border-radius:16px;
  padding:12px 15px;background:#f1f5ec;border:1px solid #cedecc;
}
.nur-example .nur-sample{justify-content:space-between}
.nur-sample b{flex:none;font-size:13px;color:#1c644b}
.nur-guide .nur-sample small{margin:0 0 3px}
.nur-guide .nur-check small{margin-top:2px}
.nur-check i{background:white;border:1.5px solid #608473;width:26px;height:26px;border-radius:9px;
  display:grid;place-items:center;flex:none;font:700 16px/1 Arial,sans-serif}
.nur-choice{display:flex;gap:7px;margin-top:9px;flex-wrap:wrap}
.nur-choice button{flex:auto;padding:6px 10px;border-radius:12px;background:#fffdf7;
  font-weight:600;font-size:14px;border:1px solid #b3c7b8}
.nur-check[aria-checked="true"] i,.nur-choice button[aria-pressed="true"]{background:#19624b;color:white;border-color:#19624b}
.nur-check[aria-checked="true"] span{text-decoration:line-through}
.nur-choice [data-go="marks"][aria-pressed="true"]{color:#88471b;background:#fff0de;border-color:#c2925f}
.nur-footer{padding-top:10px;padding-bottom:calc(21px + env(safe-area-inset-bottom,0px))}
.nur-footer .nur-next{display:flex;align-items:center;justify-content:center;
  width:100%;min-height:54px;border-radius:16px;padding:12px 40px;position:relative;
  background:linear-gradient(135deg,#1f684f,#0b483c);color:#fffdf5;
  box-shadow:0 5px 14px #103e3026,inset 0 1px #ffffff35;font-weight:700;font-size:16px}
.nur-footer .nur-next:after{content:'→';font:21px Arial,sans-serif;position:absolute;right:18px}
.nur-footer .nur-list{width:100%;margin-top:5px;font-weight:600;font-size:15px}
.nur-footer .nur-list[hidden]{display:none}
@media(max-width:500px){.nur-guide{border-radius:0;height:100%;width:100%}}
@media(max-height:730px),(max-width:355px){
  .nur-top{padding-top:env(safe-area-inset-top,0px);padding-bottom:0}
  .nur-copy{padding:16px 18px 9px}
  .nur-copy h2{font-size:24px;margin:6px 0}
  .nur-speech{font-size:15px;line-height:1.35}
  .nur-example{margin-top:11px;font-size:14px}
  .nur-footer{padding:8px 18px calc(12px + env(safe-area-inset-bottom,0px))}
  .nur-footer .nur-next{min-height:48px}
  .nur-view{min-height:150px;padding:22px 0 29px}
  .nur-view .nur-figure{width:clamp(94px,20vh,145px)}
  .nur-guide[data-page="0"] .nur-view .nur-figure{width:clamp(120px,25vh,172px)}
  .nur-view:after{bottom:23px}
  .nur-name{top:4px;font-size:15px}
}
@media(max-height:615px){
  .nur-top{gap:9px;padding-right:15px}
  .nur-copy{padding:12px 15px 6px}
  .nur-copy h2{font-size:22px;margin:4px 0 6px}
  .nur-view{min-height:118px;padding:10px 0 25px}
  .nur-view .nur-figure{width:96px}
  .nur-name{display:none}
  .nur-view:after{bottom:20px}
  .nur-note{padding:9px 11px}
  .nur-example{margin-top:9px}
  .nur-example strong{font-size:15px}
  .nur-feedback{margin-top:5px}
  .nur-footer{padding-top:5px}
  .nur-footer .nur-list{margin-top:0}
}
@media(prefers-reduced-motion:reduce){.nur-view .nur-figure{animation:none}}
`
