import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PressableScale } from '@/components/ui/pressable-scale';
import { Segmented } from '@/components/ui/segmented';
import { SettingsRow } from '@/components/ui/settings-row';
import { Sheet } from '@/components/ui/sheet';
import { NumberStepper, TimeStepper } from '@/components/ui/stepper';
import { TextField } from '@/components/ui/text-field';
import { LIST_COLORS } from '@/constants/palette';
import { resetDatabase } from '@/db/database';
import { useHabitsStore } from '@/store/habits-store';
import { hydrateApp } from '@/store/hydrate';
import { useListsStore } from '@/store/lists-store';
import { usePomodoroStore } from '@/store/pomodoro-store';
import { useSettingsStore } from '@/store/settings-store';
import { useTasksStore } from '@/store/tasks-store';
import { useTheme } from '@/theme';
import type { TaskList, ThemeMode } from '@/types';

const THEME_OPTIONS: { label: string; value: ThemeMode }[] = [
  { label: '跟随系统', value: 'system' },
  { label: '浅色', value: 'light' },
  { label: '深色', value: 'dark' },
];

/** 分组标题 */
function SectionHeader({ title }: { title: string }) {
  const theme = useTheme();
  return <Text style={[styles.sectionHeader, { color: theme.textSecondary }]}>{title}</Text>;
}

/** 卡片内分隔线 */
function Divider() {
  const theme = useTheme();
  return <View style={[styles.divider, { backgroundColor: theme.border }]} />;
}

/** 清单行：色点 + 名称 + 任务数 */
function ListRow({ list, count, onPress }: { list: TaskList; count: number; onPress: () => void }) {
  const theme = useTheme();
  return (
    <PressableScale onPress={onPress} style={{}}>
      <View style={styles.listRow}>
        <View style={[styles.listDot, { backgroundColor: list.color }]} />
        <Text numberOfLines={1} style={[styles.listName, { color: theme.text }]}>
          {list.name}
        </Text>
        <Text style={[styles.listCount, { color: theme.textSecondary }]}>{count}</Text>
        <Ionicons name="chevron-forward" size={16} color={theme.placeholder} />
      </View>
    </PressableScale>
  );
}

/** 清单颜色色板 */
function ColorPalette({ value, onChange }: { value: string; onChange: (color: string) => void }) {
  const theme = useTheme();
  return (
    <View style={styles.palette}>
      {LIST_COLORS.map((c) => {
        const active = c === value;
        return (
          <PressableScale key={c} onPress={() => onChange(c)} style={styles.swatchWrap}>
            <View
              style={[
                styles.swatch,
                {
                  backgroundColor: c,
                  borderColor: active ? theme.text : 'transparent',
                  borderWidth: active ? 2 : 0,
                },
              ]}>
              {active ? <Ionicons name="checkmark" size={13} color="#FFFFFF" /> : null}
            </View>
          </PressableScale>
        );
      })}
    </View>
  );
}

