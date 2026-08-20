import { create } from 'zustand';

import { folderRepo } from '@/db/repositories';
import type { ListFolder } from '@/types';

interface FoldersState {
  folders: ListFolder[];
  hydrated: boolean;
  hydrate: () => Promise<void>;
  add: (name: string) => Promise<ListFolder>;
  rename: (id: string, name: string) => Promise<void>;
  remove: (id: string) => Promise<void>;
}

export const useFoldersStore = create<FoldersState>((set, get) => ({
  folders: [],
  hydrated: false,

  hydrate: async () => {
    const folders = await folderRepo.all();
    set({ folders, hydrated: true });
  },

  add: async (name) => {
    const folder = await folderRepo.add(name);
    set({ folders: [...get().folders, folder] });
    return folder;
  },

  rename: async (id, name) => {
    await folderRepo.rename(id, name);
    set({
      folders: get().folders.map((f) => (f.id === id ? { ...f, name } : f)),
    });
  },

  remove: async (id) => {
    await folderRepo.remove(id);
    set({ folders: get().folders.filter((f) => f.id !== id) });
    // 分组内的清单解除归属（DB 已通过 ON DELETE SET NULL 处理，这里同步内存 store）
    (await import('@/store/lists-store')).useListsStore.getState().clearFolder(id);
  },
}));
