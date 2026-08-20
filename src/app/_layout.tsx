import { DarkTheme, DefaultTheme, ThemeProvider as NavTheme } from '@react-navigation/native';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';

import {
  applyHabitReminder,
  configureNotifications,
  ensureNotificationPermission,
  reconcileTaskReminders,
} from '@/services/notifications';
import { hydrateApp } from '@/store/hydrate';
import { useSettingsStore } from '@/store/settings-store';
import { useTasksStore } from '@/store/tasks-store';
import { ThemeProvider, useTheme } from '@/theme';

SplashScreen.preventAutoHideAsync();
configureNotifications();

function RootNav() {
  const theme = useTheme();
  const base = theme.isDark ? DarkTheme : DefaultTheme;
  const navTheme = {
    ...base,
    colors: {
      ...base.colors,
      primary: theme.primary,
      background: theme.background,
      card: theme.card,
      text: theme.text,
      border: theme.border,
    },
  };

  return (
    <NavTheme value={navTheme}>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.background } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="task-editor" options={{ presentation: 'modal' }} />
        <Stack.Screen name="timer" options={{ presentation: 'fullScreenModal' }} />
        <Stack.Screen name="search" options={{ presentation: 'modal' }} />
      </Stack>
      <StatusBar style={theme.isDark ? 'light' : 'dark'} />
    </NavTheme>
  );
}

export default function RootLayout() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await hydrateApp();
        if (cancelled) return;
        // 同步任务提醒 + 习惯提醒
        await reconcileTaskReminders(useTasksStore.getState().tasks);
        const s = useSettingsStore.getState().settings;
        if (s.habitReminderEnabled) {
          await applyHabitReminder(s.habitReminderTime);
        }
        // 首次启动请求通知权限（iOS 系统弹窗）
        await ensureNotificationPermission();
      } catch (e) {
        console.error('[bootstrap]', e);
      } finally {
        if (!cancelled) {
          setReady(true);
          SplashScreen.hideAsync();
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (!ready) return null;

  return (
    <ThemeProvider>
      <RootNav />
    </ThemeProvider>
  );
}
