import { Ionicons } from '@expo/vector-icons';
import { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { PressableScale } from '@/components/ui/pressable-scale';
import { Sheet } from '@/components/ui/sheet';
import { relativeDayLabel } from '@/lib/date';
import { isOverdue, useTasksStore } from '@/store/tasks-store';
import { useTheme } from '@/theme';

interface Props {
  visible: boolean;
  onClose: () => void;
  /** 当前关联任务 id（null 表示未关联） */
  taskId: string | null;
  /** 选中任务（null 表示不关联），由父级负责 setTaskId 并关闭 */
  onSelect: (taskId: string | null) => void;
}

/** 番茄钟关联任务选择弹层 */
export function TaskPicker({ visible, onClose, taskId, onSelect }: Props) {
  const theme = useTheme();
  const tasks = useTasksStore((s) => s.tasks);

  // 未完成任务，按到期日期升序，无日期的排最后
  const candidates = useMemo(
    () =>
      tasks
        .filter((t) => !t.completed)
        .sort((a, b) => {
          if (!a.dueDate && !b.dueDate) return 0;
          if (!a.dueDate) return 1;
          if (!b.dueDate) return -1;
          return a.dueDate < b.dueDate ? -1 : 1;
        }),
    [tasks]
  );

  return (
    <Sheet visible={visible} onClose={onClose} title="选择要专注的任务">
      {/* 不关联任务 */}
      <PressableScale
        onPress={() => onSelect(null)}
        style={[styles.row, { backgroundColor: theme.backgroundElement }]}>
        <Ionicons name="link-outline" size={16} color={theme.textSecondary} />
        <Text style={[styles.rowTitle, { color: theme.text }]}>不关联任务</Text>
        {taskId === null ? <Ionicons name="checkmark" size={17} color={theme.primary} /> : null}
      </PressableScale>

      {/* 任务列表 */}
      <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
        {candidates.map((t) => {
          const selected = taskId === t.id;
          const overdue = isOverdue(t);
          return (
            <PressableScale
              key={t.id}
              onPress={() => onSelect(t.id)}
              style={[styles.row, { backgroundColor: theme.backgroundElement }]}>
              <View style={styles.rowBody}>
                <Text
                  numberOfLines={1}
                  style={[styles.rowTitle, { color: selected ? theme.primary : theme.text }]}>
                  {t.title}
                </Text>
                {t.dueDate ? (
                  <Text
                    style={[
                      styles.rowDate,
                      { color: overdue ? theme.danger : theme.textSecondary },
                    ]}>
                    {relativeDayLabel(t.dueDate)}
                    {t.dueTime ? ` ${t.dueTime}` : ''}
                  </Text>
                ) : null}
              </View>
              {selected ? <Ionicons name="checkmark" size={17} color={theme.primary} /> : null}
            </PressableScale>
          );
        })}
        {candidates.length === 0 ? (
          <Text style={[styles.empty, { color: theme.textSecondary }]}>暂无未完成任务</Text>
        ) : null}
      </ScrollView>

      {/* 关闭 */}
      <PressableScale onPress={onClose} style={{ marginTop: 14 }}>
        <View style={[styles.closeBtn, { backgroundColor: theme.backgroundElement }]}>
          <Text style={[styles.closeText, { color: theme.text }]}>关闭</Text>
        </View>
      </PressableScale>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 6,
  },
  rowBody: { flex: 1, gap: 2 },
  rowTitle: { fontSize: 15 },
  rowDate: { fontSize: 12 },
  list: { maxHeight: 340, marginTop: 10 },
  empty: { textAlign: 'center', paddingVertical: 24, fontSize: 13 },
  closeBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    paddingVertical: 13,
  },
  closeText: { fontSize: 16, fontWeight: '600' },
});
