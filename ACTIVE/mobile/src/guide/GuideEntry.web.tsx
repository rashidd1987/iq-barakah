import { useIsFocused } from '@react-navigation/native'
import React, { useEffect, useRef } from 'react'
import type { GuideEntryProps, PracticeProps } from './GuideEntry'
import { api } from '../utils/api'
import { mountPractice } from './practice'
import { mountLearningGuide } from './learningGuide'
import { renderTraveller, type TravellerProps } from './traveller'

const sprite = './guide/jarvas-traveller.webp'

export function PracticeEntry({ step, skill, completed }: PracticeProps) {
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
      step, skill, completed, sprite, backdrop: './guide/dawn.webp',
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
    function onStorage(e: StorageEvent) {
      if (!e.key || e.key === 'iq_mobile_jwt') practice.destroy()
    }
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener('storage', onStorage)
      practice.destroy()
    }
  }, [focused, step, skill, completed])
  return <div ref={host} />
}

export function Traveller({ kind, step, current, task, answer, graduated }: TravellerProps) {
  const host = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (host.current) renderTraveller(host.current, sprite, { kind, step, current, task, answer, graduated })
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
      sprite,
      backdrop: './guide/dawn.webp',
      getLesson: () => latest.current.lesson,
      openLesson: () => latest.current.openLesson(),
      openList: () => latest.current.openList(),
    })
    // Keep a direct lesson link free of overlays, even on the first visit.
    if (props.introductory && !new URLSearchParams(window.location.search).has('step')) guide.offer()
    return () => guide.destroy()
  }, [focused, props.introductory])
  return <div ref={host} style={{ marginBottom: 14 }} />
}
