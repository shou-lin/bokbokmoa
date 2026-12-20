import { describe, expect, it } from 'vitest';
import { parseYMD, fmt } from './date';
import { answer } from './chat';
import { scoreRange } from './score';

describe('복찌 대화', () => {
  const days = scoreRange(parseYMD('2026-12-18'), 7);
  it('이사 답변은 이동 점수를 비교한다', () => {
    const r = answer('이사하기 좋은 날은 언제야?', days);
    expect(r.field).toBe('이동');
    expect(r.days[0].info.date.day).toBe(18);
    expect(r.days[0].average.이동).toBe(74);
  });
  it('계약 후보가 동점이면 두 날짜를 알려준다', () => {
    const r = answer('계약 좋은 날', days);
    expect(r.days.map(d=>d.info.date.day)).toEqual([19,24]);
    expect(r.text).toContain('24일');
  });
  it('연도를 넘겨도 내일의 점수를 사용한다', () => {
    const week = scoreRange(parseYMD('2026-12-31'), 7);
    const r = answer('내일 운세는?',week);
    expect(fmt(r.days[1].info.date)).toBe('2027-01-01');
    expect(r.text).toContain(week[1].average.종합 + '점');
  });
  it('해석할 수 없는 질문에는 날짜를 꾸며내지 않는다', () => {
    for (const q of ['안녕','다음 달 이사운','오늘 연애운','12월 25일 계약']) expect(answer(q,days).days).toEqual([]);
  });
});
