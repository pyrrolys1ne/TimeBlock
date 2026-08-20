import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { PressableScale } from '@/components/ui/pressable-scale';
import { useTheme } from '@/theme';
import type { Subtask } from '@/types';

interface Props {
  items: Subtask[];
  onAdd: (title: string) => void;
  onToggle: (id: string) => void;
  onRename: (id: string, title: string) => void;
  onRemove: (id: string) => void;
}

/** 任务内嵌子任务清单（草稿态，随任务一起保存） */
export function SubtaskChecklist({ items, onAdd, onToggle, onRename, onRemove }: Props) {
  const theme = useTheme();
  const [draft, setDraft] = useState('');

  const submit = () => {
    const title = draft.trim();
    if (!title) return;
    onAdd(title);
    setDraft('');
  };

  return (
    <View>
      {items.map((item) => (
        <View key={item.id} style={styles.row}>
          <PressableScale onPress={() => onToggle(item.id)} hitSlop={8}>
            <Ionicons
              name={item.completed ? 'checkmark-circle' : 'ellipse-outline'}
              size={20}
              color={item.completed ? theme.primary : theme.border}
            />
          </PressableScale>
          <TextInput
            value={item.title}
            onChangeText={(t) => onRename(item.id, t)}
            style={[
              styles.input,
              {
                color: item.completed ? theme.textSecondary : theme.text,
                textDecorationLine: item.completed ? 'line-through' : 'none',
              },
            ]}
          />
          <PressableScale onPress={() => onRemove(item.id)} hitSlop={8}>
            <Ionicons name="close-circle" size={18} color={theme.placeholder} />
          </PressableScale>
        </View>
      ))}
      <View style={styles.row}>
        <Ionicons name="add-circle-outline" size={20} color={theme.textSecondary} />
        <TextInput
          value={draft}
          onChangeText={setDraft}
          onSubmitEditing={submit}
          onBlur={submit}
          placeholder="添加子任务"
          placeholderTextColor={theme.placeholder}
          returnKeyType="done"
          style={[styles.input, { color: theme.text }]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 },
  input: { flex: 1, fontSize: 15, padding: 0 },
});
