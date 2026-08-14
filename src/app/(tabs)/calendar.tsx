import { Ionicons } from '@expo/vector-icons';
import { addDays } from 'date-fns';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CalendarGrid } from '@/components/calendar/calendar-grid';
import { DateStrip } from '@/components/calendar/date-strip';
import { DayTimeline } from '@/components/calendar/day-timeline';
import { TaskRow } from '@/components/task/task-row';
import { EmptyState } from '@/components/ui/empty-state';
import { PressableScale } from '@/components/ui/pressable-scale';
import { Segmented } from '@/components/ui/segmented';
import { formatDate, parseDate, sectionLabel, todayStr } from '@/lib/date';
import { isToday, tasksForDay } from '@/lib/task-groups';
import { useTasksStore } from '@/store/tasks-store';
import { useTheme } from '@/theme';
import type { Task } from '@/types';

type ViewMode = 'month' | 'week' | 'day';

const MODE_OPTIONS: { label: string; value: ViewMode }[] = [
  { label: '月', value: 'month' },
  { label: '周', value: 'week' },
  { label: '日', value: 'day' },
];

export default function CalendarScreen() {
  const theme = useTheme();
  const router = useRouter();
  const tasks = useTasksStore((s) => s.tasks);
  const toggleComplete = useTasksStore((s) => s.toggleComplete);

  const [mode, setMode] = useState<ViewMode>('month');
  const [selected, setSelected] = useState(todayStr());
  const [viewMonth, setViewMonth] = useState(() => new Date());

  // 各日期未完成任务数（completed 与无 dueDate 不计）
  const counts = useMemo(() => {
    const m: Record<string, number> = {};
    for (const t of tasks) {
      if (!t.completed && t.dueDate) m[t.dueDate] = (m[t.dueDate] ?? 0) + 1;
    }
    return m;
  }, [tasks]);

  const group = useMemo(() => tasksForDay(tasks, selected), [tasks, selected]);
  const dayTasks = useMemo(() => [...group.timed, ...group.allDay], [group]);

  // 选中日期时同步查看月（跨月选择时跟随）
  const handleSelect = (ds: string) => {
    setSelected(ds);
    setViewMonth((prev) => {
      const d = parseDate(ds);
      return d.getFullYear() === prev.getFullYear() && d.getMonth() === prev.getMonth()
        ? prev
        : d;
    });
  };

  const shiftDay = (delta: number) => {
    setSelected(formatDate(addDays(parseDate(selected), delta)));
  };

  const openTask = (id: string) => router.push({ pathname: '/task-editor', params: { id } });
  const openNew = () => router.push({ pathname: '/task-editor', params: { date: selected } });
  const addAt = (time: string) =>
    router.push({ pathname: '/task-editor', params: { date: selected, time } });

  const renderRows = (list: Task[]) =>
    list.map((t) => (
      <TaskRow
        key={t.id}
        task={t}
        onPress={() => openTask(t.id)}
        onToggle={() => toggleComplete(t.id)}
      />
    ));

  const hasTasks = group.timed.length + group.allDay.length > 0;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]} edges={['top']}>
      {/* 顶栏 */}
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.text }]}>日历</Text>
        <PressableScale
          onPress={openNew}
          hitSlop={8}
          style={[styles.addBtn, { backgroundColor: theme.primarySoft }]}>
          <Ionicons name="add" size={22} color={theme.primary} />
        </PressableScale>
      </View>

      {/* 视图切换 */}
      <View style={styles.segmentedWrap}>
        <Segmented options={MODE_OPTIONS} value={mode} onChange={setMode} />
      </View>

      {/* 月视图 */}
      {mode === 'month' ? (
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.monthContent}
          showsVerticalScrollIndicator={false}>
          <View style={[styles.gridCard, { backgroundColor: theme.card }]}>
            <CalendarGrid
              month={viewMonth}
              selected={selected}
              onSelect={handleSelect}
              onMonthChange={setViewMonth}
              counts={counts}
            />
          </View>

          {/* 选中日期议程 */}
          <View style={styles.agenda}>
            <Text style={[styles.agendaTitle, { color: theme.textSecondary }]}>
              {sectionLabel(selected)}
            </Text>
            {hasTasks ? (
              <>
                {group.timed.length > 0 ? (
                  <Text style={[styles.agendaSub, { color: theme.placeholder }]}>按时间</Text>
                ) : null}
                {renderRows(group.timed)}
                {group.allDay.length > 0 ? (
                  <Text style={[styles.agendaSub, { color: theme.placeholder }]}>全天</Text>
                ) : null}
                {renderRows(group.allDay)}
              </>
            ) : (
              <EmptyState icon="📅" title="这一天没有任务" />
            )}
          </View>
        </ScrollView>
      ) : null}

      {/* 周视图 */}
      {mode === 'week' ? (
        <View style={styles.flex}>
          <DateStrip selected={selected} onSelect={handleSelect} counts={counts} />
          <DayTimeline
            date={selected}
            tasks={dayTasks}
            onPressTask={(t) => openTask(t.id)}
            onAddAt={addAt}
          />
        </View>
      ) : null}

      {/* 日视图 */}
      {mode === 'day' ? (
        <View style={styles.flex}>
          <View style={[styles.dayHeader, { borderBottomColor: theme.border }]}>
            <PressableScale onPress={() => shiftDay(-1)} hitSlop={8} style={styles.dayNav}>
              <Ionicons name="chevron-back" size={22} color={theme.text} />
            </PressableScale>
            <PressableScale
              onPress={() => setSelected(todayStr())}
              hitSlop={8}
              style={styles.dayTitleBtn}>
              <Text style={[styles.dayTitle, { color: theme.text }]}>
                {isToday(selected) ? '今天' : sectionLabel(selected)}
              </Text>
            </PressableScale>
            <PressableScale onPress={() => shiftDay(1)} hitSlop={8} style={styles.dayNav}>
              <Ionicons name="chevron-forward" size={22} color={theme.text} />
            </PressableScale>
          </View>
          <DayTimeline
            date={selected}
            tasks={dayTasks}
            onPressTask={(t) => openTask(t.id)}
            onAddAt={addAt}
          />
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 4,
  },
  title: { fontSize: 26, fontWeight: '700' },
  addBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentedWrap: { paddingHorizontal: 16, paddingVertical: 8 },
  flex: { flex: 1 },
  monthContent: { paddingBottom: 32 },
  gridCard: {
    marginHorizontal: 12,
    marginTop: 4,
    borderRadius: 16,
    paddingVertical: 8,
    paddingHorizontal: 6,
  },
  agenda: { paddingHorizontal: 16 },
  agendaTitle: { fontSize: 13, fontWeight: '600', paddingTop: 16, paddingBottom: 2 },
  agendaSub: { fontSize: 12, paddingTop: 8 },
  dayHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  dayNav: { padding: 4 },
  dayTitleBtn: { flex: 1, alignItems: 'center', paddingVertical: 2 },
  dayTitle: { fontSize: 15, fontWeight: '600' },
});
