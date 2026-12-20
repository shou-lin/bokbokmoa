import { useEffect, useRef, useState } from 'react';
import { fmt, WEEKDAYS, type YMD } from '../fortune/date';
import { scoreRange, SOURCES, type DayResult } from '../fortune/score';
import { Bokjji } from './Bokjji';
import active from '../assets/bokjji/active.svg?inline';
import inactive from '../assets/bokjji/inactive.svg?inline';
import { summaryOf } from '../ui';

const guideKey = 'bokbokmoa.guide.v1';
export function needsGuide() {
  try { return localStorage.getItem(guideKey) !== 'seen'; }
  catch { return true; }
}

export function Landscape({ day, miniature = false }: { day: DayResult; miniature?: boolean }) {
  const { month, day: date } = day.info.date;
  return (
    <svg className="landscape" viewBox="0 0 600 445" role="img" aria-hidden={miniature} aria-label={`${month}월 ${date}일 운세 ${day.average.종합}점`}>
      <defs>
        <pattern id="ridges" width="9" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(28)">
          <path d="M0 0V10" stroke="#f9f5e9" strokeWidth="1.5" opacity=".45" />
        </pattern>
        <pattern id="waves" width="46" height="18" patternUnits="userSpaceOnUse">
          <path d="M-23 18Q0 -12 23 18Q46 -12 69 18M-23 23Q0 -7 23 23Q46 -7 69 23" fill="none" stroke="#d6dacc" strokeWidth="1.2"/>
        </pattern>
        <g id="pine">
          <path d="M0 0 Q-4 -25 4 -62M0 -32L-18 -44M1 -23L23 -39" stroke="#203c34" strokeWidth="4" fill="none"/>
          <path d="M-26 -53C-29 -67 -11 -71 -8 -69Q5 -93 21 -69Q38 -69 33 -54Z M-45 -35Q-42 -52 -31 -49Q-17 -66 -6 -48Q4 -48 6 -36Z M4 -27Q1 -41 16 -42Q23 -55 36 -41Q49 -42 50 -29Z" fill="#203c34"/>
          <path d="M-17 -61L0 -56L-7 -66M0 -56L7 -68M0 -56L21 -63M-33 -42L-16 -38L-15 -47M11 -34L24 -30L32 -39" fill="none" stroke="#b8b28b" strokeWidth="1.2"/>
        </g>
      </defs>
      <circle cx="302" cy="202" r="187" fill="#cd4933"/>
      {!miniature && <g fill="#fff9ea" textAnchor="middle">
        <text x="302" y="101" fontSize="21" fontWeight="600">{month}월 {date}일 {WEEKDAYS[day.info.weekday]}요일</text>
        <text x="302" y="227" fontFamily="Georgia,serif" fontSize="145" letterSpacing="-8">{day.average.종합}</text>
        <text x="302" y="270" fontSize="18">종합 운세</text>
      </g>}
      <g stroke="#bc9150" strokeWidth="2" fill="none" strokeLinecap="round">
        <path d="M398 126H555Q577 126 576 109Q576 95 553 96Q548 72 523 75Q505 46 480 60Q463 67 462 86H433Q406 86 408 101Q408 114 426 114H539"/>
        <path d="M477 86Q481 64 502 75Q514 82 511 96H533M430 102H483M467 138H592"/>
        <path d="M10 225H163Q184 225 180 211Q178 200 156 201Q151 175 123 182Q99 147 75 179Q70 188 71 196H42Q22 196 22 207Q22 215 37 215H139M85 194Q89 174 106 187L116 201H137M1 236H96"/>
      </g>
      <g fill="#203c34">
        <path d="M52 101Q71 94 83 103Q92 84 118 82Q96 90 86 113Q73 102 52 101M104 131Q116 126 125 131Q134 117 147 118Q132 125 126 138Q115 130 104 131"/>
      </g>
      <path d="M0 349Q54 338 123 270Q150 240 176 267L242 317Q278 345 341 297L435 214Q457 193 477 221L600 334V430H0" fill="#aab6a2"/>
      <path d="M0 349Q54 338 123 270Q150 240 176 267L242 317Q278 345 341 297L435 214Q457 193 477 221L600 334V430H0" fill="url(#ridges)"/>
      <path d="M0 307Q52 274 104 310T203 309Q221 290 242 306L314 352Q339 372 370 332L431 270Q454 251 483 282L523 322L600 307V429H0" fill="#567665"/>
      <path d="M0 359H600V432H0Z" fill="#f5f0df"/>
      <path d="M0 362H600V432H0Z" fill="url(#waves)"/>
      <use href="#pine" transform="translate(69 350) scale(1.25)"/><use href="#pine" transform="translate(127 362) scale(.75)"/>
      <use href="#pine" transform="translate(531 343) scale(1.05)"/><use href="#pine" transform="translate(570 308) scale(.6)"/>
      <path d="M0 338Q68 303 146 357Q181 384 248 396H0ZM600 300Q550 305 511 341Q470 386 387 392H600Z" fill="#203c34"/>
      <path d="M24 356Q61 330 111 358M5 371Q70 339 138 376M491 371Q548 348 580 315M508 380Q570 353 605 320" stroke="#859782" strokeWidth="1.5" fill="none"/>
    </svg>
  );
}

