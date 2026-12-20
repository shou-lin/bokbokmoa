import type { ChatTurn } from '../conversations';
import { answer } from './chat';
import { addDays, dayInfo, fmt, type YMD } from './date';
import { dailyNote } from './daily';
import { classify, followsTopic, combinedReply, topicText } from './inbox';
import type { Saju } from './personal';
import { scoreDay, scoreRange } from './score';

// Pick one recipient before preparing a reply. A question never needs a relay message.
export function makeTurn(text:string,today:YMD,me?:Saju,current:number|null=null,route=true):ChatTurn{
  const question=text.trim();
  const thanks=/^(고마워|고맙|감사|고마워요)/.test(question);
  const sender=!route?-1:thanks||followsTopic(question)?(current??-1):classify(question);
  const turn:ChatTurn={
    id:globalThis.crypto?.randomUUID?.()??Date.now()+'-'+Math.random(),
    sender,question,date:fmt(today),createdAt:Date.now(),unread:current!==sender,
    time:new Date().toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone:'Asia/Seoul'}),
    reply:{field:'종합',text:'',days:[]},
  };
  const tomorrow=question.includes('내일')&&!question.includes('오늘');
  const day=tomorrow?addDays(today,1):today;
  const when=tomorrow?'내일':'오늘';
  if(thanks){
    turn.reply.text='나도 고마워. 내일 또 만나!';
  }else if(sender>=0){
    const {intro,tip}=topicText(sender,day,me?.yearBranch);
    let lead='';
    if(sender===8){
      const note=dailyNote(dayInfo(day),me?.yearBranch);
      lead=when+'의 행운색은 '+note.color+', 아이템은 '+note.item+'! ';
    }else if(sender===1||sender===5){
      const field=sender===1?'재물':'이동';
      turn.reply.field=field;
      const result=scoreDay(day,me);
      const score=result.average[field];
      lead=when+' '+field+' 점수는 '+score+'점이야. ';
      turn.reply.days=[{date:day,weekday:result.info.weekday,score}];
    }
    turn.reply.text=lead+intro+' '+tip;
  }else{
    const combined=route&&combinedReply(question,day,me?.yearBranch);
    if(combined){
      turn.reply.text=combined;
    }else{
      const result=answer(question,scoreRange(today,7,me),me?.yearBranch);
      turn.reply={field:result.field,text:result.text,days:result.days.map(({info,average})=>({
        date:info.date,weekday:info.weekday,score:average[result.field],
      }))};
      if(route&&!result.days.length&&!/내일|어제|모레|다음|언제|지난|이번|주말/.test(question)){
        turn.reply.text='어떤 일이 제일 마음에 걸려? 연애나 일처럼 여러 고민을 한 번에 말해 줘도 돼.';
      }
    }
  }
  if(tomorrow&&route)turn.reply.text=turn.reply.text.replaceAll('오늘','내일');
  return turn;
}
