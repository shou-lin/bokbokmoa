import { describe, expect, it } from 'vitest';
import { classify, combinedReply, deliver, contacts } from './inbox';

describe('문자 담당 복찌', () => {
  it('한 주제는 한 명에게 연결한다', () => {
    expect(contacts[classify('오늘 연애운 어때?')].name).toBe('연애운 복찌');
    expect(contacts[classify('오늘 금전운?')].name).toBe('금전운 복찌');
    expect(classify('남자친구에게 고백할까?')).toBe(0);
    for (const [i, c] of contacts.entries()) {
      expect(classify(c.label)).toBe(i);
      expect(c.name).toBe(c.label + ' 복찌');
    }
  });
  it('모호한 질문과 복합 질문은 기본 복찌가 맡는다', () => {
    for (const q of ['어떻게 하지?', '연애운이랑 금전운 둘 다', '시험과 면접', '내일은?', '연애운 말고']) expect(classify(q)).toBe(-1);
    const text = combinedReply('연애운이랑 금전운', {year:2026,month:12,day:20});
    expect(text).toContain('연애운');
    expect(text).toContain('금전운');
  });
  it('안 읽은 문자와 최근 순서를 갱신하고 전날 기록은 분리한다', () => {
    const a = { id:0, date:'2026-12-20', time:'09:00', read:true };
    const b = { ...a,id:1,read:false };
    const list = deliver([a],b);
    expect(list).toEqual([b,a]);
    expect(deliver(list,{...a,read:false})).toEqual([{...a,read:false},b]);
    expect(deliver(list,{...a,date:'2026-12-21'})).toHaveLength(1);
  });
});
