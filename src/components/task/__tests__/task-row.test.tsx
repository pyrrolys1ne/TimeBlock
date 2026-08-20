import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import { TaskRow } from '@/components/task/task-row';
import { useListsStore } from '@/store/lists-store';
import { useSubtasksStore } from '@/store/subtasks-store';
import { useTagsStore } from '@/store/tags-store';
import type { Task } from '@/types';

const task: Task = {
  id: 't1',
  title: '测试任务',
  notes: '',
  listId: 'l1',
  completed: false,
  completedAt: null,
  dueDate: null,
  dueTime: null,
  priority: 0,
  repeat: null,
  createdAt: 1,
  updatedAt: 1,
  sortOrder: 0,
};

beforeEach(() => {
  useListsStore.setState({
    lists: [{ id: 'l1', name: '收集箱', color: '#4772FA', sortOrder: 0, isInbox: true, folderId: null }],
    hydrated: true,
  });
  // 任务无标签、无子任务 —— 正是触发无限更新的场景
  useTagsStore.setState({ tags: [], taskTags: {}, hydrated: true });
  useSubtasksStore.setState({ subtasks: [], hydrated: true });
});

/**
 * 回归测试：TaskRow 的 store 选择器必须返回稳定引用。
 * 之前用 useTagsStore((s) => s.tagsForTask(task.id)) / useSubtasksStore((s) => s.forTask(task.id))
 * 作为选择器，两者每次都返回新数组，导致 useSyncExternalStore 无限重渲染
 * （Maximum update depth exceeded，保存任务后任务列表渲染时必现）。
 */
it('TaskRow 在无标签/无子任务时渲染不触发无限更新', () => {
  let tree: ReactTestRenderer | undefined;
  act(() => {
    tree = create(<TaskRow task={task} />);
  });
  act(() => {
    tree?.unmount();
  });
});
