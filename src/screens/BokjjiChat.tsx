import { useEffect, useMemo, useRef, useState } from 'react';
import portrait from '../assets/bokjji/lamp.png';
import { answer, dayLabel } from '../fortune/chat';
import { fmt, type YMD } from '../fortune/date';
import { scoreRange, type Field } from '../fortune/score';
import type { Saju } from '../fortune/personal';
import './chat.css';

const prompts = [
  ['오늘의 운세','오늘 운세는 어때?'],
  ['이사 좋은 날','이사하기 좋은 날은 언제야?'],
  ['계약 좋은 날','계약은 언제 하면 좋을까?'],
];
const clock = () => new Date().toLocaleTimeString('ko-KR', {hour:'numeric',minute:'2-digit'});
type Props = { today:YMD; me?:Saju; openDate:(day:YMD, field:Field)=>void };
type Turn = {question:string; time:string; reply:ReturnType<typeof answer>};

function Avatar() {
  return <span className="bj-avatar"><img src={portrait} alt="" /></span>;
}

export function BokjjiChat({ today, me, openDate }: Props) {
  const modal = useRef<HTMLDialogElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState('');
  const [turns, setTurns] = useState<Turn[]>([]);
  const [start, setStart] = useState('');
  const week = useMemo(() => scoreRange(today, 7, me), [today, me]);

  function reset() {
    setDraft('');
    setTurns([]);
    setStart(clock());
  }
  function send(text: string) {
    const question = text.trim();
    if (!question) return;
    const turn = {question, reply:answer(question,week), time:clock()};
    setTurns(list => [...list, turn]);
    setDraft('');
  }
  useEffect(() => {
    const el = log.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [turns]);
  // 모바일 키보드가 레이아웃 높이를 유지해도 보이는 영역 안에 입력창을 둔다.
  useEffect(() => {
    const viewport = window.visualViewport;
    const dialog = modal.current;
    if (!viewport || !dialog) return;
    const resize = () => {
      if (viewport.scale !== 1) return;
      dialog.style.setProperty('--visible-height', viewport.height + 'px');
      dialog.style.setProperty('--visible-top', viewport.offsetTop + 'px');
    };
    resize();
    viewport.addEventListener('resize', resize);
    viewport.addEventListener('scroll', resize);
    return () => {
      viewport.removeEventListener('resize', resize);
      viewport.removeEventListener('scroll', resize);
    };
  }, []);
  return <>
    <button className="bj-trigger" type="button" onClick={() => { reset(); modal.current?.showModal(); }}>
      <Avatar />복찌에게 물어보기<span aria-hidden="true">›</span>
    </button>
    <dialog ref={modal} className="bj-chat" aria-label="복찌와 대화" onClose={reset}>
      <header>
        <button type="button" aria-label="대화 닫기" onClick={() => modal.current?.close()}>‹</button>
        <Avatar />
        <div><strong>복찌</strong><small>운세 달력 도우미{me && ' · 내 사주 반영'}</small></div>
        <button type="button" onClick={reset} disabled={!turns.length && !draft}>새 대화</button>
      </header>
      <div ref={log} className="bj-log" role="log" aria-label="대화 내용" aria-live="polite">
        <div className="bj-today">{dayLabel(today, week[0].info.weekday)}</div>
        <div className="bj-in"><Avatar /><div><b>복찌</b>
          <p>안녕! 좋은 날을 모으는 복찌예요.<br />오늘 운세가 궁금해요?<br />이사나 계약 날짜도 골라 드릴게요.</p>
          <small>{start}</small>
        </div></div>
        {turns.map(({question,reply,time},idx) => <div key={idx}>
          <div className="bj-out"><small>{time}</small><p>{question}</p></div>
          <div className="bj-in"><Avatar /><div><b>복찌</b>
            <p>{reply.text}</p>
            {!!reply.days.length && <div className="bj-result">
              <b>{reply.field} 점수 · 날짜를 누르면 달력이 열려요</b>
              {reply.days.map(({info,average}) => <button key={fmt(info.date)} type="button"
                onClick={() => { modal.current?.close(); openDate(info.date,reply.field); }}>
                {dayLabel(info.date,info.weekday)}<strong>{average[reply.field]}점 ›</strong>
              </button>)}
            </div>}
            <small>{time}</small>
          </div></div>
        </div>)}
      </div>
      <div className="bj-quick">{prompts.map(([title,q]) => <button key={title} type="button" onClick={() => send(q)}>{title}</button>)}</div>
      <form onSubmit={e => { e.preventDefault(); send(draft); }}>
        <input aria-label="메시지" placeholder="복찌에게 물어보세요" maxLength={240} autoComplete="off" enterKeyHint="send"
          value={draft} onChange={e=>setDraft(e.target.value)} onKeyDown={e=>{ if (e.key==='Enter' && e.nativeEvent.isComposing) e.preventDefault(); }} />
        <button type="submit" aria-label="보내기" disabled={!draft.trim()}>↑</button>
        <small>대화는 이 화면을 닫으면 사라져요.</small>
      </form>
    </dialog>
  </>;
}
