import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { LayoutAnimation, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TaskRow } from '@/components/task/task-row';
import { EmptyState } from '@/components/ui/empty-state';
import { todayStr } from '@/lib/date';
import { useTasksStore } from '@/store/tasks-store';
import { useTheme } from '@/theme';
import type { Task } from '@/types';

const HEADER_SUBTITLE = '重要 = 中/高优先级 · 紧急 = 今天及以前到期';

interface QuadrantSpec {
  name: string;
  color: string;
  tasks: Task[];
}

/** 象限内排序：紧急任务按 dueDate+dueTime 升序排前，其余按优先级降序 */
function sortQuadrant(list: Task[], today: string): Task[] {
  const isUrgent = (t: Task) => t.dueDate !== null && t.dueDate <= today;
  return [...list].sort((a, b) => {
    const au = isUrgent(a) ? 1 : 0;
    const bu = isUrgent(b) ? 1 : 0;
    if (au !== bu) return bu - au; // 紧急排前
    if (au === 1) {
      const ad = a.dueDate ?? '';
      const bd = b.dueDate ?? '';
      if (ad !== bd) return ad < bd ? -1 : 1;
      const at = a.dueTime ?? '';
      const bt = b.dueTime ?? '';
      if (at !== bt) return at < bt ? -1 : 1;
      return 0;
    }
    return b.priority - a.priority; // 优先级降序
  });
}

export default function MatrixScreen() {
  const theme = useTheme();
  const router = useRouter();
  const tasks = useTasksStore((s) => s.tasks);
  const toggleComplete = useTasksStore((s) => s.toggleComplete);
  const today = todayStr();

  const quadrants = useMemo<QuadrantSpec[]>(() => {
    const open = tasks.filter((t) => !t.completed);
    const isImportant = (t: Task) => t.priority >= 2;
    const isUrgent = (t: Task) => t.dueDate !== null && t.dueDate <= today;
    const pick = (important: boolean, urgent: boolean) =>
      sortQuadrant(
        open.filter((t) => isImportant(t) === important && isUrgent(t) === urgent),
        today
      );
    return [
      { name: '重要且紧急', color: theme.danger, tasks: pick(true, true) },
      { name: '重要不紧急', color: theme.primary, tasks: pick(true, false) },
      { name: '紧急不重要', color: '#F0A93B', tasks: pick(false, true) },
      { name: '不紧急不重要', color: theme.textSecondary, tasks: pick(false, false) },
    ];
  }, [tasks, today, theme]);

  const openTask = (id: string) => router.push({ pathname: '/task-editor', params: { id } });
  const toggleWithAnimation = (id: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    void toggleComplete(id);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]} edges={['top']}>
      {/* 顶栏 */}
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.text }]}>四象限</Text>
        <Text style={[styles.subtitle, { color: theme.textSecondary }]}>{HEADER_SUBTITLE}</Text>
      </View>

      {/* 2×2 网格 */}
      <View style={styles.grid}>
        <View style={styles.gridRow}>
          <QuadrantCard spec={quadrants[0]} onPressTask={openTask} onToggleTask={toggleWithAnimation} />
          <QuadrantCard spec={quadrants[1]} onPressTask={openTask} onToggleTask={toggleWithAnimation} />
        </View>
        <View style={styles.gridRow}>
          <QuadrantCard spec={quadrants[2]} onPressTask={openTask} onToggleTask={toggleWithAnimation} />
          <QuadrantCard spec={quadrants[3]} onPressTask={openTask} onToggleTask={toggleWithAnimation} />
        </View>
      </View>
    </SafeAreaView>
  );
}

function QuadrantCard({
  spec,
  onPressTask,
  onToggleTask,
}: {
  spec: QuadrantSpec;
  onPressTask: (id: string) => void;
  onToggleTask: (id: string) => void;
}) {
  const theme = useTheme();
  const { name, color, tasks } = spec;

  return (
    <View style={[styles.card, { backgroundColor: theme.card }]}>
      {/* 象限标题行：色点 + 名称 + 数量徽标 */}
      <View style={styles.cardHeader}>
        <View style={[styles.dot, { backgroundColor: color }]} />
        <Text style={[styles.cardTitle, { color: theme.text }]} numberOfLines={1}>
          {name}
        </Text>
        <View style={[styles.badge, { backgroundColor: `${color}22` }]}>
          <Text style={[styles.badgeText, { color }]}>{tasks.length}</Text>
        </View>
      </View>

      {tasks.length > 0 ? (
        <ScrollView
          style={styles.cardList}
          contentContainerStyle={styles.cardListContent}
          showsVerticalScrollIndicator={false}>
          {tasks.map((t, i) => (
            <View
              key={t.id}
              style={
                i < tasks.length - 1
                  ? [styles.rowSeparator, { borderBottomColor: theme.border }]
                  : undefined
              }>
              <TaskRow
                task={t}
                compact
                onPress={() => onPressTask(t.id)}
                onToggle={() => onToggleTask(t.id)}
              />
            </View>
          ))}
        </ScrollView>
      ) : (
        <View style={styles.empty}>
          <EmptyState icon="✨" title="暂无任务" compact />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 12 },
  title: { fontSize: 26, fontWeight: '700' },
  subtitle: { fontSize: 12, marginTop: 2 },
  grid: { flex: 1, paddingHorizontal: 12, paddingBottom: 12, gap: 8 },
  gridRow: { flex: 1, flexDirection: 'row', gap: 8 },
  card: { flex: 1, borderRadius: 12, overflow: 'hidden' },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingTop: 10,
    paddingBottom: 6,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  cardTitle: { flex: 1, fontSize: 13, fontWeight: '600' },
  badge: {
    minWidth: 20,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontSize: 12, fontWeight: '700' },
  cardList: { flex: 1 },
  cardListContent: { paddingBottom: 6 },
  rowSeparator: { borderBottomWidth: StyleSheet.hairlineWidth },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 16 },
  emptyText: { fontSize: 13 },
});
