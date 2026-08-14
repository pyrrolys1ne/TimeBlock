import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useReducer, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';

import { TaskPicker } from '@/components/timer/task-picker';
import { PressableScale } from '@/components/ui/pressable-scale';
import { usePomodoroSettings } from '@/store/settings-store';
import { todayFocusStats, usePomodoroStore } from '@/store/pomodoro-store';
import { useTasksStore } from '@/store/tasks-store';
import { useTheme } from '@/theme';

const RING_SIZE = 240;
const STROKE_WIDTH = 10;
const R = (RING_SIZE - STROKE_WIDTH) / 2;
const CIRCUMFERENCE = 2 * Math.PI * R;

/** 毫秒 → mm:ss */
function formatMmss(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function TimerScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { longBreakEvery } = usePomodoroSettings();

  const phase = usePomodoroStore((s) => s.active.phase);
  const state = usePomodoroStore((s) => s.active.state);
  const taskId = usePomodoroStore((s) => s.active.taskId);
  const durationSec = usePomodoroStore((s) => s.active.durationSec);
  const focusCount = usePomodoroStore((s) => s.active.focusCount);
  const sessions = usePomodoroStore((s) => s.sessions);
  const start = usePomodoroStore((s) => s.start);
  const pause = usePomodoroStore((s) => s.pause);
  const reset = usePomodoroStore((s) => s.reset);
  const skip = usePomodoroStore((s) => s.skip);
  const setTaskId = usePomodoroStore((s) => s.setTaskId);
  const tasks = useTasksStore((s) => s.tasks);

  const [showPicker, setShowPicker] = useState(false);
  const [, force] = useReducer((x: number) => x + 1, 0);
  const finishing = useRef(false);

  // 每 300ms 刷新剩余时间；到期自动完成（finishAuto 由 store 处理，防重复触发）
  useEffect(() => {
    const id = setInterval(() => {
      const s = usePomodoroStore.getState();
      if (s.active.state === 'running' && s.remainingMsNow() <= 0 && !finishing.current) {
        finishing.current = true;
        s.finishAuto()
          .catch(() => {})
          .finally(() => {
            finishing.current = false;
          });
      }
      force();
    }, 300);
    return () => clearInterval(id);
  }, []);

  const remainingMs = usePomodoroStore.getState().remainingMsNow();
  const totalMs = durationSec * 1000;
  const progress = totalMs > 0 ? Math.min(1, Math.max(0, remainingMs / totalMs)) : 0;

  const isFocus = phase === 'focus';
  const accent = isFocus ? theme.primary : theme.success;
  const task = tasks.find((t) => t.id === taskId);

  // 圆环中央状态文案
  const ringLabel =
    state === 'running'
      ? isFocus
        ? '专注中…'
        : '休息中…'
      : state === 'paused'
        ? '已暂停'
        : '准备开始';

  // 控制区状态文案
  const stateLabel =
    state === 'idle'
      ? isFocus
        ? '开始专注'
        : '开始休息'
      : state === 'running'
        ? isFocus
          ? '专注中…'
          : '休息中…'
        : '已暂停';

  const stats = todayFocusStats(sessions);
  const cyclePos = focusCount % longBreakEvery || longBreakEvery;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
      {/* 顶栏 */}
      <View style={styles.header}>
        <PressableScale onPress={() => router.back()} hitSlop={10} style={styles.headerBtn}>
          <Ionicons name="close" size={24} color={theme.textSecondary} />
        </PressableScale>
        <Text style={[styles.headerTitle, { color: theme.text }]}>{isFocus ? '专注' : '休息'}</Text>
        <View style={styles.headerBtn} />
      </View>

      <View style={styles.body}>
        {/* 进度圆环 */}
        <View style={styles.ringWrap}>
          <Svg width={RING_SIZE} height={RING_SIZE}>
            <Circle
              cx={RING_SIZE / 2}
              cy={RING_SIZE / 2}
              r={R}
              stroke={theme.backgroundElement}
              strokeWidth={STROKE_WIDTH}
              fill="none"
            />
            <Circle
              cx={RING_SIZE / 2}
              cy={RING_SIZE / 2}
              r={R}
              stroke={accent}
              strokeWidth={STROKE_WIDTH}
              fill="none"
              strokeDasharray={CIRCUMFERENCE}
              strokeDashoffset={CIRCUMFERENCE * (1 - progress)}
              strokeLinecap="round"
              transform={`rotate(-90 ${RING_SIZE / 2} ${RING_SIZE / 2})`}
            />
          </Svg>
          <View style={styles.ringCenter} pointerEvents="none">
            <Text style={[styles.time, { color: accent }]}>{formatMmss(remainingMs)}</Text>
            <Text style={[styles.phaseLabel, { color: theme.textSecondary }]}>{ringLabel}</Text>
            <Text numberOfLines={1} style={[styles.taskName, { color: theme.textSecondary }]}>
              {task ? task.title : '未关联任务'}
            </Text>
          </View>
        </View>

        {/* 关联任务 + 控制区 */}
        <View style={styles.middle}>
          <PressableScale
            onPress={() => setShowPicker(true)}
            style={[styles.taskRow, { backgroundColor: theme.card }]}>
            <Ionicons name="link" size={15} color={theme.primary} />
            <Text
              numberOfLines={1}
              style={[
                styles.taskRowText,
                { color: task ? theme.text : theme.textSecondary },
              ]}>
              {task ? task.title : '选择要专注的任务'}
            </Text>
            <Ionicons name="chevron-forward" size={14} color={theme.placeholder} />
          </PressableScale>

          <View style={styles.controls}>
            <PressableScale
              onPress={() => void reset()}
              hitSlop={6}
              style={[styles.smallBtn, { backgroundColor: theme.backgroundElement }]}>
              <Ionicons name="refresh" size={22} color={theme.text} />
            </PressableScale>
            <PressableScale
              onPress={state === 'running' ? pause : start}
              style={[styles.mainBtn, { backgroundColor: accent }]}>
              <Ionicons
                name={state === 'running' ? 'pause' : 'play'}
                size={32}
                color="#FFFFFF"
              />
            </PressableScale>
            <PressableScale
              onPress={() => void skip()}
              hitSlop={6}
              style={[styles.smallBtn, { backgroundColor: theme.backgroundElement }]}>
              <Ionicons name="play-skip-forward" size={22} color={theme.text} />
            </PressableScale>
          </View>

          <Text style={[styles.stateLabel, { color: theme.textSecondary }]}>{stateLabel}</Text>
        </View>

        {/* 今日统计 + 连续专注 */}
        <View style={styles.footer}>
          <Text style={[styles.statsText, { color: theme.textSecondary }]}>
            今日专注 {stats.count} 次 · {stats.minutes} 分钟
          </Text>
          <View style={styles.cycleRow}>
            {Array.from({ length: longBreakEvery }, (_, i) => (
              <View
                key={i}
                style={[
                  styles.cycleDot,
                  { backgroundColor: i < cyclePos ? accent : theme.backgroundSelected },
                ]}
              />
            ))}
            <Text style={[styles.cycleText, { color: theme.textSecondary }]}>
              第 {cyclePos} 个番茄
            </Text>
          </View>
        </View>
      </View>

      {/* 关联任务选择 */}
      <TaskPicker
        visible={showPicker}
        onClose={() => setShowPicker(false)}
        taskId={taskId}
        onSelect={(id) => {
          setTaskId(id);
          setShowPicker(false);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  headerBtn: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 16, fontWeight: '600' },
  body: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 12,
  },
  ringWrap: { alignItems: 'center', justifyContent: 'center' },
  ringCenter: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  time: { fontSize: 48, fontWeight: '600', fontVariant: ['tabular-nums'] },
  phaseLabel: { fontSize: 14, marginTop: 4 },
  taskName: { fontSize: 13, marginTop: 10, maxWidth: '100%' },
  middle: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 24 },
  taskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 8,
    maxWidth: '90%',
  },
  taskRowText: { flexShrink: 1, fontSize: 14 },
  controls: { flexDirection: 'row', alignItems: 'center', gap: 28 },
  mainBtn: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
    elevation: 5,
  },
  smallBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stateLabel: { fontSize: 14 },
  footer: { alignItems: 'center', gap: 8, paddingBottom: 4 },
  statsText: { fontSize: 13 },
  cycleRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  cycleDot: { width: 6, height: 6, borderRadius: 3 },
  cycleText: { fontSize: 12 },
});
