// 프로포절 합격 기준 1·2를 에이전트 코드와 따로 확인한다.
// 요일은 Date로, 점수와 근거는 scoreDay로 다시 계산해 에이전트가 낸 값과 맞춘다.
import { describe, expect, it } from 'vitest';
import { type AgentReply, type AgentState, bansOf, decide, MAX_STEPS, newState, rangeOf, step } from './agent';
import { fmt, parseYMD, type YMD } from './date';
import { scoreDay, SOURCES } from './score';

const weekday = (d: YMD) => new Date(fmt(d) + 'T12:00:00Z').getUTCDay();

/** 사용자가 '응' 또는 '아니'로만 답한다고 보고 끝날 때까지 대화한다 */
function talk(today: YMD, first: string, answer = '응') {
  const replies: AgentReply[] = [];
  let r = step(undefined, first, today);
  replies.push(r);
  while (!r.done && replies.length < 6) {
    r = step(r.state, r.state.pending === 'range' ? '12월' : answer, today);
    replies.push(r);
  }
  return replies;
}

/** 필수 조건과 도구 값 일치를 확인한다 */
function checkDays(r: AgentReply, req: AgentState) {
  expect(r.days.length).toBeLessThanOrEqual(3);
  for (const d of r.days) {
    const date = fmt(d.info.date);
    expect(date >= r.state.start! && date <= r.state.end!).toBe(true);
    for (const b of req.bans) expect(d.info.date.day === b.day && (b.month === undefined || b.month === d.info.date.month)).toBe(false);
    if (r.state.weekendOnly) expect([0, 6]).toContain(weekday(d.info.date));
    const fresh = scoreDay(d.info.date);
    expect(d.average[r.field]).toBe(fresh.average[r.field]);
    expect(r.text).toContain(d.average[r.field] + '점');
    // 답장에 적힌 근거 규칙은 그날 실제로 적용된 규칙이어야 한다
    const names = fresh.sources.flatMap((s) => s.rules.filter(x=>x.signals[r.field]).map((x) => SOURCES[s.id].label+' '+x.name+((x.signals[r.field]??0)<0?' 감점':'')));
    const line = r.text.split('\n').find((l) => l.includes(d.info.date.month + '월 ' + d.info.date.day + '일') && l.includes('점 ('));
    const cited = /\((.*)\)/.exec(line ?? '')?.[1] ?? '';
    if (!names.length) expect(cited).toBe('해당 분야 가감점 없음');
    else for (const c of cited.split(', ')) expect(names).toContain(c);
  }
}

describe('합격 기준 1: 미리 정한 요청 10건', () => {
  const today = parseYMD('2026-12-01');
  const requests = [
    '12월에 이사하려고 해. 주말이면 좋겠고, 20일은 약속있어. 절대 안 돼.',
    '1월에 이사할 거야',
    '다음 달에 계약하려고',
    '12월 24일까지 이사해야 해. 10일은 안 돼',
    '2월에 주말 이사. 14일은 빼줘',
    '이번 달 개업하기 좋은 날',
    '3월에 이사하고 싶어. 1일, 2일은 못 해',
    '1월 15일까지 계약, 주말이면 좋겠어',
    '12월에 평일 이사',
    '4월 이사, 토요일이면 좋겠어',
  ];
  for (const q of requests) {
    it(q, () => {
      const replies = talk(today, q);
      const last = replies[replies.length - 1];
      expect(last.done).toBe(true);
      expect(last.days.length).toBeGreaterThan(0);
      checkDays(last, newState(q, today));
      const [lo,hi,ban,allowed] = [
        ['2026-12-01','2026-12-31',[20],[0,6]], ['2027-01-01','2027-01-31',[],[]],
        ['2027-01-01','2027-01-31',[],[]], ['2026-12-01','2026-12-24',[10],[]],
        ['2027-02-01','2027-02-28',[14],[0,6]], ['2026-12-01','2026-12-31',[],[]],
        ['2027-03-01','2027-03-31',[1,2],[]], ['2026-12-01','2027-01-15',[],[0,6]],
        ['2026-12-01','2026-12-31',[],[1,2,3,4,5]], ['2027-04-01','2027-04-30',[],[6]],
      ][requests.indexOf(q)] as [string,string,number[],number[]];
      for(const d of last.days){
        const iso=fmt(d.info.date);
        expect(iso>=lo&&iso<=hi&&!ban.includes(d.info.date.day)).toBe(true);
        if(allowed.length)expect(allowed).toContain(weekday(d.info.date));
      }
    });
  }

  it('예시 문장의 조건을 읽는다', () => {
    const s = newState('12월에 이사하려고 해. 주말이면 좋겠고, 20일은 약속있어. 절대 안 돼.', today);
    expect([s.field, s.start, s.end, s.weekendOnly]).toEqual(['이동', '2026-12-01', '2026-12-31', true]);
    expect(s.bans).toEqual([{ month: undefined, day: 20 }]);
  });
});