export default function SettingsScreen() {
  const theme = useTheme();

  const settings = useSettingsStore((s) => s.settings);
  const update = useSettingsStore((s) => s.update);

  const lists = useListsStore((s) => s.lists);
  const addList = useListsStore((s) => s.add);
  const renameList = useListsStore((s) => s.rename);
  const setListColor = useListsStore((s) => s.setColor);
  const removeList = useListsStore((s) => s.remove);

  const tasks = useTasksStore((s) => s.tasks);
  const habits = useHabitsStore((s) => s.habits);
  const checkins = useHabitsStore((s) => s.checkins);

  /* ---------- 新建清单表单 ---------- */
  const [showNewList, setShowNewList] = useState(false);
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState(LIST_COLORS[0]);

  /* ---------- 编辑清单表单 ---------- */
  const [editingList, setEditingList] = useState<TaskList | null>(null);
  const [editName, setEditName] = useState('');
  const [editColor, setEditColor] = useState(LIST_COLORS[0]);

  const openNewList = () => {
    setNewName('');
    setNewColor(LIST_COLORS[0]);
    setShowNewList(true);
  };

  const openEditList = (list: TaskList) => {
    setEditingList(list);
    setEditName(list.name);
    setEditColor(list.color);
  };

  const saveNewList = async () => {
    const name = newName.trim();
    if (!name) return;
    await addList(name, newColor);
    setShowNewList(false);
  };

  const saveEditList = async () => {
    const name = editName.trim();
    if (!editingList || !name) return;
    if (name !== editingList.name) await renameList(editingList.id, name);
    if (editColor !== editingList.color) await setListColor(editingList.id, editColor);
    setEditingList(null);
  };

  const confirmRemoveList = (list: TaskList) => {
    Alert.alert('删除清单', `确定删除「${list.name}」吗？其中的任务将移入收集箱。`, [
      { text: '取消', style: 'cancel' },
      {
        text: '删除',
        style: 'destructive',
        onPress: async () => {
          await removeList(list.id);
          setEditingList(null);
        },
      },
    ]);
  };

  /* ---------- 数据 ---------- */
  const exportData = async () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      lists,
      tasks,
      habits,
      checkins,
      sessions: usePomodoroStore.getState().sessions,
      settings,
    };
    await Clipboard.setStringAsync(JSON.stringify(payload, null, 2));
    Alert.alert('已复制', '数据 JSON 已复制到剪贴板');
  };

  const confirmClear = () => {
    Alert.alert(
      '清空所有数据',
      '将删除全部任务、习惯、打卡记录与专注记录，且无法恢复。确定继续吗？',
      [
        { text: '取消', style: 'cancel' },
        {
          text: '清空',
          style: 'destructive',
          onPress: async () => {
            await resetDatabase();
            await hydrateApp();
            // 清掉所有已排期的系统通知（任务到期/习惯提醒）
            await Notifications.cancelAllScheduledNotificationsAsync().catch(() => {});
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]} edges={['top']}>
      {/* 顶栏 */}
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.text }]}>设置</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* 外观 */}
        <SectionHeader title="外观" />
        <View style={[styles.card, { backgroundColor: theme.card }]}>
          <SettingsRow
            icon="moon-outline"
            title="外观"
            right={
              <Segmented
                options={THEME_OPTIONS}
                value={settings.theme}
                onChange={(v) => update({ theme: v })}
              />
            }
          />
        </View>

        {/* 番茄钟 */}
        <SectionHeader title="番茄钟" />
        <View style={[styles.card, { backgroundColor: theme.card }]}>
          <NumberStepper
            label="专注时长"
            value={settings.focusMin}
            min={5}
            max={90}
            step={5}
            onChange={(v) => update({ focusMin: v })}
          />
          <Divider />
          <NumberStepper
            label="短休息"
            value={settings.breakMin}
            min={1}
            max={30}
            step={1}
            onChange={(v) => update({ breakMin: v })}
          />
          <Divider />
          <NumberStepper
            label="长休息"
            value={settings.longBreakMin}
            min={5}
            max={60}
            step={5}
            onChange={(v) => update({ longBreakMin: v })}
          />
          <Divider />
          <NumberStepper
            label="长休息间隔"
            value={settings.longBreakEvery}
            min={2}
            max={8}
            step={1}
            suffix="个番茄"
            onChange={(v) => update({ longBreakEvery: v })}
          />
        </View>

        {/* 提醒 */}
        <SectionHeader title="提醒" />
        <View style={[styles.card, { backgroundColor: theme.card }]}>
          <SettingsRow
            icon="notifications-outline"
            title="习惯每日提醒"
            subtitle="每天固定时间提醒打卡"
            right={
              <Switch
                value={settings.habitReminderEnabled}
                onValueChange={(v) => update({ habitReminderEnabled: v })}
                trackColor={{ true: theme.primary, false: theme.backgroundSelected }}
                thumbColor="#FFFFFF"
              />
            }
          />
          {settings.habitReminderEnabled ? (
            <>
              <Divider />
              <TimeStepper
                label="提醒时间"
                value={settings.habitReminderTime}
                onChange={(v) => update({ habitReminderTime: v })}
              />
            </>
          ) : null}
        </View>

        {/* 清单 */}
        <View style={styles.listHeader}>
          <Text style={[styles.sectionHeader, { color: theme.textSecondary, padding: 0 }]}>
            清单
          </Text>
          <PressableScale onPress={openNewList} hitSlop={8}>
            <Text style={[styles.addListBtn, { color: theme.primary }]}>＋新建</Text>
          </PressableScale>
        </View>
        <View style={[styles.card, { backgroundColor: theme.card }]}>
          {lists.map((l, i) => (
            <View key={l.id}>
              {i > 0 ? <Divider /> : null}
              <ListRow
                list={l}
                count={tasks.filter((t) => t.listId === l.id).length}
                onPress={() => openEditList(l)}
              />
            </View>
          ))}
        </View>

        {/* 数据 */}
        <SectionHeader title="数据" />
        <View style={[styles.card, { backgroundColor: theme.card }]}>
          <SettingsRow
            icon="download-outline"
            title="导出数据（JSON）"
            subtitle="复制到剪贴板"
            onPress={exportData}
          />
          <Divider />
          <SettingsRow icon="trash-outline" title="清空所有数据" danger onPress={confirmClear} />
        </View>

        {/* 关于 */}
        <SectionHeader title="关于" />
        <View style={[styles.card, { backgroundColor: theme.card }]}>
          <SettingsRow
            icon="information-circle-outline"
            title="滴答计划"
            subtitle={`版本 ${Constants.expoConfig?.version ?? '1.0.0'} · 本地数据存储`}
            showChevron={false}
          />
        </View>
      </ScrollView>

      {/* 新建清单 */}
      <Sheet visible={showNewList} onClose={() => setShowNewList(false)} title="新建清单">
        <View style={[styles.formInput, { backgroundColor: theme.backgroundElement }]}>
          <TextField
            value={newName}
            onChangeText={setNewName}
            placeholder="清单名称"
            autoFocus
            maxLength={20}
          />
        </View>
        <ColorPalette value={newColor} onChange={setNewColor} />
        <PressableScale onPress={saveNewList} style={{ marginTop: 20 }}>
          <View style={[styles.saveBtn, { backgroundColor: theme.primary }]}>
            <Text style={styles.saveBtnText}>保存</Text>
          </View>
        </PressableScale>
      </Sheet>

      {/* 编辑清单 */}
      <Sheet visible={editingList !== null} onClose={() => setEditingList(null)} title="编辑清单">
        {editingList?.isInbox ? (
          <View style={[styles.badge, { backgroundColor: theme.primarySoft }]}>
            <Text style={[styles.badgeText, { color: theme.primary }]}>默认</Text>
          </View>
        ) : null}
        <View style={[styles.formInput, { backgroundColor: theme.backgroundElement }]}>
          <TextField
            value={editName}
            onChangeText={setEditName}
            placeholder="清单名称"
            maxLength={20}
          />
        </View>
        <ColorPalette value={editColor} onChange={setEditColor} />
        <PressableScale onPress={saveEditList} style={{ marginTop: 20 }}>
          <View style={[styles.saveBtn, { backgroundColor: theme.primary }]}>
            <Text style={styles.saveBtnText}>保存</Text>
          </View>
        </PressableScale>
        {editingList && !editingList.isInbox ? (
          <PressableScale onPress={() => confirmRemoveList(editingList)} style={{ marginTop: 8 }}>
            <Text style={[styles.deleteBtnText, { color: theme.danger }]}>删除清单</Text>
          </PressableScale>
        ) : null}
      </Sheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 4,
  },
  title: { fontSize: 26, fontWeight: '700' },
  content: { paddingBottom: 32 },
  sectionHeader: {
    fontSize: 13,
    fontWeight: '600',
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 6,
  },
  card: { marginHorizontal: 16, borderRadius: 14, paddingHorizontal: 16 },
  divider: { height: StyleSheet.hairlineWidth },
  listHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 6,
  },
  addListBtn: { fontSize: 13, fontWeight: '600' },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
  },
  listDot: { width: 10, height: 10, borderRadius: 5 },
  listName: { flex: 1, fontSize: 15 },
  listCount: { fontSize: 13 },
  formInput: { borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10 },
  palette: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 16 },
  swatchWrap: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  swatch: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    paddingVertical: 13,
  },
  saveBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
  badge: {
    alignSelf: 'flex-start',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginBottom: 12,
  },
  badgeText: { fontSize: 12, fontWeight: '600' },
  deleteBtnText: {
    fontSize: 15,
    fontWeight: '500',
    textAlign: 'center',
    paddingVertical: 12,
  },
});
