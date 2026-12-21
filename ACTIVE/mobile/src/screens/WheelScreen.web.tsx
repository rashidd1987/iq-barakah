import { useFocusEffect } from '@react-navigation/native'
import React, { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { ScrollView } from 'react-native'
import ErrorState from '../components/ErrorState'
import ScreenHeader from '../components/ScreenHeader'
import { drawWheel } from '../components/drawWheel.web'
import { mountBalanceCheck } from '../guide/balanceCheck.js'
import { useTheme } from '../context/ThemeContext'
import { api } from '../utils/api'
import { SECTORS, wheelScores } from '../utils/wheel'

type Scores = Record<string, number>

export default function WheelScreen() {
  const { colors } = useTheme()
  const canvas = useRef<HTMLCanvasElement>(null)
  const dirty = useRef(false)
  const check = useRef<HTMLDivElement>(null)
  const manual = useRef<HTMLDivElement>(null)
  const canStage = useRef(false)
  const [scores, setScores] = useState<Scores | null>(null)
  const [retry, setRetry] = useState(0)
  const [failed, setFailed] = useState(false)
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')

  useLayoutEffect(() => {
    canStage.current = !!scores && !failed && status !== 'saving'
  }, [scores, failed, status])

  useLayoutEffect(() => {
    if (!check.current || !manual.current) return
    return mountBalanceCheck(check.current, manual.current, draft => {
      if (!canStage.current || SECTORS.some(({ key }) => draft[key] == null)) return false
      dirty.current = true
      setScores(wheelScores(draft))
      setStatus('idle')
      return true
    })
  }, [])

  useFocusEffect(useCallback(() => {
    // Returning to an edited wheel must never discard or post the draft.
    if (dirty.current) return
    let active = true
    setFailed(false)
    setScores(null)
    setStatus('idle')
    api.getWheel().then(response => {
      if (active) setScores(wheelScores(response.scores))
    }).catch(() => {
      if (active) setFailed(true)
    })
    return () => { active = false }
  }, [retry]))

  useLayoutEffect(() => {
    const ctx = canvas.current?.getContext('2d')
    if (ctx && scores) drawWheel(ctx, scores, colors)
  }, [scores, colors])

  async function save() {
    if (!scores || status === 'saving') return
    setStatus('saving')
    try {
      await api.saveWheel(scores)
      dirty.current = false
      setStatus('saved')
    } catch {
      setStatus('error')
    }
  }

  const saving = status === 'saving'
  return (
    <ScrollView style={{ backgroundColor: colors.bg }}>
      <ScreenHeader compact badge="Баланс" title="Колесо жизни" />
      <div ref={check} />
      <div ref={manual} id="bc-manual" role="tabpanel" aria-labelledby="bc-manual-tab">
        {failed ? <ErrorState message="Не удалось загрузить колесо баланса" onRetry={() => setRetry(n => n + 1)} /> :
          !scores ? <div role="status" style={{ color: colors.text, padding: 18 }}>Загружаем оценку…</div> :
        <div className="iq-wheel">
          <style>{`
            .iq-wheel {display:grid;max-width:600px;margin:0 auto;box-sizing:border-box;gap:14px;padding:18px 18px calc(106px + env(safe-area-inset-bottom, 0px));color:${colors.text};font-family:-apple-system,BlinkMacSystemFont,'SF Pro Text','Segoe UI',sans-serif}
            .iq-wheel section {min-width:0;background:${colors.card};border-radius:18px;box-shadow:0 3px 10px ${colors.shadow + (colors.shadow === '#000000' ? '3d' : '0a')};padding:16px}
            .iq-wheel .chart {display:flex;justify-content:center;overflow:hidden;padding:18px 6px 14px}
            .iq-wheel canvas {flex:none;max-width:calc(100vw - 30px);height:auto;aspect-ratio:1;align-self:center}
            .iq-wheel h2 {font-size:11px;font-weight:700;color:${colors.muted};text-transform:uppercase;letter-spacing:.8px;margin:0 0 12px}
            .iq-wheel label {display:flex;justify-content:space-between;font-size:13px;font-weight:600;line-height:16px}
            .iq-wheel label:before {content:'';width:10px;height:10px;align-self:center;background:${colors.accent};border-radius:50%;margin-right:4px}
            .iq-wheel strong {margin-left:auto;color:${colors.step}}
            .iq-wheel input {display:block;width:100%;height:20px;appearance:none;-webkit-appearance:none;cursor:pointer;margin:-3.5px 0 6.5px;background:linear-gradient(${colors.track},${colors.track}) center / 100% 5px no-repeat}
            .iq-wheel input:last-child {margin-bottom:-7px}
            .iq-wheel input::-webkit-slider-thumb {appearance:none;-webkit-appearance:none;width:20px;height:20px;border-radius:50%;background:${colors.accent};box-shadow:0 2px 8px ${colors.overlay}}
            .iq-wheel input::-moz-range-thumb {width:20px;height:20px;border:0;border-radius:50%;background:${colors.accent}}
            .iq-wheel button {padding:14px 20px;border-radius:14px;border:0;font:inherit;font-size:15px;font-weight:700;cursor:pointer;background:${colors.g2};color:${colors.onPrimary}}
            .iq-wheel button:disabled {opacity:.7}
          `}</style>
          <section className="chart">
            <canvas ref={canvas} width={290} height={290} role="img"
              aria-label={SECTORS.map(({ key, label }) => (label ?? key) + ' ' + scores[key] + ' из 10').join(', ')} />
          </section>
          <section>
            <h2>Оцените каждую сферу от 1 до 10</h2>
            {SECTORS.map(({ key, label }, i) => (
              <React.Fragment key={key}>
                <label htmlFor={'wheel-' + i}>{label ?? key}<strong>{scores[key]}</strong></label>
                <input id={'wheel-' + i} aria-label={label ?? key} type="range" min="1" max="10" step="1"
                  value={scores[key]} disabled={saving}
                  onChange={event => {
                    const value = event.currentTarget.valueAsNumber
                    dirty.current = true
                    setStatus('idle')
                    setScores(prev => ({ ...prev, [key]: value }))
                  }} />
              </React.Fragment>
            ))}
          </section>
          <button type="button" disabled={saving} onClick={save}>
            {saving ? 'Сохранение…' : '💾 Сохранить оценку'}
          </button>
          {status === 'saved' && <div role="status">Оценка сохранена в аккаунте</div>}
          {status === 'error' && <div role="alert">Оценка не сохранена. Проверьте соединение и повторите.</div>}
        </div>}
      </div>
    </ScrollView>
  )
}
