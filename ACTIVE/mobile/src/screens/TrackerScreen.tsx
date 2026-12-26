import { mainTaskIndex } from '../guide/lessonHelp'
import { useFocusEffect, useNavigation, useRoute, type RouteProp } from '@react-navigation/native'
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ActivityIndicator, AppState, Platform, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from 'react-native'
import ErrorState from '../components/ErrorState'
import ScreenHeader from '../components/ScreenHeader'
import { useTheme } from '../context/ThemeContext'
import { usePersonalHabits, type PersonalHabit } from '../hooks/usePersonalHabits'
import { globalWeekIndex } from '../data/weeks'
import { lessonRoute } from '../navigation/lessons'
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs'
import type { RootTabParamList } from '../navigation/types'
import { makeShadow, radius, ThemeColors } from '../theme/colors'
import { api } from '../utils/api'
import taskNames from '../data/trackerTaskNames.json'
import { taskCaption } from '../guide/practice'

type Habits = {
  namaz: Record<string, boolean>
  daily: Record<string, boolean>
  weekly: Record<string, boolean>
  onetime: Record<string, boolean>
  tasks: Record<string, boolean>
}

const EMPTY_HABITS: Habits = { namaz: {}, daily: {}, weekly: {}, onetime: {}, tasks: {} }
const WEEKDAY_LABELS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']

function toDateKey(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function currentWeekDates(): Date[] {
  const today = new Date()
  const dayOfWeek = (today.getDay() + 6) % 7
  const monday = new Date(today)
  monday.setHours(12, 0, 0, 0)
  monday.setDate(today.getDate() - dayOfWeek)
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(monday)
    date.setDate(monday.getDate() + index)
    return date
  })
}

function countDone(bucket: Record<string, boolean>, ids: string[]): number {
  return ids.filter((id) => !!bucket[id]).length
}

const TRACKER_TASK_NAMES: Record<string, string> = taskNames
function trackerHistoryName(bucket: string, key: string, items: PersonalHabit[] | null) {
  const habit = items?.find(item => item.bucket === bucket && item.id === key)
  if (habit) return habit.label
  if (bucket === 'daily' && key.startsWith('custom_')) return 'Личная привычка'
  const names: Record<string, string> = {"fajr": "Фаджр", "zuhr": "Зухр", "asr": "Аср", "maghrib": "Магриб", "isha": "Иша", "azkar_m": "Утреннее поминание", "dhuhr": "Обеденный намаз", "azkar_e": "Вечернее поминание", "quran": "Коран", "deed": "Доброе дело", "muhasaba": "Самоотчёт", "lesson": "Урок недели", "call": "Живой созвон", "guest": "Пятничный гость", "mirror": "Зеркало прогресса", "letter": "Письмо себе", "anchor": "Брат/сестра по пути"};
  if (bucket === 'tasks') {
    if (/^\d+$/.test(key)) return `Задание ${Number(key) + 1} · архив: урок не сохранён`;
    return TRACKER_TASK_NAMES[key] || 'Архивное задание · название недоступно';
  }
  return names[key] || key;
}