describe('합격 기준 2: 후보가 3개보다 적은 요청 5건', () => {
  const today = parseYMD('2026-12-18');
  const requests = [
    '12월 26일까지 주말에 이사하고 싶어. 19일은 안 돼',
    '12월 21일까지 주말 이사, 20일은 약속 있어',
    '12월 20일까지 주말에 이사. 19일, 20일은 안 돼',
    '12월 27일까지 주말 계약. 26일 27일은 빼줘',
    '12월 22일까지 주말 이사. 20일은 절대 안 돼',
  ];
  for (const q of requests) {
    it(q, () => {
      const bans = [[19],[20],[19,20],[26,27],[20]][requests.indexOf(q)].map(day=>({day}));
      const first = step(undefined, q, today);
      // 동의 전: 묻기만 하고, 원래 조건(주말)에 맞는 날만 보여 준다
      expect(first.state.pending).toBe('weekday');
      expect(first.days.length).toBeLessThan(3);
      for (const d of first.days) expect([0, 6]).toContain(weekday(d.info.date));

      // 거절: 처음 목록 그대로
      const no = step(first.state, '아니', today);
      expect(no.done).toBe(true);
      expect(no.days.map((d) => fmt(d.info.date))).toEqual(first.days.map((d) => fmt(d.info.date)));

      // 동의: 평일까지 찾지만 빼 달라고 한 날은 여전히 빠진다
      const yes = talk(today, q, '응').at(-1)!;
      expect(yes.days.length).toBeGreaterThan(0);
      expect(yes.state.weekendOnly).toBe(false);
      for (const d of yes.days) for (const b of bans) expect(d.info.date.day).not.toBe(b.day);
      checkDays(yes, newState(q, today));
    });
  }
});

describe('판단 규칙', () => {
  const today = parseYMD('2026-12-01');

  it('기간이 없으면 찾기 전에 되묻고, 답을 받으면 추천한다', () => {
    const r = step(undefined, '이사하고 싶어', today);
    expect(r.state.pending).toBe('range');
    expect(r.days).toEqual([]);
    const r2 = step(r.state, '1월', today);
    expect(r2.done).toBe(true);
    expect(r2.state.start).toBe('2027-01-01');
  });

  it('8단계가 되면 멈춘다', () => {
    expect(decide({ ...newState('12월 이사', today), steps: MAX_STEPS })).toBe('stop');
  });

  it('기간 표현을 읽는다', () => {
    expect(rangeOf('1월 10일까지', today)).toEqual({ start: '2026-12-01', end: '2027-01-10' });
    expect(rangeOf('다음 달', today)).toEqual({ start: '2027-01-01', end: '2027-01-31' });
    expect(rangeOf('이사하고 싶어', today)).toBeUndefined();
  });

  it('제외일과 기한을 구분한다', () => {
    expect(bansOf('12월 24일까지 이사해야 해. 10일은 안 돼')).toEqual([{ month: undefined, day: 10 }]);
    expect(bansOf('12월 24일, 25일은 빼줘')).toEqual([{ month: 12, day: 24 }, { month: 12, day: 25 }]);
  });
});
