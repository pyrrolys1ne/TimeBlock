import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TaskRow } from '@/components/task/task-row';
import { EmptyState } from '@/components/ui/empty-state';
import { PressableScale } from '@/components/ui/pressable-scale';
import { searchTasks } from '@/lib/search';
import { useListsStore } from '@/store/lists-store';
import { useTagsStore } from '@/store/tags-store';
import { useTasksStore } from '@/store/tasks-store';
import { useTheme } from '@/theme';

export default function SearchScreen() {
  const theme = useTheme();
  const router = useRouter();

  const tasks = useTasksStore((s) => s.tasks);
  const toggleComplete = useTasksStore((s) => s.toggleComplete);
  const lists = useListsStore((s) => s.lists);
  const tags = useTagsStore((s) => s.tags);
  const taskTags = useTagsStore((s) => s.taskTags);

  const [query, setQuery] = useState('');

  const results = useMemo(
    () => searchTasks(tasks, query, { lists, tags, taskTags }),
    [tasks, query, lists, tags, taskTags]
  );

  const openTask = (id: string) => router.push({ pathname: '/task-editor', params: { id } });

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
      <View style={styles.header}>
        <View style={[styles.inputWrap, { backgroundColor: theme.backgroundElement }]}>
          <Ionicons name="search" size={17} color={theme.textSecondary} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="搜索标题、备注、清单或标签"
            placeholderTextColor={theme.placeholder}
            autoFocus
            style={[styles.input, { color: theme.text }]}
          />
          {query.length > 0 ? (
            <PressableScale onPress={() => setQuery('')} hitSlop={8}>
              <Ionicons name="close-circle" size={17} color={theme.placeholder} />
            </PressableScale>
          ) : null}
        </View>
        <PressableScale onPress={() => router.back()} hitSlop={8}>
          <Text style={[styles.cancel, { color: theme.primary }]}>取消</Text>
        </PressableScale>
      </View>

      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 24 }}>
        {query.trim().length === 0 ? (
          <View style={styles.emptyWrap}>
            <EmptyState icon="🔍" title="搜索任务" subtitle="支持按标题、备注、清单名或标签搜索" />
          </View>
        ) : results.length === 0 ? (
          <View style={styles.emptyWrap}>
            <EmptyState icon="🗒️" title="没有找到相关任务" />
          </View>
        ) : (
          results.map((t) => (
            <TaskRow
              key={t.id}
              task={t}
              onPress={() => openTask(t.id)}
              onToggle={() => toggleComplete(t.id)}
              showDate
            />
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  inputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  input: { flex: 1, fontSize: 16, padding: 0 },
  cancel: { fontSize: 16 },
  emptyWrap: { marginTop: 24 },
});