export default function TrackerScreen() {
  const navigation = useNavigation<BottomTabNavigationProp<RootTabParamList, 'Tracker'>>()
  const route = useRoute<RouteProp<RootTabParamList, 'Tracker'>>()
  const [todayTask, setTodayTask] = useState('')
  const scrollToTasks = useRef(false)
  const { colors } = useTheme()
  const styles = useMemo(() => createStyles(colors), [colors])
  const weekDates = useMemo(currentWeekDates, [])
  const todayKey = toDateKey(new Date())
  const [selectedDate, setSelectedDate] = useState(todayKey)
  const [habits, setHabits] = useState<Habits>(EMPTY_HABITS)
  const [history, setHistory] = useState<{date: string; habits: Record<string, Record<string, boolean>>}[]>([])
  const personal = usePersonalHabits()
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')
  const [showTasks, setShowTasks] = useState(false)
  const [showHistory, setShowHistory] = useState(false)
  const [stepTasks, setStepTasks] = useState<string[]>([])
  const [step, setStep] = useState<{ level: string; week: number; globalWeek: number; skill: string; active: boolean } | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [saving, setSaving] = useState(false)

  const [saveError, setSaveError] = useState('')
  const habitsRef = useRef(habits)
  const generation = useRef(0)
  const queue = useRef<Promise<unknown>>(Promise.resolve())
  const reconcile = useRef(false)
  const pending = useRef(0)
  const selectedRef = useRef(selectedDate)
  selectedRef.current = selectedDate

  const load = useCallback(async (date: string) => {
    const request = ++generation.current
    setLoading(true)
    setError(false)
    try {
      await queue.current
      const [records, participant] = await Promise.all([api.tracker(366, date), api.participant()])
      const record = records.find((item) => item.date === date) as { habits?: Partial<Habits> } | undefined


      const skill = (participant.vakt_level as 'I' | 'II' | 'III') || 'I'
      const content = await api.content(participant.level, participant.week)
      if (request !== generation.current) return
      habitsRef.current = { ...EMPTY_HABITS, ...(record?.habits ?? {}) }
      setHabits(habitsRef.current)
      setHistory(records)
      setStepTasks(content.tasks[skill] ?? [])
      setStep({
        active: participant.is_active,
        skill,
        level: participant.level,
        week: participant.week,
        globalWeek: globalWeekIndex(participant.level, participant.week),
      })
    } catch {
      if (request === generation.current) setError(true)
    } finally {
      if (request === generation.current) setLoading(false)
    }
  }, [])

  // A one-shot link from Today must leave a previously viewed history date.
  useEffect(() => {
    const task = route.params?.todayTask
    if (task === undefined) return
    setSelectedDate(todayKey)
    setShowTasks(true)
    setTodayTask(task)
    scrollToTasks.current = true
    navigation.setParams({ todayTask: undefined })
  }, [navigation, route.params?.todayTask, todayKey])

  useEffect(() => {
    if (!scrollToTasks.current || loading || error || !showTasks || selectedDate !== todayKey || Platform.OS !== 'web') return
    const frame = requestAnimationFrame(() => {
      const row = document.getElementById('tracker-today-task') ?? document.getElementById('tracker-task-list')
      row?.scrollIntoView({ block: 'center' })
      scrollToTasks.current = false
    })
    return () => cancelAnimationFrame(frame)
  }, [loading, error, showTasks, selectedDate, todayKey, todayTask, stepTasks])

  useFocusEffect(
    useCallback(() => {
      load(selectedDate)
      const subscription = AppState.addEventListener('change', state => {
        if (state === 'active') void load(selectedRef.current)
      })
      const visible = () => { if (!document.hidden) void load(selectedRef.current) }
      if (typeof document !== 'undefined') document.addEventListener('visibilitychange', visible)
      return () => {
        generation.current += 1
        subscription.remove()
        if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', visible)
      }
    }, [load, selectedDate]),
  )

  const taskIds = stepTasks.map((_, index) => `${step?.level}:${step?.week}:${step?.skill}:${index}`)
  const daily = personal.active.filter(item => item.bucket === 'namaz' || item.bucket === 'daily')
  const tasksDone = countDone(habits.tasks, taskIds)
  const todayDone = daily.filter(({ id, bucket }) => !!habits[bucket][id]).length + tasksDone
  const todayTotal = daily.length + stepTasks.length
  const addHabit = async () => {
    if (!draft.trim()) return
    if (await personal.edit({ name: draft.trim(), active: true })) {
      setDraft('')
      setEditing(false)
    }
  }
  const progressPct = todayTotal > 0 ? Math.round((todayDone / todayTotal) * 100) : 0
  const allTasksDone = stepTasks.length > 0 && tasksDone === stepTasks.length
  const selectedIsToday = selectedDate === todayKey
  React.useEffect(() => {
    if (Platform.OS === 'web' && selectedIsToday && !loading && !error) {
      navigation.setOptions({ tabBarBadge: todayDone < todayTotal ? 1 : 0 })
    }
  }, [navigation, selectedIsToday, loading, error, todayDone, todayTotal])

  const toggle = (bucket: keyof Habits, id: string) => {
    const date = selectedDate
    const previous = !!habitsRef.current[bucket][id]
    const value = !previous
    const next = { ...habitsRef.current, [bucket]: { ...habitsRef.current[bucket], [id]: value } }
    habitsRef.current = next
    setHabits(next)
    setSaveError('')
    pending.current += 1
    setSaving(true)
    queue.current = queue.current.then(async () => {
      try {
        // Send only the changed key; a stale screen cannot erase other devices.
        await api.saveTracker(date, { [bucket]: { [id]: value } })
        // Show only confirmed deltas in the open history, including explicit false.
        setHistory(records => records.map(record => record.date !== date ? record : {
          ...record,
          habits: { ...record.habits, [bucket]: { ...record.habits[bucket], [id]: value } },
        }))
      } catch {
        reconcile.current = true
        setSaveError('Отметка не сохранена. Проверьте соединение и повторите нажатие.')
      } finally {
        pending.current -= 1
        setSaving(pending.current > 0)
        if (pending.current === 0 && reconcile.current) {
          reconcile.current = false
          void load(selectedRef.current)
        }
      }
    })
  }

  if (loading) {
    return <View style={styles.center}><ActivityIndicator color={colors.accent} /></View>
  }
  if (error) return <ErrorState message="Не удалось загрузить трекер" onRetry={() => load(selectedDate)} />

  return (
    <ScrollView keyboardShouldPersistTaps="handled" style={styles.container} contentContainerStyle={styles.content}>
      <ScreenHeader
        badge="Трекер"
        title={selectedIsToday ? 'Сегодня' : 'История дня'}
        subtitle="Выберите, что хотите отмечать"
      />
      <View style={styles.body}>
        <View style={styles.weekCard}>
          {weekDates.map((date) => {
            const key = toDateKey(date)
            const selected = key === selectedDate
            const today = key === todayKey
            return (
              <Pressable
                key={key}
                accessibilityRole="button"
                aria-selected={selected}
                style={[styles.dayCell, selected && styles.dayCellSelected]}
                onPress={() => setSelectedDate(key)}
              >
                <Text style={[styles.dayLabel, selected && styles.dayTextSelected]}>{WEEKDAY_LABELS[(date.getDay() + 6) % 7]}</Text>
                <Text style={[styles.dayNumber, selected && styles.dayTextSelected]}>{date.getDate()}</Text>
                <View style={[styles.dayDot, today && styles.dayDotToday, selected && styles.dayDotSelected]} />
              </Pressable>
            )
          })}
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Мои привычки</Text>
            {personal.items && (editing || personal.active.length > 0) && (
              <Pressable accessibilityRole="button" onPress={() => setEditing(!editing)} hitSlop={8}>
                <Text style={styles.link}>{editing ? 'Готово' : 'Настроить'}</Text>
              </Pressable>
            )}
          </View>
          <View style={[styles.groupCard, { paddingVertical: 8 }]}>
            {!!personal.error && <Pressable accessibilityRole="button" onPress={personal.refresh}>
              <Text accessibilityRole="alert" style={styles.note}>{personal.error} Обновить список</Text>
            </Pressable>}
            {personal.active.map(({ id, label, bucket }) => {
              const done = !!habits[bucket][id]
              return (
                <View key={id} style={[styles.personalRow, styles.habitRowBorder]}>
                  <Pressable style={styles.personalCheck} accessibilityRole="checkbox" accessibilityLabel={label}
                    aria-checked={done} onPress={() => toggle(bucket, id)}>
                    <View style={[styles.check, done && styles.checkDone]}>
                      {done && <Text style={styles.checkMark}>✓</Text>}
                    </View>
                    <View style={styles.habitInfo}>
                      <Text style={[styles.habitLabel, done && styles.habitLabelDone]}>{label}</Text>
                      {bucket === 'weekly' && <Text style={styles.habitSub}>На неделю</Text>}
                      {bucket === 'onetime' && <Text style={styles.habitSub}>Один раз</Text>}
                    </View>
                  </Pressable>
                  {editing && <Pressable accessibilityRole="button" accessibilityLabel={'Скрыть ' + label}
                    disabled={personal.saving} hitSlop={6} onPress={() => personal.edit({ id, active: false })}>
                    <Text style={styles.link}>Скрыть</Text>
                  </Pressable>}
                </View>
              )
            })}
            {!personal.items && !personal.error && <ActivityIndicator color={colors.accent} />}
            {personal.items && !editing && <>
              {!personal.active.length && <Text style={styles.note}>Начните с одной привычки. Напишите свою или выберите из списка.</Text>}
              <Pressable accessibilityRole="button" onPress={() => setEditing(true)} style={styles.add}>
                <Text style={styles.link}>＋ Добавить привычку</Text>
              </Pressable>
            </>}
            {editing && <>
              {!!personal.active.length && <Text style={styles.note}>Скрытые привычки можно вернуть. Отметки сохранятся.</Text>}
              <View style={styles.personalRow}>
                <TextInput style={styles.name} accessibilityLabel="Название привычки" value={draft}
                  onChangeText={setDraft} placeholder="Своя привычка" maxLength={60}
                  placeholderTextColor={colors.muted} editable={!personal.saving} onSubmitEditing={addHabit} />
                <Pressable accessibilityRole="button" disabled={personal.saving || !draft.trim()}
                  style={[styles.submit, !draft.trim() && { opacity: 0.55 }]} onPress={addHabit}>
                  <Text style={styles.primaryButtonText}>Добавить</Text>
                </Pressable>
              </View>
              {(['custom', 'daily', 'namaz', 'weekly', 'onetime'] as const).map(group => {
                const choices = personal.items?.filter(item => !item.active && (item.id.startsWith('custom_') ? 'custom' : item.bucket) === group)
                if (!choices?.length) return null
                return <View key={group}>
                  <Text style={styles.note}>{{custom: 'Скрытые', daily: 'Каждый день', namaz: 'Намаз', weekly: 'На неделю', onetime: 'Один раз'}[group]}</Text>
                  <View style={styles.choices}>{choices.map(({ id, label }) => (
                    <Pressable key={id} accessibilityRole="button" accessibilityLabel={'Добавить ' + label}
                      style={styles.choice} disabled={personal.saving} onPress={() => personal.edit({ id, active: true })}>
                      <Text style={styles.link}>＋ {label}</Text>
                    </Pressable>
                  ))}</View>
                </View>
              })}
            </>}
          </View>
        </View>

        {stepTasks.length > 0 && <Pressable nativeID="tracker-task-list" accessibilityRole="button" aria-expanded={showTasks}
          style={styles.tasksButton} onPress={() => setShowTasks(!showTasks)}>
          <Text style={styles.habitLabel}>Задания шага {step?.globalWeek}</Text>
          <Text style={styles.link}>{tasksDone} из {stepTasks.length}  {showTasks ? '−' : '＋'}</Text>
        </Pressable>}
        {showTasks && stepTasks.length > 0 && (
          <View style={[styles.groupCard, { marginTop: 8 }]}>
            {stepTasks.map((label, index) => {
              const id = taskIds[index]
              const done = !!habits.tasks[id]
              const featured = index === mainTaskIndex(step?.globalWeek ?? 0, step?.skill)
              return (
                <Pressable key={id} accessibilityRole="checkbox" aria-checked={done}
                  nativeID={featured ? 'tracker-today-task' : undefined}
                  style={[styles.habitRow, index < stepTasks.length - 1 && styles.habitRowBorder]}
                  onPress={() => toggle('tasks', id)}>
                  <View style={[styles.check, done && styles.checkDone]}>
                    {done && <Text style={styles.checkMark}>✓</Text>}
                  </View>
                  <View style={styles.habitInfo}>
                    <Text style={styles.todayLabel}>{featured ? 'Главное задание' : 'По желанию'}</Text>
                    <Text style={[styles.habitLabel, done && styles.habitLabelDone]}>{taskCaption(label)}</Text>
                  </View>
                </Pressable>
              )
            })}
          </View>
        )}

        {selectedIsToday && step?.active && stepTasks.length > 0 && (
          <View style={styles.celebrationCard}>
            <Text style={styles.celebrationEyebrow}>ПРОВЕРКА ПОНИМАНИЯ</Text>
            <Text style={styles.celebrationTitle}>{allTasksDone ? 'Все задания выполнены' : 'Готовы проверить себя?'}</Text>
            <Text style={styles.celebrationSub}>Для зачёта нужны два верных ответа из трёх. Галочки сохраняются отдельно.</Text>
            {step && (
              <Pressable
                style={styles.primaryButton}
                onPress={() => navigation.navigate('Lessons', lessonRoute({ ...step, autoStartQuiz: true }))}
              >
                <Text style={styles.primaryButtonText}>Пройти тест шага</Text>
              </Pressable>
            )}
            {allTasksDone && <Pressable
              style={styles.shareButton}
              onPress={() => Share.share({ message: 'Я выполнил все задания дня в программе IQ Barakah.' }).catch(() => {})}
            >
              <Text style={styles.shareButtonText}>Поделиться результатом</Text>
            </Pressable>}
          </View>
        )}

        {todayTotal > 0 && <View style={styles.summaryCard}>
          <View style={styles.summaryTop}>
            <Text style={styles.habitLabel}>За день · {todayDone} из {todayTotal}</Text>
            <Text style={styles.percentText}>{progressPct}%</Text>
          </View>
          <View style={styles.progressTrack}><View style={[styles.progressFill, { width: `${progressPct}%` }]} /></View>
          <Text style={styles.summaryHint}>Ежедневные привычки и задания шага</Text>
        </View>}
        <Pressable accessibilityRole="button" style={styles.historyButton} aria-expanded={showHistory} onPress={() => setShowHistory(!showHistory)}><Text style={{color: colors.accent}}>Сохранённая история</Text></Pressable>
        {showHistory && <View accessibilityLabel="Сохранённая история трекера">{history.map(record => <View key={record.date}>
          <Text style={{color: colors.accent}}>{record.date}</Text>
          {Object.entries(record.habits).flatMap(([bucket, items]) => Object.entries(items).filter(([, value]) => typeof value === 'boolean').map(([key, value]) => <Text key={bucket + key} style={{color: colors.text}}>{value ? '✓ Выполнено' : '○ Снято'} · {trackerHistoryName(bucket, key, personal.items)}</Text>))}
        </View>)}</View>}
        {!!saveError && <Text accessibilityRole="alert" style={styles.savingHint}>{saveError}</Text>}
        {saving && <Text style={styles.savingHint}>Сохранение…</Text>}
      </View>
    </ScrollView>
  )
}

