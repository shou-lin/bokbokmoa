import { describe, expect, it } from 'vitest';
import { joinHistory, reconcile, type ChatTurn } from './conversations';
import { emptyData } from './storage';

const turn=(id:string,createdAt:number,sender=-1):ChatTurn=>({
  id,createdAt,sender,date:'2026-12-20',time:'11:24',question:'오늘 점수는?',
  reply:{text:'종합 점수는 70점이야.',field:'종합',days:[{date:{year:2026,month:12,day:20},weekday:0,score:70}]},
});
const phone=turn('phone',1),mac=turn('mac',2,0);

describe('메신저 기록',()=>{
  it('기기에서 순서가 바뀌거나 재시도해도 같은 질문과 답장은 한 번만 나타난다',()=>{
    expect(joinHistory([mac,phone],[phone])).toEqual([phone,mac]);
    expect(joinHistory([mac],[phone])).toEqual(joinHistory([phone],[mac]));
  });
  it('기존 계정에서 새 기기로 넘어간 뒤 서로 다른 방의 대화를 보존한다',()=>{
    const base=emptyData();
    const local={...base,history:[mac]};
    const remote={...base,history:[phone],onboarded:true};
    expect(reconcile(base,local,remote)).toEqual({...remote,history:[phone,mac]});
    expect(reconcile(base,base,remote)).toBe(remote);
  });
  it('동시에 저장한 일정과 읽음 표시는 대화와 함께 유지한다',()=>{
    const base=emptyData();
    const item={id:1,date:phone.date,time:phone.time,read:false};
    const local={...base,history:[mac],messages:[{...item,read:true}]};
    const remote={...base,schedules:[{id:'e',date:phone.date,createdAt:'',title:'나들이',kind:'기타' as const}],messages:[item]};
    expect(reconcile(base,local,remote)).toEqual({...local,schedules:remote.schedules});
  });
  it('같은 프로필의 서로 다른 수정은 덮어쓰지 않는다',()=>{
    const base=emptyData();
    const profile={birthDate:'2001-01-01',calendar:'solar' as const,isLeapMonth:false};
    expect(reconcile(base,{...base,profile},{...base,profile:{...profile,birthDate:'2001-02-01'}})).toBe(null);
  });
});
