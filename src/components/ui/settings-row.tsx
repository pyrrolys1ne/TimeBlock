import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { PressableScale } from '@/components/ui/pressable-scale';
import { useTheme } from '@/theme';

interface Props {
  icon?: ComponentProps<typeof Ionicons>['name'];
  iconColor?: string;
  title: string;
  subtitle?: string;
  right?: ReactNode;
  onPress?: () => void;
  danger?: boolean;
  showChevron?: boolean;
}

/** 设置页通用行 */
export function SettingsRow({
  icon,
  iconColor,
  title,
  subtitle,
  right,
  onPress,
  danger,
  showChevron = true,
}: Props) {
  const theme = useTheme();
  const content = (
    <View style={styles.row}>
      {icon ? (
        <View style={[styles.iconBox, { backgroundColor: theme.backgroundElement }]}>
          <Ionicons name={icon} size={17} color={iconColor ?? theme.primary} />
        </View>
      ) : null}
      <View style={styles.texts}>
        <Text style={[styles.title, { color: danger ? theme.danger : theme.text }]}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>{subtitle}</Text>
        ) : null}
      </View>
      {right}
      {onPress && showChevron ? (
        <Ionicons name="chevron-forward" size={16} color={theme.placeholder} />
      ) : null}
    </View>
  );

  if (!onPress) return content;
  return (
    <PressableScale onPress={onPress} style={{}}>
      {content}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 12,
  },
  iconBox: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: { flex: 1, gap: 1 },
  title: { fontSize: 15 },
  subtitle: { fontSize: 12 },
});