export function Welcome({ today, enter, login, help, signedIn }: { signedIn: boolean; today: YMD; enter: (date: YMD) => void; login: () => void; help: (date: YMD) => void }) {
  const [index, setIndex] = useState(0);
  const days = scoreRange(today, 7);
  const day = days[index];
  return (
    <main className="welcome">
      <header>
        <strong className="brand">복복모아</strong>
        <button onClick={() => help(day.info.date)}>사용 방법</button>
        <button onClick={login}>{signedIn ? '내 계정' : '로그인'}</button>
      </header>
      <section className="welcome-main">
        <div className="welcome-copy">
          <h1>나에게 좋은 날,<br />달력에 <em>동그라미.</em></h1>
          <p>이번 주에 친구를 만난다면 언제가 좋을까요?<br />여러 나라의 길일과 내 사주를 함께 보고<br />기한 안에서 좋은 날을 골라보세요.</p>
          <button className="start" onClick={() => enter(day.info.date)}>{index === 0 ? '운세 달력 시작하기' : `${day.info.date.month}월 ${day.info.date.day}일 달력에서 보기`} <span aria-hidden="true">→</span></button>
          {!signedIn && <small>로그인 없이도 볼 수 있어요.</small>}
        </div>
        <div className="almanac">
          <Landscape day={day} />
          <p aria-live="polite">{index === 0 ? '오늘' : `${day.info.date.month}월 ${day.info.date.day}일`} · {summaryOf(day)}</p>
          <div className="week" role="group" aria-label="오늘부터 일주일 운세">
            {days.map((d,i) => <button key={fmt(d.info.date)} aria-label={`${d.info.date.month}월 ${d.info.date.day}일 ${d.average.종합}점`} aria-pressed={index === i} onClick={() => setIndex(i)}>
              {WEEKDAYS[d.info.weekday]}<b>{d.info.date.day}</b>
            </button>)}
          </div>
        </div>
      </section>
      <footer><span>복복모아 · 운세 달력</span>운세는 재미로만 참고해 주세요.</footer>
    </main>
  );
}

const steps = [
  ['오늘의 점수를 읽어요', '홈에서 오늘의 점수와 함께', '어떤 기준이 영향을 줬는지 확인해요.'],
  ['나들이 갈 날을 골라 봐요', '종합점수가 높은 날과 다를 수 있어요.', '달력에서 이동을 눌러 날짜를 비교해요.'],
  ['좋은 날을 일정에 담아요', '좋은 날에서 기한을 정하고 일정을 추가해요.', '다른 기기에서도 보려면 먼저 로그인하세요.'],
];

type GuideProps = { today: YMD; signedIn: boolean; back: () => void; finish: () => void };

