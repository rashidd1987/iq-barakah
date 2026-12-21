export const SECTORS = [
  { key: 'Вера (Иман)', label: 'Вера' },
  { key: 'Намаз' },
  { key: 'Семья' },
  { key: 'Здоровье' },
  { key: 'Финансы' },
  { key: 'Знание' },
  { key: 'Ахляк (нрав)', label: 'Нрав' },
  { key: 'Умма', label: 'Община' },
]

export const DEFAULT_SCORE = 5

// Read only the eight named sectors, in the same clockwise order as Telegram.
export function wheelScores(raw: Record<string, number> | null): Record<string, number> {
  if (raw !== null && (!raw || typeof raw !== 'object' || Array.isArray(raw))) {
    throw new Error('Invalid wheel')
  }
  return Object.fromEntries(SECTORS.map(({ key }) => {
    const score = Number(raw?.[key] ?? DEFAULT_SCORE)
    if (!Number.isInteger(score) || score < 1 || score > 10) throw new Error('Invalid score')
    return [key, score]
  }))
}
