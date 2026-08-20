import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { TaskCheckbox } from '@/components/ui/checkbox';
import { PressableScale } from '@/components/ui/pressable-scale';
import { priorityColor } from '@/constants/palette';
import { relativeDayLabel, todayStr } from '@/lib/date';
import { isOverdue } from '@/store/tasks-store';
import { useListsStore } from '@/store/lists-store';
import { useSubtasksStore } from '@/store/subtasks-store';
import { useTagsStore } from '@/store/tags-store';
import { useTheme } from '@/theme';
import type { Task } from '@/types';

interface Props {
  task: Task;
  onPress?: () => void;
  onToggle?: () => void;
  /** 显示日期徽标（未来任务用） */
  showDate?: boolean;
  /** 紧凑模式（四象限内使用） */
  compact?: boolean;
}

/** 任务行（TickTick 风格） */
export function TaskRow({ task, onPress, onToggle, showDate, compact }: Props) {
  const theme = useTheme();
  const lists = useListsStore((s) => s.lists);
  const list = lists.find((l) => l.id === task.listId);
  const overdue = isOverdue(task);

  // 注意：必须订阅稳定的原始状态（taskTags 对象 / subtasks 数组），
  // 再在渲染期派生。若把 tagsForTask()/forTask() 这类每次返回新数组的方法
  // 直接当选择器，会导致 useSyncExternalStore 无限重渲染（Maximum update depth exceeded）。
  const tags = useTagsStore((s) => s.tags);
  const taskTagsMap = useTagsStore((s) => s.taskTags);
  const allSubtasks = useSubtasksStore((s) => s.subtasks);

  const tagIds = taskTagsMap[task.id] ?? [];
  const taskTags = tagIds
    .map((tid) => tags.find((t) => t.id === tid))
    .filter((t): t is NonNullable<typeof t> => !!t);

  const subtasks = allSubtasks
    .filter((s) => s.taskId === task.id)
    .sort((a, b) => a.sortOrder - b.sortOrder);
  const subtaskDone = subtasks.filter((s) => s.completed).length;

  const meta: React.ReactNode[] = [];
  if (task.dueTime) {
    meta.push(
      <Text
        key="time"
        style={[
          styles.meta,
          {
            color: overdue ? theme.danger : theme.primary,
            fontWeight: overdue ? '600' : '400',
          },
        ]}>
        {task.dueTime}
      </Text>
    );
  }
  if (list && !compact) {
    meta.push(
      <View key="list" style={styles.listMeta}>
        <View style={[styles.listDot, { backgroundColor: list.color }]} />
        <Text style={[styles.meta, { color: theme.textSecondary }]}>{list.name}</Text>
      </View>
    );
  }
  if (task.repeat) {
    meta.push(
      <Ionicons key="repeat" name="repeat" size={12} color={theme.textSecondary} />
    );
  }
  if (!task.dueTime && task.dueDate && overdue) {
    meta.push(
      <Text key="overdue" style={[styles.meta, { color: theme.danger, fontWeight: '600' }]}>
        已过期
      </Text>
    );
  }
  if (subtasks.length > 0) {
    meta.push(
      <View key="subtasks" style={styles.subtaskMeta}>
        <Ionicons name="checkbox-outline" size={12} color={theme.textSecondary} />
        <Text style={[styles.meta, { color: theme.textSecondary }]}>
          {subtaskDone}/{subtasks.length}
        </Text>
      </View>
    );
  }
  if (!compact && taskTags.length > 0) {
    meta.push(
      <View key="tags" style={styles.tagRow}>
        {taskTags.map((tag) => (
          <View key={tag.id} style={[styles.tagChip, { backgroundColor: tag.color + '22' }]}>
            <Text style={[styles.tagChipText, { color: tag.color }]} numberOfLines={1}>
              {tag.name}
            </Text>
          </View>
        ))}
      </View>
    );
  }

  const dateBadge =
    showDate && task.dueDate && task.dueDate !== todayStr() ? (
      <Text
        style={[
          styles.dateBadge,
          { color: overdue ? theme.danger : theme.textSecondary },
        ]}>
        {relativeDayLabel(task.dueDate)}
      </Text>
    ) : null;

  return (
    <PressableScale onPress={onPress} style={[styles.row, compact && styles.rowCompact]}>
      <View style={styles.check}>
        <TaskCheckbox checked={task.completed} priority={task.priority} onPress={onToggle} />
      </View>
      <View style={styles.body}>
        <Text
          numberOfLines={compact ? 1 : 2}
          style={[
            styles.title,
            {
              color: task.completed ? theme.textSecondary : theme.text,
              textDecorationLine: task.completed ? 'line-through' : 'none',
            },
          ]}>
          {task.title}
        </Text>
        {meta.length > 0 ? <View style={styles.metaRow}>{meta}</View> : null}
      </View>
      <View style={styles.right}>
        {dateBadge}
        {task.priority > 0 ? (
          <Ionicons name="flag" size={13} color={priorityColor(task.priority)} />
        ) : null}
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 11,
    paddingHorizontal: 16,
    gap: 12,
  },
  rowCompact: { paddingVertical: 8, paddingHorizontal: 10 },
  check: { paddingTop: 1 },
  body: { flex: 1, gap: 3 },
  title: { fontSize: 15, lineHeight: 20 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  meta: { fontSize: 12 },
  listMeta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  listDot: { width: 6, height: 6, borderRadius: 3 },
  right: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 2 },
  dateBadge: { fontSize: 12 },
  subtaskMeta: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tagChip: { borderRadius: 8, paddingHorizontal: 7, paddingVertical: 2 },
  tagChipText: { fontSize: 11, fontWeight: '500' },
});
