import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef } from 'react';
import { Animated, StyleSheet } from 'react-native';

import { lightImpact } from '@/lib/haptics';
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

/** 任务圆形复选框（未勾选显示优先级颜色描边，勾选后填充 + 对勾 + 轻微弹跳反馈） */
export function TaskCheckbox({ checked, priority, onPress, size = 22 }: Props) {
  const theme = useTheme();
  const pop = useRef(new Animated.Value(1)).current;
  const color = checked
    ? priority > 0
      ? priorityColor(priority)
      : theme.primary
    : theme.border;

  useEffect(() => {
    if (checked) {
      pop.setValue(1);
      Animated.sequence([
        Animated.timing(pop, { toValue: 1.2, duration: 90, useNativeDriver: true }),
        Animated.spring(pop, { toValue: 1, useNativeDriver: true, speed: 20, bounciness: 8 }),
      ]).start();
    }
  }, [checked, pop]);

  const handlePress = () => {
    if (!checked) {
      lightImpact();
    }
    onPress?.();
  };

  return (
    <PressableScale onPress={handlePress} hitSlop={10}>
      <Animated.View
        style={[
          styles.circle,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            borderWidth: 2,
            borderColor: color,
            backgroundColor: checked ? color : 'transparent',
            transform: [{ scale: pop }],
          },
        ]}>
        {checked ? <Ionicons name="checkmark" size={size - 9} color="#FFFFFF" /> : null}
      </Animated.View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  circle: { alignItems: 'center', justifyContent: 'center' },
});
