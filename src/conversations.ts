import type { YMD } from './fortune/date';
import type { Delivery } from './fortune/inbox';
import type { Field } from './fortune/score';
import type { UserData } from './storage';

export type ChatTurn = {
  id:string;
  sender:number;
  date:string;
  time:string;
  createdAt:number;
  question:string;
  unread?:boolean;
  agent?:{trace:string[];pending?:Omit<import('./fortune/agent').AgentState,'found'>};
  source?:'ai'|'fallback';
  // Legacy conversations can still contain a link to a separate contact.
  target?:number;
  fromDefault?:boolean;
  reply:{
    text:string;
    field:Field;
    days:{date:YMD;weekday:number;score:number}[];
  };
};

// A question and its answer travel together. Retrying a write must not duplicate either.
export function joinHistory(a:ChatTurn[]=[],b:ChatTurn[]=[]){
  const byId=new Map(a.map(t=>[t.id,t]));
  for(const t of b){
    const prior=byId.get(t.id);
    // Reading a particular answer is final, even if another device was offline.
    if(!prior||prior.unread)byId.set(t.id,t);
  }
  return [...byId.values()].sort((x,y)=>x.createdAt-y.createdAt||x.id.localeCompare(y.id));
}

export function unreadReplies(history:ChatTurn[]=[]){
  const latest=new Map<number,ChatTurn>();
  for(const turn of history)if(turn.unread)latest.set(turn.sender,turn);
  return latest;
}

export function markSeen(data:UserData,sender:number):UserData{
  if(!data.history?.some(t=>t.sender===sender&&t.unread))return data;
  return {...data,history:data.history.map(t=>t.sender===sender&&t.unread?{...t,unread:false}:t)};
}

function same(a:unknown,b:unknown):boolean {
  if(a===b)return true;
  if(!a||!b||typeof a!=='object'||typeof b!=='object')return false;
  const keys=Object.keys(a);
  return keys.length===Object.keys(b).length&&keys.every(k=>Object.hasOwn(b,k)&&same(Reflect.get(a,k),Reflect.get(b,k)));
}

function joinDeliveries(a:Delivery[]=[],b:Delivery[]=[]){
  const byId=new Map<number,Delivery>();
  for(const item of [...a,...b]){
    const old=byId.get(item.id);
    const stamp=item.date+item.time;
    if(!old||stamp>old.date+old.time||(stamp===old.date+old.time&&item.read))byId.set(item.id,item);
  }
  return [...byId.values()].sort((x,y)=>(y.date+y.time).localeCompare(x.date+x.time));
}

// Merge independent account changes, but don't silently replace conflicting edits.
export function reconcile(base:UserData,local:UserData,remote:UserData):UserData|null{
  const result={...remote};
  for(const key of ['profile','schedules','onboarded'] as const){
    if(same(base[key],local[key]))continue;
    if(!same(remote[key],base[key])&&!same(remote[key],local[key]))return null;
    Object.assign(result,{[key]:local[key]});
  }
  if(local.history||remote.history)result.history=joinHistory(remote.history,local.history);
  if(local.messages||remote.messages)result.messages=joinDeliveries(remote.messages,local.messages);
  if((local.lastLetterRead??'')>(remote.lastLetterRead??''))result.lastLetterRead=local.lastLetterRead;
  return same(result,remote)?remote:result;
}
