// A collection derived from retained daily results. No ledger, extra XP or write access.
const prizes = [
  {
    days: 1, title: 'Искатель', item: 'Компас',
    gift: 'Выберите тихое место для прогулки. На десять минут уберите телефон и заметьте, что вас порадовало.',
    art: '<circle cx="20" cy="21" r="14"/><path d="M17 7a3 3 0 1 1 6 0M20 8v3m0 20v3M7 21h3m20 0h3M27 14l-4 10-10 4 4-10z"/><path fill="currentColor" d="m27 14-4 10-6-6z"/>',
  },
  {
    days: 3, title: 'Следопыт', item: 'Фонарь',
    gift: 'Пригласите близкого человека на чай. Расскажите об одном маленьком изменении, которое уже заметили в себе.',
    art: '<path d="M17 9V6a3 3 0 0 1 6 0v3M9 15l11-7 11 7H9zm3 1 2 14h12l2-14M11 34l3-4h12l3 4z"/><path fill="currentColor" d="M20 19c1 3 4 4 2 7a3 3 0 0 1-5-2z"/>',
  },
  {
    days: 7, title: 'Летописец', item: 'Дневник',
    gift: 'Напишите себе письмо на месяц вперёд. Вспомните, что раньше давалось трудно и как вы с этим справились на этой неделе.',
    art: '<path d="M6 9q7-3 14 2 7-5 14-2v22q-7-3-14 2-7-5-14-2zm14 3v21M10 15l6 1m-6 4 6 1m-6 4 6 1"/><path fill="currentColor" d="M25 9v12l3-3 2 2V8z"/>',
  },
  {
    days: 14, title: 'Проводник', item: 'Шатёр',
    gift: 'Подарите себе свободный час. Проведите его там, где легко перевести дух. Решите, для чего хотите чаще находить время.',
    art: '<path d="M3 33h34M7 32 20 8l13 24M20 8V3l9 3-9 2"/><path d="m14 32 6-12 6 12" fill="currentColor"/><path d="m3 25 9-7m16 0 9 7"/>',
  },
  {
    days: 30, title: 'Хранитель пути', item: 'Путеводная звезда',
    gift: 'Соберите близких за общим столом. Поделитесь привычкой, которая осталась с вами, и поблагодарите тех, кто помогал.',
    art: '<path d="M20 2l5 9 10-1-1 10 5 6-10 3-3 9-6-6-7 6-2-9-10-3 6-7-2-9 10 1z"/><path fill="currentColor" d="M20 11l2 7 7 2-7 2-2 7-2-7-7-2 7-2z"/>',
  },
]

function dayWord(n) {
  if (n % 100 >= 11 && n % 100 <= 14) return 'дней'
  return n % 10 === 1 ? 'день' : [2, 3, 4].includes(n % 10) ? 'дня' : 'дней'
}

export function travellerRank(growth) {
  if (!Number.isSafeInteger(growth?.days) || growth.days < 0) return null
  const days = growth.days
  const count = prizes.filter(p => days >= p.days).length
  const prize = prizes[count - 1]
  const next = prizes[count]
  return {
    level: count + 1, days, prize, next, title: prize?.title ?? 'Путник',
    remaining: next ? next.days - days : 0,
    percent: next ? Math.round(100 * days / next.days) : 100,
  }
}

function emblem(prize) {
  return `<svg viewBox="0 0 40 40" width="32" height="32" fill="none" stroke="currentColor"
    stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${prize.art}</svg>`
}

export function rankNotice(before, after, status) {
  const old = travellerRank(before)
  const rank = travellerRank(after)
  if (status !== 'done' || !old || !rank || rank.level <= old.level || rank.days !== old.days + 1) return ''
  return `<div class="jr-unlocked" data-unlocked="${rank.level}" role="status">${emblem(rank.prize)}
    <div><strong>Джарвас получил «${rank.prize.item}»</strong>Уровень ${rank.level} · ${rank.title}</div></div>`
}

function prizeText(index, rank) {
  const prize = prizes[index]
  const left = prize.days - rank.days
  return `<div class="jr-card" role="status">
    <strong>${prize.item} · ${prize.days} ${dayWord(prize.days)}</strong>
    <p>${left > 0 ? `Ещё ${left} ${dayWord(left)} с итогом «Сделал». Откроется звание «${prize.title}» и идея, как отметить успех.` :
      prize.gift}</p>
  </div>`
}

