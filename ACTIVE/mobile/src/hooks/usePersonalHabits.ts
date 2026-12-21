import { useFocusEffect } from '@react-navigation/native'
import { useCallback, useRef, useState } from 'react'
import { AppState } from 'react-native'
import { api } from '../utils/api'

export type PersonalHabit = {
  id: string
  label: string
  bucket: 'namaz' | 'daily' | 'weekly' | 'onetime'
  active: boolean
}
export type HabitEdit = { id: string; active: boolean } | { name: string; active: true }

// A list edit never goes through the mark-saving queue, even on a retry.
export function usePersonalHabits() {
  const [items, setItems] = useState<PersonalHabit[] | null>(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const generation = useRef(0)
  const writing = useRef(false)
  const refresh = useCallback(async () => {
    if (writing.current) return
    const request = ++generation.current
    try {
      const next = await api.get<PersonalHabit[]>('/mobile/habits')
      if (request !== generation.current) return
      setItems(next)
      setError('')
    } catch {
      if (request === generation.current) setError('Не удалось обновить список привычек.')
    }
  }, [])
  useFocusEffect(useCallback(() => {
    void refresh()
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') void refresh()
    })
    return () => {
      generation.current++
      subscription.remove()
    }
  }, [refresh]))
  const edit = async (change: HabitEdit) => {
    if (writing.current) return false
    writing.current = true
    generation.current++
    setSaving(true)
    setError('')
    try {
      setItems(await api.post<PersonalHabit[]>('/mobile/habits', change))
      return true
    } catch (reason) {
      const status = (reason as { status?: number })?.status
      setError(status === 409 ? 'Достигнут предел личных привычек.' :
        status === 400 ? 'Проверьте название привычки.' : 'Не удалось сохранить список. Попробуйте ещё раз.')
      return false
    } finally {
      writing.current = false
      setSaving(false)
    }
  }
  return { items, active: items?.filter(item => item.active) ?? [], saving, error, refresh, edit }
}
