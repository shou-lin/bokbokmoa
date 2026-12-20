import { BokIcon } from './BokIcon';
import { useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { ChatTurn } from '../conversations';
import portrait from '../assets/bokjji/brand.png';
import { contacts } from '../fortune/inbox';
import { AiOption, ContactPhoto, MailContext } from './Inbox';
import { consult, exampleMove } from '../fortune/consult';
import { makeTurn } from '../fortune/message';
import { dayLabel } from '../fortune/chat';
import { fmt, weekdayOf, type YMD } from '../fortune/date';
import type { Field } from '../fortune/score';
import type { Saju } from '../fortune/personal';
import { MessageEffect } from './MessageEffect';
import './chat.css';

const firstMessage = '좋아하는 사람이 생겼는데, 오늘 먼저 연락해도 될까?';
const lovePrompts = [['첫 연락', firstMessage], ['연애운과 금전운', '연애운과 금전운 둘 다 궁금해'], ['데이트 날짜', '데이트하기 좋은 날은 언제야?']];
const prompts = [
  ['오늘의 운세','오늘 운세는 어때?'],
  ['내일 점수','내일 점수는 어때?'],
  ['행운의 아이템','오늘 행운의 아이템은?'],
];
const clock = () => new Date().toLocaleTimeString('ko-KR', {hour:'numeric',minute:'2-digit'});
type Props = { inbox?: { content:ReactNode; close:()=>void; original:()=>void }; today:YMD; me?:Saju; openDate:(day:YMD, field:Field)=>void };

function Avatar() {
  return <span className="bj-avatar"><img src={portrait} alt="" /></span>;
}

export function BokjjiChat({ today, me, openDate, inbox }: Props) {
  const box = useContext(MailContext);
  const sender = inbox ? box.thread : -1;
  const modal = useRef<HTMLDialogElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState('');
  const [temporary,setTemporary]=useState<ChatTurn[]>([]);
  const [hiddenThrough,setHiddenThrough]=useState<string>();
  const persistent=!!inbox||!!document.documentElement.dataset.bok;
  const history=useMemo(()=>persistent?(box.history??[]).filter(t=>t.sender===sender):temporary,
    [box.history,persistent,sender,temporary]);
  const turns=useMemo(()=>hiddenThrough?history.slice(history.findIndex(t=>t.id===hiddenThrough)+1):history,[hiddenThrough,history]);
  const reveal=useRef(false);
  const [start, setStart] = useState('');

  function reset() {
    setDraft('');
    if(persistent)setHiddenThrough(history.at(-1)?.id);
    else setTemporary([]);
    setStart(clock());
  }
  function send(text: string, ai=false) {
    const question = text.trim();
    if (!question||box.sending) return;
    const turn=persistent?consult(question,today,me,sender,turns.at(-1)):makeTurn(question,today,me,sender,false);
    if(persistent){
      if(!box.addTurn(turn,ai?turns:undefined))return;
      if(turn.unread){
        modal.current?.close();
        if(!inbox)box.showList();
      }
    }else setTemporary(list=>[...list,turn]);
    setDraft('');
  }
  useEffect(() => {
    const el = log.current;
    if (el) el.scrollTop = turns.length && !reveal.current ? el.scrollHeight : 0;
    reveal.current=false;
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
      {inbox && <MessageEffect key={sender} sender={sender}/>}
      <div ref={log} className="bj-log" role="log" aria-label="대화 내용" aria-live="polite">
        {hiddenThrough && <button type="button" className="show-history" onClick={()=>{reveal.current=true;setHiddenThrough(undefined)}}>이전 대화 보기</button>}
        <div className="bj-today">{dayLabel(today, weekdayOf(today))}</div>
        <div className="bj-in"><Avatar /><div><b>복찌</b>
          {inbox ? inbox.content : <p>안녕! 좋은 날을 모으는 복찌예요.<br />오늘 운세가 궁금해요?<br />내일 점수와 행운의 색도 물어보세요.</p>}
          <small>{inbox ? (box.list.find(m => m.id === sender)?.time ?? '오늘') + ' · 읽음' : start}</small>
        </div></div>
        {inbox && sender===-1 && !turns.length && <button type="button" className="moving-start" onClick={()=>send(box.loveDemo ? firstMessage : box.demo ? exampleMove : '이사할 날을 찾고 싶어')}>
          {box.loveDemo?'오늘 먼저 연락해도 될까?':box.demo?'시연 시작 · 12월 24일까지 주말 이사':'복찌와 이삿날 고르기'}　›
        </button>}
        {turns.map(({id,question,reply,time,target,fromDefault,date,source,agent},idx) => <div key={id}>
          {date!==(turns[idx-1]?.date??fmt(today))&&<div className="bj-today">{date}</div>}
          <div className="bj-out"><small>{time}</small><p>{question}</p></div>
          <div className="bj-in"><Avatar /><div><b>복찌</b>
            {fromDefault && sender >= 0 && <small className="default-sender"><ContactPhoto id={-1}/> 복찌</small>}
            {target !== undefined ? <button type="button" className="new-message" onClick={() => {
              modal.current?.close(); box.open(target);
            }}><ContactPhoto id={target}/><span>{reply.text}<small>눌러서 확인하기　›</small></span></button> : <p className={agent?'moving-reply':undefined}>{reply.text}</p>}
            {agent&&<details className="moving-path"><summary>복찌가 확인한 과정</summary>{agent.trace.map((item,i)=><div key={i}>{item}</div>)}</details>}
            {!!reply.days.length && <div className="bj-result">
              <b>{reply.field} 점수 · 날짜를 누르면 달력이 열려요</b>
              {reply.days.map(({date,weekday,score}) => <button key={fmt(date)} type="button"
                onClick={() => { modal.current?.close(); openDate(date,reply.field); }}>
                {dayLabel(date,weekday)}<strong>{score}점 ›</strong>
              </button>)}
            </div>}
            {agent?.pending && idx===turns.length-1 && agent.pending.pending!=='range' && <div className="moving-actions">
              <button type="button" onClick={()=>send('응')}>응, 더 찾아줘</button>
              <button type="button" onClick={()=>send('아니')}>아니, 이대로</button>
            </div>}
            <small>{source==='ai'?'AI 답장 · ':source==='fallback'?'기본 답장 · ':''}{time}</small>
          </div></div>
        </div>)}
      </div>
      {box.demo&&inbox&&<div className="moving-demo">시연 기준일 2026. 12. 18.　·　비회원</div>}
      <div className="bj-quick">{(inbox && box.loveDemo ? lovePrompts : inbox ? [['고마워, 복찌야', '고마워, 복찌야'], ['연애운','오늘 연애운 어때?'], ['금전운','오늘 금전운은?'], ['둘 다','연애운과 금전운 둘 다 궁금해']] : prompts).map(([title,q]) => <button key={title} type="button" onClick={() => send(q)}>{title}</button>)}</div>
      <form className="message-bar" onSubmit={e => { e.preventDefault(); send(draft); }}>
        <input aria-label="메시지" placeholder={inbox ? (contacts[sender]?.name ?? '복찌')+'에게 답장' : '복찌에게 물어보세요'} maxLength={240} autoComplete="off" enterKeyHint="send"
          value={draft} onChange={e=>setDraft(e.target.value)} onKeyDown={e=>{ if (e.key==='Enter' && e.nativeEvent.isComposing) e.preventDefault(); }} />
        <button type="submit" aria-label="보내기" disabled={box.sending||!draft.trim()}><BokIcon name="send" size={19}/></button>
        {persistent&&<AiOption ready={!!draft.trim()} send={()=>send(draft,true)}/>}
        <small>{!persistent?'대화는 이 화면을 닫으면 사라져요.':box.failed?'저장하지 못했어요. 다시 저장해 주세요.':
          box.storage==='guest'?'비회원 대화는 이 페이지를 새로 열면 사라져요.':box.saving?'대화 저장 중…':
          box.storage==='browser'?'체험 계정의 대화는 이 브라우저에만 저장돼요.':'대화는 내 계정에 저장돼요.'}</small>
      </form>
  </>;
  if (inbox) return <main className="bj-chat sms-page" aria-label="복찌와 문자">{thread}</main>;
  return <>
    <button className="bj-trigger" type="button" onClick={() => { setHiddenThrough(undefined); setStart(clock()); modal.current?.showModal(); }}>
      <Avatar />복찌에게 물어보기<span aria-hidden="true">›</span>
    </button>
    <dialog ref={modal} className="bj-chat" aria-label="복찌와 대화" onClose={()=>{setDraft('');setTemporary([]);setHiddenThrough(undefined)}}>
      {thread}
    </dialog>
  </>;
}
