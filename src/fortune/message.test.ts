import { describe, it, expect } from 'vitest';
import { makeTurn } from './message';
import { contacts } from './inbox';
import { joinHistory, markSeen, unreadReplies } from '../conversations';
import { emptyData } from '../storage';

const today={year:2026,month:12,day:20};
describe('문자함에서 한 명이 답장하기',()=>{
  it('각 주제의 질문과 답을 해당 복찌 대화방에 한 번만 남긴다',()=>{
    for(const [id,c] of contacts.entries()){
      const t=makeTurn('오늘 '+c.label+' 어때?',today);
      expect(t.sender).toBe(id);
      expect(t.unread).toBe(true);
      expect(t.target).toBe(undefined);
      expect(t.reply.text.includes('새 문자')).toBe(false);
      expect(makeTurn(c.label,today,undefined,id).unread).toBe(false);
    }
  });
  it('복합 질문은 복찌가 한 번에 답하고 여러 대화방에 보내지 않는다',()=>{
    const t=makeTurn('연애운이랑 금전운 둘 다 궁금해',today,undefined,2);
    expect(t.sender).toBe(-1);
    expect(t.reply.text).toContain('연애운');
    expect(t.reply.text).toContain('금전운');
    expect(unreadReplies([t]).size).toBe(1);
    expect(makeTurn('종합운은?',today).sender).toBe(-1);
    expect(makeTurn('내일 운세는?',today).sender).toBe(-1);
    expect(makeTurn('내일 연애운은?',today).sender).toBe(0);
    expect(makeTurn('남자친구랑 데이트할까?',today).sender).toBe(0);
  });
  it('같은 방을 읽으면 그 방의 말풍선만 사라지고 동기화 후에도 되살아나지 않는다',()=>{
    const a=makeTurn('고백할까?',today),b=makeTurn('금전운',today),c=makeTurn('썸은?',today);
    const history=[a,b,c];
    expect(unreadReplies(history).get(0)?.id).toBe(c.id);
    const read=markSeen({...emptyData(),history},0);
    for(const items of [read.history,joinHistory(read.history,history),joinHistory(history,read.history)]){
      expect([...unreadReplies(items).keys()]).toEqual([1]);
    }
  });
});
