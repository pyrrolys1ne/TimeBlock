import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/theme';

interface Props {
  icon: string;
  title: string;
  subtitle?: string;
}

export function EmptyState({ icon, title, subtitle }: Props) {
  const theme = useTheme();
  return (
    <View style={styles.container}>
      <Text style={styles.icon}>{icon}</Text>
      <Text style={[styles.title, { color: theme.textSecondary }]}>{title}</Text>
      {subtitle ? <Text style={[styles.subtitle, { color: theme.placeholder }]}>{subtitle}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', paddingVertical: 48, gap: 6, paddingHorizontal: 24 },
  icon: { fontSize: 42, marginBottom: 4 },
  title: { fontSize: 15, fontWeight: '500', textAlign: 'center' },
  subtitle: { fontSize: 13, textAlign: 'center' },
});
