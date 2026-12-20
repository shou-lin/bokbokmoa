import { describe, expect, it } from 'vitest';
import { addDays, dayInfo, fmt, parseYMD } from './date';
import { dailyNote, letterDue, luckyAnimals } from './daily';
import { ZODIAC } from './personal';
import { answer } from './chat';
import { scoreRange } from './score';

const date = parseYMD('2026-12-31');
const info = dayInfo(date);

describe('복찌의 아침 편지', () => {
  it('회원만 하루에 한 번 자동으로 열고, 새해에는 다시 열린다', () => {
    const read = { lastLetterRead: fmt(date) };
    expect(letterDue(false, {}, date)).toBe(false);
    expect(letterDue(true, {}, date)).toBe(true);
    expect(letterDue(true, read, date)).toBe(false);
    expect(letterDue(true, read, addDays(date, 1))).toBe(true);
  });
  it('같은 날 같은 띠는 같은 내용을 보고, 다음 날 한마디와 아이템이 바뀐다', () => {
    for (const branch of Object.keys(ZODIAC)) {
      const note = dailyNote(info, branch);
      expect(note).toEqual(dailyNote(dayInfo(date), branch));
      const next = dailyNote(dayInfo(addDays(date, 1)), branch);
      expect(note.item === next.item).toBe(false);
      expect(note.action === next.action).toBe(false);
    }
  });
  it('오늘의 일진과 육합·삼합인 띠 세 개만 알려준다', () => {
    for (const dayBranch of Object.keys(ZODIAC)) {
      const signs = luckyAnimals({ ...info, dayBranch });
      expect(new Set(signs).size).toBe(3);
    }
    expect(luckyAnimals({ ...info, dayBranch: '자' })).toEqual(['소띠', '용띠', '원숭이띠']);
  });
  it('복찌의 대화 답변도 편지와 같은 행운의 아이템을 쓴다', () => {
    const week = scoreRange(date, 7);
    expect(answer('오늘의 행운의 아이템', week, '사').text).toContain(dailyNote(info, '사').item);
    expect(answer('내일 행운의 색', week).text).toContain(dailyNote(week[1].info).color);
  });
});