// Values used in markup are fixed copy or numbers. Reflections never enter HTML.
export function renderRewards(pane, data) {
  const rank = travellerRank(data.growth)
  if (!rank) {
    pane.innerHTML = '<p class="jm-help">Не удалось получить историю наград. Откройте «Мой прогресс» ещё раз.</p>'
    return
  }
  const initial = Math.max(0, rank.level - 2)
  const week = offset => data.days.slice(offset, offset + 7).filter(d => d.done > 0).length
  const now = week(7)
  const before = week(0)
  const steps = Number.isInteger(data.growth.steps) && data.growth.steps >= 0 && data.growth.steps <= 30
    ? data.growth.steps : null
  const badges = prizes.map((p, i) => {
    const earned = rank.days >= p.days
    return `<button type="button" data-prize="${i}" data-earned="${earned}" aria-pressed="${i === initial}"
      aria-label="${p.item}, ${p.days} ${dayWord(p.days)}, ${earned ? 'получено' : 'впереди'}">
      <span>${emblem(p)}${earned ? '<i aria-hidden="true">✓</i>' : ''}</span>${p.days} ${dayWord(p.days)}</button>`
  }).join('')
  const next = rank.next ? `До награды «${rank.next.item}» · ${rank.remaining} ${dayWord(rank.remaining)}` : 'Все пять наград собраны'
  const pose = rank.level >= 5 ? 'jp-star' : rank.level >= 3 ? 'jp-book' : ''
  pane.innerHTML = `<section class="jr" data-growth-days="${rank.days}" data-rank="${rank.level}">
    <div class="jr-scene">
      <div class="jr-info"><small>Уровень ${rank.level} из 6</small><h3>${rank.title}</h3>
        <p>${rank.days} ${dayWord(rank.days)} практики</p></div>
      <div class="jr-portrait" aria-hidden="true"><span class="jp-avatar ${pose}"></span>
        ${rank.prize ? `<span class="jr-gear">${emblem(rank.prize)}</span>` : ''}</div>
      <div class="jr-next"><div class="jm-strip"><i style="width:${rank.percent}%"></i></div>${next}</div>
    </div>
    <h3>Награды Джарваса</h3>
    <div class="jr-gallery">${badges}</div>
    <div class="jr-prize">${prizeText(initial, rank)}</div>
    <h3>Что изменилось в жизни</h3>
    <div class="jr-change">
      <div><span>Дней с результатом за неделю</span><b>${now} из 7</b></div>
      <div><span>За предыдущие 7 дней</span><b>${before} из 7</b></div>
      ${steps == null ? '' : `<div><span>Уроков применили за всё время</span><b>${steps} из 30</b></div>`}
    </div>
    <button type="button" class="jr-link" data-practice="changes">Мои результаты за 7 дней →</button>
    <p class="jm-help">${now ? 'Что на этой неделе стало легче? Вспомните конкретный поступок и запишите его в итоге дня.' :
      'Выберите действие в «Сегодня», попробуйте его в жизни и нажмите «Сделал». Расскажите, что получилось.'}</p>
    <p class="jm-help">Один день по Москве с сохранённым итогом «Сделал» даёт один день практики. Перерывы не обнуляют результат. При изменении итога награды пересчитываются.</p>
  </section>`
  const gallery = pane.querySelector('.jr-gallery')
  gallery.addEventListener('click', e => {
    const button = e.target.closest('[data-prize]')
    if (!button) return
    gallery.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === button)))
    pane.querySelector('.jr-prize').innerHTML = prizeText(+button.dataset.prize, rank)
  })
}

export const rewardStyles = `
.jm-hero.jr-open{display:none}
.jr-scene{background:linear-gradient(90deg,#0e3d31 1%,#124536de 46%,#0d352928 97%),var(--jp-sky) center 68%/cover;display:grid;grid-template-columns:1fr 42%;align-items:center;border-radius:19px;overflow:hidden;isolation:isolate;color:#fffefa}
.jr-portrait{grid-area:1/2;display:grid;place-items:center;position:relative;padding:8px 8px 4px 0}
.jr-portrait .jp-avatar{width:100%;max-width:164px;filter:drop-shadow(0 4px 3px #183a2985)}
.jr-portrait:before{position:absolute;content:"";width:86%;aspect-ratio:1;border:1px solid #efdc94a6;border-radius:50%;box-shadow:0 0 0 5px #e7c76533}
.jr-gear,.jr-gallery span{display:grid;place-items:center;border-radius:50%;color:#ffe5a8;background:#154f3b;border:2px solid #d5af57;box-shadow:inset 0 0 0 2px #ffffff17}
.jr-gear{position:absolute;bottom:6%;left:0;width:44px;height:44px;box-shadow:0 3px 12px #08271f55}
.jr-info{padding:10px 0 8px 16px;min-width:0}
.jr-info small{color:#f8dba0}
.jr-info h3{font:600 clamp(20px,6vw,28px)/1.1 Georgia,serif;color:white;hyphens:auto}
.jr-info p{font-size:14px;margin:4px 0}
.jr-next{grid-column:1/-1;background:#0e3d31df;padding:13px 16px;font-size:13px;color:#fff0c8}
.jr-next .jm-strip{margin-bottom:8px}
.jr>h3{margin:16px 0 7px}
.jr-gallery{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:3px}
.iq-practice .jr-gallery button{padding:6px 0;border:1px solid transparent;font-size:12px;font-weight:600;background:transparent}
.iq-practice .jr-gallery button[aria-pressed=true]{background:#fff6de;border-color:#d0ae63}
.jr-gallery span{width:min(88%,48px);aspect-ratio:1;margin:0 auto 7px;position:relative}
.jr-gallery span svg{max-width:75%}
.jr-gallery i{font:800 11px/17px system-ui;color:#134638;background:#ffe09a;border-radius:50%;position:absolute;width:17px;bottom:-3px;right:-4px}
.jr-gallery [data-earned=false] span{background:#ecf0e9;border:1px dashed #9eada1;color:#65796e}
.jr-card,.jr-unlocked{background:#fff6e2;color:#664b16;padding:12px 14px;margin-top:8px;border-radius:14px}
.jr-unlocked{display:flex;align-items:center;gap:10px;margin:0 0 15px;font-size:14px}
.jr-unlocked svg{flex:none}.jr-unlocked strong{display:block}
.jr-card p{margin:4px 0 0;font-size:14px}
.jr-change>div{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 0;border-top:1px solid #dde7de}
.jr-change b{white-space:nowrap}
.iq-practice .jr-link{border:0;width:100%;text-align:left;padding:11px 14px;margin:10px 0 0;display:flex;align-items:center;justify-content:space-between;gap:4px;font-size:14px;color:#154c39;background:#eef4ea}
.jr-link small{letter-spacing:.25px}
@media(max-width:365px){
 .iq-practice .jr-gallery button{font-size:11px}
 .jr-info{padding-left:12px}.jr-info p{font-size:12px}.jr-next{font-size:12px;padding:10px 12px}
 .jr-gear{width:34px;height:34px}.jr-gear svg{width:24px;height:24px}
}
`
