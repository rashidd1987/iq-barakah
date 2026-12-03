import { useFocusEffect } from '@react-navigation/native'
import { useCallback, useRef, useState } from 'react'
import { globalWeekIndex, TOTAL_STEPS } from '../data/weeks'
import { api } from '../utils/api'

export async function loadProgramProgress() {
  // Position controls access. Only server acknowledgements count as completion.
  const [profile, participant] = await Promise.all([api.profile(), api.participant()])
  const count = profile.program.weeks_completed
  if (!Number.isInteger(count) || count < 0 || count > TOTAL_STEPS) {
    throw new Error('Invalid confirmed progress')
  }
  return {
    profile,
    participant,
    globalWeek: globalWeekIndex(participant.level, participant.week),
    confirmedGlobalSteps: (profile.program.acknowledged_steps || []).map(step => globalWeekIndex(step.level, step.week)),
    completedSteps: count,
    progressPct: Math.round(count / TOTAL_STEPS * 100),
  }
}

export default function useProgramProgress() {
  const [snapshot, setSnapshot] = useState<Awaited<ReturnType<typeof loadProgramProgress>> | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const generation = useRef(0)
  const refresh = useCallback(async () => {
    const request = ++generation.current
    setLoading(true)
    setError(false)
    try {
      const next = await loadProgramProgress()
      if (request === generation.current) setSnapshot(next)
    } catch {
      if (request === generation.current) setError(true)
    } finally {
      if (request === generation.current) setLoading(false)
    }
  }, [])
  useFocusEffect(useCallback(() => {
    void refresh()
    return () => { generation.current++ }
  }, [refresh]))
  return { snapshot, loading, error, refresh }
}
