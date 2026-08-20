import { create } from 'zustand';

import { tagRepo, taskTagRepo } from '@/db/repositories';
import type { Tag } from '@/types';

interface TagsState {
  tags: Tag[];
  /** taskId -> tagId[] */
  taskTags: Record<string, string[]>;
  hydrated: boolean;
  hydrate: () => Promise<void>;
  add: (name: string, color: string) => Promise<Tag>;
  update: (tag: Tag) => Promise<void>;
  remove: (id: string) => Promise<void>;
  tagsForTask: (taskId: string) => string[];
  setTagsForTask: (taskId: string, tagIds: string[]) => Promise<void>;
}

export const useTagsStore = create<TagsState>((set, get) => ({
  tags: [],
  taskTags: {},
  hydrated: false,

  hydrate: async () => {
    const [tags, links] = await Promise.all([tagRepo.all(), taskTagRepo.all()]);
    const taskTags: Record<string, string[]> = {};
    for (const { taskId, tagId } of links) {
      (taskTags[taskId] ??= []).push(tagId);
    }
    set({ tags, taskTags, hydrated: true });
  },

  add: async (name, color) => {
    const tag = await tagRepo.add(name, color);
    set({ tags: [...get().tags, tag] });
    return tag;
  },

  update: async (tag) => {
    await tagRepo.update(tag);
    set({ tags: get().tags.map((t) => (t.id === tag.id ? tag : t)) });
  },

  remove: async (id) => {
    await tagRepo.remove(id);
    const nextTaskTags: Record<string, string[]> = {};
    for (const [taskId, tagIds] of Object.entries(get().taskTags)) {
      nextTaskTags[taskId] = tagIds.filter((t) => t !== id);
    }
    set({ tags: get().tags.filter((t) => t.id !== id), taskTags: nextTaskTags });
  },

  tagsForTask: (taskId) => get().taskTags[taskId] ?? [],

  setTagsForTask: async (taskId, tagIds) => {
    await taskTagRepo.setForTask(taskId, tagIds);
    set({ taskTags: { ...get().taskTags, [taskId]: tagIds } });
  },
}));
