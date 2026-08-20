import {
  completedToday,
  isToday,
  overdueTasks,
  tasksForDay,
  upcomingGroups,
} from '@/lib/task-groups';
import { formatDate, todayStr } from '@/lib/date';
import type { Task } from '@/types';

function makeTask(overrides: Partial<Task>): Task {
  return {
    id: 'id',
    title: '',
    notes: '',
    listId: '',
    completed: false,
    completedAt: null,
    dueDate: null,
    dueTime: null,
    priority: 0,
    repeat: null,
    createdAt: 0,
    updatedAt: 0,
    sortOrder: 0,
    ...overrides,
  };
}

describe('tasksForDay', () => {
  it('splits timed vs all-day tasks and sorts timed ascending', () => {
    const date = '2026-08-20';
    const tasks: Task[] = [
      makeTask({ id: '1', dueDate: date, dueTime: '18:00' }),
      makeTask({ id: '2', dueDate: date, dueTime: '09:00' }),
      makeTask({ id: '3', dueDate: date, dueTime: null }),
      makeTask({ id: '4', dueDate: '2026-08-21', dueTime: '08:00' }), // different day
      makeTask({ id: '5', dueDate: date, dueTime: '09:00', completed: true }), // completed excluded
    ];
    const group = tasksForDay(tasks, date);
    expect(group.timed.map((t) => t.id)).toEqual(['2', '1']);
    expect(group.allDay.map((t) => t.id)).toEqual(['3']);
  });

  it('returns empty groups for a day with no tasks', () => {
    const group = tasksForDay([], '2026-08-20');
    expect(group.timed).toEqual([]);
    expect(group.allDay).toEqual([]);
  });
});

describe('overdueTasks', () => {
  it('excludes completed tasks even if date is in the past', () => {
    const tasks: Task[] = [makeTask({ id: '1', dueDate: '2000-01-01', completed: true })];
    expect(overdueTasks(tasks)).toEqual([]);
  });

  it('sorts by dueDate then dueTime, missing dueTime sorts last within a day', () => {
    const tasks: Task[] = [
      makeTask({ id: '1', dueDate: '2020-01-01', dueTime: null }),
      makeTask({ id: '2', dueDate: '2020-01-01', dueTime: '08:00' }),
      makeTask({ id: '3', dueDate: '2019-12-31', dueTime: '23:00' }),
    ];
    const result = overdueTasks(tasks);
    expect(result.map((t) => t.id)).toEqual(['3', '2', '1']);
  });
});

describe('upcomingGroups', () => {
  it('only includes non-empty day groups within the lookahead window', () => {
    const from = '2026-08-20';
    const tasks: Task[] = [
      makeTask({ id: '1', dueDate: '2026-08-22', dueTime: '10:00' }), // day+2
      makeTask({ id: '2', dueDate: '2026-08-25', dueTime: '10:00' }), // day+5, outside n=3
    ];
    const groups = upcomingGroups(tasks, from, 3);
    expect(groups).toHaveLength(1);
    expect(groups[0].date).toBe('2026-08-22');
  });

  it('returns empty array when nothing is upcoming', () => {
    expect(upcomingGroups([], '2026-08-20', 7)).toEqual([]);
  });

  it('excludes the fromDate itself (starts at day+1)', () => {
    const from = '2026-08-20';
    const tasks: Task[] = [makeTask({ id: '1', dueDate: from, dueTime: '10:00' })];
    expect(upcomingGroups(tasks, from, 3)).toEqual([]);
  });
});

describe('completedToday', () => {
  it('includes only tasks completed today, sorted by completedAt descending', () => {
    const now = Date.now();
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const yesterday = startOfToday.getTime() - 1000;

    const tasks: Task[] = [
      makeTask({ id: '1', completed: true, completedAt: now - 1000 }),
      makeTask({ id: '2', completed: true, completedAt: now }),
      makeTask({ id: '3', completed: true, completedAt: yesterday }),
      makeTask({ id: '4', completed: false, completedAt: now }),
    ];
    const result = completedToday(tasks);
    expect(result.map((t) => t.id)).toEqual(['2', '1']);
  });
});

describe('isToday', () => {
  it('matches todayStr()', () => {
    expect(isToday(todayStr())).toBe(true);
    expect(isToday('2000-01-01')).toBe(false);
  });

  it('matches formatDate(new Date()) as a cross-check', () => {
    expect(isToday(formatDate(new Date()))).toBe(true);
  });
});
