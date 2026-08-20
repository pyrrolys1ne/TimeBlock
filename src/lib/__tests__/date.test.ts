import {
  formatDate,
  formatTime,
  isSameDay,
  monthWeeks,
  nextOccurrence,
  parseDate,
  relativeDayLabel,
  sectionLabel,
  weekDates,
  weekdayIndex,
} from '@/lib/date';
import type { RepeatRule } from '@/types';

describe('formatDate / parseDate', () => {
  it('round-trips a date string', () => {
    const s = '2026-08-20';
    expect(formatDate(parseDate(s))).toBe(s);
  });

  it('pads single-digit month/day', () => {
    expect(formatDate(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});

describe('formatTime', () => {
  it('formats 24h time with leading zeros', () => {
    expect(formatTime(new Date(2026, 0, 1, 9, 5))).toBe('09:05');
    expect(formatTime(new Date(2026, 0, 1, 23, 59))).toBe('23:59');
    expect(formatTime(new Date(2026, 0, 1, 0, 0))).toBe('00:00');
  });
});

describe('isSameDay', () => {
  it('true for same calendar day regardless of time', () => {
    expect(isSameDay(new Date(2026, 7, 20, 0, 0), new Date(2026, 7, 20, 23, 59))).toBe(true);
  });

  it('false across midnight boundary', () => {
    expect(isSameDay(new Date(2026, 7, 20, 23, 59), new Date(2026, 7, 21, 0, 0))).toBe(false);
  });
});

describe('weekdayIndex', () => {
  it('returns 0 for Sunday and 6 for Saturday', () => {
    expect(weekdayIndex(new Date(2026, 7, 16))).toBe(0); // Sunday
    expect(weekdayIndex(new Date(2026, 7, 22))).toBe(6); // Saturday
  });
});

describe('weekDates', () => {
  it('returns 7 dates starting Sunday', () => {
    const dates = weekDates(new Date(2026, 7, 20)); // Thursday
    expect(dates).toHaveLength(7);
    expect(weekdayIndex(parseDate(dates[0]))).toBe(0);
    expect(dates[0]).toBe('2026-08-16');
    expect(dates[6]).toBe('2026-08-22');
  });

  it('handles month rollover within the week', () => {
    const dates = weekDates(new Date(2026, 7, 31)); // Monday, Aug 31 2026
    expect(dates[0]).toBe('2026-08-30');
    expect(dates.some((d) => d.startsWith('2026-09'))).toBe(true);
  });
});

describe('relativeDayLabel', () => {
  const today = formatDate(new Date());

  it('labels today/tomorrow/yesterday', () => {
    expect(relativeDayLabel(today)).toBe('今天');
    const t = parseDate(today);
    expect(relativeDayLabel(formatDate(new Date(t.getFullYear(), t.getMonth(), t.getDate() + 1)))).toBe(
      '明天'
    );
    expect(relativeDayLabel(formatDate(new Date(t.getFullYear(), t.getMonth(), t.getDate() - 1)))).toBe(
      '昨天'
    );
  });

  it('falls back to M月d日 for far dates', () => {
    expect(relativeDayLabel('2099-12-25')).toBe('12月25日');
  });
});

describe('sectionLabel', () => {
  it('combines relative label with weekday', () => {
    const label = sectionLabel('2026-08-20'); // Thursday
    expect(label).toContain('·');
    expect(label).toContain('8月20日');
  });
});

describe('monthWeeks', () => {
  it('always returns a 6x7 grid', () => {
    const weeks = monthWeeks(new Date(2026, 1, 1)); // Feb 2026 (short month)
    expect(weeks).toHaveLength(6);
    weeks.forEach((w) => expect(w).toHaveLength(7));
  });

  it('first cell of first week is a Sunday', () => {
    const weeks = monthWeeks(new Date(2026, 7, 1));
    expect(weekdayIndex(weeks[0][0])).toBe(0);
  });

  it('grid covers the entire month', () => {
    const weeks = monthWeeks(new Date(2026, 1, 1)); // Feb 2026, 28 days
    const flat = weeks.flat();
    const febDays = flat.filter((d) => d.getMonth() === 1);
    expect(febDays).toHaveLength(28);
  });
});

describe('nextOccurrence', () => {
  const daily = (interval: number): RepeatRule => ({ type: 'daily', interval });
  const weekly = (interval: number, weekdays?: number[]): RepeatRule => ({
    type: 'weekly',
    interval,
    weekdays,
  });
  const monthly = (interval: number): RepeatRule => ({ type: 'monthly', interval });
  const yearly = (interval: number): RepeatRule => ({ type: 'yearly', interval });

  it('daily: advances by interval days', () => {
    expect(nextOccurrence(daily(1), '2026-08-20')).toBe('2026-08-21');
    expect(nextOccurrence(daily(3), '2026-08-20')).toBe('2026-08-23');
  });

  it('monthly: rolls Jan 31 into Feb 28 (non-leap month clamp)', () => {
    expect(nextOccurrence(monthly(1), '2026-01-31')).toBe('2026-02-28');
  });

  it('monthly: rolls Aug 31 into Sep 30', () => {
    expect(nextOccurrence(monthly(1), '2026-08-31')).toBe('2026-09-30');
  });

  it('yearly: Feb 29 leap day + 1 year lands on Feb 28', () => {
    expect(nextOccurrence(yearly(1), '2024-02-29')).toBe('2025-02-28');
  });

  it('yearly: Feb 29 leap day + 4 years lands back on Feb 29', () => {
    expect(nextOccurrence(yearly(4), '2024-02-29')).toBe('2028-02-29');
  });

  it('weekly: finds next matching weekday after base (Thu base, Mon/Wed/Fri rule)', () => {
    // 2026-08-20 is a Thursday; Mon=1, Wed=3, Fri=5
    expect(nextOccurrence(weekly(1, [1, 3, 5]), '2026-08-20')).toBe('2026-08-21'); // Friday
  });

  it('weekly: interval > 1 skips a week when no more matches this cycle', () => {
    // 2026-08-17 is a Monday; rule = every 2 weeks on Monday
    expect(nextOccurrence(weekly(2, [1]), '2026-08-17')).toBe('2026-08-24');
  });

  it('weekly: undefined weekdays falls back to same weekday as base', () => {
    // 2026-08-20 is Thursday (4); no weekdays specified
    expect(nextOccurrence(weekly(1), '2026-08-20')).toBe('2026-08-27');
  });

  it('weekly: empty weekdays array falls back to same weekday as base', () => {
    expect(nextOccurrence(weekly(1, []), '2026-08-20')).toBe('2026-08-27');
  });

  it('weekly: all 7 weekdays selected picks the very next day', () => {
    expect(nextOccurrence(weekly(1, [0, 1, 2, 3, 4, 5, 6]), '2026-08-20')).toBe('2026-08-21');
  });
});
