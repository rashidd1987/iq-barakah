// Match the practice API. Keep each original task index for tracker history.
export function mainTaskIndex(step, skill) {
  return step === 22 && skill === 'II' ? 1 : 0
}

// Only the view is shuffled. Each button still submits its canonical option ID.
export function quizOrders(questions) {
  function shuffle(values) {
    for (let i = values.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      const tmp = values[j]
      values[j] = values[i]
      values[i] = tmp
    }
    return values
  }
  const slots = shuffle([0, 1, 2, 3])
  return questions.map(({ opts, correct }, i) => {
    const order = shuffle(opts.map((_, id) => id).filter(id => id !== correct))
    order.splice(slots[i % slots.length], 0, correct)
    return order
  })
}

// Global program steps, independent of season-local numbers or diagnostic level.
// These prompts are invitations to reflect, never extra assignments.
const journeyPrompts = [
  'Ради чего вы начинаете этот путь? Попробуйте ответить одной фразой.',
  'Что вы хотите успеть утром до того, как откроете телефон?',
  'Посмотрите на завтрашний день. В какое время вам легче сосредоточиться?',
  'Что чаще всего отвлекает вас от важного дела? Заметьте этот момент.',
  'За что вы благодарны сегодня? Что завтра сделаете иначе?',
  'Какое маленькое дело вам удалось повторить несколько дней подряд?',

  'Вспомните привычное дело. С каким намерением вы хотите сделать его сегодня?',
  'Какие три слова описывают вас, если убрать должность и достижения?',
  'После общения с кем вам легче держать слово и делать добро?',
  'Какое одно дело сегодня заслуживает вашего полного внимания?',
  'Чем бы вы занялись, если бы до обеда не открывали соцсети?',
  'С какого места в доме вам хочется начать наводить порядок?',
  'Когда сегодня вы сможете выделить несколько минут на прогулку?',
  'Что вам хотелось бы исправить? Начните с одного посильного поступка.',

  'Что обычно происходит за минуту до того, как вы повторяете привычное действие?',
  'Какое ежедневное дело может напомнить вам о новой привычке?',
  'Вспомните момент, когда реакция была сильнее повода. Что вас задело?',
  'Как вы хотели бы ответить в следующий раз, когда с вами не согласятся?',
  'Чей вклад вы могли не заметить? За что конкретно можно поблагодарить этого человека?',
  'Какое обещание пора выполнить? Вспомните, о чём именно вы договорились.',
  'Подумайте, кому вы могли бы помочь сегодня и что этому человеку нужно.',
  'С каким делом вы обычно справляетесь в одиночку? Кого можно попросить о помощи?',

  'В какой ситуации вам особенно важно поступить так, как вы говорите?',
  'Какой знак внимания сегодня поможет близкому человеку почувствовать вашу заботу?',
  'Какой пример видят дети, когда вы откладываете телефон и слушаете их?',
  'С кем из родных давно не было спокойного разговора?',
  'Какие слова помогут вам высказать несогласие и сохранить уважение?',
  'Какое доброе дело можно сделать сегодня, никому о нём не рассказывая?',
  'Кому приносит пользу ваше дело? Сформулируйте свою миссию одним предложением.',
  'Оглянитесь на пройденный путь. Какую практику вы хотите сохранить надолго?',
]

export function lessonMessage({ kind, step, mini, current, task, answer, graduated }) {
  if (!Number.isInteger(step) || !journeyPrompts[step - 1]) return null
  if (kind === 'lesson') {
    const hint = !current
      ? 'Вы можете перечитать материал. Задания в трекере относятся к текущему шагу.'
      : 'Начните с главного задания. Остальные — по желанию. Отмечайте только сделанное. Внизу урока или в «Трекере» нажмите «Пройти тест шага». Для зачёта нужны два верных ответа из трёх.'
    return { text: journeyPrompts[step - 1], hint, task }
  }
  if (kind === 'wrong') return { text: 'Сравните свой выбор с верным ответом.', answer }
  if (kind === 'retry') return { text: 'Для зачёта нужны два верных ответа из трёх. Можно вернуться к уроку и попробовать снова.', answer }
  if (kind === 'error') return { text: 'Сохранение не подтверждено. Проверьте связь и нажмите «Повторить сохранение».' }
  if (kind === 'saved') {
    const next = step === journeyPrompts.length
      ? 'Какую практику вы берёте с собой дальше?'
      : step === 6 && graduated ? '«Старт» завершён. Какую практику вы хотите сохранить? Шаг 7 доступен после оплаты «Пути» в разделе «Оплата».'
      : graduated ? 'За доступом к следующему сезону обратитесь к куратору.'
        : 'В «Уроках» можно посмотреть свой путь.'
    return { text: 'Шаг ' + step + ' зачтён. ' + next }
  }
  return null
}

// One renderer for the standalone Mini App and Expo web. Content comes from the
// learner's actual lesson and must be treated as text, never as markup.
export function renderLessonHelp(host, state) {
  host.replaceChildren()
  const note = lessonMessage(state)
  if (!note) return
  if (!document.getElementById('iq-lesson-help-style')) {
    const style = document.createElement('style')
    style.id = 'iq-lesson-help-style'
    style.textContent = lessonHelpStyles
    document.head.appendChild(style)
  }
  const card = document.createElement('aside')
  card.className = 'iq-lesson-help'
  card.dataset.kind = state.kind
  if (state.kind === 'lesson') {
    const heading = document.createElement('b')
    heading.textContent = 'Вопрос к уроку'
    card.appendChild(heading)
  }
  const text = document.createElement('p')
  text.textContent = note.text
  card.appendChild(text)
  if (note.answer) {
    const answer = document.createElement('strong')
    answer.textContent = 'Верный ответ — ' + note.answer
    card.appendChild(answer)
  }
  if (note.hint) {
    const details = document.createElement('details')
    details.innerHTML = '<summary>Как выполнить задания</summary><p></p>'
    details.querySelector('p').textContent = note.hint
    if (note.task) {
      const sample = document.createElement('p')
      sample.textContent = 'Главное задание · ' + note.task.replace(/\*([^*\n]+)\*/g, '$1')
      details.appendChild(sample)
    }
    card.appendChild(details)
  } else {
    card.setAttribute('role', state.kind === 'error' ? 'alert' : 'status')
  }
  host.appendChild(card)
}

const lessonHelpStyles = `
.iq-lesson-help,.iq-lesson-help *{box-sizing:border-box}
.iq-lesson-help{padding:14px;margin:12px 0;
  font:500 15px/1.42 system-ui,sans-serif;color:var(--iq-text);text-align:left;
  background:var(--iq-panel);border:1px solid var(--iq-border);border-radius:18px;overflow-wrap:anywhere}
.iq-lesson-help[data-kind="saved"]{background:var(--iq-successSoft);color:var(--iq-accent)}
.iq-lesson-help[data-kind="error"]{background:var(--iq-dangerSoft);color:var(--iq-danger);border-color:currentColor}
.iq-lesson-help b{display:block;font-size:14px;font-weight:700;color:var(--iq-step)}
.iq-lesson-help p,.iq-lesson-help strong{display:block;margin:4px 0 0;white-space:pre-line}
.iq-lesson-help summary{font-weight:700;font-size:14px;color:var(--iq-accent);cursor:pointer;padding:12px 0 9px;min-height:44px}
.iq-lesson-help details:not([open]){margin-bottom:-8px}
.iq-lesson-help details p{font-size:14px;margin:0 0 8px}
.iq-lesson-help details p+p{border-top:1px solid var(--iq-border);padding-top:10px;margin-bottom:0}
`
