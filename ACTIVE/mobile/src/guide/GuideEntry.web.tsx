import { useIsFocused, useNavigation } from '@react-navigation/native'
import React, { useEffect, useRef } from 'react'
import type { GuideEntryProps, PracticeProps } from './GuideEntry'
import { api } from '../utils/api'
import { mountPractice } from './practice'
import type { BottomTabNavigationProp, BottomTabScreenProps } from '@react-navigation/bottom-tabs'
import { listRoute } from '../navigation/lessons'
import type { RootTabParamList } from '../navigation/types'
import { mountHowTo, mountLearningGuide } from './learningGuide'
import { renderLessonHelp, type LessonHelpProps } from './lessonHelp'

export function GuideTab({ navigation }: BottomTabScreenProps<RootTabParamList, 'Guide'>) {
  const host = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!host.current) return
    return mountHowTo(host.current, 'pwa', () => navigation.navigate('Lessons', listRoute()))
  }, [navigation])
  return <div ref={host} style={{ flex: 1, minHeight: 0, overflowY: 'auto' }} />
}

export function PracticeEntry({ step, skill, completed, checkedTasks }: PracticeProps) {
  const navigation = useNavigation<BottomTabNavigationProp<RootTabParamList>>()
  const instance = useRef<ReturnType<typeof mountPractice> | null>(null)
  const host = useRef<HTMLDivElement>(null)
  const focused = useIsFocused()
  useEffect(() => {
    if (!host.current || !focused) return
    const session = localStorage.getItem('iq_mobile_jwt')
    if (!session) return
    function checkSession() {
      if (localStorage.getItem('iq_mobile_jwt') !== session) throw new Error('Session changed')
    }
    const practice = mountPractice(host.current, {
      step, skill,
      openTracker: todayTask => navigation.navigate('Tracker', { todayTask }),
      journey: async () => {
        checkSession()
        return api.get('/mobile/journey')
      },
      request: async entry => {
        checkSession()
        const path = '/mobile/practice'
        return entry ? api.post(path, entry) : api.get(path)
      },
    })
    instance.current = practice
    function onStorage(e: StorageEvent) {
      if (!e.key || e.key === 'iq_mobile_jwt') practice.destroy()
    }
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener('storage', onStorage)
      instance.current = null
      practice.destroy()
    }
  }, [focused, step, skill, completed, navigation])
  useEffect(() => {
    instance.current?.setChecked(checkedTasks)
  }, [focused, step, skill, completed, navigation, checkedTasks])
  return <div ref={host} />
}

export function LessonHelp({ kind, step, current, task, answer, graduated }: LessonHelpProps) {
  const host = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (host.current) renderLessonHelp(host.current, { kind, step, current, task, answer, graduated })
  }, [kind, step, current, task, answer, graduated])
  return <div ref={host} />
}

export default function GuideEntry(props: GuideEntryProps) {
  const host = useRef<HTMLDivElement>(null)
  const latest = useRef(props)
  const focused = useIsFocused()
  useEffect(() => { latest.current = props }, [props])
  useEffect(() => {
    if (!host.current || !focused) return
    const guide = mountLearningGuide(host.current, {
      platform: 'pwa',
      getLesson: () => latest.current.lesson,
      openLesson: () => latest.current.openLesson(),
      openList: () => latest.current.openList(),
    })
    // Keep a direct lesson link free of overlays, even on the first visit.
    if (props.introductory && !new URLSearchParams(window.location.search).has('step')) guide.offer()
    return () => guide.destroy()
  }, [focused, props.introductory])
  return <div ref={host} style={{ marginTop: 12 }} />
}
