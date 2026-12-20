// 이사 날짜를 함께 고르는 에이전트 (Project 2 프로포절).
// 목표: 사용자 조건에 맞는 날을 최대 3개 추천한다.
// 매 단계마다 상태를 보고(observe) 다음 행동을 고르고(decide) 실행한다(act). 질문하거나 추천하면 그 차례를 끝낸다.
// 점수와 근거는 모두 규칙 계산기(scoreRange)의 값만 쓴다.
import { addDays, fmt, parseYMD, WEEKDAYS, weekdayOf, type YMD } from './date';
import { maxDeadline, rankDays } from './finder';
import type { Saju } from './personal';
import { type DayResult, type Field, scoreRange, SOURCES } from './score';

export const MAX_STEPS = 8;
const WANT = 3;

export type Ban = { month?: number; day: number };
export type Pending = 'range' | 'weekday' | 'extend';
export type Action = 'ask-range' | 'search' | 'explain' | 'ask-weekday' | 'ask-extend' | 'recommend' | 'stop';
export const ACTION_LABEL: Record<Action, string> = {
  'ask-range': '기간 되묻기', search: '점수 조회', explain: '비슷한 날 비교', 'ask-weekday': '평일 확장 묻기',
  'ask-extend': '기간 연장 묻기', recommend: '추천', stop: '멈춤',
};

export interface AgentState {
  field: Field;
  /** 검색 기간 (YYYY-MM-DD). 모르면 undefined */
  start?: string;
  end?: string;
  weekendOnly: boolean;
  required: boolean;
  weekday?: '토요일'|'일요일'|'평일';
  /** 절대 추천하면 안 되는 날 */
  bans: Ban[];
  pending?: Pending;
  /** 사용자가 조건 완화를 거절했다 */
  declined: boolean;
  askedWeekday: boolean;
  askedExtend: boolean;
  found?: DayResult[];
  explained: boolean;
  steps: number;
}

export interface AgentReply {
  state: AgentState;
  field: Field;
  text: string;
  days: DayResult[];
  /** 데모·검증용: 이번 차례에 에이전트가 본 것과 고른 행동 */
  trace: string[];
  done: boolean;
}

// ---------- 문장 읽기 ----------

const squash = (s: string) => s.replace(/\s/g, '');
export const isYes = (t: string) => /^(응|어|네|예|좋아|그래|ㅇㅇ|웅|콜|오케이|ok|yes|찾아|봐줘|해줘)[.!?~]*$/i.test(squash(t));
export const isNo = (t: string) => /^(아니|아니요|싫|싫어|됐어|괜찮아|ㄴㄴ|no|안해|그냥|됐)[.!?~]*$/i.test(squash(t));

function fieldOf(t: string): Field {
  const q = squash(t);
  return /계약/.test(q) ? '계약' : /개업|투자|재물|돈|금전/.test(q) ? '재물' : '이동';
}

/** 'N월', '이번 달', '다음 달', 'M월 D일까지', 'D일까지'를 검색 기간으로 바꾼다. 오늘 이전은 잘라낸다. */
export function rangeOf(t: string, today: YMD): { start: string; end: string } | undefined {
  const q = squash(t);
  const monthRange = (year: number, month: number) => {
    const first = { year, month, day: 1 };
    const last = addDays({ year, month: month + 1, day: 1 }, -1);
    const s = fmt(first) < fmt(today) ? today : first;
    return { start: fmt(s), end: fmt(last) };
  };
  const until = /(?:(\d{1,2})월)?(\d{1,2})일까지/.exec(q);
  if (until) {
    const month = until[1] ? +until[1] : today.month;
    const year = month < today.month ? today.year + 1 : today.year;
    const end = { year, month, day: +until[2] };
    if (fmt(addDays(end,0)) !== fmt(end) || fmt(end) < fmt(today)) return;
    return { start: fmt(today), end: fmt(end) };
  }
  if (/이번달/.test(q)) return monthRange(today.year, today.month);
  if (/다음달/.test(q)) {
    const n = addDays({ ...today, month: today.month + 1, day: 1 }, 0);
    return monthRange(n.year, n.month);
  }
  const m = /(\d{1,2})월(?!\d{1,2}일)/.exec(q);
  if (m && +m[1] >= 1 && +m[1] <= 12) {
    const month = +m[1];
    return monthRange(month < today.month ? today.year + 1 : today.year, month);
  }
  return undefined;
}

const BAN_WORDS = /안돼|안되|안됨|못|빼|제외|피해|약속|일정있|불가|절대/;

/** '20일은 약속있어', '12월 24일, 25일은 빼줘'처럼 부정어가 있는 문장의 날짜를 모은다. '까지'가 붙은 날짜는 기한이라 뺀다. */
export function bansOf(t: string): Ban[] {
  const out: Ban[] = [];
  for (const sentence of t.split(/[.!?\n]/)) {
    if (!BAN_WORDS.test(squash(sentence))) continue;
    let month: number | undefined;
    for (const m of sentence.matchAll(/(?:(\d{1,2})월\s*)?(\d{1,2})일(\s*까지)?/g)) {
      if (m[1]) month = +m[1];
      if (!m[3]) out.push({ month, day: +m[2] });
    }
  }
  return out;
}

