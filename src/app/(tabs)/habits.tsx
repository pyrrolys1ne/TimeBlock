import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { HabitCard } from '@/components/habit/habit-card';
import { HabitEditor } from '@/components/habit/habit-editor';
import { EmptyState } from '@/components/ui/empty-state';
import { PressableScale } from '@/components/ui/pressable-scale';
import { parseDate, todayStr, weekDates } from '@/lib/date';
import {
  isCheckedOn,
  isScheduledOn,
  useHabitsStore,
} from '@/store/habits-store';
import { useTheme } from '@/theme';
import type { Habit } from '@/types';

const WEEK_LABELS = ['日', '一', '二', '三', '四', '五', '六'];

export default function HabitsScreen() {
  const theme = useTheme();
  const habits = useHabitsStore((s) => s.habits);
  const checkins = useHabitsStore((s) => s.checkins);
  const toggleCheckin = useHabitsStore((s) => s.toggleCheckin);

  const [editorVisible, setEditorVisible] = useState(false);
  const [editing, setEditing] = useState<Habit | null>(null);

  const active = useMemo(
    () =>
      habits
        .filter((h) => !h.archived)
        .sort((a, b) => a.createdAt - b.createdAt),
    [habits]
  );

  const week = weekDates();
  const today = todayStr();

  /* 每天打卡总数 */
  const checkinCounts = useMemo(() => {
    const m: Record<string, number> = {};
    for (const c of checkins) m[c.date] = (m[c.date] ?? 0) + 1;
    return m;
  }, [checkins]);

  /* 今日应打卡 / 已完成 */
  const todayScheduled = active.filter((h) => isScheduledOn(h, new Date())).length;
  const todayDone = active.filter(
    (h) => isScheduledOn(h, new Date()) && isCheckedOn(checkins, h.id, today)
  ).length;

  const openNew = () => {
    setEditing(null);
    setEditorVisible(true);
  };
  const openEdit = (h: Habit) => {
    setEditing(h);
    setEditorVisible(true);
  };
  const closeEditor = () => setEditorVisible(false);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]} edges={['top']}>
      {/* 顶栏 */}
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.text }]}>习惯</Text>
        <PressableScale
          onPress={openNew}
          style={[styles.addBtn, { backgroundColor: theme.primarySoft }]}>
          <Ionicons name="add" size={22} color={theme.primary} />
        </PressableScale>
      </View>

      {/* 本周概览（仅展示） */}
      <View style={[styles.weekCard, { backgroundColor: theme.card }]}>
        {week.map((date) => {
          const isToday = date === today;
          const count = checkinCounts[date] ?? 0;
          return (
            <View key={date} style={styles.weekCell}>
              <Text style={[styles.weekLabel, { color: theme.textSecondary }]}>
                {isToday ? '今天' : WEEK_LABELS[parseDate(date).getDay()]}
              </Text>
              <View
                style={[
                  styles.weekCircle,
                  { backgroundColor: isToday ? theme.primary : theme.backgroundElement },
                ]}>
                <Text
                  style={[styles.weekNum, { color: isToday ? '#FFFFFF' : theme.text }]}>
                  {parseInt(date.slice(8), 10)}
                </Text>
              </View>
              <View style={styles.weekCountSlot}>
                {count > 0 ? (
                  <View style={[styles.weekCount, { backgroundColor: theme.primary }]}>
                    <Text style={styles.weekCountText}>{count}</Text>
                  </View>
                ) : null}
              </View>
            </View>
          );
        })}
      </View>

      {/* 今日汇总 */}
      <View style={styles.summaryRow}>
        <Text style={[styles.summaryText, { color: theme.textSecondary }]}>
          今日{' '}
          <Text style={[styles.summaryDone, { color: theme.primary }]}>{todayDone}</Text>
          /{todayScheduled}
        </Text>
      </View>

      {/* 习惯列表 */}
      <ScrollView
        style={styles.list}
        contentContainerStyle={{ paddingBottom: 24 }}
        showsVerticalScrollIndicator={false}>
        {active.map((h) => (
          <HabitCard
            key={h.id}
            habit={h}
            checkins={checkins}
            onPress={() => openEdit(h)}
            onToggleToday={() => toggleCheckin(h.id, today)}
          />
        ))}
        {active.length === 0 ? (
          <EmptyState
            icon="🌱"
            title="还没有习惯"
            subtitle="点击右上角 + 创建第一个习惯"
          />
        ) : null}
      </ScrollView>

      <HabitEditor visible={editorVisible} habit={editing} onClose={closeEditor} />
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
  weekCard: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginTop: 10,
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 6,
  },
  weekCell: { flex: 1, alignItems: 'center', gap: 4 },
  weekLabel: { fontSize: 10 },
  weekCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekNum: { fontSize: 14, fontWeight: '600' },
  weekCountSlot: { height: 14, justifyContent: 'center' },
  weekCount: {
    minWidth: 14,
    height: 14,
    borderRadius: 7,
    paddingHorizontal: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekCountText: { fontSize: 9, color: '#FFFFFF', fontWeight: '600' },
  summaryRow: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 2 },
  summaryText: { fontSize: 13 },
  summaryDone: { fontWeight: '700' },
  list: { flex: 1 },
});
