import type { ComponentProps } from 'react';
import { StyleSheet, TextInput } from 'react-native';

import { useTheme } from '@/theme';

type Props = ComponentProps<typeof TextInput>;

/** 应用统一样式的输入框 */
export function TextField({ style, ...rest }: Props) {
  const theme = useTheme();
  return (
    <TextInput
      placeholderTextColor={theme.placeholder}
      {...rest}
      style={[styles.input, { color: theme.text }, style]}
    />
  );
}

const styles = StyleSheet.create({
  input: { fontSize: 16, padding: 0, textAlignVertical: 'top' },
});