export function newState(text: string, today: YMD): AgentState {
  const range = rangeOf(text, today);
  const q = squash(text);
  return {
    field: fieldOf(text),
    start: range?.start,
    end: range?.end,
    weekendOnly: /주말|토요일|일요일|토일/.test(q) && !/평일만/.test(q),
    required: /(?:주말|토요일|일요일)(?:에)?만|평일(?:은|엔)?(?:불가|안돼|안되|못)|(?:무조건|반드시)(?:주말|토요일|일요일)/.test(q),
    weekday: /토요일/.test(q)&&!/일요일/.test(q)?'토요일':/일요일/.test(q)&&!/토요일/.test(q)?'일요일':/평일/.test(q)&&!/주말/.test(q)?'평일':undefined,
    bans: bansOf(text),
    declined: false,
    askedWeekday: false,
    askedExtend: false,
    explained: false,
    steps: 0,
  };
}

// ---------- 관찰과 판단 ----------

const isBanned = (d: YMD, bans: Ban[]) => bans.some((b) => b.day === d.day && (b.month === undefined || b.month === d.month));
const isWeekend = (d: YMD) => [0, 6].includes(weekdayOf(d));
const close = (found: DayResult[], f: Field) => found.length >= 2 && Math.abs(found[0].average[f] - found[1].average[f]) <= 2;

/** 상태만 보고 다음 행동을 고른다. 순수 함수라 테스트로 고정할 수 있다. */
export function decide(s: AgentState): Action {
  if (s.steps >= MAX_STEPS-1) return 'stop';
  if (!s.start || !s.end) return 'ask-range';
  if (!s.found) return 'search';
  const n = s.found.length;
  if (n >= WANT || s.declined) return close(s.found, s.field) && !s.explained ? 'explain' : 'recommend';
  if (s.weekendOnly && !s.required && !s.askedWeekday) return 'ask-weekday';
  if (n === 0 && !s.askedExtend && s.end < maxDeadline(parseYMD(s.start))) return 'ask-extend';
  return close(s.found, s.field) && !s.explained ? 'explain' : 'recommend';
}

// ---------- 행동 ----------

export const dayLabel = (d: YMD) => d.month + '월 ' + d.day + '일 ' + WEEKDAYS[weekdayOf(d)] + '요일';

/** 이 분야 점수를 올린 규칙 중 가장 센 것 두 개 */
export function reasonOf(d: DayResult, f: Field) {
  const rules = d.sources.flatMap((s) => s.rules.map((r) => ({ r, flag: SOURCES[s.id].label })))
    .filter(({ r }) => (r.signals[f] ?? 0) > 0)
    .sort((a, b) => (b.r.signals[f] ?? 0) - (a.r.signals[f] ?? 0));
  if (rules.length) return rules.slice(0, 2).map(({ r, flag }) => flag + ' ' + r.name).join(', ');
  const penalty=d.sources.flatMap(s=>s.rules.filter(r=>(r.signals[f]??0)<0).map(r=>SOURCES[s.id].label+' '+r.name));
  return penalty[0] ? penalty[0]+' 감점' : '해당 분야 가감점 없음';
}

function search(s: AgentState, today: YMD, me?: Saju) {
  const limit = maxDeadline(today);
  const end = s.end! > limit ? limit : s.end!;
  const start = parseYMD(s.start!);
  const n = Math.round((Date.parse(end) - Date.parse(s.start!)) / 86400000) + 1;
  const days = n > 0 ? scoreRange(start, n, me) : [];
  const ok = days.filter(({info}) => {
    if (isBanned(info.date,s.bans)) return false;
    if (s.weekday==='평일') return !isWeekend(info.date);
    if (s.weekday) return WEEKDAYS[info.weekday]+'요일'===s.weekday;
    return !s.weekendOnly || isWeekend(info.date);
  });
  return rankDays(ok, [s.field]).top;
}

function conditions(s: AgentState) {
  const parts = [s.start + ' ~ ' + s.end, s.weekday ?? (s.weekendOnly ? (s.required?'주말 필수':'주말 선호') : '평일 포함')];
  if (s.bans.length) parts.push('제외: ' + s.bans.map((b) => (b.month ? b.month + '월 ' : '') + b.day + '일').join(', '));
  return '조건 ' + parts.join(' · ');
}

const listText = (found: DayResult[], f: Field) =>
  found.map((d) => '• ' + dayLabel(d.info.date) + ' ' + d.average[f] + '점 (' + reasonOf(d, f) + ')').join('\n');

// ---------- 한 차례 실행 ----------

