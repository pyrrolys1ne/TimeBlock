import { create } from 'zustand';

import { completionRepo, taskRepo } from '@/db/repositories';
import { nextOccurrence, nowTs, todayStr } from '@/lib/date';
import { uid } from '@/lib/id';
import {
  cancelTaskReminder,
  scheduleTaskReminder,
} from '@/services/notifications';
import type { Priority, RepeatRule, Task, TaskCompletion } from '@/types';

export interface AddTaskInput {
  title: string;
  notes?: string;
  listId?: string;
  dueDate?: string | null;
  dueTime?: string | null;
  priority?: Priority;
  repeat?: RepeatRule | null;
}

interface TasksState {
  tasks: Task[];
  completions: TaskCompletion[];
  hydrated: boolean;
  hydrate: () => Promise<void>;
  addTask: (input: AddTaskInput) => Promise<Task>;
  updateTask: (task: Task) => Promise<void>;
  toggleComplete: (id: string) => Promise<void>;
  removeTask: (id: string) => Promise<void>;
  reassignList: (fromListId: string, toListId: string) => Promise<void>;
}

export const useTasksStore = create<TasksState>((set, get) => ({
  tasks: [],
  completions: [],
  hydrated: false,

  hydrate: async () => {
    const [tasks, completions] = await Promise.all([taskRepo.all(), completionRepo.all()]);
    set({ tasks, completions, hydrated: true });
  },

  addTask: async (input) => {
    const lists = (await import('@/store/lists-store')).useListsStore.getState().lists;
    const listId = input.listId ?? lists.find((l) => l.isInbox)?.id ?? lists[0]?.id ?? '';
    const task = await taskRepo.add({ ...input, listId });
    set({ tasks: [...get().tasks, task] });
    if (task.dueDate && task.dueTime) {
      await scheduleTaskReminder(task);
    }
    return task;
  },

  updateTask: async (task) => {
    const next = { ...task, updatedAt: nowTs() };
    await taskRepo.update(next);
    set({ tasks: get().tasks.map((t) => (t.id === next.id ? next : t)) });
    if (!next.completed) {
      await scheduleTaskReminder(next);
    } else {
      await cancelTaskReminder(next.id);
    }
  },

  toggleComplete: async (id) => {
    const task = get().tasks.find((t) => t.id === id);
    if (!task) return;
    const now = nowTs();

    if (!task.completed) {
      // 完成：记录完成历史
      const completion: TaskCompletion = {
        id: uid(),
        taskId: task.id,
        dueDate: task.dueDate,
        completedAt: now,
      };
      await completionRepo.add(task.id, task.dueDate);
      set({ completions: [...get().completions, completion] });

      if (task.repeat) {
        // 重复任务：顺延到下一次，保持未完成
        const base = task.dueDate ?? todayStr();
        const next: Task = {
          ...task,
          dueDate: nextOccurrence(task.repeat, base),
          updatedAt: now,
        };
        await taskRepo.update(next);
        set({ tasks: get().tasks.map((t) => (t.id === id ? next : t)) });
        await scheduleTaskReminder(next);
      } else {
        const next: Task = { ...task, completed: true, completedAt: now, updatedAt: now };
        await taskRepo.update(next);
        set({ tasks: get().tasks.map((t) => (t.id === id ? next : t)) });
        await cancelTaskReminder(id);
      }
    } else {
      // 取消完成
      const next: Task = { ...task, completed: false, completedAt: null, updatedAt: now };
      await taskRepo.update(next);
      set({ tasks: get().tasks.map((t) => (t.id === id ? next : t)) });
      await scheduleTaskReminder(next);
    }
  },

  removeTask: async (id) => {
    await taskRepo.remove(id);
    set({ tasks: get().tasks.filter((t) => t.id !== id) });
    await cancelTaskReminder(id);
    // 级联清理子任务与标签关联（数据库外键已 CASCADE，这里同步内存 store）
    await (await import('@/store/subtasks-store')).useSubtasksStore.getState().removeForTask(id);
    const tagsStore = (await import('@/store/tags-store')).useTagsStore.getState();
    if (tagsStore.tagsForTask(id).length > 0) {
      await tagsStore.setTagsForTask(id, []);
    }
  },

  reassignList: async (fromListId, toListId) => {
    const affected = get().tasks.filter((t) => t.listId === fromListId);
    if (affected.length === 0) return;
    const updated = affected.map((t) => ({ ...t, listId: toListId }));
    for (const t of updated) {
      await taskRepo.update(t);
    }
    const ids = new Set(updated.map((t) => t.id));
    set({ tasks: get().tasks.map((t) => (ids.has(t.id) ? { ...t, listId: toListId } : t)) });
  },
}));

/* ---------- 派生选择器 ---------- */

/** 今天的开始时间戳 */
export function startOfTodayTs(): number {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** 今日完成数量（含重复任务的完成记录） */
export function todayCompletedCount(tasks: Task[], completions: TaskCompletion[]): number {
  const start = startOfTodayTs();
  const plain = tasks.filter((t) => t.completed && (t.completedAt ?? 0) >= start).length;
  const logged = completions.filter((c) => c.completedAt >= start).length;
  return plain + logged;
}

/** 任务是否已过期（未完成且到期时间已过） */
export function isOverdue(task: Task, now: number = Date.now()): boolean {
  if (task.completed || !task.dueDate) return false;
  const [y, m, d] = task.dueDate.split('-').map((n) => parseInt(n, 10));
  const due = new Date(y, m - 1, d);
  if (task.dueTime) {
    const [h, min] = task.dueTime.split(':').map((n) => parseInt(n, 10));
    due.setHours(h, min, 0, 0);
  } else {
    due.setHours(23, 59, 59, 999);
  }
  return due.getTime() < now;
}
