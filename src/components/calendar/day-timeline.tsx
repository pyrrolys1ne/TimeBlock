import { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { PressableScale } from '@/components/ui/pressable-scale';
import { priorityColor } from '@/constants/palette';
import { todayStr } from '@/lib/date';
import { useTheme } from '@/theme';
import type { Task } from '@/types';

/** 每小时行高（px），定时任务块的位置按此换算 */
const HOUR_HEIGHT = 48;
/** 定时任务块的统一高度（任务无时长概念） */
const BLOCK_HEIGHT = 30;
/** 左侧时间标签列宽 */
const TIME_COL = 44;
const HOURS = Array.from({ length: 24 }, (_, i) => i);
const pad = (n: number) => n.toString().padStart(2, '0');

interface Props {
  /** 'yyyy-MM-dd' */
  date: string;
  /** 该天未完成的任务（含定时与全天） */
  tasks: Task[];
  onPressTask: (task: Task) => void;
  /** 点击空白小时行，time 为 'HH:mm' */
  onAddAt: (time: string) => void;
}

function timeMinutes(t: Task): number {
  const [h, m] = (t.dueTime ?? '00:00').split(':').map((s) => parseInt(s, 10));
  return h * 60 + m;
}

/** 日时间轴：24 小时网格 + 定时任务色块 + 全天 chips + 当前时间线 */
export function DayTimeline({ date, tasks, onPressTask, onAddAt }: Props) {
  const theme = useTheme();
  const isToday = date === todayStr();
  const scrollRef = useRef<ScrollView>(null);
  const didInit = useRef(false);
  const [now, setNow] = useState(() => new Date());

  const timed = useMemo(
    () =>
      tasks
        .filter((t) => t.dueTime)
        .sort((a, b) => (a.dueTime ?? '99:99').localeCompare(b.dueTime ?? '99:99')),
    [tasks]
  );
  const allDay = useMemo(() => tasks.filter((t) => !t.dueTime), [tasks]);

  // 仅今天时：每分钟刷新当前时间线
  useEffect(() => {
    if (!isToday) return;
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(id);
  }, [isToday]);

  // 初始渲染滚动到 7:00 附近
  const onContentSizeChange = () => {
    if (!didInit.current) {
      didInit.current = true;
      scrollRef.current?.scrollTo({ y: 7 * HOUR_HEIGHT - 56, animated: false });
    }
  };

  const currentHour = now.getHours();
  const nowTop = (currentHour + now.getMinutes() / 60) * HOUR_HEIGHT;

  return (
    <ScrollView
      ref={scrollRef}
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      onContentSizeChange={onContentSizeChange}>
      {/* 全天任务 chips（固定在时间轴顶部） */}
      {allDay.length > 0 ? (
        <View style={styles.allDaySection}>
          <Text style={[styles.allDayLabel, { color: theme.textSecondary }]}>全天</Text>
          <View style={styles.allDayChips}>
            {allDay.map((t) => {
              const color = t.priority > 0 ? priorityColor(t.priority) : theme.primary;
              return (
                <PressableScale key={t.id} onPress={() => onPressTask(t)}>
                  <View
                    style={[
                      styles.allDayChip,
                      { backgroundColor: color + '1A', borderLeftColor: color },
                    ]}>
                    <Text
                      numberOfLines={1}
                      style={[styles.allDayChipText, { color: theme.text }]}>
                      {t.title}
                    </Text>
                  </View>
                </PressableScale>
              );
            })}
          </View>
        </View>
      ) : null}

      {/* 24 小时网格 */}
      <View style={[styles.grid, { height: HOUR_HEIGHT * 24 }]}>
        {HOURS.map((h) => {
          const isNow = isToday && h === currentHour;
          return (
            <PressableScale key={h} style={styles.hourRow} onPress={() => onAddAt(`${pad(h)}:00`)}>
              <View style={styles.hourRowInner}>
                <Text
                  style={[
                    styles.hourLabel,
                    { color: isNow ? theme.primary : theme.textSecondary },
                    isNow && styles.hourLabelNow,
                  ]}>
                  {pad(h)}:00
                </Text>
                <View style={[styles.hairline, { backgroundColor: theme.border }]} />
              </View>
            </PressableScale>
          );
        })}

        {/* 定时任务块（绝对定位） */}
        {timed.map((t) => {
          const color = t.priority > 0 ? priorityColor(t.priority) : theme.primary;
          const top = Math.min(
            (timeMinutes(t) / 60) * HOUR_HEIGHT,
            HOUR_HEIGHT * 24 - BLOCK_HEIGHT
          );
          return (
            <PressableScale
              key={t.id}
              style={[
                styles.block,
                { top, backgroundColor: color + '1A', borderLeftColor: color },
              ]}
              onPress={() => onPressTask(t)}>
              <View style={styles.blockInner}>
                <Text numberOfLines={1} style={[styles.blockTitle, { color: theme.text }]}>
                  {t.title}
                </Text>
                <Text style={[styles.blockTime, { color: theme.textSecondary }]}>{t.dueTime}</Text>
              </View>
            </PressableScale>
          );
        })}

        {/* 当前时间红线（仅今天） */}
        {isToday ? (
          <View pointerEvents="none" style={[styles.nowLine, { top: nowTop, left: TIME_COL }]}>
            <View style={[styles.nowDot, { backgroundColor: theme.danger }]} />
            <View style={[styles.nowBar, { backgroundColor: theme.danger }]} />
          </View>
        ) : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingBottom: 24 },
  allDaySection: { flexDirection: 'row', paddingTop: 10, paddingBottom: 8 },
  allDayLabel: {
    width: TIME_COL,
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'right',
    paddingRight: 8,
    paddingTop: 5,
  },
  allDayChips: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    paddingRight: 12,
  },
  allDayChip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderLeftWidth: 3,
    borderRadius: 6,
    paddingLeft: 8,
    paddingRight: 10,
    paddingVertical: 5,
    maxWidth: '100%',
  },
  allDayChipText: { fontSize: 12, flexShrink: 1 },
  grid: { position: 'relative' },
  hourRow: { height: HOUR_HEIGHT },
  hourRowInner: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  hourLabel: {
    width: TIME_COL,
    fontSize: 11,
    textAlign: 'right',
    paddingRight: 8,
    paddingTop: 1,
  },
  hourLabelNow: { fontWeight: '700' },
  hairline: { flex: 1, height: StyleSheet.hairlineWidth, marginTop: 8 },
  block: {
    position: 'absolute',
    left: TIME_COL,
    right: 12,
    height: BLOCK_HEIGHT,
    borderLeftWidth: 3,
    borderRadius: 6,
    justifyContent: 'center',
  },
  blockInner: {
    height: BLOCK_HEIGHT,
    paddingHorizontal: 8,
    justifyContent: 'center',
    gap: 1,
  },
  blockTitle: { fontSize: 12, fontWeight: '500' },
  blockTime: { fontSize: 10 },
  nowLine: {
    position: 'absolute',
    right: 0,
    height: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  nowDot: { width: 8, height: 8, borderRadius: 4, marginLeft: -4 },
  nowBar: { flex: 1, height: 1 },
});