/** 사용자 말 한 번을 받아 질문이나 추천이 나올 때까지 관찰→판단→행동을 반복한다. */
export function step(prev: AgentState | undefined, text: string, today: YMD, me?: Saju): AgentReply {
  let s: AgentState;
  const trace: string[] = [];
  if (prev?.pending === 'range' && rangeOf(text, today)) {
    const change=/주말|토요일|일요일|평일/.test(text)?newState(text,today):prev;
    s = { ...prev, ...rangeOf(text, today)!, weekendOnly:change.weekendOnly, required:change.required,weekday:change.weekday,bans: [...prev.bans, ...bansOf(text)], pending: undefined };
    trace.push('관찰: 기간 답을 받음');
  } else if (prev?.pending === 'weekday' && (isYes(text) || isNo(text))) {
    s = isYes(text) ? { ...prev, weekendOnly: false, weekday:undefined, found: undefined, pending: undefined } : { ...prev, declined: true, pending: undefined };
    trace.push('관찰: 평일 확장에 ' + (isYes(text) ? '동의' : '거절'));
  } else if (prev?.pending === 'extend' && (isYes(text) || isNo(text))) {
    const longer = [fmt(addDays(parseYMD(prev.end!),30)),maxDeadline(today)].sort()[0];
    s = isYes(text) ? { ...prev, end: longer, found: undefined, pending: undefined } : { ...prev, declined: true, pending: undefined };
    trace.push('관찰: 기간 연장에 ' + (isYes(text) ? '동의' : '거절'));
  } else if(prev?.pending){
    const prompt=prev.pending==='range'?'기간을 다시 알려 주세요. 예를 들면 “12월 24일까지”처럼요.':'기존 조건을 유지하고 있어요. 응 또는 아니로 답해 주세요.';
    return {state:prev,field:prev.field,text:prompt,days:prev.found??[],trace:['조건 유지'],done:false};
  } else {
    s = newState(text, today);
    trace.push('관찰: 새 요청 · ' + s.field + (s.weekendOnly ? ' · 주말 선호' : '') + (s.bans.length ? ' · 제외일 ' + s.bans.length + '개' : ''));
  }

  const notes: string[] = [];
  for (;;) {
    const action = decide(s);
    s = { ...s, steps: Math.min(MAX_STEPS,s.steps + 1) };
    trace.push(s.steps + '. 행동: ' + ACTION_LABEL[action]);
    const reply = (text: string, days: DayResult[], done: boolean, pending?: Pending): AgentReply =>
      ({ state: { ...s, pending }, field: s.field, text: [...notes, text].join('\n'), days, trace, done });

    switch (action) {
      case 'ask-range':
        return reply('언제까지 찾아볼까요? "12월"이나 "1월 10일까지"처럼 알려 주세요.', [], false, 'range');
      case 'search':
        try {
          s = { ...s, found: search(s, today, me), askedExtend:s.askedExtend||s.end!>=maxDeadline(today) };
        } catch {
          trace.push('조회 실패');
          return reply('점수를 확인할 수 없어 추천을 멈췄어요. 기간을 확인하고 다시 시도해 주세요.',[],true);
        }
        trace.push('   관찰: 후보 ' + s.found!.length + '개');
        if (s.end! > maxDeadline(today)) notes.push('운세 표가 ' + maxDeadline(today) + '까지라 그날까지만 찾았어요.');
        continue;
      case 'explain': {
        const [a, b] = s.found!;
        notes.push(dayLabel(a.info.date) + '과 ' + dayLabel(b.info.date) + '은 점수가 비슷해요. '
          + '앞의 날은 ' + reasonOf(a, s.field) + ', 뒤의 날은 ' + reasonOf(b, s.field) + ' 덕분이에요.');
        s = { ...s, explained: true };
        continue;
      }
      case 'ask-weekday':
        s = { ...s, askedWeekday: true };
        return reply(conditions(s) + '\n'
          + (s.found!.length ? (s.weekday??'주말')+' 중에는 ' + s.found!.length + '개만 찾았어요.\n' + listText(s.found!, s.field) : '조건에 맞는 날이 없어요.')
          + '\n'+(s.weekday?'다른 요일도 찾아볼까요?':'평일까지 찾아볼까요?')+' (응 / 아니)', s.found!, false, 'weekday');
      case 'ask-extend':
        s = { ...s, askedExtend: true };
        return reply(conditions(s) + '\n이 기간에는 맞는 날이 없어요. 기간을 최대 30일 늘려 볼까요? (응 / 아니)', [], false, 'extend');
      case 'recommend':
        if (!s.found!.length) return reply(conditions(s) + '\n조건에 맞는 날을 찾지 못했어요. 조건을 바꿔서 다시 말해 주세요.', [], true);
        return reply(conditions(s) + '\n추천 날짜예요. 누르면 근거 카드가 열려요.\n' + listText(s.found!, s.field), s.found!, true);
      case 'stop':
        return reply('여기서 멈출게요. 지금까지 확인한 날짜만 보여 드려요.' + (s.found?.length ? '\n' + listText(s.found, s.field) : ''), s.found ?? [], true);
    }
  }
}
