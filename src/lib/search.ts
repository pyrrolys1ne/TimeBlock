import type { Tag, Task, TaskList } from '@/types';

export interface SearchContext {
  lists: TaskList[];
  tags: Tag[];
  /** taskId -> tagId[] */
  taskTags: Record<string, string[]>;
}

/**
 * 全局搜索：按标题 / 备注 / 所属清单名 / 标签名做子串匹配（大小写不敏感）。
 * 按更新时间倒序排列。
 */
export function searchTasks(tasks: Task[], query: string, ctx: SearchContext): Task[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];

  const listNameById = new Map(ctx.lists.map((l) => [l.id, l.name.toLowerCase()]));
  const tagNameById = new Map(ctx.tags.map((t) => [t.id, t.name.toLowerCase()]));

  return tasks
    .filter((t) => {
      if (t.title.toLowerCase().includes(q)) return true;
      if (t.notes.toLowerCase().includes(q)) return true;
      const listName = listNameById.get(t.listId);
      if (listName?.includes(q)) return true;
      const tagIds = ctx.taskTags[t.id] ?? [];
      return tagIds.some((tagId) => tagNameById.get(tagId)?.includes(q));
    })
    .sort((a, b) => b.updatedAt - a.updatedAt);
}
