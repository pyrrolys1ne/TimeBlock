import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import type { ColorValue } from 'react-native';

import { useTheme } from '@/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

function tabIcon(name: IconName) {
  return function Icon({ color, size }: { color: ColorValue; size: number }) {
    return <Ionicons name={name} size={size} color={color} />;
  };
}

export default function TabsLayout() {
  const theme = useTheme();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.primary,
        tabBarInactiveTintColor: theme.textSecondary,
        tabBarStyle: {
          backgroundColor: theme.card,
          borderTopColor: theme.border,
        },
      }}>
      <Tabs.Screen name="index" options={{ title: '今天', tabBarIcon: tabIcon('today-outline') }} />
      <Tabs.Screen
        name="calendar"
        options={{ title: '日历', tabBarIcon: tabIcon('calendar-outline') }}
      />
      <Tabs.Screen name="habits" options={{ title: '习惯', tabBarIcon: tabIcon('repeat-outline') }} />
      <Tabs.Screen name="matrix" options={{ title: '四象限', tabBarIcon: tabIcon('grid-outline') }} />
      <Tabs.Screen
        name="settings"
        options={{ title: '设置', tabBarIcon: tabIcon('settings-outline') }}
      />
    </Tabs>
  );
}
