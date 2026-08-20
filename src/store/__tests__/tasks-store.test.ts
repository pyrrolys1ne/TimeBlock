import { isOverdue } from '@/store/tasks-store';
import type { Task } from '@/types';

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: 't1',
    title: 'test',
    notes: '',
    listId: 'list1',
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

describe('isOverdue', () => {
  it('returns false when task is completed, regardless of due date', () => {
    const task = makeTask({ dueDate: '2020-01-01', completed: true });
    expect(isOverdue(task, Date.now())).toBe(false);
  });

  it('returns false when task has no dueDate', () => {
    const task = makeTask({ dueDate: null });
    expect(isOverdue(task, Date.now())).toBe(false);
  });

  it('treats a dueDate with no dueTime as overdue only after 23:59:59.999 that day', () => {
    const task = makeTask({ dueDate: '2026-08-20', dueTime: null });
    const justBeforeMidnight = new Date(2026, 7, 20, 23, 59, 59, 998).getTime();
    const justAfterMidnight = new Date(2026, 7, 21, 0, 0, 0, 0).getTime();
    expect(isOverdue(task, justBeforeMidnight)).toBe(false);
    expect(isOverdue(task, justAfterMidnight)).toBe(true);
  });

  it('treats a dueDate+dueTime as overdue right after that exact minute', () => {
    const task = makeTask({ dueDate: '2026-08-20', dueTime: '09:30' });
    const before = new Date(2026, 7, 20, 9, 29, 59, 999).getTime();
    const atMinute = new Date(2026, 7, 20, 9, 30, 0, 0).getTime();
    const after = new Date(2026, 7, 20, 9, 30, 0, 1).getTime();
    expect(isOverdue(task, before)).toBe(false);
    expect(isOverdue(task, atMinute)).toBe(false);
    expect(isOverdue(task, after)).toBe(true);
  });

  it('is not overdue for a future dueDate', () => {
    const task = makeTask({ dueDate: '2099-01-01', dueTime: '00:00' });
    expect(isOverdue(task, Date.now())).toBe(false);
  });
});
