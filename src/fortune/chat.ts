import { dailyNote } from './daily';
import { WEEKDAYS, type YMD } from './date';
import { rankDays } from './finder';
import { type DayResult, type Field } from './score';

export const dayLabel = (d: YMD, weekday: number) => d.month + '월 ' + d.day + '일 ' + WEEKDAYS[weekday] + '요일';

export function answer(question: string, week: DayResult[], branch?: string) {
  const q = question.replace(/\s/g, '');
  const field: Field = /이사|이동/.test(q) ? '이동' : /계약/.test(q) ? '계약' : /금전|재물|금융|돈/.test(q) ? '재물' : '종합';
  const fallback = { field, text: '오늘이나 내일 운세와 행운의 색, 일주일 중 좋은 날을 물어봐 주세요.', days: [] as DayResult[] };
  if (/다음주|지난|다음달|이번달|주말|모레|어제|\d+[월일]|\d+[./-]\d+|연애|건강|궁합/.test(q)) return fallback;
  if (/고마워|고맙|감사/.test(q)) return { field, text: '나도 고마워. 내일 또 만나!', days: [] as DayResult[] };
  if (/행운|아이템|한마디/.test(q)) {
    const tomorrow = q.includes('내일');
    const day = week[tomorrow ? 1 : 0];
    const note = dailyNote(day.info, branch);
    return { field, text: (tomorrow ? '내일' : '오늘') + '의 행운의 색은 ' + note.color + ', 아이템은 ' + note.item + '! ' + note.action, days: [day] };
  }
  if (field === '종합' && !/오늘|내일|운세|종합|좋은날|점수/.test(q)) return fallback;

  if (/오늘|내일/.test(q) || (field === '종합' && !/추천|언제|좋은날|일주일/.test(q))) {
    const tomorrow = q.includes('내일') && !q.includes('오늘');
    const day = week[tomorrow ? 1 : 0];
    const score = day.average;
    const extra = field === '종합' ? '이동은 ' + score.이동 + '점, 계약은 ' + score.계약 + '점이에요.' : '종합점수는 ' + score.종합 + '점이에요.';
    return { field, text: (tomorrow ? '내일' : '오늘') + '의 ' + field + ' 점수는 ' + score[field] + '점이에요. ' + extra, days: week.slice(0, 2) };
  }
  const days = rankDays(week, [field]).top.slice(0, 2);
  if (!days.length) return { field, text: '앞으로 7일 중에는 추천할 날짜가 없어요. 좋은 날 찾기에서 기간을 늘려 보세요.', days };
  const score = days[0].average[field];
  const best = days.filter(d => d.average[field] === score);
  const when = best.map(d => dayLabel(d.info.date,d.info.weekday)).join(', ');
  const lead = field === '이동' ? '이사는 ' : field === '계약' ? '계약은 ' : '';
  return { field, days, text: lead + when + '을 추천해요. 7일 중 ' + field + ' 점수가 ' + score + '점으로 가장 높아요.' };
}
