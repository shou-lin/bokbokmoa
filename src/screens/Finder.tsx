import { useMemo, useState } from 'react';
import { addDays, fmt, type YMD, WEEKDAYS } from '../fortune/date';
import { fieldScore, KINDS, KIND_FIELDS, maxDeadline, quickDeadline, RANGES, planDates, searchDays, type Range, type WeekdayAnswer, type WeekendChoice } from '../fortune/finder';
import type { Saju } from '../fortune/personal';
import { type DayResult, type Field, scoreRange } from '../fortune/score';
import type { Kind, Schedule } from '../storage';
import { PixelIcon } from '../pixel';
import { josa, leadRule, GuestScheduleNote, SavedNote, ScoreLine, Segmented, Sheet, shortName } from '../ui';

const label = (d: DayResult) => `${d.info.date.month}/${d.info.date.day} ${WEEKDAYS[d.info.weekday]}`;

export function Finder({ openDate, hidden, today, me, schedules, signedIn, onHighlight, onSave, onExport }: { openDate: (date: YMD, field: Field, showDetail?: boolean) => void; hidden: boolean; today: YMD; me?: Saju; schedules: Schedule[]; signedIn: boolean; onHighlight: (dates: Set<string>) => void; onSave: (s: Omit<Schedule, 'id' | 'createdAt'>) => Schedule; onExport: (s: Schedule) => void }) {
  const [kind, setKind] = useState<Kind>('기타');
  const [range, setRange] = useState<Range | ''>('이번 달');
  const [deadline, setDeadline] = useState(() => quickDeadline(today, '이번 달'));
  const [weekend, setWeekend] = useState<WeekendChoice>('무관');
  const [consent, setConsent] = useState<WeekdayAnswer>('pending');
  const [excluded, setExcluded] = useState<string[]>([]);
  const [shown, setShown] = useState(false);
  const [pick, setPick] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [savedId, setSavedId] = useState<string | null>(null);
  const saved = schedules.find((s) => s.id === savedId) ?? null;

  const fields = KIND_FIELDS[kind];
  const max = maxDeadline(today);
  const n = searchDays(today, deadline);
  const end = addDays(today, Math.max(0, n - 1));
  const rangeDays = useMemo(() => scoreRange(today, n, me), [today, n, me]);
  const { days, top, avoid, avg, ask } = useMemo(
    () => planDates(rangeDays, fields, weekend, excluded, consent),
    [rangeDays, fields, weekend, excluded, consent],
  );
  function answerWeekdays(next: WeekdayAnswer) {
    setConsent(next);
    const updated = planDates(rangeDays, fields, weekend, excluded, next);
    onHighlight(new Set(updated.days.map(d => fmt(d.info.date))));
    setPick(null);
  }
  function resetResults() {
    setConsent('pending');
    setShown(false);
    setPick(null);
    setSavedId(null);
    setTitle('');
    onHighlight(new Set());
  }
  const reason = (d: DayResult, sign: 1 | -1) => leadRule(d.sources.flatMap((s) => s.rules).filter((r) => fields.some((f) => sign * (r.signals[f] ?? 0) > 0)));

  // 조건 · TOP 3 · 피할 날을 세 장으로 나눈다. 한 칸 화면에서는 조건 → 결과 순서로 한 장씩, 넓은 화면에서는 나란히 보인다
  return (
    <div className="columns cols-finder" hidden={hidden} data-shown={shown || undefined}>
      <h1 className="sr-only">좋은 날 찾기</h1>
      <Sheet className="p-cond">
        <button type="button" className="btn secondary" onClick={()=>openDate(today, fields[0], false)}>달력에서 직접 고르기</button>
        <h2 className="h-display">어떤 일이 있나요?</h2>
        <Segmented label="일 종류" options={KINDS} value={kind} onChange={(next) => { resetResults(); setKind(next); }} />
        <p className="h-note">{kind === '기타' ? '약속·여행·시험 등 일상 일정은 종합 점수로 골라요' : `${kind.replace('/', '·')}${josa(kind, '은', '는')} ${fields.join('·')} 점수로 골라요`}</p>
        <h2 className="h-display">언제까지 찾아볼까요?</h2>
        <Segmented label="기한" options={RANGES} value={range} onChange={(next) => {
          if (!next) return;
          resetResults();
          setRange(next);
          setDeadline(quickDeadline(today, next));
        }} />
        <p className="h-note" role="status">
          {max < fmt(today) ? '2027년까지의 운세 자료만 있어 검색할 수 없어요.'
            : n ? `오늘부터 마감일까지 ${n}일 · 최대 ${max}까지`
            : `${fmt(today)}부터 ${max} 사이의 날짜를 골라 주세요.`}
        </p>
        <div className="group">
          <label className="row">
            <span className="grow">마감일</span>
            <input type="date" required min={fmt(today)} max={max} value={deadline} aria-invalid={!n}
              onChange={(e) => { resetResults(); setRange(''); setDeadline(e.target.value); }} />
          </label>
          <label className="row">
            <span className="grow">제외일 추가</span>
            <input type="date" min={fmt(today)} max={deadline} disabled={!n}
              onChange={e => {
                const value = e.currentTarget.value;
                if (!value || !e.currentTarget.validity.valid) return;
                resetResults();
                setExcluded(list => [...new Set([...list, value])].sort());
                e.currentTarget.value = '';
              }} />
          </label>
          {excluded.map(value => <button key={value} className="mini-btn" type="button"
            onClick={()=>{resetResults();setExcluded(list=>list.filter(d=>d!==value));}}>{value} 제외 취소 ×</button>)}
        </div>
        <Segmented label="주말 조건" options={['무관','주말 선호','주말만'] as const} value={weekend}
          onChange={v=>{resetResults();setWeekend(v)}}/>
        <p className="h-note">주말 선호는 후보가 적을 때 평일도 확인할지 물어봐요. 주말만 보기는 평일을 제외해요.</p>
        <button
          className="btn primary"
          type="button"
          disabled={!n}
          onClick={() => {
            onHighlight(new Set(days.map((d) => fmt(d.info.date))));
            setShown(true);
            setPick(null);
            setSavedId(null);
          }}
        >
          좋은 날 찾기
        </button>
      </Sheet>
      <Sheet className="p-top">
        {!shown && (
          <div className="empty-note">
            <PixelIcon name="star" size={4} />
            <p className="h-body">일 종류와 기한을 고르고 '좋은 날 찾기'를 누르면 여기에 TOP 3가 나와요</p>
          </div>
        )}
        {shown && (
          <>
            <h2 className="h-display">{kind === '기타' ? '좋은 날' : `${kind}하기 좋은 날`.replace('개업/투자하기', '개업·투자하기')}</h2>
            <p className="h-note">
              {today.month}월 {today.day}일 ~ {end.month}월 {end.day}일 · {fields.join('·')} 점수 기준{weekend !== '무관' ? (consent === 'accept' ? ' · 평일 포함' : ' · 주말만') : ''}
            </p>
            {ask && <div className="group">
              <p className="h-body">주말 후보가 {top.length}개예요. 제외일은 그대로 두고 평일도 찾아볼까요?</p>
              <button className="btn secondary" onClick={()=>answerWeekdays('accept')}>평일도 찾아줘</button>
              <button className="mini-btn" onClick={()=>answerWeekdays('decline')}>주말만 유지</button>
            </div>}
            {top.length === 0 && <p className="h-body">조건에 맞는 날이 없어요. 기한을 늘려 보세요.</p>}
            {top.length > 0 && <p className="h-note">이 기간 평균 {avg}점</p>}
            {top[0] && <button type="button" className="mini-btn" onClick={()=>openDate(top[0].info.date, fields[0], false)}>달력에 검색일 표시하기</button>}
            {top.map((d, i) => {
              const lr = reason(d, 1);
              const key = fmt(d.info.date);
              const diff = fieldScore(d, fields) - avg;
              return (
                <div key={key}>
                  <button type="button" className="pick-row" aria-expanded={pick === key} onClick={() => setPick(pick === key ? null : key)}>
                    <ScoreLine average label={`${i + 1}. ${label(d)} ${lr ? shortName(lr.name) : ''}`} value={fieldScore(d, fields)} />
                    <span className="h-note">
                      {i === 0 ? '이 기간 최고 · ' : ''}
                      {diff === 0 ? '평균 수준' : `평균보다 ${Math.abs(diff)}점 ${diff > 0 ? '높음' : '낮음'}`}
                    </span>
                  </button>
                  {pick === key && <button type="button" className="mini-btn" onClick={()=>openDate(d.info.date,fields[0])}>달력에서 근거 보기</button>}
              {pick === key && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!title.trim()) return;
                        setSavedId(onSave({ title: title.trim(), date: key, kind }).id);
                        setPick(null);
                        setTitle('');
                      }}
                    >
                      <div className="group">
                        <label className="row">
                          <span className="grow">{key.slice(5).replace('-', '/')} 일정 이름</span>
                          <input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="예: 주말 나들이" style={{ font: 'inherit', border: 0, textAlign: 'right', minWidth: 0 }} />
                        </label>
                      </div>
                      {!signedIn && <GuestScheduleNote />}
                      <button className="btn primary" type="submit" disabled={!title.trim()}>
                        일정으로 저장
                      </button>
                    </form>
                  )}
                </div>
              );
            })}
            {top.length > 0 && !pick && !saved && <p className="h-note">날짜를 누르면 일정으로 저장할 수 있어요</p>}
            <SavedNote saved={saved} onExport={onExport} />
            <button className="btn secondary narrow-only" type="button" onClick={resetResults}>
              조건 다시 고르기
            </button>
          </>
        )}
      </Sheet>
      <Sheet className="p-avoid">
        <h2 className="h-display">피할 날</h2>
        {!shown && <p className="h-note">TOP 3를 찾으면 같은 기간에 피할 날도 함께 보여요</p>}
        {shown && avoid.length === 0 && <p className="h-note">이 기간에는 특별히 피할 날이 없어요</p>}
        {shown && avoid.map((d) => {
          const lr = reason(d, -1);
          return <ScoreLine key={fmt(d.info.date)} average grade="조심" label={`${label(d)} ${lr ? shortName(lr.name) : '점수가 낮은 날'}`} value={fieldScore(d, fields)} />;
        })}
        <p className="ui-caption">운의 흐름이 좋은 날일 뿐, 결정은 직접 내려요.</p>
      </Sheet>
    </div>
  );
}
