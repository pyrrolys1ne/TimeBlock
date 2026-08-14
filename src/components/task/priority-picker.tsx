import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { PressableScale } from '@/components/ui/pressable-scale';
import { priorityColor } from '@/constants/palette';
import { useTheme } from '@/theme';
import type { Priority } from '@/types';

const OPTIONS: { value: Priority; short: string }[] = [
  { value: 0, short: '无' },
  { value: 1, short: '低' },
  { value: 2, short: '中' },
  { value: 3, short: '高' },
];

/** 优先级选择器（无/低/中/高 四枚旗帜） */
export function PriorityPicker({ value, onChange }: { value: Priority; onChange: (p: Priority) => void }) {
  const theme = useTheme();
  return (
    <View style={styles.row}>
      {OPTIONS.map((opt) => {
        const active = opt.value === value;
        return (
          <PressableScale key={opt.value} onPress={() => onChange(opt.value)}>
            <View
              style={[
                styles.chip,
                { backgroundColor: active ? theme.backgroundSelected : theme.backgroundElement },
                active && { borderWidth: 1, borderColor: priorityColor(opt.value) },
              ]}>
              <Ionicons
                name={opt.value === 0 ? 'remove' : 'flag'}
                size={13}
                color={opt.value === 0 ? theme.textSecondary : priorityColor(opt.value)}
              />
              <Text
                style={[
                  styles.label,
                  { color: active ? priorityColor(opt.value) : theme.textSecondary },
                ]}>
                {opt.short}
              </Text>
            </View>
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
  },
  label: { fontSize: 13, fontWeight: '500' },
});
