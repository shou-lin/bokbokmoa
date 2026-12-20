import { addDays, fmt, julianDay, parseYMD, weekdayOf, type YMD } from './date';
import { type DayResult, type Field, gradeOfAverage } from './score';
import type { Kind } from '../storage';

export const KINDS = ['기타', '이사', '계약', '개업/투자'] as const;
export const KIND_FIELDS: Record<Kind, Field[]> = { 이사: ['이동'], 계약: ['계약'], '개업/투자': ['재물', '계약'], 기타: ['종합'] };
export const RANGES = ['이번 주', '이번 달', '3개월'] as const;
export type Range = (typeof RANGES)[number];

// 수성 역행 표의 마지막 날까지만 검색한다.
const LAST_DAY = '2027-12-31';

function monthsLater(today: YMD, months: number) {
  const last = addDays({ ...today, month: today.month + months + 1, day: 1 }, -1);
  return { ...last, day: Math.min(today.day, last.day) };
}

export function maxDeadline(today: YMD) {
  const limit = fmt(monthsLater(today, 6));
  return limit < LAST_DAY ? limit : LAST_DAY;
}

export function quickDeadline(today: YMD, range: Range) {
  const end = range === '이번 주' ? addDays(today, 6 - ((weekdayOf(today) + 6) % 7))
    : range === '이번 달' ? addDays({ ...today, month: today.month + 1, day: 1 }, -1)
    : monthsLater(today, 3);
  return fmt(end) < LAST_DAY ? fmt(end) : LAST_DAY;
}

export function searchDays(today: YMD, deadline: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(deadline) || deadline < fmt(today) || deadline > maxDeadline(today)) return 0;
  const end = parseYMD(deadline);
  if (fmt(addDays(end, 0)) !== deadline) return 0;
  return julianDay(end) - julianDay(today) + 1;
}

export const fieldScore = (d: DayResult, fields: Field[]) => Math.round(fields.reduce((a, f) => a + d.average[f], 0) / fields.length);

export function rankDays(days: DayResult[], fields: Field[]) {
  const score = (d: DayResult) => fieldScore(d, fields);
  const clash = (d: DayResult) => d.sources.some((s) => s.id === 'me' && s.rules.some((r) => r.name.includes('띠') && r.name.includes('충')));
  const hasMinus2 = (d: DayResult) => d.sources.some((s) => s.rules.some((r) => fields.some((f) => (r.signals[f] ?? 0) <= -2)));
  const ranked = days.filter((d) => !clash(d))
    .sort((a, b) => score(b) - score(a) || b.average.종합 - a.average.종합 || fmt(a.info.date).localeCompare(fmt(b.info.date)));
  const top = ranked.slice(0, 3);
  const avoid = days
    .filter((d) => !top.includes(d) && (hasMinus2(d) || clash(d) || gradeOfAverage(score(d)) === '조심'))
    .sort((a, b) => score(a) - score(b))
    .slice(0, 3);
  const avg = days.length ? Math.round(days.reduce((sum, d) => sum + score(d), 0) / days.length) : 0;
  return { top, avoid, avg };
}

export type WeekendChoice = '무관' | '주말 선호' | '주말만';
export type WeekdayAnswer = 'pending' | 'accept' | 'decline';

/** 주말은 동의한 경우에만 완화하고 제외일과 띠 충은 유지한다. */
export function planDates(input: DayResult[], fields: Field[], weekend: WeekendChoice, excluded: string[], answer: WeekdayAnswer) {
  const allowed = input.filter(d => !excluded.includes(fmt(d.info.date)));
  const weekends = allowed.filter(d => [0, 6].includes(d.info.weekday));
  const relaxed = weekend === '주말 선호' && answer === 'accept';
  const days = weekend === '무관' || relaxed ? allowed : weekends;
  const results = rankDays(days, fields);
  const ask = weekend === '주말 선호' && answer === 'pending' && results.top.length < 3
    && rankDays(allowed, fields).top.length > results.top.length;
  return { ...results, days, ask };
}
