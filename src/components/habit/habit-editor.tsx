import { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';

import { PressableScale } from '@/components/ui/pressable-scale';
import { Segmented } from '@/components/ui/segmented';
import { Sheet } from '@/components/ui/sheet';
import { TextField } from '@/components/ui/text-field';
import { HABIT_COLORS, HABIT_ICONS } from '@/constants/palette';
import { useHabitsStore } from '@/store/habits-store';
import { useTheme } from '@/theme';
import type { Habit } from '@/types';

const WEEK_NAMES = ['一', '二', '三', '四', '五', '六', '日'];

interface Props {
  visible: boolean;
  /** null = 新建 */
  habit: Habit | null;
  onClose: () => void;
}

/** 新建 / 编辑习惯的底部表单 */
export function HabitEditor({ visible, habit, onClose }: Props) {
  const theme = useTheme();
  const addHabit = useHabitsStore((s) => s.addHabit);
  const updateHabit = useHabitsStore((s) => s.updateHabit);
  const removeHabit = useHabitsStore((s) => s.removeHabit);

  /* ---------- 草稿状态（打开时从 habit 初始化，渲染期不 setState） ---------- */
  const [name, setName] = useState('');
  const [icon, setIcon] = useState(HABIT_ICONS[0]);
  const [color, setColor] = useState(HABIT_COLORS[0]);
  const [frequency, setFrequency] = useState<'daily' | 'weekly'>('daily');
  const [days, setDays] = useState<number[]>([]);

  useEffect(() => {
    if (!visible) return;
    setName(habit?.name ?? '');
    setIcon(habit?.icon ?? HABIT_ICONS[0]);
    setColor(habit?.color ?? HABIT_COLORS[0]);
    setFrequency(habit?.frequency ?? 'daily');
    setDays(habit?.frequency === 'weekly' ? [...habit.days] : [new Date().getDay()]);
  }, [visible, habit]);

  const canSave = name.trim().length > 0;

  const toggleWeekday = (d: number) => {
    setDays((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]));
  };

  const save = async () => {
    if (!canSave) return;
    const payload = {
      name: name.trim(),
      icon,
      color,
      frequency,
      days:
        frequency === 'weekly' && days.length > 0 ? [...days] : [new Date().getDay()],
    };
    if (habit) {
      await updateHabit({ ...habit, ...payload });
    } else {
      await addHabit(payload);
    }
    onClose();
  };

  const confirmDelete = () => {
    if (!habit) return;
    Alert.alert('删除习惯', `确定删除「${habit.name}」及其打卡记录吗？`, [
      { text: '取消', style: 'cancel' },
      {
        text: '删除',
        style: 'destructive',
        onPress: async () => {
          await removeHabit(habit.id);
          onClose();
        },
      },
    ]);
  };

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={habit ? '编辑习惯' : '新建习惯'}
      bodyStyle={styles.body}>
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {/* 名称 */}
        <TextField
          value={name}
          onChangeText={setName}
          placeholder="习惯名称，如：喝水"
          maxLength={30}
          style={[styles.nameInput, { backgroundColor: theme.backgroundElement }]}
        />

        {/* 图标 */}
        <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>图标</Text>
        <View style={styles.iconGrid}>
          {HABIT_ICONS.map((ic) => {
            const active = ic === icon;
            return (
              <PressableScale key={ic} onPress={() => setIcon(ic)} hitSlop={3}>
                <View
                  style={[
                    styles.iconCell,
                    {
                      backgroundColor: active ? theme.primarySoft : theme.backgroundElement,
                      borderColor: active ? theme.primary : 'transparent',
                    },
                  ]}>
                  <Text style={styles.iconEmoji}>{ic}</Text>
                </View>
              </PressableScale>
            );
          })}
        </View>

        {/* 颜色 */}
        <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>颜色</Text>
        <View style={styles.colorRow}>
          {HABIT_COLORS.map((c) => {
            const active = c === color;
            return (
              <PressableScale key={c} onPress={() => setColor(c)} hitSlop={4}>
                <View style={[styles.colorWrap, active && { borderColor: c, borderWidth: 2 }]}>
                  <View style={[styles.colorDot, { backgroundColor: c }]} />
                </View>
              </PressableScale>
            );
          })}
        </View>

        {/* 频率 */}
        <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>频率</Text>
        <Segmented
          options={[
            { label: '每天', value: 'daily' },
            { label: '每周', value: 'weekly' },
          ]}
          value={frequency}
          onChange={setFrequency}
        />

        {/* 每周：星期多选 */}
        {frequency === 'weekly' ? (
          <View style={styles.weekdayRow}>
            {WEEK_NAMES.map((label, i) => {
              const d = (i + 1) % 7; // 一=1 … 日=0
              const active = days.includes(d);
              return (
                <PressableScale key={d} onPress={() => toggleWeekday(d)}>
                  <View
                    style={[
                      styles.weekdayChip,
                      {
                        backgroundColor: active ? theme.primary : theme.backgroundElement,
                        borderColor: active ? theme.primary : theme.border,
                      },
                    ]}>
                    <Text
                      style={[styles.weekdayText, { color: active ? '#FFFFFF' : theme.text }]}>
                      {label}
                    </Text>
                  </View>
                </PressableScale>
              );
            })}
          </View>
        ) : null}

        {/* 保存 */}
        <PressableScale
          onPress={save}
          disabled={!canSave}
          style={[
            styles.saveBtn,
            { backgroundColor: canSave ? theme.primary : theme.backgroundSelected },
          ]}>
          <Text style={[styles.saveText, { color: canSave ? '#FFFFFF' : theme.placeholder }]}>
            保存
          </Text>
        </PressableScale>

        {/* 删除 */}
        {habit ? (
          <PressableScale onPress={confirmDelete} style={styles.deleteRow}>
            <Text style={[styles.deleteText, { color: theme.danger }]}>删除习惯</Text>
          </PressableScale>
        ) : null}
      </ScrollView>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  body: { maxHeight: 520 },
  nameInput: {
    fontSize: 16,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  sectionTitle: { fontSize: 13, fontWeight: '500', marginTop: 18, marginBottom: 10 },
  iconGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  iconCell: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
  iconEmoji: { fontSize: 22 },
  colorRow: { flexDirection: 'row', gap: 12 },
  colorWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorDot: { width: 24, height: 24, borderRadius: 12 },
  weekdayRow: { flexDirection: 'row', gap: 6, marginTop: 14 },
  weekdayChip: {
    flex: 1,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
  weekdayText: { fontSize: 14 },
  saveBtn: {
    marginTop: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 13,
  },
  saveText: { fontSize: 16, fontWeight: '600' },
  deleteRow: { alignItems: 'center', paddingVertical: 14, marginTop: 8 },
  deleteText: { fontSize: 15, fontWeight: '500' },
});
