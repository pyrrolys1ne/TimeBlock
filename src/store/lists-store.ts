import { create } from 'zustand';

import { listRepo } from '@/db/repositories';
import { useTasksStore } from '@/store/tasks-store';
import type { TaskList } from '@/types';

interface ListsState {
  lists: TaskList[];
  hydrated: boolean;
  hydrate: () => Promise<void>;
  add: (name: string, color: string) => Promise<TaskList>;
  rename: (id: string, name: string) => Promise<void>;
  setColor: (id: string, color: string) => Promise<void>;
  remove: (id: string) => Promise<void>;
}

export const useListsStore = create<ListsState>((set, get) => ({
  lists: [],
  hydrated: false,

  hydrate: async () => {
    const lists = await listRepo.all();
    set({ lists, hydrated: true });
  },

  add: async (name, color) => {
    const list = await listRepo.add(name, color);
    set({ lists: [...get().lists, list] });
    return list;
  },

  rename: async (id, name) => {
    const list = get().lists.find((l) => l.id === id);
    if (!list) return;
    const next = { ...list, name };
    await listRepo.update(next);
    set({ lists: get().lists.map((l) => (l.id === id ? next : l)) });
  },

  setColor: async (id, color) => {
    const list = get().lists.find((l) => l.id === id);
    if (!list) return;
    const next = { ...list, color };
    await listRepo.update(next);
    set({ lists: get().lists.map((l) => (l.id === id ? next : l)) });
  },

  remove: async (id) => {
    await listRepo.remove(id);
    const inbox = get().lists.find((l) => l.isInbox);
    if (inbox) {
      await useTasksStore.getState().reassignList(id, inbox.id);
    }
    set({ lists: get().lists.filter((l) => l.id !== id) });
  },
}));

/** 任务在列表间移动时同步任务 store */
export function moveTaskToList(taskId: string, toListId: string): void {
  const tasks = useTasksStore.getState().tasks;
  const task = tasks.find((t) => t.id === taskId);
  if (!task) return;
  void useTasksStore.getState().updateTask({ ...task, listId: toListId });
}
