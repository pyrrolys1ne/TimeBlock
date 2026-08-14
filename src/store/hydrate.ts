import { useHabitsStore } from '@/store/habits-store';
import { useListsStore } from '@/store/lists-store';
import { usePomodoroStore } from '@/store/pomodoro-store';
import { useSettingsStore } from '@/store/settings-store';
import { useTasksStore } from '@/store/tasks-store';

/** 启动时从 SQLite 加载全部数据到各 store（设置需先加载，供番茄钟时长计算使用） */
export async function hydrateApp(): Promise<void> {
  await useSettingsStore.getState().hydrate();
  await Promise.all([
    useListsStore.getState().hydrate(),
    useTasksStore.getState().hydrate(),
    useHabitsStore.getState().hydrate(),
    usePomodoroStore.getState().hydrate(),
  ]);
}
