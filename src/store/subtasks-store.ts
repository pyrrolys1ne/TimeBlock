import { create } from 'zustand';

import { subtaskRepo } from '@/db/repositories';
import type { Subtask } from '@/types';

interface SubtasksState {
  subtasks: Subtask[];
  hydrated: boolean;
  hydrate: () => Promise<void>;
  forTask: (taskId: string) => Subtask[];
  add: (taskId: string, title: string) => Promise<Subtask>;
  toggle: (id: string) => Promise<void>;
  rename: (id: string, title: string) => Promise<void>;
  remove: (id: string) => Promise<void>;
  removeForTask: (taskId: string) => Promise<void>;
}

export const useSubtasksStore = create<SubtasksState>((set, get) => ({
  subtasks: [],
  hydrated: false,

  hydrate: async () => {
    const subtasks = await subtaskRepo.all();
    set({ subtasks, hydrated: true });
  },

  forTask: (taskId) =>
    get()
      .subtasks.filter((s) => s.taskId === taskId)
      .sort((a, b) => a.sortOrder - b.sortOrder),

  add: async (taskId, title) => {
    const subtask = await subtaskRepo.add(taskId, title);
    set({ subtasks: [...get().subtasks, subtask] });
    return subtask;
  },

  toggle: async (id) => {
    const subtask = get().subtasks.find((s) => s.id === id);
    if (!subtask) return;
    const next = { ...subtask, completed: !subtask.completed };
    await subtaskRepo.update(next);
    set({ subtasks: get().subtasks.map((s) => (s.id === id ? next : s)) });
  },

  rename: async (id, title) => {
    const subtask = get().subtasks.find((s) => s.id === id);
    if (!subtask) return;
    const next = { ...subtask, title };
    await subtaskRepo.update(next);
    set({ subtasks: get().subtasks.map((s) => (s.id === id ? next : s)) });
  },

  remove: async (id) => {
    await subtaskRepo.remove(id);
    set({ subtasks: get().subtasks.filter((s) => s.id !== id) });
  },

  removeForTask: async (taskId) => {
    const toRemove = get().subtasks.filter((s) => s.taskId === taskId);
    for (const s of toRemove) {
      await subtaskRepo.remove(s.id);
    }
    set({ subtasks: get().subtasks.filter((s) => s.taskId !== taskId) });
  },
}));
