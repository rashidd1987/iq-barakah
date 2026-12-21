import React, { useMemo } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useTheme } from '../context/ThemeContext'
import { ThemeColors } from '../theme/colors'

interface Props {
  badge: string
  title: string
  subtitle?: string
  compact?: boolean
  avatar?: { initial: string; onPress: () => void }
  children?: React.ReactNode
}

export default function ScreenHeader({ badge, title, subtitle, compact, avatar, children }: Props) {
  const { colors, isDark, toggleMode } = useTheme()
  const styles = useMemo(() => createStyles(colors), [colors])
  return (
    <View style={styles.hdr}>
      <View style={styles.hdrTop}>
        <Text style={styles.logo}>IQ Barakah</Text>
        <View style={styles.hdrActions}>
          {!compact && <Pressable
            accessibilityRole="button"
            accessibilityLabel={isDark ? 'Включить светлую тему' : 'Включить тёмную тему'}
            hitSlop={8}
            style={styles.themeButton}
            onPress={toggleMode}
          >
            <Text style={styles.themeButtonText}>{isDark ? '☀︎' : '◐'}</Text>
          </Pressable>}
          <View style={[styles.badge, compact && styles.compactBadge]}>
            <Text style={[styles.badgeText, compact && styles.compactBadgeText]}>{badge}</Text>
          </View>
          {avatar && <Pressable accessibilityRole="button" accessibilityLabel="Профиль" style={styles.themeButton} onPress={avatar.onPress}>
            <Text style={styles.themeButtonText}>{avatar.initial}</Text>
          </Pressable>}
        </View>
      </View>
      <Text style={styles.title}>{title}</Text>
      {!!subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
      {children}
    </View>
  )
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  hdr: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 32,
    backgroundColor: colors.bg,
  },
  hdrTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 },
  hdrActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  logo: { fontSize: 17, fontWeight: '800', color: colors.accent, letterSpacing: -0.2 },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  compactBadge: { paddingHorizontal: 9, paddingVertical: 3 },
  compactBadgeText: { fontSize: 11, fontWeight: '700' },
  badgeText: { fontSize: 12, fontWeight: '600', color: colors.text },
  themeButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  themeButtonText: { color: colors.text, fontSize: 18, fontWeight: '700' },
  title: { fontSize: 24, fontWeight: '800', color: colors.text, letterSpacing: -0.4, marginBottom: 3 },
  subtitle: { fontSize: 14, color: colors.sub },
})
