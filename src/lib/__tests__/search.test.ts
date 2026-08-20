import { searchTasks, type SearchContext } from '@/lib/search';
import type { Tag, Task, TaskList } from '@/types';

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

const list: TaskList = { id: 'l1', name: '工作', color: '#fff', sortOrder: 0, isInbox: false, folderId: null };
const tag: Tag = { id: 't1', name: '重要', color: '#fff', sortOrder: 0 };

const baseCtx: SearchContext = { lists: [list], tags: [tag], taskTags: {} };

describe('searchTasks', () => {
  it('returns empty array for empty query', () => {
    const tasks = [makeTask({ id: '1', title: '买菜' })];
    expect(searchTasks(tasks, '', baseCtx)).toEqual([]);
  });

  it('returns empty array for whitespace-only query', () => {
    const tasks = [makeTask({ id: '1', title: '买菜' })];
    expect(searchTasks(tasks, '   ', baseCtx)).toEqual([]);
  });

  it('matches title case-insensitively', () => {
    const tasks = [makeTask({ id: '1', title: 'Buy Milk' })];
    expect(searchTasks(tasks, 'milk', baseCtx)).toHaveLength(1);
    expect(searchTasks(tasks, 'MILK', baseCtx)).toHaveLength(1);
  });

  it('matches notes', () => {
    const tasks = [makeTask({ id: '1', title: 'x', notes: '记得带雨伞' })];
    expect(searchTasks(tasks, '雨伞', baseCtx)).toHaveLength(1);
  });

  it('matches list name', () => {
    const tasks = [makeTask({ id: '1', title: 'x', listId: 'l1' })];
    expect(searchTasks(tasks, '工作', baseCtx)).toHaveLength(1);
  });

  it('matches tag name via taskTags mapping', () => {
    const tasks = [makeTask({ id: '1', title: 'x' })];
    const ctx: SearchContext = { ...baseCtx, taskTags: { '1': ['t1'] } };
    expect(searchTasks(tasks, '重要', ctx)).toHaveLength(1);
  });

  it('returns no results when nothing matches', () => {
    const tasks = [makeTask({ id: '1', title: '买菜' })];
    expect(searchTasks(tasks, '不存在', baseCtx)).toEqual([]);
  });

  it('sorts matches by updatedAt descending', () => {
    const tasks = [
      makeTask({ id: '1', title: '任务甲', updatedAt: 100 }),
      makeTask({ id: '2', title: '任务乙', updatedAt: 300 }),
      makeTask({ id: '3', title: '任务丙', updatedAt: 200 }),
    ];
    const result = searchTasks(tasks, '任务', baseCtx);
    expect(result.map((t) => t.id)).toEqual(['2', '3', '1']);
  });

  it('ignores tag ids not present in taskTags map (no crash)', () => {
    const tasks = [makeTask({ id: '1', title: 'x' })];
    expect(() => searchTasks(tasks, '重要', baseCtx)).not.toThrow();
    expect(searchTasks(tasks, '重要', baseCtx)).toEqual([]);
  });
});
