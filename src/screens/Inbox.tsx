import { BokIcon } from './BokIcon';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { ChatTurn } from '../conversations';
import brand from '../assets/bokjji/brand.png';
import atlas from '../assets/bokjji/contacts.png';
import { contacts, topicText, type Delivery } from '../fortune/inbox';
import { dailyNote } from '../fortune/daily';
import { dayInfo, fmt, type YMD } from '../fortune/date';
import { scoreDay } from '../fortune/score';
import type { Saju } from '../fortune/personal';

export const MailContext = createContext({
  thread: -1,
  history: undefined as ChatTurn[]|undefined,
  addTurn: (_turn:ChatTurn,_context?:ChatTurn[]):boolean=>false,
  demo:false,loveDemo:false,sending:false, notice:'',
  storage:'guest' as 'guest'|'browser'|'account',
  saving:false,failed:false,
  pending:new Map<number,ChatTurn>(),
  list: [] as Delivery[],
  unread: false,
  open: (_id:number) => {},
  showList: () => {},
});

export function ContactPhoto({ id }: { id:number }) {
  return <span className="contact-photo" aria-hidden="true" style={id < 0 ? { backgroundImage:'url('+brand+')' } :
    { backgroundImage:'url('+atlas+')', backgroundSize:'300% 300%', backgroundPosition:(id % 3)*50+'% '+Math.floor(id / 3)*50+'%' }} />;
}

function Preview({text}:{text:string}){
  return <span className="unread-bubble"><span>{text}</span></span>;
}

export function Inbox({ selected }: { selected:number|null }) {
  const { list, unread, open, history, pending } = useContext(MailContext);
  const [search, setSearch] = useState('');
  const scroll=useRef<HTMLDivElement>(null);
  const newest=history?.at(-1);
  const general=pending.get(-1)?.reply.text??'오늘의 운세가 도착했어.';
  useEffect(()=>{
    if(!newest?.unread)return;
    setSearch('');
    const frame=requestAnimationFrame(()=>{
      const el=scroll.current?.querySelector?.('[data-sender="'+newest.sender+'"] .unread-bubble');
      el?.scrollIntoView?.({block:'nearest',inline:'nearest'});
    });
    return ()=>cancelAnimationFrame(frame);
  },[newest?.id]);
  const [onlyNew, setOnlyNew] = useState(false);
  const matches = (s:string) => s.includes(search.trim());
  const active = contacts.map((c,id) => ({...c,id})).filter(c => matches(c.name + c.label) && (!onlyNew || list.some(d => d.id === c.id && !d.read)));
  const latest=new Map(history?.map(turn=>[turn.sender,turn]));
  const rows=[...list,{id:-1,date:'',time:'오늘',read:!unread}];
  for(const [id,turn] of latest){
    if(contacts[id]&&!rows.some(d=>d.id===id))rows.push({id,date:turn.date,time:turn.time,read:true});
  }
  const recent = rows.sort((a,b)=>(latest.get(b.id)?.createdAt??0)-(latest.get(a.id)?.createdAt??0)).filter(d =>
    (!onlyNew || !d.read) && matches(d.id < 0 ? '복찌 오늘의 운세' : contacts[d.id].name + contacts[d.id].label));
  return <main className="inbox-page">
    <header>
      <h1>메시지</h1>
      <button aria-label={onlyNew?'모든 메시지':'안 읽은 메시지만 보기'} aria-pressed={onlyNew} onClick={()=>setOnlyNew(!onlyNew)}>
        <svg width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" fill="none" aria-hidden="true"><path d="M3 6h18M6 12h12M9 18h6"/></svg>
      </button>
    </header>
    <div ref={scroll} className="inbox-scroll">
      {active.length>0 && <div className="pinned">
        {active.map(c=>{
          const fresh=list.some(d=>!d.read&&d.id===c.id);
          const preview=pending.get(c.id)?.reply.text??('오늘의 '+c.label+'이 도착했어.');
          return <button key={c.id} data-sender={c.id} onClick={()=>open(c.id)}
            aria-label={fresh?c.name+', 안 읽은 메시지, '+preview:c.name} aria-current={selected===c.id?'true':undefined}>
            <ContactPhoto id={c.id}/><b>{fresh&&<i aria-hidden="true"/>}{c.name}</b>
            {fresh&&<Preview text={preview}/>}
          </button>
        })}
      </div>}
      {(!onlyNew||unread) && matches('복찌에게 물어보기 오늘의 운세') && <button data-sender={-1} className="ask-bok" aria-current={selected===-1?'true':undefined} onClick={()=>open(-1)}>
        {!unread ? null : <i aria-label="새 문자"/>}<ContactPhoto id={-1}/>
        <span><b>복찌에게 물어보기</b>{unread?<Preview text={general}/>:<small>여러 고민도 한 번에 물어봐.</small>}</span>›
      </button>}
      {recent.length === 0 && <p>해당하는 메시지가 없어요.</p>}
      {recent.map(d=><button key={d.id} className="inbox-row" onClick={()=>open(d.id)}>
        {!d.read && <i aria-label="안 읽음"/>}
        <ContactPhoto id={d.id}/>
        <span><b>{d.id < 0 ? '복찌' : contacts[d.id].name}</b>
          <small>{latest.has(d.id)&&(d.read||pending.has(d.id))?latest.get(d.id)?.reply.text:
            (d.id < 0 ? '오늘의 운세' : '오늘의 '+contacts[d.id].label)+' · '+(d.read ? '다시 읽기' : '새 문자 도착')}</small></span>
        <time>{d.read?latest.get(d.id)?.time??d.time:d.time}　›</time>
      </button>)}
    </div>
    <footer><input type="search" aria-label="복찌와 운세 검색" placeholder="검색" value={search} onChange={e=>setSearch(e.target.value)}/>
      <button aria-label="복찌에게 새 질문" onClick={()=>open(-1)}><svg width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" aria-hidden="true"><path d="M12 5H6a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3v-6M10 14l1-4 8-8 3 3-8 8z"/></svg></button></footer>
  </main>;
}

