// 게임 달력 — 1년 360일(12개월 × 30일), 시작 2027-06-01 (기획서 1.2)
export const YEAR_DAYS = 360;
export const MONTH_DAYS = 30;
export const START_YEAR = 2027;
export const START_MONTH = 6;
export const START_DAY = 1;

export interface GameDate {
  year: number;
  month: number;
  day: number;
}

export function dateFromAbsolute(abs: number, startYear = START_YEAR, startMonth = START_MONTH): GameDate {
  const totalMonths = Math.floor(abs / MONTH_DAYS);
  const day = (abs % MONTH_DAYS) + 1;
  const monthIndex = startMonth - 1 + totalMonths;
  const year = startYear + Math.floor(monthIndex / 12);
  const month = (monthIndex % 12) + 1;
  return { year, month, day };
}

export function absoluteFromDate(y: number, m: number, d: number, startYear = START_YEAR, startMonth = START_MONTH): number {
  const months = (y - startYear) * 12 + (m - startMonth);
  return months * MONTH_DAYS + (d - 1);
}

export function formatDate(date: GameDate): string {
  return `${date.year}.${String(date.month).padStart(2, '0')}.${String(date.day).padStart(2, '0')}`;
}

export function formatDateKo(date: GameDate): string {
  return `${date.year}년 ${date.month}월 ${date.day}일`;
}

export function isMonthStart(abs: number): boolean {
  return abs > 0 && abs % MONTH_DAYS === 0;
}

export function isYearStart(abs: number): boolean {
  return abs > 0 && abs % YEAR_DAYS === 0;
}

/** 선거 일정 (기획서 12.1) */
export const ELECTION_SCHEDULE = [
  { kind: 'local' as const, y: 2030, m: 6, d: 5 },
  { kind: 'presidential' as const, y: 2032, m: 3, d: 3 },
  { kind: 'local' as const, y: 2034, m: 6, d: 7 },
  { kind: 'presidential' as const, y: 2037, m: 3, d: 4 },
  { kind: 'local' as const, y: 2038, m: 6, d: 9 },
  { kind: 'presidential' as const, y: 2042, m: 3, d: 5 },
  { kind: 'local' as const, y: 2042, m: 6, d: 4 },
];

export function electionLabel(kind: 'local' | 'presidential', year: number): string {
  return kind === 'local' ? `${year} 지방선거` : `${year} 대통령선거`;
}

export function daysUntil(absFrom: number, absTo: number): number {
  return absTo - absFrom;
}
