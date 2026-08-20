import { Ionicons } from '@expo/vector-icons';
import { useRef, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { PressableScale } from '@/components/ui/pressable-scale';
import { useTheme } from '@/theme';

interface Props {
  placeholder?: string;
  onSubmit: (title: string) => void;
}

/** 快速添加任务输入条 */
export function QuickAdd({ placeholder = '添加任务', onSubmit }: Props) {
  const theme = useTheme();
  const [text, setText] = useState('');
  // 防止 onSubmitEditing 与快速连续触发导致重复创建任务
  const submittingRef = useRef(false);

  const submit = () => {
    const t = text.trim();
    if (!t || submittingRef.current) return;
    submittingRef.current = true;
    onSubmit(t);
    setText('');
    // 下一帧释放锁，避免同一次提交触发两次（如键盘 + 按钮双重回调）
    requestAnimationFrame(() => {
      submittingRef.current = false;
    });
  };

  return (
    <View
      style={[
        styles.row,
        { backgroundColor: theme.card, borderColor: theme.border },
      ]}>
      <PressableScale onPress={submit} hitSlop={8}>
        <Ionicons name="add-circle" size={22} color={theme.primary} />
      </PressableScale>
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
