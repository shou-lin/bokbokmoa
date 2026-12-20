import { contacts } from '../fortune/inbox';

// Shared 24px artwork keeps the silhouettes legible on every platform.
const symbols = {
  복찌: <path fill="#efa830" d="M12 1Q13 11 23 12Q13 13 12 23Q11 13 1 12Q11 11 12 1"/>,
  연애운: <path fill="#fa5988" d="M12 22C9 19 1 14 1 8a6 6 0 0 1 11-3A6 6 0 0 1 23 8C23 14 15 19 12 22"/>,
  금전운: <><circle cx="12" cy="12" r="10" fill="#ffd966" stroke="#ec9d20"/><path fill="none" stroke="#b57008" d="m6 8 3 9 3-8 3 8 3-9M5 12h14"/></>,
  직장운: <><path stroke="#67518f" fill="none" d="M8 8V5q0-2 2-2h4q2 0 2 2v3"/><rect fill="#9681da" x="1" y="6" width="22" height="15" rx="4"/><path stroke="#fcf6ff" fill="none" d="M3 11q9 4 18 0m-9 1v3"/></>,
  학업운: <><path fill="#499ae3" d="M1 5q6-2 11 1 5-3 11-1v15q-6-2-11 1-5-3-11-1Z"/><path stroke="#effbff" d="M12 7v12M5 9l3 .5M5 13l3 .5M16 9l3-.5M16 13l3-.5"/></>,
  관계운: <><path fill="#ef9477" d="M3 14Q-2 3 10 3T17 14Q13 17 8 16l-5 3Z"/><path fill="#ffbb80" stroke="#fff" d="M20 19l1 3-4-2Q6 21 8 13Q9 8 16 8t7 6q0 3-3 5Z"/></>,
  이동운: <><path fill="#46b6ce" d="M1 10 23 1l-7 22-5-8-5 4v-5Z"/><path fill="#c0f1ff" d="M6 14 21 3 11 15l-5 4Z"/></>,
  휴식운: <><path fill="#887be2" d="M20 17A10 10 0 1 1 9 2q-4 14 11 15Z"/><path fill="#ffbf45" d="m17 2 1.5 4L23 7l-4.5 1.5L17 13l-1.5-4.5L11 7l4.5-1Z"/></>,
  창작운: <><path fill="#f5aa73" d="M2 8C5 0 19-1 22 8q3 9-5 8-6-2-4 4 1 4-6 1Q-2 18 2 8"/><circle cx="7" cy="9" r="2.2" fill="#ec5979"/><circle cx="13" cy="6" r="2.2" fill="#fff097"/><circle cx="18" cy="10" r="2.2" fill="#399dc5"/><circle cx="7" cy="15" r="2" fill="#fff"/></>,
  행운템: <g fill="#4fbd85"><path stroke="#2f9662" d="M11 12q5 4 8 10"/>{[0,90,180,270].map(a=><path key={a} transform={`rotate(${a} 11 11)`} d="M11 11Q2 10 2 6T6 3Q12-1 11 11"/>)}</g>,
};

export function MessageEffect({sender}:{sender:number}) {
  const topic = contacts[sender]?.label ?? '복찌';
  const symbol = symbols[topic as keyof typeof symbols] ?? symbols.복찌;
  return <span className="message-effect" aria-hidden="true" data-topic={topic}>
    {[0,1,2,3,4].map(i=><i key={i}>
      <svg viewBox="0 0 24 24" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" focusable="false">{symbol}</svg>
    </i>)}
  </span>;
}
