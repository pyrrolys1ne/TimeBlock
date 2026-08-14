import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

import { useSettingsStore } from '@/store/settings-store';

export interface ThemeTokens {
  scheme: 'light' | 'dark';
  isDark: boolean;
  text: string;
  textSecondary: string;
  background: string;
  card: string;
  backgroundElement: string;
  backgroundSelected: string;
  border: string;
  primary: string;
  primarySoft: string;
  placeholder: string;
  overlay: string;
  danger: string;
  success: string;
}

const light: ThemeTokens = {
  scheme: 'light',
  isDark: false,
  text: '#1F2329',
  textSecondary: '#7A828E',
  background: '#F6F7F9',
  card: '#FFFFFF',
  backgroundElement: '#ECEEF2',
  backgroundSelected: '#DEE3EA',
  border: '#E5E8ED',
  primary: '#4772FA',
  primarySoft: '#E8EDFE',
  placeholder: '#A6ADB8',
  overlay: 'rgba(15, 20, 30, 0.45)',
  danger: '#E5484D',
  success: '#30A46C',
};

const dark: ThemeTokens = {
  scheme: 'dark',
  isDark: true,
  text: '#E8EAED',
  textSecondary: '#9AA1AB',
  background: '#121417',
  card: '#1C1F24',
  backgroundElement: '#26292F',
  backgroundSelected: '#33373F',
  border: '#2E323A',
  primary: '#6E92FF',
  primarySoft: '#232B47',
  placeholder: '#6E7683',
  overlay: 'rgba(0, 0, 0, 0.6)',
  danger: '#F2555A',
  success: '#3FB27F',
};

const ThemeContext = createContext<ThemeTokens>(light);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const mode = useSettingsStore((s) => s.settings.theme);
  const scheme: 'light' | 'dark' = mode === 'system' ? (system === 'dark' ? 'dark' : 'light') : mode;
  const tokens = useMemo(() => (scheme === 'dark' ? dark : light), [scheme]);
  return <ThemeContext.Provider value={tokens}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeTokens {
  return useContext(ThemeContext);
}
