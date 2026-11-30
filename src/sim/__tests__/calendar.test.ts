import { describe, expect, it } from 'vitest';
import {
  YEAR_DAYS,
  absoluteFromDate,
  dateFromAbsolute,
  formatDate,
  isMonthStart,
  isYearStart,
  ELECTION_SCHEDULE,
} from '../calendar';

describe('게임 달력 (1년 360일, 2027-06-01 시작)', () => {
  it('시작일은 2027-06-01', () => {
    expect(dateFromAbsolute(0)).toEqual({ year: 2027, month: 6, day: 1 });
    expect(formatDate(dateFromAbsolute(0))).toBe('2027.06.01');
  });

  it('360일 뒤 같은 날짜의 다음 해', () => {
    expect(dateFromAbsolute(YEAR_DAYS)).toEqual({ year: 2028, month: 6, day: 1 });
    expect(dateFromAbsolute(360 * 5)).toEqual({ year: 2032, month: 6, day: 1 });
  });

  it('날짜 ↔ 절대일 변환이 왕복한다', () => {
    for (const [y, m, d] of [
      [2027, 6, 1],
      [2030, 6, 5],
      [2032, 3, 3],
      [2042, 12, 30],
    ]) {
      const abs = absoluteFromDate(y, m, d);
      expect(dateFromAbsolute(abs)).toEqual({ year: y, month: m, day: d });
    }
  });

  it('월/년 시작 판정', () => {
    expect(isMonthStart(30)).toBe(true);
    expect(isMonthStart(29)).toBe(false);
    expect(isYearStart(360)).toBe(true);
    expect(isYearStart(720)).toBe(true);
    expect(isYearStart(350)).toBe(false);
  });

  it('첫 지방선거 1,084일 / 첫 대선 1,712일', () => {
    expect(absoluteFromDate(2030, 6, 5)).toBe(1084);
    expect(absoluteFromDate(2032, 3, 3)).toBe(1712);
    expect(ELECTION_SCHEDULE[0]).toEqual({ kind: 'local', y: 2030, m: 6, d: 5 });
    expect(ELECTION_SCHEDULE[1]).toEqual({ kind: 'presidential', y: 2032, m: 3, d: 3 });
  });

  it('대선은 지방선거보다 늦다', () => {
    const local = absoluteFromDate(2030, 6, 5);
    const pres = absoluteFromDate(2032, 3, 3);
    expect(pres).toBeGreaterThan(local);
  });
});
