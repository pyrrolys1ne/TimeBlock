import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { PressableScale } from '@/components/ui/pressable-scale';
import { parseDate, todayStr, weekDates } from '@/lib/date';
import {
  isCheckedOn,
  isScheduledOn,
  streakOf,
  weekCompletionRate,
} from '@/store/habits-store';
import { useTheme } from '@/theme';
import type { Habit, HabitCheckin } from '@/types';

interface Props {
  habit: Habit;
  checkins: HabitCheckin[];
  onPress: () => void;
  onToggleToday: () => void;
}

/** 习惯卡片：今日打卡圆钮 + 连续打卡/完成率 + 本周 7 天圆点 */
export function HabitCard({ habit, checkins, onPress, onToggleToday }: Props) {
  const theme = useTheme();

  const today = todayStr();
  const checked = isCheckedOn(checkins, habit.id, today);
  const scheduledToday = isScheduledOn(habit, new Date());
  const streak = streakOf(checkins, habit.id);
  const pct = Math.round(weekCompletionRate(habit, checkins) * 100);
  const week = weekDates();

  return (
    <PressableScale onPress={onPress} style={[styles.card, { backgroundColor: theme.card }]}>
      <View style={styles.topRow}>
        {/* 图标 */}
        <View style={[styles.iconBox, { backgroundColor: `${habit.color}22` }]}>
          <Text style={styles.icon}>{habit.icon}</Text>
        </View>

        {/* 名称 + 统计 */}
        <View style={styles.body}>
          <Text numberOfLines={1} style={[styles.name, { color: theme.text }]}>
            {habit.name}
          </Text>
          <Text style={[styles.meta, { color: theme.textSecondary }]}>
            🔥 {streak} 天 · 本周完成率 {pct}%
          </Text>
        </View>

        {/* 今日打卡圆钮 */}
        <PressableScale
          disabled={!scheduledToday}
          onPress={scheduledToday ? onToggleToday : undefined}
          hitSlop={6}
          style={styles.toggleWrap}>
          <View
            style={[
              styles.toggle,
              checked && { backgroundColor: habit.color, borderColor: habit.color },
              !checked && scheduledToday && { borderColor: habit.color, borderWidth: 1.5 },
              !checked &&
                !scheduledToday && {
                  backgroundColor: theme.backgroundElement,
                  borderColor: theme.border,
                  borderWidth: 1.5,
                },
            ]}>
            {checked ? (
              <Ionicons name="checkmark" size={18} color="#FFFFFF" />
            ) : scheduledToday ? null : (
              <Text style={[styles.rest, { color: theme.textSecondary }]}>休</Text>
            )}
          </View>
        </PressableScale>
      </View>

      {/* 本周 7 天圆点（周日起） */}
      <View style={styles.dotsRow}>
        {week.map((date) => {
          const done = isCheckedOn(checkins, habit.id, date);
          const scheduled = isScheduledOn(habit, parseDate(date));
          return (
            <View
              key={date}
              style={[
                styles.dayDot,
                done && { backgroundColor: habit.color, borderColor: habit.color },
                !done && scheduled && { borderColor: habit.color, borderWidth: 1.5 },
                !done &&
                  !scheduled && {
                    backgroundColor: theme.backgroundSelected,
                    borderColor: theme.backgroundSelected,
                    borderWidth: 1.5,
                  },
              ]}
            />
          );
        })}
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginTop: 10,
    borderRadius: 16,
    padding: 14,
  },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: { fontSize: 20 },
  body: { flex: 1, gap: 3 },
  name: { fontSize: 15, fontWeight: '600' },
  meta: { fontSize: 12 },
  toggleWrap: { padding: 2 },
  toggle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rest: { fontSize: 13, fontWeight: '500' },
  dotsRow: { flexDirection: 'row', gap: 10, marginTop: 12, marginLeft: 52 },
  dayDot: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: 'transparent',
  },
});
