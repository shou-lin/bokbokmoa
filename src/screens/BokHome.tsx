import { CalendarIntro } from './CalendarIntro';
import { useContext, useRef, useState } from 'react';
import { addDays, fmt, WEEKDAYS, type YMD } from '../fortune/date';
import { gradeOfAverage, scoreDay } from '../fortune/score';
import type { Saju } from '../fortune/personal';
import type { Schedule } from '../storage';
import { ContactPhoto, MailContext, Topic } from './Inbox';
import { contacts } from '../fortune/inbox';
import { BokStage } from './BokStage';
import brand from '../assets/bokjji/brand.png';
import { BokIcon } from './BokIcon';
import { dailyNote } from '../fortune/daily';
import { BokjjiChat } from './BokjjiChat';
import './bok-home.css';

type Tab = 'home' | 'calendar' | 'finder' | 'settings';
type Props = {
  unread: boolean; messages: () => void;
  today: YMD; me?: Saju; signedIn: boolean;
  go: (tab: Tab) => void; guide: () => void; week: () => void;
  openDate: React.ComponentProps<typeof BokjjiChat>['openDate'];
};
const steps = [
  ['앗, 내 복주머니…','다시 돌려줄래?'],
  ['어라, 이쪽이네?','조금만 더 오면 닿을 것 같은데…'],
  ['또 놓쳤어!','이번엔 진짜 잡을 거야.'],
  ['하나, 둘… 셋!','가슴 쪽으로 가져다줄래?'],
  ['잡았다, 장난꾸러기!','세 번까지는 봐준 거야.'],
  ['사실은 말이야…','너랑 노는 게 제일 재밌어!'],
] as const;
export function BokHome({today,unread,messages,me,signedIn,go,guide,week,openDate}:Props) {
  const box = useContext(MailContext);
  const pending = [...box.pending.values()].sort((a,b)=>b.createdAt-a.createdAt)[0]?.sender ?? box.list.find(m => !m.read)?.id ?? -1;
  const count = box.list.filter(m => !m.read).length + Number(box.unread);
  const [play,setPlay]=useState(-1);
  const menu=useRef<HTMLDialogElement>(null);
  const day=scoreDay(today,me);
  const score=day.average.종합;
  const note = dailyNote(day.info, me?.yearBranch);
  const grade = gradeOfAverage(score);
  const active=steps[play];
  return <main className="bk-home"><article>
    <header><strong><img width="32" height="32" src={brand} alt=""/>복복모아</strong>
      <button onClick={messages} aria-label={unread ? '복찌의 새 문자 ' + count + '개' : "복찌와 문자 보기"} className="bk-envelope" data-unread={unread || undefined}>
        <BokIcon name="envelope" />
      </button><button onClick={()=>menu.current?.showModal()}>더 보기</button>
    </header>
    <BokStage play={play} setPlay={setPlay} />
    <section className="bk-body" aria-live="polite">
      {active?<><h1>{active[0]}</h1><p>{active[1]}</p>
        {play<4&&<button className="primary" onClick={()=>setPlay(4)}>복주머니 돌려주기</button>}
        {play===4&&<button type="button" className="primary" onClick={()=>setPlay(5)}>다음 이야기</button>}
        {play===5&&<button className="primary" onClick={()=>setPlay(0)}>한 번 더 놀기</button>}
        <button onClick={()=>setPlay(-1)}>홈으로 돌아가기</button></>:
        <>{unread ? <button className="sms-alert" onClick={() => box.open(pending)}>
            <ContactPhoto id={pending}/>
            <span><b>{contacts[pending]?.name ?? '복찌'}</b><small>{box.pending.get(pending)?.reply.text.slice(0,32)??('오늘의 '+(contacts[pending]?.label??'운세')+' 문자야. 열어 볼래?')}</small></span>
            <span className="sms-count" aria-label="읽지 않은 메시지">{count}</span>
          </button> : <>
            <p className="day-label">{today.month}월 {today.day}일 {WEEKDAYS[day.info.weekday]}요일　{score}점 · {grade}</p>
            <h1>{note.title}</h1>
            <button className="peek-letter" onClick={()=>box.open(-1)}>
              <i style={{ background: note.swatch }} /> {note.color} · {note.item}　문자 보기 ›
            </button>
          </>}
          <button className="primary start" onClick={()=>go('home')}>오늘의 좋은 날 보기</button>
          <button onClick={()=>go('finder')}>나에게 좋은 다른날 찾기</button>
          <button className="calendar-link" onClick={()=>go('calendar')}>달력에서 직접 고르기　›</button>
        </>}
    </section>
    <dialog ref={menu} aria-label="더 보기"><button className="bk-close" onClick={()=>menu.current?.close()}>닫기</button><h2>더 보기</h2>
      <CalendarIntro/>
      <button onClick={week}>일주일 점수 비교</button><button onClick={()=>go('calendar')}>월간 운세 달력</button>
      <button onClick={()=>go('finder')}>추천일과 피할 날</button>
      <button onClick={()=>go('settings')}>내 일정 · 생년월일 · {signedIn?'계정':'로그인'}</button>
      <button onClick={()=>{menu.current?.close();guide()}}>사용 방법</button>
      <BokjjiChat today={today} me={me} openDate={openDate}/>
    </dialog>
  </article></main>;
}

type MessageProps = Pick<Props, 'today' | 'me' | 'openDate'> & {
  schedules: Schedule[]; close: () => void; details: () => void; original: () => void;
};

export function BokMessages({ today, me, schedules, close, details, original, openDate }: MessageProps) {
  const { thread } = useContext(MailContext);
  const day = scoreDay(today, me);
  const score = day.average.종합;
  const grade = gradeOfAverage(score);
  const note = dailyNote(day.info, me?.yearBranch);
  const tomorrow = schedules.find(s => s.date === fmt(addDays(today, 1)));
  return <BokjjiChat today={today} me={me} openDate={openDate} inbox={{ close, original, content: thread >= 0 ? <Topic id={thread} today={today} me={me} /> : <>
    <p>{me ? '오늘 너의 운세는 ' : '오늘의 운세는 '}<strong>{score}점</strong>이야. {grade === '좋음' ? '마음에 두었던 일을 시작해 볼까?' : grade === '보통' ? '평소 네 리듬대로 가도 좋아.' : '오늘은 서두르지 않아도 괜찮아.'}</p>
    <p>{note.action}</p>
    <p>행운의 색은 <i className="sms-swatch" style={{ background:note.swatch }} /> {note.color}, 오늘의 아이템은 {note.item}!</p>
    {tomorrow && <p>참, 내일은 ‘{tomorrow.title}’ 일정이 있어. 필요한 걸 미리 챙겨 두자.</p>}
    <button className="sms-score" onClick={details}>오늘의 점수 자세히 보기　›</button>
  </> }} />;
}
