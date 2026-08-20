import { uid } from '@/lib/id';

describe('uid', () => {
  it('generates non-empty string ids', () => {
    const id = uid();
    expect(typeof id).toBe('string');
    expect(id.length).toBeGreaterThan(0);
  });

  it('generates unique ids across many calls', () => {
    const ids = new Set(Array.from({ length: 1000 }, () => uid()));
    expect(ids.size).toBe(1000);
  });

  it('only contains base36-safe characters', () => {
    expect(uid()).toMatch(/^[a-z0-9]+$/);
  });
});
