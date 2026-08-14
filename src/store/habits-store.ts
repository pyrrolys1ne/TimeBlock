import { addDays } from 'date-fns';
import { create } from 'zustand';

import { checkinRepo, habitRepo } from '@/db/repositories';
import { formatDate, parseDate, todayStr } from '@/lib/date';
import type { Habit, HabitCheckin } from '@/types';

interface HabitsState {
  habits: Habit[];
  checkins: HabitCheckin[];
  hydrated: boolean;
  hydrate: () => Promise<void>;
  addHabit: (input: {
    name: string;
    color: string;
    icon: string;
    frequency: 'daily' | 'weekly';
    days: number[];
  }) => Promise<Habit>;
  updateHabit: (habit: Habit) => Promise<void>;
  removeHabit: (id: string) => Promise<void>;
  toggleCheckin: (habitId: string, date: string) => Promise<void>;
}

export const useHabitsStore = create<HabitsState>((set, get) => ({
  habits: [],
  checkins: [],
  hydrated: false,

  hydrate: async () => {
    const [habits, checkins] = await Promise.all([habitRepo.all(), checkinRepo.all()]);
    set({ habits, checkins, hydrated: true });
  },

  addHabit: async (input) => {
    const habit = await habitRepo.add(input);
    set({ habits: [...get().habits, habit] });
    return habit;
  },

  updateHabit: async (habit) => {
    await habitRepo.update(habit);
    set({ habits: get().habits.map((h) => (h.id === habit.id ? habit : h)) });
  },

  removeHabit: async (id) => {
    await habitRepo.remove(id);
    set({
      habits: get().habits.filter((h) => h.id !== id),
      checkins: get().checkins.filter((c) => c.habitId !== id),
    });
  },

  toggleCheckin: async (habitId, date) => {
    const existing = get().checkins.find((c) => c.habitId === habitId && c.date === date);
    if (existing) {
      await checkinRepo.remove(habitId, date);
      set({ checkins: get().checkins.filter((c) => c.id !== existing.id) });
    } else {
      await checkinRepo.add(habitId, date);
      const checkin: HabitCheckin = {
        id: `${habitId}-${date}`,
        habitId,
        date,
        createdAt: Date.now(),
      };
      set({ checkins: [...get().checkins, checkin] });
    }
  },
}));

/* ---------- 纯函数派生 ---------- */

export function isCheckedOn(checkins: HabitCheckin[], habitId: string, date: string): boolean {
  return checkins.some((c) => c.habitId === habitId && c.date === date);
}

/** 连续打卡天数（今天未打卡则从昨天起算） */
export function streakOf(
  checkins: HabitCheckin[],
  habitId: string,
  today: string = todayStr()
): number {
  const set = new Set(
    checkins.filter((c) => c.habitId === habitId && c.date <= today).map((c) => c.date)
  );
  let cursor = parseDate(today);
  if (!set.has(formatDate(cursor))) {
    cursor = addDays(cursor, -1);
  }
  let streak = 0;
  while (set.has(formatDate(cursor))) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

/** 某习惯在给定 7 天内的打卡日期集合 */
export function checkinSetFor(checkins: HabitCheckin[], habitId: string): Set<string> {
  return new Set(checkins.filter((c) => c.habitId === habitId).map((c) => c.date));
}

/** 习惯今天是否需要打卡（weekly 时判断星期） */
export function isScheduledOn(habit: Habit, date: Date): boolean {
  if (habit.frequency === 'daily') return true;
  return habit.days.includes(date.getDay());
}

/** 本周（周日起）完成率 0..1 */
export function weekCompletionRate(habit: Habit, checkins: HabitCheckin[]): number {
  const done = checkinSetFor(checkins, habit.id);
  let scheduled = 0;
  let completed = 0;
  const today = new Date();
  for (let i = 0; i < 7; i++) {
    const d = addDays(today, -today.getDay() + i);
    if (d > today) break;
    if (isScheduledOn(habit, d)) {
      scheduled += 1;
      if (done.has(formatDate(d))) completed += 1;
    }
  }
  return scheduled === 0 ? 0 : completed / scheduled;
}
