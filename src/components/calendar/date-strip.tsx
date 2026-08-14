import { addDays } from 'date-fns';
import { useEffect, useMemo, useRef } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { PressableScale } from '@/components/ui/pressable-scale';
import { formatDate, todayStr, weekdayCn } from '@/lib/date';
import { useTheme } from '@/theme';

interface Props {
  selected: string;
  onSelect: (date: string) => void;
  /** 各日期的未完成任务数（显示小圆点） */
  counts?: Record<string, number>;
  /** 默认展示 今天-7 … 今天+14 */
  days?: string[];
}

const CELL = 48;

/** 横向日期条（今日页顶部） */
export function DateStrip({ selected, onSelect, counts, days }: Props) {
  const theme = useTheme();
  const scrollRef = useRef<ScrollView>(null);
  const list = useMemo(
    () => days ?? Array.from({ length: 22 }, (_, i) => formatDate(addDays(new Date(), i - 7))),
    [days]
  );

  useEffect(() => {
    const idx = list.indexOf(selected);
    if (idx >= 0) {
      scrollRef.current?.scrollTo({ x: Math.max(0, idx * CELL - CELL * 2), animated: true });
    }
  }, [selected, list]);

  const today = todayStr();

  return (
    <ScrollView
      ref={scrollRef}
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}>
      {list.map((date) => {
        const active = date === selected;
        const isToday = date === today;
        const count = counts?.[date] ?? 0;
        return (
          <PressableScale key={date} onPress={() => onSelect(date)} style={styles.cell}>
            <Text
              style={[
                styles.weekday,
                { color: active ? theme.primary : theme.textSecondary },
              ]}>
              {isToday ? '今天' : weekdayCn(new Date(date))}
            </Text>
            <View
              style={[
                styles.circle,
                active && { backgroundColor: theme.primary },
                !active && isToday && { borderWidth: 1.5, borderColor: theme.primary },
              ]}>
              <Text
                style={[
                  styles.day,
                  {
                    color: active ? '#FFFFFF' : isToday ? theme.primary : theme.text,
                  },
                ]}>
                {parseInt(date.slice(8), 10)}
              </Text>
            </View>
            <View style={styles.dotSlot}>
              {count > 0 && !active ? (
                <View style={[styles.dot, { backgroundColor: theme.primary }]} />
              ) : null}
            </View>
          </PressableScale>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 10, paddingTop: 8 },
  cell: { width: CELL, alignItems: 'center', gap: 5 },
  weekday: { fontSize: 11 },
  circle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  day: { fontSize: 15, fontWeight: '600' },
  dotSlot: { height: 5, justifyContent: 'center' },
  dot: { width: 4, height: 4, borderRadius: 2 },
});
