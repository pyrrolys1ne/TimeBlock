import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/theme';

interface Props {
  icon: string;
  title: string;
  subtitle?: string;
  /** 用于卡片等小空间容器内，缩减图标与内边距 */
  compact?: boolean;
}

export function EmptyState({ icon, title, subtitle, compact }: Props) {
  const theme = useTheme();
  return (
    <View style={[styles.container, compact && styles.containerCompact]}>
      <Text style={[styles.icon, compact && styles.iconCompact]}>{icon}</Text>
      <Text
        style={[
          styles.title,
          compact && styles.titleCompact,
          { color: theme.textSecondary },
        ]}>
        {title}
      </Text>
      {subtitle ? <Text style={[styles.subtitle, { color: theme.placeholder }]}>{subtitle}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', paddingVertical: 48, gap: 6, paddingHorizontal: 24 },
  containerCompact: { paddingVertical: 16, gap: 2 },
  icon: { fontSize: 42, marginBottom: 4 },
  iconCompact: { fontSize: 22, marginBottom: 0 },
  title: { fontSize: 15, fontWeight: '500', textAlign: 'center' },
  titleCompact: { fontSize: 13, fontWeight: '400' },
  subtitle: { fontSize: 13, textAlign: 'center' },
});