const createStyles = (colors: ThemeColors) => {
  const shadow = makeShadow(colors)
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.bg },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg },
    content: { paddingBottom: 36 },
    body: { width: '100%', maxWidth: 760, alignSelf: 'center', paddingHorizontal: 16, paddingTop: 16 },
    weekCard: { flexDirection: 'row', gap: 4, padding: 6, borderRadius: radius.card, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, ...shadow.card },
    dayCell: { flex: 1, minHeight: 66, alignItems: 'center', justifyContent: 'center', borderRadius: 12 },
    dayCellSelected: { backgroundColor: colors.g2 },
    dayLabel: { color: colors.muted, fontSize: 10, fontWeight: '600' },
    dayNumber: { color: colors.text, fontSize: 15, fontWeight: '800', marginTop: 4 },
    dayTextSelected: { color: colors.onPrimary },
    dayDot: { width: 4, height: 4, borderRadius: 2, marginTop: 5, backgroundColor: 'transparent' },
    dayDotToday: { backgroundColor: colors.accent },
    dayDotSelected: { backgroundColor: colors.onPrimary },
    personalRow: { minHeight: 54, flexDirection: 'row', gap: 8, alignItems: 'center' },
    personalCheck: { flexDirection: 'row', flex: 1, minHeight: 54, alignItems: 'center' },
    note: { color: colors.sub, fontSize: 14, lineHeight: 20, marginVertical: 10 },
    add: { minHeight: 46, marginVertical: 4, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.gpale, borderRadius: 12 },
    name: { minWidth: 0, flex: 1, fontSize: 16, color: colors.text, minHeight: 46, paddingHorizontal: 10, borderWidth: 1, borderColor: colors.border, borderRadius: 12 },
    submit: { backgroundColor: colors.g2, borderRadius: 12, justifyContent: 'center', paddingHorizontal: 12, minHeight: 46 },
    link: { color: colors.accent, fontSize: 14, fontWeight: '700' },
    choices: { flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginBottom: 6 },
    choice: { maxWidth: '100%', minHeight: 44, paddingHorizontal: 12, justifyContent: 'center', borderRadius: 14, backgroundColor: colors.gpale },
    tasksButton: { marginTop: 16, padding: 16, borderRadius: radius.card, backgroundColor: colors.card, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    historyButton: { minHeight: 48, marginTop: 8, justifyContent: 'center' },
    summaryCard: { marginTop: 14, padding: 18, borderRadius: radius.card, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, ...shadow.card },
    summaryTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    percentText: { color: colors.step, fontSize: 13, fontWeight: '900' },
    progressTrack: { height: 6, borderRadius: 3, overflow: 'hidden', backgroundColor: colors.track, marginTop: 16 },
    progressFill: { height: '100%', borderRadius: 3, backgroundColor: colors.gold },
    summaryHint: { color: colors.muted, fontSize: 11, lineHeight: 16, marginTop: 10 },
    section: { marginTop: 24 },
    sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 9 },
    sectionTitle: { color: colors.text, fontSize: 17, fontWeight: '800' },
    groupCard: { paddingHorizontal: 14, borderRadius: radius.card, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, ...shadow.card },
    habitRow: { minHeight: 68, flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
    habitRowBorder: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
    habitInfo: { flex: 1, marginLeft: 12, marginRight: 8 },
    habitLabel: { color: colors.text, fontSize: 14, fontWeight: '700', lineHeight: 19 },
    todayLabel: { color: colors.step, fontSize: 12, fontWeight: '700', marginBottom: 4 },
    habitLabelDone: { color: colors.accent },
    habitSub: { color: colors.muted, fontSize: 11, lineHeight: 15, marginTop: 2 },
    check: { width: 26, height: 26, borderRadius: 13, borderWidth: 1.5, borderColor: colors.incomplete, alignItems: 'center', justifyContent: 'center' },
    checkDone: { backgroundColor: colors.g2, borderColor: colors.accent },
    checkMark: { color: colors.onPrimary, fontSize: 13, fontWeight: '900' },
    celebrationCard: { marginTop: 14, padding: 18, borderRadius: radius.card, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, ...shadow.card },
    celebrationEyebrow: { color: colors.accent, fontSize: 10, fontWeight: '800', letterSpacing: 0.8 },
    celebrationTitle: { color: colors.text, fontSize: 19, fontWeight: '800', marginTop: 7 },
    celebrationSub: { color: colors.sub, fontSize: 12, marginTop: 4 },
    primaryButton: { minHeight: 46, alignItems: 'center', justifyContent: 'center', borderRadius: radius.button, backgroundColor: colors.g2, borderWidth: 1, borderColor: colors.g2, marginTop: 16 },
    primaryButtonText: { color: colors.onPrimary, fontSize: 14, fontWeight: '800' },
    shareButton: { minHeight: 42, alignItems: 'center', justifyContent: 'center', marginTop: 6 },
    shareButtonText: { color: colors.accent, fontSize: 13, fontWeight: '700' },
    savingHint: { color: colors.muted, fontSize: 11, textAlign: 'center', marginTop: 16 },
  })
}
