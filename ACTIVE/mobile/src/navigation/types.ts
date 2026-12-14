import type { NavigatorScreenParams } from '@react-navigation/native'

export type LessonsStackParamList = {
  LessonsList: undefined
  LessonDetail: { level: string; week: number; globalWeek: number; autoStartQuiz?: boolean }
}

export type HomeStackParamList = {
  HomeMain: undefined
  Muhasaba: undefined
  ActivityFeed: undefined
}

export type RootTabParamList = {
  Home: undefined
  Lessons: NavigatorScreenParams<LessonsStackParamList> | undefined
  Tracker: undefined
  Wheel: undefined
  Profile: undefined
}
