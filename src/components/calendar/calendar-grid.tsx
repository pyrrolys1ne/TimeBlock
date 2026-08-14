import { Ionicons } from '@expo/vector-icons';
import { addMonths, format, getMonth, getYear } from 'date-fns';
import { StyleSheet, Text, View } from 'react-native';

import { PressableScale } from '@/components/ui/pressable-scale';
import { formatDate, monthWeeks, todayStr } from '@/lib/date';
import { useTheme } from '@/theme';

interface Props {
  month: Date;
  selected: string | null;
  onSelect: (date: string) => void;
  onMonthChange?: (month: Date) => void;
  /** 各日期的任务数（显示圆点） */
  counts?: Record<string, number>;
}

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'];

/** 月历网格（也用于任务编辑器的日期选择） */
export function CalendarGrid({ month, selected, onSelect, onMonthChange, counts }: Props) {
  const theme = useTheme();
  const weeks = monthWeeks(month);
  const currentMonth = getMonth(month);
  const today = todayStr();

  return (
    <View>
      <View style={styles.header}>
        <PressableScale
          hitSlop={8}
          onPress={() => onMonthChange?.(addMonths(month, -1))}
          style={styles.navBtn}>
          <Ionicons name="chevron-back" size={20} color={theme.text} />
        </PressableScale>
        <Text style={[styles.monthTitle, { color: theme.text }]}>
          {getYear(month)}年{currentMonth + 1}月
        </Text>
        <PressableScale
          hitSlop={8}
          onPress={() => onMonthChange?.(addMonths(month, 1))}
          style={styles.navBtn}>
          <Ionicons name="chevron-forward" size={20} color={theme.text} />
        </PressableScale>
      </View>

      <View style={styles.weekRow}>
        {WEEKDAYS.map((w) => (
          <View key={w} style={styles.weekCell}>
            <Text style={[styles.weekLabel, { color: theme.textSecondary }]}>{w}</Text>
          </View>
        ))}
      </View>

      {weeks.map((week, wi) => (
        <View key={wi} style={styles.weekRow}>
          {week.map((day) => {
            const ds = formatDate(day);
            const inMonth = getMonth(day) === currentMonth;
            const active = ds === selected;
            const isToday = ds === today;
            const count = counts?.[ds] ?? 0;
            return (
              <PressableScale key={ds} onPress={() => onSelect(ds)} style={styles.weekCell}>
                <View style={styles.dayCell}>
                  <View
                    style={[
                      styles.dayCircle,
                      active && { backgroundColor: theme.primary },
                      !active && isToday && { borderWidth: 1.5, borderColor: theme.primary },
                    ]}>
                    <Text
                      style={[
                        styles.dayText,
                        {
                          color: active
                            ? '#FFFFFF'
                            : isToday
                              ? theme.primary
                              : inMonth
                                ? theme.text
                                : theme.placeholder,
                        },
                      ]}>
                      {day.getDate()}
                    </Text>
                  </View>
                  <View style={styles.dotSlot}>
                    {count > 0 ? (
                      <View
                        style={[
                          styles.dot,
                          { backgroundColor: active ? '#FFFFFF' : theme.primary },
                        ]}
                      />
                    ) : null}
                  </View>
                </View>
              </PressableScale>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  navBtn: { padding: 6 },
  monthTitle: { fontSize: 16, fontWeight: '600' },
  weekRow: { flexDirection: 'row' },
  weekCell: { flex: 1, alignItems: 'center' },
  weekLabel: { fontSize: 12, paddingVertical: 4 },
  dayCell: { alignItems: 'center', paddingVertical: 4, gap: 3 },
  dayCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayText: { fontSize: 14 },
  dotSlot: { height: 5, justifyContent: 'center' },
  dot: { width: 4, height: 4, borderRadius: 2 },
});
