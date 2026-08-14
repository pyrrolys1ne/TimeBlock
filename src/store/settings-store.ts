import { create } from 'zustand';

import { DEFAULT_SETTINGS, settingsRepo } from '@/db/repositories';
import {
  applyHabitReminder,
  cancelHabitReminder,
} from '@/services/notifications';
import type { AppSettings } from '@/types';

interface SettingsState {
  settings: AppSettings;
  hydrated: boolean;
  hydrate: () => Promise<void>;
  update: (patch: Partial<AppSettings>) => Promise<void>;
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  settings: { ...DEFAULT_SETTINGS },
  hydrated: false,

  hydrate: async () => {
    const settings = await settingsRepo.load();
    set({ settings, hydrated: true });
  },

  update: async (patch) => {
    const next = { ...get().settings, ...patch };
    set({ settings: next });
    await settingsRepo.save(next);
    if ('habitReminderEnabled' in patch || 'habitReminderTime' in patch) {
      if (next.habitReminderEnabled) {
        await applyHabitReminder(next.habitReminderTime);
      } else {
        await cancelHabitReminder();
      }
    }
  },
}));

/** 番茄钟参数快捷读取 */
export function usePomodoroSettings() {
  const s = useSettingsStore((state) => state.settings);
  return {
    focusMin: s.focusMin,
    breakMin: s.breakMin,
    longBreakMin: s.longBreakMin,
    longBreakEvery: s.longBreakEvery,
  };
}
