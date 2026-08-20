import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { mediumImpact } from '@/lib/haptics';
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
import { SubtaskChecklist } from '@/components/task/subtask-checklist';
import { TagPicker } from '@/components/task/tag-picker';
import { TaskCheckbox } from '@/components/ui/checkbox';
import { PressableScale } from '@/components/ui/pressable-scale';
import { Sheet } from '@/components/ui/sheet';
import { TextField } from '@/components/ui/text-field';
import { TimeStepper } from '@/components/ui/stepper';
import { parseDate, relativeDayLabel, todayStr } from '@/lib/date';
import { uid } from '@/lib/id';
import { repeatLabel } from '@/lib/repeat';
import { useListsStore } from '@/store/lists-store';
import { useSubtasksStore } from '@/store/subtasks-store';
import { useTagsStore } from '@/store/tags-store';
import { useTasksStore } from '@/store/tasks-store';
import { useTheme } from '@/theme';
import type { Priority, RepeatRule, Subtask } from '@/types';

const WEEK_NAMES = ['一', '二', '三', '四', '五', '六', '日'];

type RepeatKey = 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly';
type DraftSubtask = Subtask & { isNew?: boolean };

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

  const allTags = useTagsStore((s) => s.tags);
  const tagsForTask = useTagsStore((s) => s.tagsForTask);
  const setTagsForTask = useTagsStore((s) => s.setTagsForTask);

  const subtasksForTask = useSubtasksStore((s) => s.forTask);
  const subtaskAdd = useSubtasksStore((s) => s.add);
  const subtaskToggle = useSubtasksStore((s) => s.toggle);
  const subtaskRename = useSubtasksStore((s) => s.rename);
  const subtaskRemove = useSubtasksStore((s) => s.remove);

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

  /* ---------- 标签 / 子任务 ---------- */
  const [tagIds, setTagIds] = useState<string[]>(existing ? tagsForTask(existing.id) : []);
  const [draftSubtasks, setDraftSubtasks] = useState<DraftSubtask[]>([]);
  const [showTags, setShowTags] = useState(false);
  const subtaskItems = existing ? subtasksForTask(existing.id) : draftSubtasks;

  const handleAddSubtask = (t: string) => {
    if (existing) {
      void subtaskAdd(existing.id, t);
    } else {
      setDraftSubtasks((prev) => [
        ...prev,
        { id: uid(), taskId: '', title: t, completed: false, sortOrder: prev.length, isNew: true },
      ]);
    }
  };
  const handleToggleSubtask = (sid: string) => {
    if (existing) {
      void subtaskToggle(sid);
    } else {
      setDraftSubtasks((prev) =>
        prev.map((s) => (s.id === sid ? { ...s, completed: !s.completed } : s))
      );
    }
  };
  const handleRenameSubtask = (sid: string, t: string) => {
    if (existing) {
      void subtaskRename(sid, t);
    } else {
      setDraftSubtasks((prev) => prev.map((s) => (s.id === sid ? { ...s, title: t } : s)));
    }
  };
  const handleRemoveSubtask = (sid: string) => {
    if (existing) {
      void subtaskRemove(sid);
    } else {
      setDraftSubtasks((prev) => prev.filter((s) => s.id !== sid));
    }
  };

  const canSave = title.trim().length > 0;
  const currentList = lists.find((l) => l.id === listId);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!canSave || saving) return;
    setSaving(true);
    const payload = {
      title: title.trim(),
      notes: notes.trim(),
      listId,
      dueDate,
      dueTime,
      priority,
      repeat,
    };
    try {
      if (existing) {
        await updateTask({ ...existing, ...payload });
        await setTagsForTask(existing.id, tagIds);
      } else {
        const task = await addTask(payload);
        if (tagIds.length > 0) await setTagsForTask(task.id, tagIds);
        for (const s of draftSubtasks) {
          await subtaskAdd(task.id, s.title);
        }
      }
      router.back();
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = () => {
    if (!existing) return;
    mediumImpact();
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
          <PressableScale onPress={save} disabled={!canSave || saving} hitSlop={8}>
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

            <View style={[styles.divider, { backgroundColor: theme.border }]} />

            {/* 标签 */}
            <PressableScale onPress={() => setShowTags(true)} style={styles.optionRow}>
              <Ionicons name="pricetag-outline" size={19} color={theme.primary} />
              <Text style={[styles.optionLabel, { color: theme.text }]}>标签</Text>
              {tagIds.length > 0 ? (
                <View style={styles.tagChips}>
                  {tagIds.map((tid) => {
                    const tag = allTags.find((t) => t.id === tid);
                    if (!tag) return null;
                    return (
                      <View key={tid} style={[styles.tagChip, { backgroundColor: tag.color + '22' }]}>
                        <Text style={[styles.tagChipText, { color: tag.color }]} numberOfLines={1}>
                          {tag.name}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              ) : (
                <Text style={[styles.optionValue, { color: theme.placeholder }]}>未设置</Text>
              )}
            </PressableScale>
          </View>

          {/* 子任务 */}
          <View style={[styles.card, { backgroundColor: theme.card }]}>
            <Text style={[styles.subtaskTitle, { color: theme.textSecondary }]}>子任务</Text>
            <SubtaskChecklist
              items={subtaskItems}
              onAdd={handleAddSubtask}
              onToggle={handleToggleSubtask}
              onRename={handleRenameSubtask}
              onRemove={handleRemoveSubtask}
            />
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

      {/* 标签选择弹层 */}
      <TagPicker
        visible={showTags}
        onClose={() => setShowTags(false)}
        selected={tagIds}
        onChange={setTagIds}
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
  tagChips: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 6 },
  tagChip: { borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3 },
  tagChipText: { fontSize: 12, fontWeight: '500' },
  subtaskTitle: { fontSize: 13, fontWeight: '500', paddingTop: 12, paddingBottom: 2 },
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
