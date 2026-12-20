import type { ChatTurn } from '../conversations';
import { step, type AgentState } from './agent';
import { fmt, type YMD } from './date';
import { makeTurn } from './message';
import type { Saju } from './personal';
import { scoreDay } from './score';

export const exampleMove='12월 24일까지 이사하고 싶어. 주말이면 좋겠고, 20일은 절대 안 돼.';

export function consult(question:string,today:YMD,me:Saju|undefined,current:number|null,prior?:ChatTurn) {
  const turn=makeTurn(question,today,me,current);
  const fresh=/이사|개업|계약/.test(question);
  const last=prior?.date===fmt(today)?prior.agent?.pending:undefined;
  if(!fresh&&!last)return turn;
  // Restore just the pending decision. Avoid saving complete calendars inside chat history.
  let previous:AgentState|undefined;
  if(last&&(!fresh||last.pending==='range'&&!/새로|다시/.test(question))){
    previous={...last,found:last.pending==='range'?undefined:prior?.reply.days.map(d=>scoreDay(d.date,me))};
  }
  const result=step(previous,question,today,me);
  const {found:_,...state}=result.state;
  turn.sender=-1;
  turn.unread=current!==-1;
  turn.agent={trace:result.trace,pending:result.done?undefined:state};
  turn.reply={field:result.field,text:result.text,days:result.days.map(d=>({
    date:d.info.date,weekday:d.info.weekday,score:d.average[result.field],
  }))};
  return turn;
}
