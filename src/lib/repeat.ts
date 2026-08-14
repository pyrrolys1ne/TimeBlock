import type { RepeatRule } from '@/types';

const WEEK_NAMES = ['日', '一', '二', '三', '四', '五', '六'];

/** 中文星期顺序排序（周一在前） */
export function sortedWeekdays(days: number[]): number[] {
  return [...days].sort((a, b) => {
    const va = a === 0 ? 7 : a;
    const vb = b === 0 ? 7 : b;
    return va - vb;
  });
}

/** 重复规则的中文描述 */
export function repeatLabel(rule: RepeatRule | null): string {
  if (!rule) return '不重复';
  switch (rule.type) {
    case 'daily':
      return rule.interval === 1 ? '每天' : `每${rule.interval}天`;
    case 'weekly': {
      const days = rule.weekdays ?? [];
      if (days.length === 0) return '每周';
      if (days.length === 7) return '每天';
      return '每周' + sortedWeekdays(days).map((d) => WEEK_NAMES[d]).join('、');
    }
    case 'monthly':
      return rule.interval === 1 ? '每月' : `每${rule.interval}个月`;
    case 'yearly':
      return rule.interval === 1 ? '每年' : `每${rule.interval}年`;
  }
}
