import type { BottomTabBarProps } from '@react-navigation/bottom-tabs'
import React from 'react'
import { useTheme } from '../context/ThemeContext'
import type { RootTabParamList } from './types'

// The profile route is still reachable by the avatar on Home.
const icons: Record<Exclude<keyof RootTabParamList, 'Profile'>, React.ReactNode> = {
  Home: <><path d="M3 9.5L12 3l9 6.5V20a1 1 0 01-1 1H5a1 1 0 01-1-1V9.5z"/><path d="M9 21V12h6v9"/></>,
  Tracker: <><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/><path d="M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01"/></>,
  Lessons: <path d="M4 6h16M4 10h16M4 14h10M4 18h7"/>,
  Wheel: <><circle cx="12" cy="12" r="9"/><path d="M12 3v9l5 3"/></>,
  Ship: <><path d="M3 17l3-10h12l3 10H3z"/><path d="M9 7V4m6 3V4M3 17c0 2.2 1.8 4 4 4h10c2.2 0 4-1.8 4-4"/><path d="M12 4v3"/></>,
}

export default function TabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const { colors } = useTheme()
  return (
    <nav aria-label="Основное меню" style={{
      display: 'flex', flexShrink: 0, boxSizing: 'border-box', alignItems: 'flex-start',
      height: 'calc(68px + env(safe-area-inset-bottom, 0px))', paddingTop: 6,
      background: colors.card, borderTop: '1px solid ' + colors.border,
    }}>
      {state.routes.map((route, index) => {
        const name = route.name as keyof RootTabParamList
        if (name === 'Profile') return null
        const active = state.index === index
        const { title, tabBarBadge } = descriptors[route.key].options
        return (
          <button key={route.key} type="button" aria-current={active ? 'page' : undefined}
            style={{
              flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', alignItems: 'center',
              gap: 3, border: 0, background: 'transparent', cursor: 'pointer', position: 'relative',
              color: active ? colors.accent : colors.muted, padding: '6px 0',
              fontSize: 10, fontWeight: 600, letterSpacing: '.2px', fontFamily: 'Arial, sans-serif',
            }}
            onClick={() => {
              // Preserve the existing Lessons listener, including a second tap on the active tab.
              const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true })
              if (!active && !event.defaultPrevented) navigation.navigate(name)
            }}>
            <span style={{
              width: 32, height: 32, borderRadius: 10, display: 'grid', placeItems: 'center',
              background: active ? colors.gpale : 'transparent', transform: active ? 'scale(1.05)' : undefined,
              transition: 'background .15s, transform .15s',
            }}>
              <svg aria-hidden="true" width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2">
                {icons[name]}
              </svg>
            </span>
            {title}
            {name === 'Tracker' && tabBarBadge !== 0 && <span aria-hidden="true" style={{
              position: 'absolute', top: 4, right: 'calc(50% - 18px)', boxSizing: 'border-box',
              width: 6, height: 6, borderRadius: '50%', background: colors.accent, border: '2px solid ' + colors.card,
            }}/>}
          </button>
        )
      })}
    </nav>
  )
}
