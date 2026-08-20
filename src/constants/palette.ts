import type { Priority } from '@/types';

export const PRIORITY_META: Record<Priority, { label: string; color: string }> = {
  0: { label: '无优先级', color: '#9AA1AB' },
  1: { label: '低优先级', color: '#4C8DFF' },
  2: { label: '中优先级', color: '#F5A623' },
  3: { label: '高优先级', color: '#FF5A5F' },
};

export function priorityColor(p: Priority): string {
  return PRIORITY_META[p].color;
}

/** 清单可选色板 */
export const LIST_COLORS = [
  '#4772FA',
  '#F4793E',
  '#5CB85C',
  '#F0A93B',
  '#7B61FF',
  '#E65C9C',
  '#3BB4C1',
  '#8A94A6',
];

/** 习惯可选色板 */
export const HABIT_COLORS = [
  '#4772FA',
  '#F4793E',
  '#5CB85C',
  '#F0A93B',
  '#7B61FF',
  '#E65C9C',
  '#3BB4C1',
  '#E5484D',
];

/** 习惯可选图标（emoji） */
export const HABIT_ICONS = ['💧', '📖', '🏃', '🧘', '💪', '🌅', '😴', '🥗', '✍️', '🎸', '🚭', '💊'];

/** 标签可选色板 */
export const TAG_COLORS = [
  '#4772FA',
  '#F4793E',
  '#5CB85C',
  '#F0A93B',
  '#7B61FF',
  '#E65C9C',
  '#3BB4C1',
  '#8A94A6',
];
