import { useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import portrait from '../assets/bokjji/brand.png';
import { classify, combinedReply, contacts, topicText } from '../fortune/inbox';
import { ContactPhoto, MailContext } from './Inbox';
import { answer, dayLabel } from '../fortune/chat';
import { fmt, type YMD } from '../fortune/date';
import { scoreRange, type Field } from '../fortune/score';
import type { Saju } from '../fortune/personal';
import { MessageEffect } from './MessageEffect';
import './chat.css';

const prompts = [
  ['오늘의 운세','오늘 운세는 어때?'],
  ['내일 점수','내일 점수는 어때?'],
  ['행운의 아이템','오늘 행운의 아이템은?'],
];
const clock = () => new Date().toLocaleTimeString('ko-KR', {hour:'numeric',minute:'2-digit'});
type Props = { inbox?: { content:ReactNode; close:()=>void; original:()=>void }; today:YMD; me?:Saju; openDate:(day:YMD, field:Field)=>void };
type Turn = { target?: number; fromDefault?: boolean; question:string; time:string; reply:ReturnType<typeof answer>};

function Avatar() {
  return <span className="bj-avatar"><img src={portrait} alt="" /></span>;
}

export function BokjjiChat({ today, me, openDate, inbox }: Props) {
  const box = useContext(MailContext);
  const sender = inbox ? box.thread : -1;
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
    const target = document.documentElement.dataset.bok ? classify(question) : -1;
    const reply = answer(question,week,me?.yearBranch);
    const turn: Turn = {question, reply, time:clock()};
    const combined = document.documentElement.dataset.bok && combinedReply(question, today, me?.yearBranch);
    if (target >= 0 && target !== sender) {
      box.request(target);
      turn.target = target;
      reply.text = contacts[target].name + '한테서 새 문자가 왔어!';
      reply.days = [];
    } else if (target >= 0) {
      reply.text = topicText(target, today, me?.yearBranch).tip;
      reply.days = [];
    } else if (combined) {
      reply.text = combined;
      reply.days = [];
      turn.fromDefault = true;
    } else if (document.documentElement.dataset.bok && !reply.days.length && !/고마워|고맙|감사/.test(question)) {
      turn.fromDefault = true;
      reply.text = '복찌가 들어줄게. 어떤 상황이 제일 신경 쓰여? 오늘의 연애운이나 금전운처럼 궁금한 주제를 말해 줘.';
    }
    if (sender >= 0 && target === -1 && !/고마워|고맙|감사/.test(question)) turn.fromDefault = true;
    setTurns(list => [...list, turn]);
    setDraft('');
  }
  // Only consume a question submitted from the inbox once, including in StrictMode.
  useEffect(() => {
    if (inbox && sender === -1) {
      const question = box.takeQuestion();
      if (question) send(question);
    }
  }, [sender]);
  useEffect(() => {
    const el = log.current;
    if (el) el.scrollTop = turns.length ? el.scrollHeight : 0;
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
  const thread = <>
      <header>
        <button type="button" aria-label="대화 닫기" onClick={inbox ? inbox.close : () => modal.current?.close()}>‹</button>
        <ContactPhoto id={sender}/>
        <div><strong>{contacts[sender]?.name ?? '복찌'}</strong><small>{contacts[sender] ? '오늘의 운세' : '운세 달력 도우미'}{me && ' · 내 사주 반영'}</small></div>
        {inbox && !turns.length ? <button type="button" onClick={inbox.original}>옛 문자</button> :
          <button type="button" onClick={reset} disabled={!turns.length && !draft}>새 대화</button>}
      </header>
      <div ref={log} className="bj-log" role="log" aria-label="대화 내용" aria-live="polite">
        {inbox && <MessageEffect key={sender} sender={sender}/>}
        <div className="bj-today">{dayLabel(today, week[0].info.weekday)}</div>
        <div className="bj-in"><Avatar /><div><b>복찌</b>
          {inbox ? inbox.content : <p>안녕! 좋은 날을 모으는 복찌예요.<br />오늘 운세가 궁금해요?<br />내일 점수와 행운의 색도 물어보세요.</p>}
          <small>{inbox ? (box.list.find(m => m.id === sender)?.time ?? '오늘') + ' · 읽음' : start}</small>
        </div></div>
        {turns.map(({question,reply,time,target,fromDefault},idx) => <div key={idx}>
          <div className="bj-out"><small>{time}</small><p>{question}</p></div>
          <div className="bj-in"><Avatar /><div><b>복찌</b>
            {fromDefault && sender >= 0 && <small className="default-sender"><ContactPhoto id={-1}/> 복찌</small>}
            {target !== undefined ? <button type="button" className="new-message" onClick={() => {
              modal.current?.close(); box.open(target);
            }}><ContactPhoto id={target}/><span>{reply.text}<small>눌러서 확인하기　›</small></span></button> : <p>{reply.text}</p>}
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
      <div className="bj-quick">{(inbox ? [['고마워, 복찌야', '고마워, 복찌야'], ['연애운','오늘 연애운 어때?'], ['금전운','오늘 금전운은?'], ['둘 다','연애운과 금전운 둘 다 궁금해']] : prompts).map(([title,q]) => <button key={title} type="button" onClick={() => send(q)}>{title}</button>)}</div>
      <form className="message-bar" onSubmit={e => { e.preventDefault(); send(draft); }}>
        <input aria-label="메시지" placeholder={inbox ? (contacts[sender]?.name ?? '복찌')+'에게 답장' : '복찌에게 물어보세요'} maxLength={240} autoComplete="off" enterKeyHint="send"
          value={draft} onChange={e=>setDraft(e.target.value)} onKeyDown={e=>{ if (e.key==='Enter' && e.nativeEvent.isComposing) e.preventDefault(); }} />
        <button type="submit" aria-label="보내기" disabled={!draft.trim()}>↑</button>
        <small>{inbox ? '오늘의 문자는 다시 볼 수 있어요. 답장은 저장되지 않아요.' : '대화는 이 화면을 닫으면 사라져요.'}</small>
      </form>
  </>;
  if (inbox) return <main className="bj-chat sms-page" aria-label="복찌와 문자">{thread}</main>;
  return <>
    <button className="bj-trigger" type="button" onClick={() => { reset(); modal.current?.showModal(); }}>
      <Avatar />복찌에게 물어보기<span aria-hidden="true">›</span>
    </button>
    <dialog ref={modal} className="bj-chat" aria-label="복찌와 대화" onClose={reset}>
      {thread}
    </dialog>
  </>;
}
