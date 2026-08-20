import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  LayoutAnimation,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  UIManager,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DateStrip } from '@/components/calendar/date-strip';
import { QuickAdd } from '@/components/task/quick-add';
import { TaskRow } from '@/components/task/task-row';
import { EmptyState } from '@/components/ui/empty-state';
import { PressableScale } from '@/components/ui/pressable-scale';
import { relativeDayLabel, todayStr } from '@/lib/date';
import {
  completedToday,
  isToday,
  overdueTasks,
  tasksForDay,
  upcomingGroups,
} from '@/lib/task-groups';
import {
  ensureNotificationPermission,
  getPermissionStatus,
} from '@/services/notifications';
import { useTasksStore } from '@/store/tasks-store';
import { useTheme } from '@/theme';
import type { Task } from '@/types';

if (Platform.OS === 'android') {
  UIManager.setLayoutAnimationEnabledExperimental?.(true);
}

type NotifStatus = 'granted' | 'denied' | 'undetermined' | null;

export default function TodayScreen() {
  const theme = useTheme();
  const router = useRouter();
  const tasks = useTasksStore((s) => s.tasks);
  const toggleComplete = useTasksStore((s) => s.toggleComplete);
  const addTask = useTasksStore((s) => s.addTask);

  const [selected, setSelected] = useState(todayStr());
  const [showCompleted, setShowCompleted] = useState(false);
  const [notifStatus, setNotifStatus] = useState<NotifStatus>(null);

  useEffect(() => {
    getPermissionStatus()
      .then(setNotifStatus)
      .catch(() => {});
  }, []);

  const counts = useMemo(() => {
    const m: Record<string, number> = {};
    for (const t of tasks) {
      if (!t.completed && t.dueDate) m[t.dueDate] = (m[t.dueDate] ?? 0) + 1;
    }
    return m;
  }, [tasks]);

  const group = useMemo(() => tasksForDay(tasks, selected), [tasks, selected]);
  const overdue = useMemo(() => (isToday(selected) ? overdueTasks(tasks) : []), [tasks, selected]);
  const upcoming = useMemo(() => upcomingGroups(tasks, selected, 7), [tasks, selected]);
  const done = useMemo(() => completedToday(tasks), [tasks]);

  const totalCount = group.timed.length + group.allDay.length + overdue.length + done.length;

  const openTask = (id: string) => router.push({ pathname: '/task-editor', params: { id } });
  const openNew = () => router.push({ pathname: '/task-editor', params: { date: selected } });

  const requestPermission = async () => {
    const ok = await ensureNotificationPermission();
    if (!ok) await Linking.openSettings();
    setNotifStatus(await getPermissionStatus().catch(() => notifStatus));
  };

  const handleToggle = (id: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    void toggleComplete(id);
  };

  const renderRows = (list: Task[]) =>
    list.map((t) => (
      <TaskRow
        key={t.id}
        task={t}
        onPress={() => openTask(t.id)}
        onToggle={() => handleToggle(t.id)}
        showDate
      />
    ));

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]} edges={['top']}>
      {/* 顶栏 */}
      <View style={styles.header}>
        <View>
          <Text style={[styles.title, { color: theme.text }]}>{relativeDayLabel(selected)}</Text>
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
            {totalCount > 0 ? `${totalCount} 项任务` : '一切尽在掌握'}
          </Text>
        </View>
        <View style={styles.headerActions}>
          <PressableScale
            onPress={() => router.push({ pathname: '/search' })}
            style={[styles.timerBtn, { backgroundColor: theme.primarySoft }]}>
            <Ionicons name="search-outline" size={20} color={theme.primary} />
          </PressableScale>
          <PressableScale
            onPress={() => router.push({ pathname: '/timer' })}
            style={[styles.timerBtn, { backgroundColor: theme.primarySoft }]}>
            <Ionicons name="timer-outline" size={20} color={theme.primary} />
          </PressableScale>
        </View>
      </View>

      {/* 通知权限提示 */}
      {notifStatus !== 'granted' && notifStatus !== null ? (
        <PressableScale onPress={requestPermission} style={{}}>
          <View style={[styles.banner, { backgroundColor: theme.primarySoft }]}>
            <Ionicons name="notifications-outline" size={16} color={theme.primary} />
            <Text style={[styles.bannerText, { color: theme.primary }]}>
              开启通知，获得到期提醒
            </Text>
            <Ionicons name="chevron-forward" size={14} color={theme.primary} />
          </View>
        </PressableScale>
      ) : null}

      {/* 日期条 */}
      <DateStrip selected={selected} onSelect={setSelected} counts={counts} />

      <ScrollView
        style={styles.list}
        contentContainerStyle={{ paddingBottom: 24 }}
        showsVerticalScrollIndicator={false}>
        {overdue.length > 0 ? (
          <View>
            <SectionHeader color={theme.danger} label="已过期" count={overdue.length} />
            {renderRows(overdue)}
          </View>
        ) : null}

        {group.timed.length + group.allDay.length > 0 ? (
          <View>
            <SectionHeader
              color={theme.textSecondary}
              label={group.label}
              count={group.timed.length + group.allDay.length}
            />
            {renderRows(group.timed)}
            {renderRows(group.allDay)}
          </View>
        ) : null}

        {upcoming.map((g) => (
          <View key={g.date}>
            <SectionHeader
              color={theme.textSecondary}
              label={g.label}
              count={g.timed.length + g.allDay.length}
            />
            {renderRows(g.timed)}
            {renderRows(g.allDay)}
          </View>
        ))}

        {done.length > 0 ? (
          <View>
            <PressableScale onPress={() => setShowCompleted(!showCompleted)} style={{}}>
              <View style={styles.doneHeader}>
                <Text style={[styles.doneLabel, { color: theme.textSecondary }]}>
                  已完成 {done.length}
                </Text>
                <Ionicons
                  name={showCompleted ? 'chevron-down' : 'chevron-up'}
                  size={14}
                  color={theme.textSecondary}
                />
              </View>
            </PressableScale>
            {showCompleted ? renderRows(done) : null}
          </View>
        ) : null}

        {totalCount === 0 ? (
          <View style={styles.emptyWrap}>
            <EmptyState
              icon="🌤️"
              title="这一天还没有安排"
              subtitle="点击下方输入框添加任务，或点右上角开始专注"
            />
          </View>
        ) : null}
      </ScrollView>

      <QuickAdd
        placeholder="添加任务，回车保存"
        onSubmit={(title) => addTask({ title, dueDate: selected })}
      />
    </SafeAreaView>
  );
}

function SectionHeader({ label, count, color }: { label: string; count: number; color: string }) {
  const theme = useTheme();
  return (
    <View style={styles.sectionHeader}>
      <Text style={[styles.sectionLabel, { color }]}>{label}</Text>
      <Text style={[styles.sectionCount, { color: theme.placeholder }]}>{count}</Text>
    </View>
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
  subtitle: { fontSize: 12, marginTop: 2 },
  headerActions: { flexDirection: 'row', gap: 10 },
  timerBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginHorizontal: 16,
    marginTop: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  bannerText: { flex: 1, fontSize: 13, fontWeight: '500' },
  list: { flex: 1 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 2,
  },
  sectionLabel: { fontSize: 13, fontWeight: '600' },
  sectionCount: { fontSize: 12 },
  doneHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  doneLabel: { fontSize: 13, fontWeight: '600' },
  emptyWrap: { marginTop: 12 },
});
