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

export function travellerMessage({ kind, step, mini, current, task, answer, graduated }) {
  if (!Number.isInteger(step) || !journeyPrompts[step - 1]) return null
  if (kind === 'lesson') {
    const hint = !current
      ? 'Вы можете перечитать материал. Задания в трекере относятся к текущему шагу.'
      : mini
        ? 'Выполните задания и отметьте их в «Трекере» за сегодня. После всех отметок там появится кнопка «Пройти тест шага».'
        : 'Отмечайте выполненные задания в «Трекере». В конце урока нажмите «Начать тест». Для зачёта нужны два верных ответа из трёх.'
    return { pose: 'hello', text: journeyPrompts[step - 1], hint, task }
  }
  if (kind === 'wrong') return { pose: 'book', text: 'Сравните свой выбор с верным ответом.', answer }
  if (kind === 'retry') return { pose: 'book', text: 'Для зачёта нужны два верных ответа из трёх. Можно вернуться к уроку и попробовать снова.', answer }
  if (kind === 'error') return { pose: 'hello', text: 'Сохранение не подтверждено. Проверьте связь и повторите отправку ответов.' }
  if (kind === 'saved') {
    const next = step === journeyPrompts.length
      ? 'Какую практику вы берёте с собой дальше?'
      : graduated ? 'За доступом к следующему сезону обратитесь к куратору.'
        : 'В «Уроках» можно посмотреть свой путь.'
    return { pose: 'star', text: 'Альхамдулиллях! Шаг ' + step + ' зачтён. ' + next }
  }
  return null
}

// One renderer for the standalone Mini App and Expo web. Content comes from the
// learner's actual lesson and must be treated as text, never as markup.
export function renderTraveller(host, sprite, state) {
  host.replaceChildren()
  const note = travellerMessage(state)
  if (!note) return
  if (!document.getElementById('iq-traveller-style')) {
    const style = document.createElement('style')
    style.id = 'iq-traveller-style'
    style.textContent = travellerStyles
    document.head.appendChild(style)
  }
  const card = document.createElement('aside')
  card.className = 'iq-traveller'
  card.dataset.pose = note.pose
  card.dataset.kind = state.kind
  card.innerHTML = '<span aria-hidden="true"></span><div><b>Джарвас</b><p></p></div>'
  card.firstElementChild.style.backgroundImage = 'url("' + sprite + '")'
  const body = card.lastElementChild
  body.querySelector('p').textContent = note.text
  if (note.answer) {
    const answer = document.createElement('strong')
    answer.textContent = state.kind === 'retry' ? 'Верный ответ — ' + note.answer : note.answer
    body.appendChild(answer)
  }
  if (note.hint) {
    const details = document.createElement('details')
    details.innerHTML = '<summary>Как выполнить задания</summary><p></p>'
    details.querySelector('p').textContent = note.hint
    if (note.task) {
      const sample = document.createElement('p')
      sample.textContent = 'Первое задание · ' + note.task.replace(/\*([^*\n]+)\*/g, '$1')
      details.appendChild(sample)
    }
    body.appendChild(details)
  } else {
    card.setAttribute('role', state.kind === 'error' ? 'alert' : 'status')
  }
  host.appendChild(card)
}

const travellerStyles = `
.iq-traveller,.iq-traveller *{box-sizing:border-box}
.iq-traveller{display:flex;align-items:flex-start;gap:12px;padding:14px 14px 14px 10px;margin:12px 0;
  font:500 15px/1.42 system-ui,sans-serif;color:#133c30;text-align:left;
  background:#fcf7e9;border:1px solid #ded4b6;border-radius:18px;overflow-wrap:anywhere}
.iq-traveller[data-kind="saved"]{background:#e8f5e9;border-color:#aed3bd}
.iq-traveller>span{flex:none;width:clamp(54px,18vw,78px);aspect-ratio:1;background:0 50% / 300% 100% no-repeat}
.iq-traveller[data-pose="book"]>span{background-position:50% 50%}
.iq-traveller[data-pose="star"]>span{background-position:100% 50%}
.iq-traveller>div{flex:1;min-width:0}
.iq-traveller b{display:block;font-size:11px;font-weight:800;letter-spacing:1.25px;text-transform:uppercase;color:#795319}
.iq-traveller p,.iq-traveller strong{display:block;margin:4px 0 0;white-space:pre-line}
.iq-traveller summary{font-weight:700;font-size:14px;color:#14604a;cursor:pointer;padding:12px 0 9px;min-height:44px}
.iq-traveller details:not([open]){margin-bottom:-8px}
.iq-traveller details p{font-size:14px;margin:0 0 8px}
.iq-traveller details p+p{border-top:1px solid #ded4b6;padding-top:10px;margin-bottom:0}
`
