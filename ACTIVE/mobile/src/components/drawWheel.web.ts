import type { ThemeColors } from '../theme/colors'
import { SECTORS } from '../utils/wheel'

// Match the 290 px Telegram canvas: 10 rings, eight equal sectors starting at noon.
export function drawWheel(ctx: CanvasRenderingContext2D, scores: Record<string, number>, colors: ThemeColors) {
  const cx = 145, cy = 145, r = 122, n = SECTORS.length
  const step = (2 * Math.PI) / n
  const { border, accent, step: stepColor, track, gpale: pale, text: ink } = colors
  ctx.clearRect(0, 0, 290, 290)

  for (let i = 1; i <= 10; i++) {
    ctx.beginPath()
    ctx.arc(cx, cy, (r / 10) * i, 0, 2 * Math.PI)
    ctx.strokeStyle = i === 10 ? border : track
    ctx.lineWidth = i === 10 ? 1.5 : 1
    ctx.stroke()
  }

  SECTORS.forEach((s, i) => {
    const a = -Math.PI / 2 + i * step, ea = a + step, sr = (r / 10) * scores[s.key]
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, sr, a, ea); ctx.closePath()
    ctx.fillStyle = pale; ctx.fill()
    ctx.strokeStyle = accent; ctx.lineWidth = 2; ctx.stroke()
  })

  SECTORS.forEach((_, i) => {
    const a = -Math.PI / 2 + i * step
    ctx.beginPath(); ctx.moveTo(cx, cy)
    ctx.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a))
    ctx.strokeStyle = border; ctx.lineWidth = 1; ctx.stroke()
  })

  ctx.font = 'bold 11px -apple-system,sans-serif'
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  SECTORS.forEach((s, i) => {
    const a = -Math.PI / 2 + (i + 0.5) * step, lr = r + 16
    // Identify each sector by name even when several scores are equal.
    const label = s.label ?? s.key.split(' (')[0]
    const x = cx + 94 * Math.cos(a), y = cy + 94 * Math.sin(a)
    ctx.strokeStyle = colors.card
    ctx.lineWidth = 3
    ctx.lineJoin = 'round'
    ctx.strokeText(label, x, y, 53)
    ctx.fillStyle = ink
    ctx.fillText(label, x, y, 53)
    ctx.fillStyle = stepColor
    ctx.fillText(String(scores[s.key]), cx + lr * Math.cos(a), cy + lr * Math.sin(a))
  })

  ctx.beginPath(); ctx.arc(cx, cy, 5, 0, 2 * Math.PI)
  ctx.fillStyle = accent; ctx.fill()
}
