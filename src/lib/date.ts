import {
  addDays,
  addMonths,
  addYears,
  format,
  getDay,
  parse,
  startOfDay,
  startOfMonth,
  startOfWeek,
} from 'date-fns';
import { zhCN } from 'date-fns/locale';
import type { RepeatRule } from '@/types';

export const DATE_FMT = 'yyyy-MM-dd';
export const TIME_FMT = 'HH:mm';

export function formatDate(d: Date): string {
  return format(d, DATE_FMT);
}

export function formatTime(d: Date): string {
  return format(d, TIME_FMT);
}

export function parseDate(s: string): Date {
  return parse(s, DATE_FMT, new Date());
}

/** 'HH:mm' → Date（基于当天） */
export function parseTime(s: string, base: Date = new Date()): Date {
  return parse(s, TIME_FMT, base);
}

export function todayStr(): string {
  return formatDate(new Date());
}

export function nowTs(): number {
  return Date.now();
}

export function isSameDay(a: Date, b: Date): boolean {
  return formatDate(a) === formatDate(b);
}

export function startOfToday(): Date {
  const n = new Date();
  n.setHours(0, 0, 0, 0);
  return n;
}

export function weekdayCn(d: Date): string {
  return format(d, 'EEE', { locale: zhCN });
}

export function weekdayIndex(d: Date): number {
  return getDay(d); // 0=周日
}

/** 一组日期的字符串集合，便于 O(1) 查询某天是否有打卡 */
export function dateSet(dates: string[]): Set<string> {
  return new Set(dates);
}

/** 该周（周日起）7 天的日期字符串 */
export function weekDates(anchor: Date = new Date()): string[] {
  const start = startOfWeek(anchor, { weekStartsOn: 0 });
  return Array.from({ length: 7 }, (_, i) => formatDate(addDays(start, i)));
}

/** 相对日期标签：今天 / 明天 / 昨天 / M月d日 */
export function relativeDayLabel(dateStr: string): string {
  const today = todayStr();
  const d = startOfDay(parseDate(dateStr));
  const t = startOfDay(parseDate(today));
  const diff = Math.round((d.getTime() - t.getTime()) / 86400000);
  if (diff === 0) return '今天';
  if (diff === 1) return '明天';
  if (diff === -1) return '昨天';
  return format(d, 'M月d日');
}

/** 分组标题：如「今天 · 1月15日 周三」 */
export function sectionLabel(dateStr: string): string {
  return `${relativeDayLabel(dateStr)} · ${format(parseDate(dateStr), 'M月d日 EEE', {
    locale: zhCN,
  })}`;
}

/** 月视图网格：6 行 × 7 列（周日起），不足补前后月份 */
export function monthWeeks(month: Date): Date[][] {
  const start = startOfWeek(startOfMonth(month), { weekStartsOn: 0 });
  return Array.from({ length: 6 }, (_, w) =>
    Array.from({ length: 7 }, (_, i) => addDays(start, w * 7 + i))
  );
}

/**
 * 计算重复任务下一次的到期日期（'yyyy-MM-dd'）。
 * baseDate：本次到期的日期（或今天）。
 */
export function nextOccurrence(rule: RepeatRule, baseDate: string): string {
  const base = parseDate(baseDate);
  let next: Date;
  switch (rule.type) {
    case 'daily':
      next = addDays(base, rule.interval);
      break;
    case 'weekly': {
      const step = addDays(base, 1); // 从 base 后一天开始找
      const days = rule.weekdays && rule.weekdays.length > 0 ? rule.weekdays : [getDay(base)];
      const horizon = addDays(base, 7 * rule.interval + 7);
      next = step;
      while (!days.includes(getDay(next)) && next <= horizon) {
        next = addDays(next, 1);
      }
      if (!days.includes(getDay(next))) {
        // 兜底：base + interval 周
        next = addDays(base, 7 * rule.interval);
      }
      break;
    }
    case 'monthly':
      next = addMonths(base, rule.interval);
      break;
    case 'yearly':
      next = addYears(base, rule.interval);
      break;
  }
  return formatDate(next);
}
