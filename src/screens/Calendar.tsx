import { type KeyboardEvent, useEffect, useRef } from 'react';
import { CalendarIntro } from './CalendarIntro';
import { BokIcon } from './BokIcon';
import { monthLeader, dayReading } from '../fortune/month';
import { WEEKDAYS, addDays, fmt, parseYMD, type YMD } from '../fortune/date';
import type { Saju } from '../fortune/personal';
import { FIELDS } from '../fortune/rules';
import { type Field, gradeOfAverage, scoreDay, SOURCES } from '../fortune/score';
import type { Schedule } from '../storage';
import { leadRule, Segmented, shortName } from '../ui';

export type Mode = '일반' | '나';

const gradeClass = { 좋음: 'good', 보통: '', 조심: 'careful' } as const;

export function Calendar(props: {
  showIntro?: boolean;
  month: { year: number; month: number };
  onMonth: (m: { year: number; month: number }) => void;
  today: YMD;
  selected: YMD;
  /** open이 false면 고르기만 하고 시트는 열지 않는다 (화살표 키 이동) */
  onSelect: (d: YMD, open?: boolean) => void;
  field: Field;
  onField: (f: Field) => void;
  mode: Mode;
  onMode: (m: Mode) => void;
  me?: Saju;
  schedules: Schedule[];
  highlight: Set<string>;
  onClear: () => void;
}) {
  const { month, today, selected, field, mode, me } = props;
  const first: YMD = { ...month, day: 1 };
  const lead = new Date(Date.UTC(month.year, month.month - 1, 1)).getUTCDay();
  const days = new Date(Date.UTC(month.year, month.month, 0)).getUTCDate();
  const scheduled = new Set(props.schedules.map((s) => s.date));
  const who = mode === '나' ? me : undefined;
  const results = Array.from({ length: days }, (_, i) => scoreDay(addDays(first, i), who));
  const bok = !!document.documentElement.dataset.bok;
  const best = bok && !props.highlight.size && monthLeader(results, field, today);
  const hasSchedules = results.some(r => scheduled.has(fmt(r.info.date)));
  const currentMonth = month.year === today.year && month.month === today.month;
  const pick = results.find(r => fmt(r.info.date) === fmt(selected));
  const events = props.schedules.filter(s => s.date === fmt(selected));
  const count = (g: string) => results.filter((r) => gradeOfAverage(r.average[field]) === g).length;
  // 키보드로 들어올 칸: 고른 날 → 오늘 → 1일 중 이 달에 있는 것
  const inMonth = (d: YMD) => d.year === month.year && d.month === month.month;
  const focusKey = fmt(inMonth(selected) ? selected : inMonth(today) ? today : first);
  const grid = useRef<HTMLDivElement>(null);
  const moved = useRef(false);
  const card = useRef<HTMLButtonElement>(null);
  const revealReading = useRef(false);
  useEffect(() => {
    if (!revealReading.current) return;
    revealReading.current = false;
    card.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [selected]);
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    grid.current?.querySelector<HTMLElement>(`[data-date="${fmt(selected)}"]`)?.focus();
  }, [selected, month]);

  const shift = (n: number) => {
    const d = new Date(Date.UTC(month.year, month.month - 1 + n, 1));
    props.onMonth({ year: d.getUTCFullYear(), month: d.getUTCMonth() + 1 });
  };
  const onKey = (e: KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = addDays(inMonth(selected) ? selected : parseYMD(focusKey), step);
    if (!inMonth(next)) props.onMonth({ year: next.year, month: next.month });
    moved.current = true;
    props.onSelect(next, false);
  };

  return (
    <div className="calendar-panel">
      <div className="cal-head">
        <h2 className="h-display">
          {month.year}년 {month.month}월
        </h2>
        <div>
          <button type="button" aria-label="오늘로 돌아가기" style={{width:'auto',paddingInline:8,fontSize:14}} onClick={() => { props.onMonth({year:today.year,month:today.month}); props.onSelect(today,false); }}>오늘</button>
          <button type="button" aria-label="이전 달" onClick={() => shift(-1)}>{bok ? <BokIcon name="previous" size={19}/> : '‹'}</button>
          <button type="button" aria-label="다음 달" onClick={() => shift(1)}>{bok ? <BokIcon name="next" size={19}/> : '›'}</button>
        </div>
      </div>
      {props.showIntro && <CalendarIntro/>}
      {me && <Segmented label="점수 기준" options={['일반', '나'] as const} value={mode} onChange={props.onMode} />}
      <Segmented label="분야" options={FIELDS} value={field} onChange={props.onField} />
      {best && <button type="button" className="month-leader" onClick={() => props.onSelect(best.info.date)}>
        <BokIcon name="star" size={19}/>
        <span>{currentMonth && today.day > 1 ? '오늘부터 월말까지' : month.month+'월'} {field} 최고점</span>
        <b>{best.info.date.day}일({WEEKDAYS[best.info.weekday]}) · {best.average[field]}점</b>
        <BokIcon name="next" size={15}/>
      </button>}
      {props.highlight.size > 0 && (
        <div className="search-legend">
          <span className="h-note">좋은 날 찾기 · 검색한 {props.highlight.size}일</span>
          <button type="button" className="mini-btn" onClick={props.onClear}>표시 지우기</button>
        </div>
      )}
      <div ref={grid} className="cal-grid" role="group" aria-label={`${month.month}월 운세 달력, 화살표 키로 날짜 이동`} onKeyDown={onKey}>
        {['일', '월', '화', '수', '목', '금', '토'].map((w) => (
          <div key={w} className="cal-wd" aria-hidden="true">{w}</div>
        ))}
        {Array.from({ length: lead }, (_, i) => <div key={`e${i}`} />)}
        {results.map((r) => {
          const key = fmt(r.info.date);
          const v = r.average[field];
          const g = gradeOfAverage(v);
          const lr = !bok && leadRule(r.sources.filter((s) => s.id !== 'me').flatMap((s) => s.rules));
          const isSel = key === fmt(selected);
          const isToday = key === fmt(today);
          const cls = ['cal-cell', props.highlight.has(key) ? 'searched' : '', gradeClass[g], isToday ? 'today' : '', isSel ? 'selected' : ''].join(' ');
          const summary = `${r.info.date.month}/${r.info.date.day} 평균 ${v}점 (${g})` + r.sources.map((s) => ` · ${SOURCES[s.id].label} ${s.scores[field]}`).join('');
          const personal = who && (r.sources.some(src=>src.id==='me' && src.rules.some(rule=>rule.name.includes('생일'))) ? '생일' :
            r.sources.find(src=>src.id==='me')?.rules.some(rule=>rule.name.includes('띠')&&rule.name.includes('충')) ? '띠 충' : '');
          const spoken = (personal ? personal + ' · ' : '') + `${props.highlight.has(key) ? '검색 기간, ' : ''}${isToday ? '오늘, ' : ''}${summary}${bok ? ' · ' + dayReading(r,field) : ''}${scheduled.has(key) ? ' · 일정 있음' : ''}`;
          return (
            <button key={key} type="button" data-date={key} className={cls} title={summary} aria-label={spoken} aria-current={isToday ? 'date' : undefined} aria-pressed={isSel} tabIndex={key === focusKey ? 0 : -1} onClick={() => {
              revealReading.current = bok && !isSel;
              props.onSelect(r.info.date, !bok || isSel);
            }}>
              <span className="d">{r.info.date.day}</span>
              <span className="s">{v}{bok && '점'}</span>
              {(!bok || personal) && <span className="r">{personal || (lr ? shortName(lr.name) : '')}</span>}
              {scheduled.has(key) && <span className="star" aria-hidden="true">{document.documentElement.dataset.bok ? '' : '★'}</span>}
            </button>
          );
        })}
      </div>
      {bok ? <>
        <div className="month-key" aria-label="점수 범례">
          <span className="good">좋음 {count('좋음')}일</span>
          <span>보통 {count('보통')}일</span>
          <span className="careful">조심 {count('조심')}일</span>
          {hasSchedules && <span className="has-event">일정</span>}
        </div>
        {pick && <button type="button" ref={card} className="selected-day" aria-live="polite" onClick={() => props.onSelect(selected)}>
          <strong>{selected.month}월 {selected.day}일 ({WEEKDAYS[pick.info.weekday]})</strong>
          <b>{field} {pick.average[field]}점 · {gradeOfAverage(pick.average[field])}</b>
          <span className="day-reason">{dayReading(pick, field)}</span>
          {events.length > 0 && <small>일정 · {events[0].title}{events.length > 1 ? ' 외 ' + (events.length - 1) + '건' : ''}</small>}
          <span className="moon-date">음력 {pick.info.lunar.isLeapMonth ? '윤' : ''}{pick.info.lunar.month}월 {pick.info.lunar.day}일</span>
          <span className="day-more">자세히 보기 <BokIcon name="next" size={14}/></span>
        </button>}
      </> : <>
      <p className="h-body">
        좋은 날 {count('좋음')}일 · 조심할 날 {count('조심')}일
      </p>
      {/* 범례는 디자인마다 달라지는 표시를 그대로 그려 보여준다 */}
      <p className="h-note legend">
        <span className="cal-cell good">
          <span className="d">좋음</span>
        </span>
        <span className="cal-cell">
          <span className="d">보통</span>
        </span>
        <span className="cal-cell careful">
          <span className="d">조심</span>
        </span>
        <span className="cal-cell today">
          <span className="d">오늘</span>
        </span>
      </p>
      </>}
    </div>
  );
}
