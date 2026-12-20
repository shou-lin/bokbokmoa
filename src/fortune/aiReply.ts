import type { ChatTurn } from '../conversations';

// Only conversational text from this room belongs in the model context.
export function chatRequest(turn: ChatTurn, visible: ChatTurn[] = []) {
  return {
    id: turn.id, sender: turn.sender, question: turn.question,
    history: visible.filter(t=>t.sender===turn.sender && !t.unread && !t.agent && t.target===undefined && t.reply.text)
      .slice(-2).map(t=>({question:t.question.slice(0,240),answer:t.reply.text.slice(0,320)})),
  };
}

export function withReply(turn: ChatTurn, text: unknown): ChatTurn {
  if(typeof text!=='string'||!text.trim()||text.length>600)return turn;
  return {...turn, reply:{...turn.reply,text:text.trim()},source:'ai'};
}
