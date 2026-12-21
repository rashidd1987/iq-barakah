import React from 'react'
import { ScrollView } from 'react-native'
import ScreenHeader from '../components/ScreenHeader'
import { useTheme } from '../context/ThemeContext'

const diagnostics = [
  { type: 'business', icon: '⚓', title: 'Бизнес-диагностика', sub: 'Стратегия · Финансы · Команда · Продажи и ещё 11' },
  { type: 'personal', icon: '🌙', title: 'Личная жизнь', sub: 'Иман · Здоровье · Семья · Время и ещё 11' },
]
const steps = [
  'Оцени каждый из 15 отсеков от 0 до 100',
  'Увидишь где пробоины — критические и требующие внимания',
  'Получите рекомендации по сферам, которые требуют внимания',
  'Результаты сохранятся — можно отслеживать прогресс раз в месяц',
]

function previousResult(type: string) {
  try {
    const data = JSON.parse(localStorage.getItem('ship_' + type) || 'null')
    const scores: unknown = data?.scores
    if (!Array.isArray(scores) || scores.length !== 15 || !scores.every(n => Number.isFinite(n) && n >= 0 && n <= 100)) return null
    const date = new Date(data.ts || data.date)
    return {
      score: Math.round(scores.reduce((sum, n) => sum + n, 0) / scores.length),
      date: Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('ru', { day: 'numeric', month: 'short' }),
    }
  } catch { return null }
}

// This tab is registered on the web only. Both diagnostics share the miniapp's launcher.
export default function ShipScreen() {
  const { colors } = useTheme()
  return (
    <ScrollView style={{ backgroundColor: colors.bg }}>
      <ScreenHeader compact badge="Диагностика" title="Корабль Бараката" subtitle="15 отсеков · Найди пробоины · Получи разбор" />
      <div className="iq-ship">
        <style>{`
          .iq-ship {display:grid;gap:14px;padding:18px;color:${colors.text};font-family:-apple-system,BlinkMacSystemFont,'SF Pro Text','Segoe UI',sans-serif}
          .iq-ship section {padding:18px;background:${colors.card};border:1.5px solid ${colors.border};border-radius:18px;box-shadow:0 3px 10px ${colors.shadow + (colors.shadow === '#000000' ? '3d' : '0a')}}
          .iq-ship header {display:flex;align-items:center;gap:12px;margin-bottom:10px}
          .iq-ship header span {display:grid;place-items:center;width:48px;height:48px;border-radius:14px;font-size:22px;flex-shrink:0}
          .iq-ship h2 {margin:0;font-size:17px;font-weight:800}
          .iq-ship small {display:block;margin-top:2px;font-size:12px;color:${colors.muted}}
          .iq-ship a {display:block;text-align:center;padding:12px;border-radius:12px;background:${colors.g2};color:${colors.onPrimary};text-decoration:none;font-size:14px;font-weight:700}
          .iq-ship .help {border:none;padding:16px}
          .iq-ship .help h2 {font-size:11px;text-transform:uppercase;letter-spacing:.8px;color:${colors.muted};margin-bottom:10px}
          .iq-ship p {display:flex;gap:10px;font-size:13px;color:${colors.sub};line-height:1.5;margin:8px 0 0}
          .iq-ship b {display:grid;place-items:center;width:22px;height:22px;flex-shrink:0;border-radius:50%;background:${colors.gpale};color:${colors.accent};font-size:11px}
        `}</style>
        {diagnostics.map(({ type, icon, title, sub }) => {
          const result = previousResult(type)
          return <section key={type}>
            <header>
              <span style={{ background: type === 'business' ? colors.panel : colors.gpale }}>{icon}</span>
              <div><h2>{title}</h2><small>{sub}</small></div>
            </header>
            {result && <div style={{ marginBottom: 12 }}>Здоровье корабля · {result.score}% {result.date}</div>}
            <a href={'https://iq-barakah.ru/ship-report.html?lang=ru&tab=' + type} target="_blank" rel="noopener noreferrer"
              aria-label={title + (result ? ' — Пройти повторно' : ' — Пройти диагностику')}>
              {icon} {result ? 'Пройти повторно' : 'Пройти диагностику'}
            </a>
          </section>
        })}
        <section className="help">
          <h2>Как это работает</h2>
          {steps.map((step, i) => <p key={step}><b>{i + 1}</b>{step}</p>)}
        </section>
      </div>
    </ScrollView>
  )
}
