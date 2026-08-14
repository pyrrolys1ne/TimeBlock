import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CalendarGrid } from '@/components/calendar/calendar-grid';
import { PriorityPicker } from '@/components/task/priority-picker';
import { TaskCheckbox } from '@/components/ui/checkbox';
import { PressableScale } from '@/components/ui/pressable-scale';
import { Sheet } from '@/components/ui/sheet';
import { TextField } from '@/components/ui/text-field';
import { TimeStepper } from '@/components/ui/stepper';
import { parseDate, relativeDayLabel, todayStr } from '@/lib/date';
import { repeatLabel } from '@/lib/repeat';
import { useListsStore } from '@/store/lists-store';
import { useTasksStore } from '@/store/tasks-store';
import { useTheme } from '@/theme';
import type { Priority, RepeatRule } from '@/types';

const WEEK_NAMES = ['一', '二', '三', '四', '五', '六', '日'];

type RepeatKey = 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly';

function repeatKeyOf(rule: RepeatRule | null): RepeatKey {
  if (!rule) return 'none';
  return rule.type;
}

export default function TaskEditorScreen() {
  const { id, date, time } = useLocalSearchParams<{ id?: string; date?: string; time?: string }>();
  const router = useRouter();
  const theme = useTheme();

  const tasks = useTasksStore((s) => s.tasks);
  const lists = useListsStore((s) => s.lists);
  const addTask = useTasksStore((s) => s.addTask);
  const updateTask = useTasksStore((s) => s.updateTask);
  const removeTask = useTasksStore((s) => s.removeTask);
  const toggleComplete = useTasksStore((s) => s.toggleComplete);

  const existing = useMemo(() => tasks.find((t) => t.id === id), [tasks, id]);

  /* ---------- 草稿状态 ---------- */
  const [title, setTitle] = useState(existing?.title ?? '');
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [dueDate, setDueDate] = useState<string | null>(existing?.dueDate ?? date ?? null);
  const [dueTime, setDueTime] = useState<string | null>(existing?.dueTime ?? time ?? null);
  const [priority, setPriority] = useState<Priority>(existing?.priority ?? 0);
  const [repeat, setRepeat] = useState<RepeatRule | null>(existing?.repeat ?? null);
  const [listId, setListId] = useState(
    existing?.listId ?? lists.find((l) => l.isInbox)?.id ?? lists[0]?.id ?? ''
  );

  /* ---------- 弹层状态 ---------- */
  const [showDate, setShowDate] = useState(false);
  const [showRepeat, setShowRepeat] = useState(false);
  const [showList, setShowList] = useState(false);
  const [pickerMonth, setPickerMonth] = useState(
    existing?.dueDate ? parseDate(existing.dueDate) : date ? parseDate(date) : new Date()
  );
  const [repeatKey, setRepeatKey] = useState<RepeatKey>(repeatKeyOf(existing?.repeat ?? null));
  const [repeatDays, setRepeatDays] = useState<number[]>(
    existing?.repeat?.type === 'weekly'
      ? (existing.repeat.weekdays ?? [])
      : [(existing?.dueDate ? parseDate(existing.dueDate) : new Date()).getDay()]
  );

  const canSave = title.trim().length > 0;
  const currentList = lists.find((l) => l.id === listId);

  const save = async () => {
    if (!canSave) return;
    const payload = {
      title: title.trim(),
      notes: notes.trim(),
      listId,
      dueDate,
      dueTime,
      priority,
      repeat,
    };
    if (existing) {
      await updateTask({ ...existing, ...payload });
    } else {
      await addTask(payload);
    }
    router.back();
  };

  const confirmDelete = () => {
    if (!existing) return;
    Alert.alert('删除任务', `确定删除「${existing.title}」吗？`, [
      { text: '取消', style: 'cancel' },
      {
        text: '删除',
        style: 'destructive',
        onPress: async () => {
          await removeTask(existing.id);
          router.back();
        },
      },
    ]);
  };

  const confirmRepeat = () => {
    let rule: RepeatRule | null = null;
    switch (repeatKey) {
      case 'daily':
        rule = { type: 'daily', interval: 1 };
        break;
      case 'weekly':
        rule = { type: 'weekly', interval: 1, weekdays: repeatDays };
        break;
      case 'monthly':
        rule = { type: 'monthly', interval: 1 };
        break;
      case 'yearly':
        rule = { type: 'yearly', interval: 1 };
        break;
    }
    setRepeat(rule);
    setShowRepeat(false);
  };

  const toggleWeekday = (d: number) => {
    setRepeatDays((prev) =>
      prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]
    );
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {/* 顶栏 */}
        <View style={styles.header}>
          {existing ? (
            <TaskCheckbox
              checked={existing.completed}
              priority={existing.priority}
              onPress={() => toggleComplete(existing.id)}
            />
          ) : (
            <PressableScale onPress={() => router.back()} hitSlop={8}>
              <Ionicons name="close" size={24} color={theme.textSecondary} />
            </PressableScale>
          )}
          <Text style={[styles.headerTitle, { color: theme.textSecondary }]}>
            {existing ? '编辑任务' : '新建任务'}
          </Text>
          <PressableScale onPress={save} disabled={!canSave} hitSlop={8}>
            <Text
              style={[
                styles.saveBtn,
                { color: canSave ? theme.primary : theme.placeholder },
              ]}>
              保存
            </Text>
          </PressableScale>
        </View>

        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: 40 }}>
          {/* 标题 */}
          <TextField
            value={title}
            onChangeText={setTitle}
            placeholder="准备做点什么？"
            autoFocus={!existing}
            style={styles.titleInput}
          />

          {/* 选项卡片 */}
          <View style={[styles.card, { backgroundColor: theme.card }]}>
            {/* 日期 */}
            <PressableScale onPress={() => setShowDate(true)} style={styles.optionRow}>
              <Ionicons name="calendar-outline" size={19} color={theme.primary} />
              <Text style={[styles.optionLabel, { color: theme.text }]}>日期</Text>
              <Text
                numberOfLines={1}
                style={[
                  styles.optionValue,
                  { color: dueDate ? theme.text : theme.placeholder },
                ]}>
                {dueDate ? relativeDayLabel(dueDate) : '未设置'}
              </Text>
              {dueDate ? (
                <PressableScale
                  hitSlop={8}
                  onPress={() => setDueDate(null)}
                  style={styles.clearBtn}>
                  <Ionicons name="close-circle" size={18} color={theme.placeholder} />
                </PressableScale>
              ) : null}
            </PressableScale>

            <View style={[styles.divider, { backgroundColor: theme.border }]} />

            {/* 时间 */}
            <View style={styles.optionRow}>
              <Ionicons name="time-outline" size={19} color={theme.primary} />
              <Text style={[styles.optionLabel, { color: theme.text }]}>时间</Text>
              <View style={styles.timeControl}>
                {dueTime ? (
                  <>
                    <TimeStepper label="" value={dueTime} onChange={(v) => setDueTime(v)} />
                    <PressableScale hitSlop={8} onPress={() => setDueTime(null)}>
                      <Ionicons name="close-circle" size={18} color={theme.placeholder} />
                    </PressableScale>
                  </>
                ) : (
                  <PressableScale
                    hitSlop={8}
                    onPress={() => {
                      setDueTime('09:00');
                      if (!dueDate) setDueDate(todayStr());
                    }}>
                    <Text style={[styles.setBtn, { color: theme.primary }]}>设置</Text>
                  </PressableScale>
                )}
              </View>
            </View>

            <View style={[styles.divider, { backgroundColor: theme.border }]} />

            {/* 重复 */}
            <PressableScale onPress={() => setShowRepeat(true)} style={styles.optionRow}>
              <Ionicons name="repeat" size={19} color={theme.primary} />
              <Text style={[styles.optionLabel, { color: theme.text }]}>重复</Text>
              <Text style={[styles.optionValue, { color: repeat ? theme.text : theme.placeholder }]}>
                {repeatLabel(repeat)}
              </Text>
            </PressableScale>

            <View style={[styles.divider, { backgroundColor: theme.border }]} />

            {/* 清单 */}
            <PressableScale onPress={() => setShowList(true)} style={styles.optionRow}>
              <View style={[styles.listDot, { backgroundColor: currentList?.color ?? theme.primary }]} />
              <Text style={[styles.optionLabel, { color: theme.text }]}>清单</Text>
              <Text style={[styles.optionValue, { color: theme.text }]}>
                {currentList?.name ?? '收集箱'}
              </Text>
            </PressableScale>

            <View style={[styles.divider, { backgroundColor: theme.border }]} />

            {/* 优先级 */}
            <View style={styles.optionRow}>
              <Ionicons name="flag-outline" size={19} color={theme.primary} />
              <PriorityPicker value={priority} onChange={setPriority} />
            </View>
          </View>

          {dueTime && dueDate ? (
            <Text style={[styles.reminderHint, { color: theme.textSecondary }]}>
              <Ionicons name="notifications-outline" size={13} color={theme.textSecondary} />
              {'  将在 '}
              {relativeDayLabel(dueDate)} {dueTime} 收到到期提醒
            </Text>
          ) : null}

          {/* 备注 */}
          <View style={[styles.card, { backgroundColor: theme.card }]}>
            <TextField
              value={notes}
              onChangeText={setNotes}
              placeholder="备注…"
              multiline
              style={styles.notesInput}
            />
          </View>

          {/* 删除 */}
          {existing ? (
            <PressableScale onPress={confirmDelete} style={styles.deleteRow}>
              <Ionicons name="trash-outline" size={18} color={theme.danger} />
              <Text style={[styles.deleteText, { color: theme.danger }]}>删除任务</Text>
            </PressableScale>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>

      {/* 日期选择弹层 */}
      <Sheet visible={showDate} onClose={() => setShowDate(false)} title="选择日期">
        <CalendarGrid
          month={pickerMonth}
          selected={dueDate}
          onSelect={(ds) => {
            setDueDate(ds);
            setShowDate(false);
          }}
          onMonthChange={setPickerMonth}
        />
        <View style={styles.dateSheetFooter}>
          <PressableScale
            onPress={() => {
              setDueDate(todayStr());
              setShowDate(false);
            }}>
            <Text style={{ color: theme.primary, fontSize: 15 }}>设为今天</Text>
          </PressableScale>
          <PressableScale
            onPress={() => {
              setDueDate(null);
              setShowDate(false);
            }}>
            <Text style={{ color: theme.textSecondary, fontSize: 15 }}>清除日期</Text>
          </PressableScale>
        </View>
      </Sheet>

      {/* 重复选择弹层 */}
      <Sheet visible={showRepeat} onClose={() => setShowRepeat(false)} title="重复">
        <View style={{ gap: 4 }}>
          {(
            [
              { key: 'none', label: '不重复' },
              { key: 'daily', label: '每天' },
              { key: 'weekly', label: '每周' },
              { key: 'monthly', label: '每月' },
              { key: 'yearly', label: '每年' },
            ] as { key: RepeatKey; label: string }[]
          ).map((opt) => (
            <PressableScale
              key={opt.key}
              onPress={() => setRepeatKey(opt.key)}
              style={[styles.repeatRow, { backgroundColor: theme.backgroundElement }]}>
              <Text style={[styles.repeatLabel, { color: theme.text }]}>{opt.label}</Text>
              {repeatKey === opt.key ? (
                <Ionicons name="checkmark" size={18} color={theme.primary} />
              ) : null}
            </PressableScale>
          ))}
        </View>

        {repeatKey === 'weekly' ? (
          <View style={styles.weekdayWrap}>
            <Text style={[styles.weekdayTitle, { color: theme.textSecondary }]}>重复的星期几</Text>
            <View style={styles.weekdayRow}>
              {WEEK_NAMES.map((name, i) => {
                const d = (i + 1) % 7; // 一=1 … 日=0
                const active = repeatDays.includes(d);
                return (
                  <PressableScale key={d} onPress={() => toggleWeekday(d)}>
                    <View
                      style={[
                        styles.weekdayChip,
                        {
                          backgroundColor: active ? theme.primary : theme.backgroundElement,
                        },
                      ]}>
                      <Text style={{ color: active ? '#FFFFFF' : theme.text, fontSize: 14 }}>
                        {name}
                      </Text>
                    </View>
                  </PressableScale>
                );
              })}
            </View>
          </View>
        ) : null}

        <PressableScale onPress={confirmRepeat} style={{ marginTop: 20 }}>
          <View style={[styles.confirmBtn, { backgroundColor: theme.primary }]}>
            <Text style={{ color: '#FFFFFF', fontSize: 16, fontWeight: '600' }}>完成</Text>
          </View>
        </PressableScale>
      </Sheet>

      {/* 清单选择弹层 */}
      <Sheet visible={showList} onClose={() => setShowList(false)} title="选择清单">
        <View style={{ gap: 6 }}>
          {lists.map((l) => (
            <PressableScale
              key={l.id}
              onPress={() => {
                setListId(l.id);
                setShowList(false);
              }}
              style={[styles.repeatRow, { backgroundColor: theme.backgroundElement }]}>
              <View style={styles.repeatLeft}>
                <View style={[styles.listDot, { backgroundColor: l.color }]} />
                <Text style={[styles.repeatLabel, { color: theme.text }]}>{l.name}</Text>
              </View>
              {listId === l.id ? (
                <Ionicons name="checkmark" size={18} color={theme.primary} />
              ) : null}
            </PressableScale>
          ))}
        </View>
      </Sheet>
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
    paddingVertical: 10,
  },
  headerTitle: { fontSize: 15, fontWeight: '500' },
  saveBtn: { fontSize: 16, fontWeight: '600' },
  titleInput: { fontSize: 22, fontWeight: '600', paddingHorizontal: 20, paddingVertical: 12 },
  card: {
    marginHorizontal: 16,
    borderRadius: 14,
    paddingHorizontal: 16,
    marginTop: 8,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 13,
  },
  optionLabel: { fontSize: 15, width: 44 },
  optionValue: { flex: 1, fontSize: 15, textAlign: 'right' },
  divider: { height: StyleSheet.hairlineWidth },
  timeControl: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end' },
  setBtn: { fontSize: 15 },
  clearBtn: { paddingLeft: 6 },
  listDot: { width: 10, height: 10, borderRadius: 5 },
  reminderHint: { fontSize: 12, paddingHorizontal: 20, marginTop: 10 },
  notesInput: { minHeight: 72, paddingVertical: 12, fontSize: 15 },
  deleteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 24,
    paddingVertical: 12,
  },
  deleteText: { fontSize: 15, fontWeight: '500' },
  dateSheetFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
  },
  repeatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  repeatLabel: { fontSize: 15 },
  repeatLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  weekdayWrap: { marginTop: 16, gap: 10 },
  weekdayTitle: { fontSize: 13 },
  weekdayRow: { flexDirection: 'row', gap: 8 },
  weekdayChip: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    paddingVertical: 13,
  },
});
