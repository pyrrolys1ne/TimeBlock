import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { PressableScale } from '@/components/ui/pressable-scale';
import { useTheme } from '@/theme';

interface NumberStepperProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  suffix?: string;
}

/** 数值步进器（用于番茄钟时长等） */
export function NumberStepper({
  label,
  value,
  onChange,
  min = 1,
  max = 180,
  step = 5,
  suffix = '分钟',
}: NumberStepperProps) {
  const theme = useTheme();
  const set = (next: number) => onChange(Math.min(max, Math.max(min, next)));

  return (
    <View style={styles.row}>
      <Text style={[styles.label, { color: theme.text }]}>{label}</Text>
      <View style={styles.controls}>
        <PressableScale
          onPress={() => set(value - step)}
          hitSlop={6}
          style={[styles.btn, { backgroundColor: theme.backgroundElement }]}>
          <Ionicons name="remove" size={18} color={theme.text} />
        </PressableScale>
        <Text style={[styles.value, { color: theme.text }]}>
          {value}
          <Text style={{ color: theme.textSecondary, fontSize: 13 }}> {suffix}</Text>
        </Text>
        <PressableScale
          onPress={() => set(value + step)}
          hitSlop={6}
          style={[styles.btn, { backgroundColor: theme.backgroundElement }]}>
          <Ionicons name="add" size={18} color={theme.text} />
        </PressableScale>
      </View>
    </View>
  );
}

interface TimeStepperProps {
  label: string;
  value: string; // 'HH:mm'
  onChange: (value: string) => void;
  stepMin?: number;
}

/** 时间步进器（HH:mm，±5 分钟循环） */
export function TimeStepper({ label, value, onChange, stepMin = 5 }: TimeStepperProps) {
  const theme = useTheme();
  const adjust = (deltaMin: number) => {
    const [h, m] = value.split(':').map((n) => parseInt(n, 10));
    if (Number.isNaN(h) || Number.isNaN(m)) return;
    const total = ((h * 60 + m + deltaMin) % (24 * 60) + 24 * 60) % (24 * 60);
    const hh = String(Math.floor(total / 60)).padStart(2, '0');
    const mm = String(total % 60).padStart(2, '0');
    onChange(`${hh}:${mm}`);
  };

  return (
    <View style={styles.row}>
      <Text style={[styles.label, { color: theme.text }]}>{label}</Text>
      <View style={styles.controls}>
        <PressableScale
          onPress={() => adjust(-stepMin)}
          hitSlop={6}
          style={[styles.btn, { backgroundColor: theme.backgroundElement }]}>
          <Ionicons name="remove" size={18} color={theme.text} />
        </PressableScale>
        <Text style={[styles.value, { color: theme.text }]}>{value}</Text>
        <PressableScale
          onPress={() => adjust(stepMin)}
          hitSlop={6}
          style={[styles.btn, { backgroundColor: theme.backgroundElement }]}>
          <Ionicons name="add" size={18} color={theme.text} />
        </PressableScale>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
  },
  label: { fontSize: 15 },
  controls: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  btn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  value: { fontSize: 15, fontVariant: ['tabular-nums'], minWidth: 74, textAlign: 'center' },
});
