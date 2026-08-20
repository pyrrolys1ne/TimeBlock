import { StyleSheet, Text, View } from 'react-native';

import { PressableScale } from '@/components/ui/pressable-scale';
import { useTheme } from '@/theme';

interface Option<T extends string> {
  label: string;
  value: T;
}

interface Props<T extends string> {
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
}

/** iOS 风格分段控件 */
export function Segmented<T extends string>({ options, value, onChange }: Props<T>) {
  const theme = useTheme();
  return (
    <View
      style={[styles.container, { backgroundColor: theme.backgroundElement }]}
      collapsable={false}>
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <PressableScale
            key={opt.value}
            onPress={() => onChange(opt.value)}
            style={styles.item}>
            <View
              style={[
                styles.inner,
                { backgroundColor: active ? theme.card : 'transparent' },
              ]}>
              <Text
                numberOfLines={1}
                style={[
                  styles.label,
                  {
                    color: active ? theme.text : theme.textSecondary,
                    fontWeight: active ? '600' : '400',
                  },
                ]}>
                {opt.label}
              </Text>
            </View>
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    borderRadius: 10,
    padding: 3,
    flexShrink: 1,
    maxWidth: '60%',
  },
  item: { flex: 1, minWidth: 0 },
  inner: {
    paddingVertical: 7,
    alignItems: 'center',
    borderRadius: 8,
    paddingHorizontal: 4,
  },
  label: { fontSize: 14 },
});
