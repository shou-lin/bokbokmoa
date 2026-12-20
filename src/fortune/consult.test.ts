import { describe,expect,it } from 'vitest';
import { consult,exampleMove } from './consult';
import { parseYMD,fmt } from './date';
import { buildIcs } from '../ics';
import { chatRequest,withReply } from './aiReply';
import { step,MAX_STEPS } from './agent';

const now=parseYMD('2026-12-18');
const ask=(q:string,prev?:ReturnType<typeof consult>)=>consult(q,now,undefined,-1,prev);
describe('복찌 대화와 일정 경계',()=>{
  it('동의와 거절을 분리하고, 사용자가 저장할 날짜를 선택할 때까지 일정은 바뀌지 않는다',()=>{
    const first=ask(exampleMove);
    const dates=(t:typeof first)=>t.reply.days.map(d=>fmt(d.date));
    expect(dates(first)).toEqual(['2026-12-19']);
    expect(dates(ask('아니',first))).toEqual(dates(first));
    const yes=ask('응',JSON.parse(JSON.stringify(first)));
    expect(dates(yes)).toHaveLength(3);
    expect(dates(yes)).not.toContain('2026-12-20');
    expect(yes.agent?.trace.join(' ')).toContain('점수 조회');
    expect(buildIcs({date:dates(yes)[0],title:'이사',id:'test'},'')).toContain('DTSTART;VALUE=DATE:'+dates(yes)[0].replaceAll('-',''));
  });
  it('주말 필수와 불가능한 날짜, 불명확한 응답을 보존한다',()=>{
    const first=ask('주말만 가능해. 20일은 빼고 이사하고 싶어');
    expect(first.agent?.pending?.pending).toBe('range');
    const strict=ask('12월 24일까지',first);
    expect(strict.agent?.pending).toBeUndefined();
    expect(strict.reply.days.map(d=>d.date.day)).toEqual([19]);
    expect(ask('어떻게?',ask(exampleMove)).agent?.pending?.pending).toBe('weekday');
    expect(ask('2월 31일까지 이사').agent?.pending?.pending).toBe('range');
  });
  it('0건이면 기간을 먼저 묻고 동의 후에도 주말만 유지한다',()=>{
    const zero=ask('12월 20일까지 주말만 이사 가능해. 19일과 20일은 안 돼');
    expect(zero.agent?.pending?.pending).toBe('extend');
    expect(ask('아니',zero).reply.days).toHaveLength(0);
    const yes=ask('응',zero);
    expect(yes.reply.days.length).toBeGreaterThan(0);
    for(const d of yes.reply.days)expect([0,6]).toContain(d.weekday);
  });
  it('8단계에서 조회를 멈춘다',()=>{
    const first=step(undefined,exampleMove,now);
    const last=step({...first.state,steps:MAX_STEPS-1},'아니',now);
    expect(last.state.steps).toBe(8);
    expect(last.text).toContain('멈출게요');
  });
  it('같은 방 최근 두 쌍만 전송하고 응답 실패 시 기본 답장을 유지한다',()=>{
    const t=ask('연애운'), other=ask('금전운');
    const history=[t,t,t,other].map(v=>({...v,unread:false}));
    expect(chatRequest(t,history).history.map(h=>h.question)).toEqual(['연애운','연애운']);
    expect(withReply(t,null)).toBe(t);
    expect(withReply(t,'반가워').source).toBe('ai');
  });
});
