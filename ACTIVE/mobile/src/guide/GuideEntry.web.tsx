import { useIsFocused } from '@react-navigation/native'
import React, { useEffect, useRef } from 'react'
import type { GuideEntryProps } from './GuideEntry'
import { mountLearningGuide } from './learningGuide'

export default function GuideEntry(props: GuideEntryProps) {
  const host = useRef<HTMLDivElement>(null)
  const latest = useRef(props)
  const focused = useIsFocused()
  useEffect(() => { latest.current = props }, [props])
  useEffect(() => {
    if (!host.current || !focused) return
    const guide = mountLearningGuide(host.current, {
      platform: 'pwa',
      sprite: './guide/jarvas-mentor.webp',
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
