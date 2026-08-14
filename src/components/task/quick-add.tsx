import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { useTheme } from '@/theme';

interface Props {
  placeholder?: string;
  onSubmit: (title: string) => void;
}

/** 快速添加任务输入条 */
export function QuickAdd({ placeholder = '添加任务', onSubmit }: Props) {
  const theme = useTheme();
  const [text, setText] = useState('');

  const submit = () => {
    const t = text.trim();
    if (!t) return;
    onSubmit(t);
    setText('');
  };

  return (
    <View
      style={[
        styles.row,
        { backgroundColor: theme.card, borderColor: theme.border },
      ]}>
      <Ionicons name="add-circle" size={22} color={theme.primary} />
      <TextInput
        value={text}
        onChangeText={setText}
        placeholder={placeholder}
        placeholderTextColor={theme.placeholder}
        style={[styles.input, { color: theme.text }]}
        returnKeyType="done"
        onSubmitEditing={submit}
        blurOnSubmit={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginTop: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  input: { flex: 1, fontSize: 15, padding: 0 },
});
