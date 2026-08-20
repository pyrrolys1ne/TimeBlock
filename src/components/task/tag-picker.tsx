import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { PressableScale } from '@/components/ui/pressable-scale';
import { Sheet } from '@/components/ui/sheet';
import { TextField } from '@/components/ui/text-field';
import { TAG_COLORS } from '@/constants/palette';
import { useTagsStore } from '@/store/tags-store';
import { useTheme } from '@/theme';

interface Props {
  visible: boolean;
  onClose: () => void;
  selected: string[];
  onChange: (tagIds: string[]) => void;
}

/** 任务标签选择弹层，支持直接新建标签 */
export function TagPicker({ visible, onClose, selected, onChange }: Props) {
  const theme = useTheme();
  const tags = useTagsStore((s) => s.tags);
  const addTag = useTagsStore((s) => s.add);

  const [newName, setNewName] = useState('');

  const toggle = (id: string) => {
    onChange(selected.includes(id) ? selected.filter((t) => t !== id) : [...selected, id]);
  };

  const createTag = async () => {
    const name = newName.trim();
    if (!name) return;
    const color = TAG_COLORS[tags.length % TAG_COLORS.length];
    const tag = await addTag(name, color);
    setNewName('');
    onChange([...selected, tag.id]);
  };

  return (
    <Sheet visible={visible} onClose={onClose} title="选择标签">
      <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
        {tags.map((tag) => {
          const active = selected.includes(tag.id);
          return (
            <PressableScale
              key={tag.id}
              onPress={() => toggle(tag.id)}
              style={[styles.row, { backgroundColor: theme.backgroundElement }]}>
              <View style={styles.rowLeft}>
                <View style={[styles.dot, { backgroundColor: tag.color }]} />
                <Text style={[styles.rowLabel, { color: theme.text }]}>{tag.name}</Text>
              </View>
              {active ? <Ionicons name="checkmark" size={17} color={theme.primary} /> : null}
            </PressableScale>
          );
        })}
        {tags.length === 0 ? (
          <Text style={[styles.empty, { color: theme.textSecondary }]}>暂无标签，可在下方新建</Text>
        ) : null}
      </ScrollView>

      <View style={[styles.newRow, { backgroundColor: theme.backgroundElement }]}>
        <TextField
          value={newName}
          onChangeText={setNewName}
          placeholder="新建标签"
          maxLength={16}
          onSubmitEditing={createTag}
          returnKeyType="done"
          style={styles.newInput}
        />
        <PressableScale onPress={createTag} hitSlop={8}>
          <Ionicons name="add-circle" size={22} color={theme.primary} />
        </PressableScale>
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  list: { maxHeight: 320 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 6,
  },
  rowLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  rowLabel: { fontSize: 15 },
  empty: { textAlign: 'center', paddingVertical: 24, fontSize: 13 },
  newRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginTop: 10,
  },
  newInput: { flex: 1, fontSize: 15, paddingVertical: 8 },
});
