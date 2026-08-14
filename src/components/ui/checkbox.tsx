import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import { PressableScale } from '@/components/ui/pressable-scale';
import { priorityColor } from '@/constants/palette';
import { useTheme } from '@/theme';
import type { Priority } from '@/types';

interface Props {
  checked: boolean;
  priority: Priority;
  onPress?: () => void;
  size?: number;
}

/** 任务圆形复选框（未勾选显示优先级颜色描边，勾选后填充 + 对勾） */
export function TaskCheckbox({ checked, priority, onPress, size = 22 }: Props) {
  const theme = useTheme();
  const color = checked
    ? priority > 0
      ? priorityColor(priority)
      : theme.primary
    : theme.border;

  return (
    <PressableScale onPress={onPress} hitSlop={10}>
      <View
        style={[
          styles.circle,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            borderWidth: 2,
            borderColor: color,
            backgroundColor: checked ? color : 'transparent',
          },
        ]}>
        {checked ? <Ionicons name="checkmark" size={size - 9} color="#FFFFFF" /> : null}
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  circle: { alignItems: 'center', justifyContent: 'center' },
});
