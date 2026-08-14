import { addDays } from 'date-fns';

import { formatDate, parseDate, sectionLabel, todayStr } from '@/lib/date';
import { isOverdue } from '@/store/tasks-store';
import type { Task } from '@/types';

export interface DayGroup {
  date: string;
  label: string;
  timed: Task[];
  allDay: Task[];
}

/** 某天未完成任务，按时段分组（timed 已按时间升序） */
export function tasksForDay(tasks: Task[], date: string): DayGroup {
  const ofDay = tasks.filter((t) => !t.completed && t.dueDate === date);
  const timed = ofDay
    .filter((t) => t.dueTime)
    .sort((a, b) => (a.dueTime! < b.dueTime! ? -1 : a.dueTime! === b.dueTime! ? 0 : 1));
  const allDay = ofDay.filter((t) => !t.dueTime);
  return { date, label: sectionLabel(date), timed, allDay };
}

/** 已过期任务（按到期时间升序） */
export function overdueTasks(tasks: Task[]): Task[] {
  return tasks
    .filter((t) => !t.completed && isOverdue(t))
    .sort((a, b) => {
      const da = `${a.dueDate ?? ''} ${a.dueTime ?? '99:99'}`;
      const db = `${b.dueDate ?? ''} ${b.dueTime ?? '99:99'}`;
      return da < db ? -1 : 1;
    });
}

/** 从 fromDate 次日起的 n 天内，有任务的日期分组 */
export function upcomingGroups(tasks: Task[], fromDate: string, n: number): DayGroup[] {
  const groups: DayGroup[] = [];
  const base = parseDate(fromDate);
  for (let i = 1; i <= n; i++) {
    const date = formatDate(addDays(base, i));
    const g = tasksForDay(tasks, date);
    if (g.timed.length > 0 || g.allDay.length > 0) {
      groups.push(g);
    }
  }
  return groups;
}

/** 今日完成的任务（按完成时间倒序） */
export function completedToday(tasks: Task[]): Task[] {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  return tasks
    .filter((t) => t.completed && (t.completedAt ?? 0) >= start.getTime())
    .sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0));
}

/** 选中日期是否今天 */
export function isToday(date: string): boolean {
  return date === todayStr();
}
