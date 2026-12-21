import { Ionicons } from '@expo/vector-icons'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { DarkTheme, DefaultTheme, NavigationContainer } from '@react-navigation/native'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import React, { useMemo } from 'react'
import { ActivityIndicator, Platform, View } from 'react-native'
import TabBar from './TabBar'
import { GuideTab } from '../guide/GuideEntry'
import { firstLessonLink, listRoute } from './lessons'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import ActivityFeedScreen from '../screens/ActivityFeedScreen'
import DiagnosticScreen from '../screens/DiagnosticScreen'
import HomeScreen from '../screens/HomeScreen'
import LessonDetailScreen from '../screens/LessonDetailScreen'
import LessonsScreen from '../screens/LessonsScreen'
import LoginScreen from '../screens/LoginScreen'
import MuhasabaScreen from '../screens/MuhasabaScreen'
import ProfileScreen from '../screens/ProfileScreen'
import TrackerScreen from '../screens/TrackerScreen'
import VisionScreen from '../screens/VisionScreen'
import WheelScreen from '../screens/WheelScreen'
import { HomeStackParamList, LessonsStackParamList, RootTabParamList } from './types'

const Tab = createBottomTabNavigator<RootTabParamList>()
const LessonsStack = createNativeStackNavigator<LessonsStackParamList>()
const HomeStack = createNativeStackNavigator<HomeStackParamList>()

const TAB_ICONS = {
  Home: { active: 'home', inactive: 'home-outline' },
  Lessons: { active: 'book', inactive: 'book-outline' },
  Tracker: { active: 'checkbox', inactive: 'checkbox-outline' },
  Wheel: { active: 'analytics', inactive: 'analytics-outline' },
  Guide: { active: 'help-circle', inactive: 'help-circle-outline' },
  Profile: { active: 'person', inactive: 'person-outline' },
} as const

const stackHeaderOptions = (colors: ReturnType<typeof useTheme>['colors']) => ({
  headerTintColor: colors.accent,
  headerStyle: { backgroundColor: colors.bg },
  headerTitleStyle: { color: colors.text, fontWeight: '700' as const },
  headerShadowVisible: false,
  contentStyle: { backgroundColor: colors.bg },
})

function LessonsNavigator() {
  const { colors } = useTheme()
  return (
    <LessonsStack.Navigator initialRouteName="LessonsList" screenOptions={stackHeaderOptions(colors)}>
      <LessonsStack.Screen name="LessonsList" component={LessonsScreen} options={{ headerShown: false }} />
      <LessonsStack.Screen
        name="LessonDetail"
        component={LessonDetailScreen}
        options={({ route }) => ({ title: `Шаг ${route.params.globalWeek}` })}
      />
    </LessonsStack.Navigator>
  )
}

function HomeNavigator() {
  const { colors } = useTheme()
  return (
    <HomeStack.Navigator screenOptions={stackHeaderOptions(colors)}>
      <HomeStack.Screen name="HomeMain" component={HomeScreen} options={{ headerShown: false }} />
      <HomeStack.Screen name="Muhasaba" component={MuhasabaScreen} options={{ title: 'Вечерний самоотчёт' }} />
      <HomeStack.Screen name="ActivityFeed" component={ActivityFeedScreen} options={{ headerShown: false }} />
    </HomeStack.Navigator>
  )
}

function Tabs() {
  const { colors } = useTheme()
  const linkedLesson = useMemo(() => Platform.OS === 'web' && typeof window !== 'undefined'
    ? firstLessonLink(window.location.search) : undefined, [])
  return (
    <Tab.Navigator
      tabBar={props => <TabBar {...props} />}
      initialRouteName={linkedLesson ? 'Lessons' : 'Home'}
      screenOptions={({ route }) => ({
        headerTintColor: colors.accent,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.muted,
        tabBarHideOnKeyboard: true,
        tabBarIconStyle: { width: 34, height: 32 },
        tabBarIcon: ({ color, size, focused }) => (
          <View style={{
            width: 34, height: 32, borderRadius: 11, alignItems: 'center', justifyContent: 'center',
            backgroundColor: focused ? colors.gpale : 'transparent',
          }}>
            <Ionicons
              name={focused ? TAB_ICONS[route.name].active : TAB_ICONS[route.name].inactive}
              color={color}
              size={focused ? size + 1 : size}
            />
          </View>
        ),
        tabBarStyle: {
          height: 68,
          paddingTop: 7,
          paddingBottom: 8,
          backgroundColor: colors.card,
          borderTopColor: colors.border,
        },
        tabBarLabelStyle: { fontSize: 10, fontWeight: '700' },
      })}
    >
      <Tab.Screen name="Home" component={HomeNavigator} options={{ title: 'Главная', headerShown: false }} />
      {Platform.OS === 'web' && <Tab.Screen name="Tracker" component={TrackerScreen} options={{ title: 'Трекер', headerShown: false }} />}
      <Tab.Screen
        name="Lessons"
        component={LessonsNavigator}
        initialParams={linkedLesson}
        options={{ title: 'Уроки', headerShown: false }}
        listeners={({ navigation }) => ({
          tabPress: event => {
            // An explicit tap on Lessons always opens the list, even from Home.
            event.preventDefault()
            navigation.navigate('Lessons', listRoute())
          },
        })}
      />
      {Platform.OS !== 'web' && <Tab.Screen name="Tracker" component={TrackerScreen} options={{ title: 'Трекер', headerShown: false }} />}
      <Tab.Screen name="Wheel" component={WheelScreen} options={{ title: 'Баланс', headerShown: false }} />
      {Platform.OS === 'web' && <Tab.Screen name="Guide" component={GuideTab} options={{ title: 'Как пройти', headerShown: false }} />}
      <Tab.Screen name="Profile" component={ProfileScreen} options={{ title: 'Профиль', headerShown: false }} />
    </Tab.Navigator>
  )
}

export default function RootNavigator() {
  const { isLoggedIn, isLoading, onboarding, advanceOnboarding } = useAuth()
  const { colors, isDark } = useTheme()
  const navigationTheme = useMemo(
    () => ({
      ...(isDark ? DarkTheme : DefaultTheme),
      colors: {
        ...(isDark ? DarkTheme.colors : DefaultTheme.colors),
        primary: colors.accent,
        background: colors.bg,
        card: colors.card,
        text: colors.text,
        border: colors.border,
        notification: colors.accent,
      },
    }),
    [colors, isDark],
  )

  if (isLoading || (isLoggedIn && onboarding === null)) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}>
        <ActivityIndicator color={colors.accent} />
      </View>
    )
  }

  let content
  if (!isLoggedIn) {
    content = <LoginScreen />
  } else if (onboarding === 'diagnostic') {
    content = <DiagnosticScreen onContinue={() => advanceOnboarding('vision')} />
  } else if (onboarding === 'vision') {
    content = <VisionScreen onContinue={() => advanceOnboarding('done')} />
  } else {
    content = <Tabs />
  }

  return <NavigationContainer theme={navigationTheme}>{content}</NavigationContainer>
}
