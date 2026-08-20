import { repeatLabel, sortedWeekdays } from '@/lib/repeat';
import type { RepeatRule } from '@/types';

describe('sortedWeekdays', () => {
  it('sorts Monday-first, Sunday last', () => {
    expect(sortedWeekdays([0, 3, 1])).toEqual([1, 3, 0]);
  });

  it('does not mutate the input array', () => {
    const input = [6, 0, 2];
    const copy = [...input];
    sortedWeekdays(input);
    expect(input).toEqual(copy);
  });

  it('handles an empty array', () => {
    expect(sortedWeekdays([])).toEqual([]);
  });

  it('handles all 7 days', () => {
    expect(sortedWeekdays([0, 1, 2, 3, 4, 5, 6])).toEqual([1, 2, 3, 4, 5, 6, 0]);
  });
});

describe('repeatLabel', () => {
  it('returns 不重复 for null rule', () => {
    expect(repeatLabel(null)).toBe('不重复');
  });

  it('daily: interval 1 vs >1', () => {
    expect(repeatLabel({ type: 'daily', interval: 1 })).toBe('每天');
    expect(repeatLabel({ type: 'daily', interval: 5 })).toBe('每5天');
  });

  it('monthly: interval 1 vs >1', () => {
    expect(repeatLabel({ type: 'monthly', interval: 1 })).toBe('每月');
    expect(repeatLabel({ type: 'monthly', interval: 2 })).toBe('每2个月');
  });

  it('yearly: interval 1 vs >1', () => {
    expect(repeatLabel({ type: 'yearly', interval: 1 })).toBe('每年');
    expect(repeatLabel({ type: 'yearly', interval: 3 })).toBe('每3年');
  });

  it('weekly: empty weekdays falls back to 每周', () => {
    const rule: RepeatRule = { type: 'weekly', interval: 1, weekdays: [] };
    expect(repeatLabel(rule)).toBe('每周');
  });

  it('weekly: undefined weekdays falls back to 每周', () => {
    const rule: RepeatRule = { type: 'weekly', interval: 1 };
    expect(repeatLabel(rule)).toBe('每周');
  });

  it('weekly: all 7 days collapses to 每天', () => {
    const rule: RepeatRule = { type: 'weekly', interval: 1, weekdays: [0, 1, 2, 3, 4, 5, 6] };
    expect(repeatLabel(rule)).toBe('每天');
  });

  it('weekly: specific days are Monday-sorted and joined', () => {
    const rule: RepeatRule = { type: 'weekly', interval: 1, weekdays: [0, 3, 1] };
    expect(repeatLabel(rule)).toBe('每周一、三、日');
  });

  it('weekly: single day', () => {
    const rule: RepeatRule = { type: 'weekly', interval: 1, weekdays: [5] };
    expect(repeatLabel(rule)).toBe('每周五');
  });
});