export function Guide({ today, signedIn, back, finish }: GuideProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const drag = useRef<{x: number; y: number; id: number} | null>(null);
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState(1);
  const days = scoreRange(today, 7);
  const first = days[0];
  const best = days.reduce((a,b) => a.average.이동 >= b.average.이동 ? a : b);
  const date = best.info.date;
  const when = (d: YMD) => d.month + '월 ' + d.day + '일';
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  const advance = (delta: number) => {
    const next = step + delta;
    if (next < 0) return back();
    if (next >= steps.length) {
      try { localStorage.setItem(guideKey, 'seen'); } catch { /* 비공개 모드 */ }
      finish();
      return;
    }
    setDirection(delta);
    setStep(next);
  };
  const skip = () => advance(steps.length);
  return (
    <dialog ref={ref} className="guide" aria-labelledby="guide-title"
      onCancel={skip} onKeyDown={e => {
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault();
          if (!e.repeat) advance(e.key === 'ArrowLeft' ? -1 : 1);
        }
      }}>
      <div className="guide-page">
        <header><strong>복복모아</strong><button onClick={skip}>건너뛰기</button></header>
        <div className="guide-body"
          onPointerDown={e => {
            if (!e.isPrimary || e.button !== 0) return;
            drag.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerCancel={() => { drag.current = null; }}
          onPointerUp={e => {
            const start = drag.current;
            if (!start || start.id !== e.pointerId) return;
            drag.current = null;
            const dx = e.clientX - start.x;
            if (Math.abs(dx) > Math.max(44, Math.abs(e.clientY - start.y) * 1.5)) advance(dx < 0 ? 1 : -1);
          }}>
          <div className="guide-progress">사용 방법　{step + 1} / {steps.length}{signedIn && ' · 일반 운세 예시'}</div>
          <Bokjji />
          <div key={step} className={direction > 0 ? 'slide' : 'slide reverse'}>
            <section className="guide-art" aria-label="일반 운세 예시">
              {step === 0 ? <>
                <b>{when(today)} · 종합 운세</b>
                <strong>{first.average.종합}점</strong>
                <div className="guide-sources">{first.sources.map(s =>
                  <span key={s.id}>{SOURCES[s.id].label} {s.scores.종합}</span>)}</div>
                <small>각 점수의 평균을 반올림했어요.</small>
              </> : step === 1 ? <>
                <b>{today.month}월{days[6].info.date.month !== today.month && ' ~ ' + days[6].info.date.month + '월'} · 나들이에 참고할 이동 점수</b>
                <div className="week">{days.map(d =>
                  <span key={fmt(d.info.date)} className={best === d ? 'best' : ''}>
                    {best === d && <span className="sr-only">추천일 </span>}
                    {WEEKDAYS[d.info.weekday]}<b>{d.info.date.day}</b><em>{d.average.이동}<span className="sr-only">점</span></em>
                  </span>)}</div>
              </> : <>
                <b>일정 예시</b>
                <strong className="guide-date">{when(date)} {WEEKDAYS[best.info.weekday]}요일</strong>
                <strong className="guide-event">친구와 나들이</strong>
                <b>이동 {best.average.이동}점 · 종합 {best.average.종합}점</b>
              </>}
            </section>
            <h2 id="guide-title">{steps[step][0]}</h2>
            <p>{steps[step][1]}<br />{step === 2 && signedIn ? '저장한 일정은 홈과 달력에서 확인해요.' : steps[step][2]}</p>
          </div>
          <div className="guide-dots" aria-hidden="true">{steps.map(([title],i) =>
            <img key={title} aria-current={i === step ? "step" : undefined} alt="" src={i === step ? active : inactive} draggable={false} />)}</div>
        </div>
        <footer><button onClick={() => advance(-1)}>이전</button>
          <button className="start" onClick={() => advance(1)}>{step === steps.length - 1 ? '시작하기' : '다음'}</button>
        </footer>
        <small>옆으로 밀거나 방향키로 넘기기</small>
        <span className="sr-only" aria-live="polite">{step+1}단계. {steps[step][0]}</span>
      </div>
    </dialog>
  );
}
