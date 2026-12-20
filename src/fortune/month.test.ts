import { describe, expect, it } from 'vitest';
import { monthLeader, sourceReading, dayReading } from './month';
import { scoreDay, scoreRange } from './score';

const today={year:2026,month:12,day:20};

describe('월간 달력',()=>{
  it('지나간 고득점 날짜를 제외하고 오늘부터 가장 빠른 최고점을 고른다',()=>{
    const days=scoreRange({...today,day:19},3);
    days[0].average.계약=98;
    days[1].average.계약=days[2].average.계약=80;
    days[2].average.이동=100;
    expect(monthLeader(days,'계약',today)?.info.date.day).toBe(20);
    expect(monthLeader(days,'이동',today)?.info.date.day).toBe(21);
    expect(monthLeader(days,'계약',{...today,year:2027})?.info.date.day).toBe(19);
  });
  it('달력 근거에는 해당 분야의 규칙만 남긴다',()=>{
    const day=scoreDay(today);
    day.sources=day.sources.slice(0,1);
    day.sources[0].rules=[
      {name:'손 없는 날',source:'kr',signals:{이동:2},why:''},
      {name:'흑도일',source:'kr',signals:{계약:-1},why:''}
    ];
    const source = day.sources[0];
    expect(sourceReading(source,'종합')).toContain('겹쳐요');
    expect(sourceReading(source,'이동')).toContain('이동하기 좋은 날');
    expect(sourceReading(source,'계약')).toContain('서두르지');
    expect(sourceReading(source,'재물')).toContain('점수 변동 없음');
  });
  it('점수와 같은 등급의 한 줄을 보여 주고 특수한 날도 조심 등급을 우선한다',()=>{
    const day=scoreDay(today);
    day.average.계약=65;
    expect(dayReading(day,'계약')).toContain('다시 읽어');
    day.average.계약=66;
    expect(dayReading(day,'계약')).toContain('정리해');
    day.average.계약=74;
    expect(dayReading(day,'계약')).toContain('제안');
    day.sources[0].rules.push({name:'손 없는 날',source:'kr',signals:{이동:2},why:''});
    day.average.이동=65;
    expect(dayReading(day,'이동')).toContain('넉넉히');
    day.average.이동=74;
    expect(dayReading(day,'이동')).toContain('손 없는 날');
  });
});