export function Topic({ id, today, me }: { id:number; today:YMD; me?:Saju }) {
  const item = contacts[id];
  const {history}=useContext(MailContext);
  if(history?.some(turn=>turn.sender===id&&turn.date===fmt(today))){
    return <div className="sender-picture"><ContactPhoto id={id}/></div>;
  }
  const { intro,tip } = topicText(id,today,me?.yearBranch);
  const note = dailyNote(dayInfo(today),me?.yearBranch);
  const field = id===1?'재물':id===5?'이동':undefined;
  return <>
    <div className="sender-picture"><ContactPhoto id={id}/></div>
    <p>안녕! 오늘의 {item.label}을 알려 줄게.</p>
    <p>{field && <>오늘 {field} 점수는 <strong>{scoreDay(today,me).average[field]}점</strong>이야. </>}{intro}</p>
    <p>{id===8 ? '오늘은 '+note.color+'과 '+note.item+'! ' : ''}{tip}</p>
  </>;
}

type Ask=(text:string,ai?:boolean)=>boolean;
export function AiOption({send,ready}:{send:()=>void;ready:boolean}){
  const {storage,sending,notice}=useContext(MailContext);
  if(storage!=='account')return null;
  return <div className="ai-option">
    <span role="status">{sending?'복찌가 답장을 쓰고 있어요…':notice||'일반 전송은 기본 답장이에요.'}</span>
    <button type="button" disabled={sending||!ready} onClick={send}>AI 답장</button>
  </div>;
}
function NewQuestion({onQuestion}:{onQuestion:Ask}) {
  const {sending}=useContext(MailContext);
  const [text,setText]=useState('');
  function send(ai=false){
    if(!sending&&text.trim()&&onQuestion(text.trim(),ai))setText('');
  }
  return <form className="message-bar new-question" onSubmit={event=>{
    event.preventDefault();
    send()
  }}>
    <input aria-label="복찌에게 질문" placeholder="복찌에게 물어보기" value={text}
      autoComplete="off" enterKeyHint="send" maxLength={240} onChange={e=>setText(e.target.value)}
      onKeyDown={e=>{if(e.key==='Enter'&&e.nativeEvent.isComposing)e.preventDefault()}}/>
    <button aria-label="보내기" type="submit" disabled={sending||!text.trim()}><BokIcon name="send" size={19}/></button>
    <AiOption ready={!!text.trim()} send={()=>send(true)}/>
  </form>;
}

export function MailLayout({children,composing,onQuestion}:{
  children:ReactNode;composing:boolean;onQuestion:Ask;
}){
  const panel=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const viewport=window.visualViewport;
    const node=panel.current;
    if(!viewport||!node)return;
    // Some mobile browsers shrink only the visual viewport for the keyboard.
    const resize=()=>{
      const keyboard=viewport.scale===1 && window.innerHeight-viewport.height>100;
      node.style.setProperty('--chat-height',keyboard?viewport.height+'px':'100%');
      node.style.setProperty('--chat-top',keyboard?viewport.offsetTop+'px':'0px');
    };
    resize();
    viewport.addEventListener('resize',resize);
    viewport.addEventListener('scroll',resize);
    return ()=>{
      viewport.removeEventListener('resize',resize);
      viewport.removeEventListener('scroll',resize);
    };
  },[]);
  return <div ref={panel} className="mail-layout">
    {children}
    {composing && <NewQuestion onQuestion={onQuestion}/>}
  </div>;
}
