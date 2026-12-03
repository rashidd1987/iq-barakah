// Ported from ACTIVE/miniapp/src/data/weeks.js — single source for the 30-step
// global program layout (6 VAKT + 8 + 8 + 8 across levels А/Б/В/Г).
export interface GlobalWeek {
  id: string
  phase: 'vakt' | 's1' | 's2' | 's3'
  num: string
  title: string
  sub: string
  icon: string
}

export const WEEKS: GlobalWeek[] = [
  { id: 'v1', phase: 'vakt', num: '1', title: "Намерение (Ният)", sub: 'Вернуть ният и понять, куда уходит день', icon: '🌱' },
  { id: 'v2', phase: 'vakt', num: '2', title: "Утро", sub: 'Сделать утро главным якорем ритма', icon: '🌅' },
  { id: 'v3', phase: 'vakt', num: '3', title: "Ритм — планировать день вокруг ритма, а не хаоса", sub: 'Планировать день вокруг ритма, а не хаоса', icon: '🏠' },
  { id: 'v4', phase: 'vakt', num: '4', title: "Внимание — ослабить власть телефона и рассеивания", sub: 'Ослабить власть телефона и рассеивания', icon: '⏱' },
  { id: 'v5', phase: 'vakt', num: '5', title: "Вечерний отчёт — благодарность, пробоина, следующий шаг", sub: 'Благодарность, пробоина, следующий шаг', icon: '🌙' },
  { id: 'v6', phase: 'vakt', num: '6', title: "Постоянство — закрепить систему и выбрать следующий уровень", sub: 'Закрепить систему и выбрать следующий уровень', icon: '🏆' },
  { id: 's1_1', phase: 's1', num: '7', title: "Тайный разговор (Ният — продолжение)", sub: 'Сезон 1 · Шаг 7', icon: '🌱' },
  { id: 's1_2', phase: 's1', num: '8', title: "Возвращение домой (Фитра)", sub: 'Сезон 1 · Шаг 8', icon: '🏠' },
  { id: 's1_3', phase: 's1', num: '9', title: "Среда формирует", sub: 'Сезон 1 · Шаг 9', icon: '✨' },
  { id: 's1_4', phase: 's1', num: '10', title: "Фокус (Ихсан)", sub: 'Сезон 1 · Шаг 10', icon: '⏱' },
  { id: 's1_5', phase: 's1', num: '11', title: "Детокс (Таваккуль)", sub: 'Сезон 1 · Шаг 11', icon: '📱' },
  { id: 's1_6', phase: 's1', num: '12', title: "Порядок (Тахара)", sub: 'Сезон 1 · Шаг 12', icon: '🧹' },
  { id: 's1_7', phase: 's1', num: '13', title: "Тело (Аманат)", sub: 'Сезон 1 · Шаг 13', icon: '💪' },
  { id: 's1_8', phase: 's1', num: '14', title: "Тауба (Генеральная уборка души)", sub: 'Сезон 1 · Шаг 14', icon: '🌿' },
  { id: 's2_1', phase: 's2', num: '15', title: "Петля привычки (Триггер → Действие)", sub: 'Сезон 2 · Шаг 15', icon: '🧠' },
  { id: 's2_2', phase: 's2', num: '16', title: "Наслоение (Постоянство малого)", sub: 'Сезон 2 · Шаг 16', icon: '🏗' },
  { id: 's2_3', phase: 's2', num: '17', title: "Нафс и корни (Джихад с источником)", sub: 'Сезон 2 · Шаг 17', icon: '🔥' },
  { id: 's2_4', phase: 's2', num: '18', title: "Характер (Ахляк)", sub: 'Сезон 2 · Шаг 18', icon: '⚖️' },
  { id: 's2_5', phase: 's2', num: '19', title: "Команда (Справедливость)", sub: 'Сезон 2 · Шаг 19', icon: '💼' },
  { id: 's2_6', phase: 's2', num: '20', title: "Договор (Самый длинный аят)", sub: 'Сезон 2 · Шаг 20', icon: '📜' },
  { id: 's2_7', phase: 's2', num: '21', title: "Закят (Партнёрство с Аллахом)", sub: 'Сезон 2 · Шаг 21', icon: '🤝' },
  { id: 's2_8', phase: 's2', num: '22', title: "Делегирование (Синдром Атланта)", sub: 'Сезон 2 · Шаг 22', icon: '🌍' },
  { id: 's3_1', phase: 's3', num: '23', title: "Целостность (Ключи от Рая)", sub: 'Сезон 3 · Шаг 23', icon: '👣' },
  { id: 's3_2', phase: 's3', num: '24', title: "Супруга (Сакина)", sub: 'Сезон 3 · Шаг 24', icon: '🏠' },
  { id: 's3_3', phase: 's3', num: '25', title: "Дети (Тарбия примером)", sub: 'Сезон 3 · Шаг 25', icon: '👶' },
  { id: 's3_4', phase: 's3', num: '26', title: "Род (Узы родства)", sub: 'Сезон 3 · Шаг 26', icon: '🌹' },
  { id: 's3_5', phase: 's3', num: '27', title: "Зрелость (Король без короны)", sub: 'Сезон 3 · Шаг 27', icon: '👑' },
  { id: 's3_6', phase: 's3', num: '28', title: "Служение (Река и болото)", sub: 'Сезон 3 · Шаг 28', icon: '🌊' },
  { id: 's3_7', phase: 's3', num: '29', title: "Миссия (Открытый счёт)", sub: 'Сезон 3 · Шаг 29', icon: '📊' },
  { id: 's3_8', phase: 's3', num: '30', title: "Истикама (Договор с будущим)", sub: 'Сезон 3 · Шаг 30', icon: '🏛️' },
]

export const PHASE_LABELS: Record<GlobalWeek['phase'], string> = {
  vakt: '🌱 IQ Barakah Старт · Тайм-менеджмент мусульманина (6 шагов)',
  s1: '📗 Сезон 1 · Основание · КТО ты есть (8 шагов)',
  s2: '📘 Сезон 2 · Строительство · КАК ты живёшь (8 шагов)',
  s3: '📙 Сезон 3 · Наследие · ЗАЧЕМ ты живёшь (8 шагов)',
}

// Maps program level letter (А/Б/В/Г, as stored in bot_v2 Participant.level) to its
// 0-based offset into the unified 30-step WEEKS array.
export const LEVEL_OFFSET: Record<string, number> = { А: 0, Б: 6, В: 14, Г: 22 }
export const LEVEL_ICONS: Record<string, string> = { А: '🌱', Б: '📗', В: '📘', Г: '📙' }
export const LEVEL_LABELS: Record<string, string> = { А: 'IQ Barakah Старт', Б: 'Сезон 1', В: 'Сезон 2', Г: 'Сезон 3' }

export const TOTAL_STEPS = WEEKS.length // 30

export function globalWeekIndex(level: string, levelWeek: number): number {
  return (LEVEL_OFFSET[level] ?? 0) + levelWeek
}

// Inverse of globalWeekIndex — needed to call GET /mobile/content/{level}/{week},
// which is keyed per-level (matches bot_v2's storage), not by the global 1-30 index.
export function weekToLevelIndex(globalIndex: number): { level: string; levelWeekIndex: number } {
  if (globalIndex <= 6) return { level: 'А', levelWeekIndex: globalIndex }
  if (globalIndex <= 14) return { level: 'Б', levelWeekIndex: globalIndex - 6 }
  if (globalIndex <= 22) return { level: 'В', levelWeekIndex: globalIndex - 14 }
  return { level: 'Г', levelWeekIndex: globalIndex - 22 }
}
