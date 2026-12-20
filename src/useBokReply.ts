import { useEffect, useRef, useState } from 'react';
import { supabase } from './account';
import type { ChatTurn } from './conversations';
import { chatRequest, withReply } from './fortune/aiReply';

export function useBokReply(userId:string|undefined, active:number|null, persist:(turn:ChatTurn)=>void) {
  const [sending,setSending]=useState(false);
  const [notice,setNotice]=useState('');
  const busy=useRef<AbortController|null>(null);
  const room=useRef(active);
  useEffect(()=>{room.current=active},[active]);
  useEffect(()=>()=>{busy.current?.abort();busy.current=null},[userId]);

  // The ordinary send button never spends AI requests.
  function addTurn(turn:ChatTurn, context?:ChatTurn[]) {
    if (busy.current) return false;
    setNotice('');
    if (turn.agent || !context || !supabase || !userId) {
      persist(turn);
      return true;
    }
    if (!window.confirm('이번 질문에 AI 답장을 받을까요?\n질문과 같은 방의 최근 읽은 대화 최대 두 쌍이 OpenRouter와 무료 모델 제공사에 전달돼요. 개인정보는 쓰지 마세요.\n24시간 동안 계정당 최대 3회, 앱 전체 10회예요.')) return false;
    const controller=new AbortController();
    busy.current=controller;
    setSending(true);
    const timer=setTimeout(()=>controller.abort(),20000);
    const client=supabase;
    void (async()=>{
      let response=turn;
      let limited=false;
      try {
        const {data,error}=await client.functions.invoke('bok-chat',{
          body:chatRequest(turn,context),signal:controller.signal,
        });
        if (!error) response=withReply(turn,data?.text);
        limited=error?.context?.status===429;
      } catch { /* Retain the local answer on network errors. */ }
      finally {
        clearTimeout(timer);
        if (busy.current===controller) {
          busy.current=null;
          setSending(false);
          const fallback=response===turn;
          if (fallback) setNotice(limited?'AI 한도에 도달해 기본 답장을 보냈어요.':'AI 연결이 어려워 기본 답장을 보냈어요.');
          persist({...response,unread:room.current!==turn.sender,source:fallback?'fallback':'ai'});
        }
      }
    })();
    return true;
  }
  return {addTurn,sending,notice};
}
