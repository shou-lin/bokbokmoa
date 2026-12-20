import { describe, expect, it } from 'vitest';
import { fmt, parseYMD } from './date';
import { planDates, fieldScore, KIND_FIELDS, maxDeadline, quickDeadline, rankDays, searchDays } from './finder';
import { sajuOf } from './personal';
import { scoreRange } from './score';

describe('좋은 날 찾기 기한', () => {
  const today = parseYMD('2026-12-18');

  it('오늘 하루만 검색해도 오늘을 포함한다', () => {
    const n = searchDays(today, fmt(today));
    expect(n).toBe(1);
    const { top, avg, avoid } = rankDays(scoreRange(today, n), KIND_FIELDS.이사);
    expect(top).toHaveLength(1);
    expect(avg).toBe(top[0].average.이동);
    expect(avoid).toEqual([]);
  });

  it('해가 바뀌어도 토요일과 일요일을 포함해 마감일까지 센다', () => {
    const n = searchDays(today, '2027-01-03');
    expect(n).toBe(17);
    expect(fmt(scoreRange(today, n)[n - 1].info.date)).toBe('2027-01-03');
    expect(quickDeadline(today, '이번 주')).toBe('2026-12-20');
    expect(quickDeadline(today, '이번 달')).toBe('2026-12-31');
    expect(quickDeadline(today, '3개월')).toBe('2027-03-18');
  });

  it('해당 일이 없는 달은 말일까지 검색한다', () => {
    expect(quickDeadline(parseYMD('2026-11-30'), '3개월')).toBe('2027-02-28');
    expect(maxDeadline(parseYMD('2026-08-31'))).toBe('2027-02-28');
    expect(quickDeadline(parseYMD('2026-12-20'), '이번 주')).toBe('2026-12-20');
  });

  it('과거, 잘못된 날짜, 6개월 초과를 거른다', () => {
    for (const end of ['', '2026-12-17', '2027-02-29', '2027-06-19']) {
      expect(searchDays(today, end)).toBe(0);
    }
    expect(searchDays(today, '2027-06-18')).toBe(183);
  });

  it('2027년 말까지만 검색하고 자료가 끝나면 기간을 비운다', () => {
    const last = parseYMD('2027-12-31');
    expect(maxDeadline(last)).toBe(fmt(last));
    expect(quickDeadline(last, '3개월')).toBe(fmt(last));
    expect(searchDays(last, '2028-01-01')).toBe(0);
    expect(searchDays(parseYMD('2028-01-01'), '2027-12-31')).toBe(0);
  });
});

describe('좋은 날 순위', () => {
  const start = parseYMD('2026-12-18');

  it('후보가 없을 때 빈 목록을 돌려준다', () => {
    expect(rankDays([], KIND_FIELDS.계약)).toEqual({ top: [], avoid: [], avg: 0 });
  });

  it('분야 점수가 같으면 종합 점수, 그다음 빠른 날짜 순으로 고른다', () => {
    const days = scoreRange(start, 4).reverse();
    days.forEach((d, i) => { d.average.이동 = 70; d.average.종합 = i === 0 ? 75 : 70; });
    const { top, avg } = rankDays(days, KIND_FIELDS.이사);
    expect(top.map((d) => fmt(d.info.date))).toEqual(['2026-12-21', '2026-12-18', '2026-12-19']);
    expect(avg).toBe(70);
  });

  it('개업·투자는 재물과 계약의 평균을 반올림한다', () => {
    const [d] = scoreRange(start, 1);
    d.average.재물 = 77;
    d.average.계약 = 68;
    expect(fieldScore(d, KIND_FIELDS['개업/투자'])).toBe(73);
  });

  it('띠가 충인 날만 남으면 피할 날에만 표시한다', () => {
    const me = sajuOf({ birthDate: '1993-02-28', calendar: 'solar', isLeapMonth: false });
    const clash = scoreRange(start, 12, me).filter((d) => d.info.dayBranch === '묘');
    expect(clash).toHaveLength(1);
    for (const fields of Object.values(KIND_FIELDS)) {
      const { top, avoid } = rankDays(clash, fields);
      expect(top).toEqual([]);
      expect(avoid).toEqual(clash);
    }
  });
});

describe('복찌의 검색 조건 확인', () => {
  const input = scoreRange(parseYMD('2026-12-18'), 7);
  const blocked = ['2026-12-20'];
  it('주말 선호 시 평일 포함 여부를 묻고 동의 전에는 19일만 보여준다', () => {
    const result = planDates(input, KIND_FIELDS.이사, '주말 선호', blocked, 'pending');
    expect(result.ask).toBe(true);
    expect(result.top.map(r=>fmt(r.info.date))).toEqual(['2026-12-19']);
  });
  it('거절하면 원래 후보를 유지한다', () => {
    const result = planDates(input, KIND_FIELDS.이사, '주말 선호', blocked, 'decline');
    expect(result.ask).toBe(false);
    expect(result.days.map(r=>fmt(r.info.date))).toEqual(['2026-12-19']);
  });
  it('동의해도 제외일은 후보와 비교 날짜에서 제외한다', () => {
    const result = planDates(input, KIND_FIELDS.이사, '주말 선호', blocked, 'accept');
    expect(result.days.map(r=>r.info.date.day)).toEqual([18,19,21,22,23,24]);
    expect(result.top).toHaveLength(3);
  });
  it('주말 필수일 때는 평일이 들어오지 않는다', () => {
    const result = planDates(input, KIND_FIELDS.이사, '주말만', blocked, 'accept');
    expect(result.days.map(r=>r.info.date.day)).toEqual([19]);
    expect(result.ask).toBe(false);
  });
});
