import { fmt, type YMD } from './date';
import { type DayResult, type Field, type Rule, type SourceResult, gradeOfAverage } from './score';

// Current month starts at today. For a tie keep the earliest available date.
export function monthLeader(days:DayResult[], field:Field, today:YMD) {
  const from = fmt(today);
  const upcoming = days.filter(day => fmt(day.info.date) >= from);
  return (upcoming.length ? upcoming : days).reduce<DayResult | undefined>(
    (best, day) => !best || day.average[field] > best.average[field] ? day : best, undefined);
}

function weight(rule:Rule, field:Field) {
  const v = rule.signals;
  return field === '종합'
    ? (v.종합 ?? 0) + ((v.이동 ?? 0) + (v.계약 ?? 0) + (v.재물 ?? 0)) / 3
    : v[field] ?? 0;
}

// Keep the month grid compact. Only the chosen date gets a sentence.
const readings = {
  종합: { 좋음:'미뤄 둔 일을 하나 시작해 봐.', 보통:'평소 리듬대로 가도 좋아.', 조심:'급한 결정은 한 번 더 살펴봐.' },
  이동: { 좋음:'가고 싶던 곳에 다녀와 봐.', 보통:'익숙한 길로 가볍게 나서 봐.', 조심:'출발 시간을 넉넉히 잡아 봐.' },
  계약: { 좋음:'준비한 제안을 건네 봐.', 보통:'약속한 내용을 정리해 봐.', 조심:'서명 전에 조건을 다시 읽어 봐.' },
  재물: { 좋음:'작은 저축부터 시작해 봐.', 보통:'평소 예산을 지켜 봐.', 조심:'장바구니를 한 번 더 살펴봐.' },
} as const;

export function dayReading(day:DayResult, field:Field) {
  const value = day.average[field];
  if (field === '이동' && value >= 74 && day.sources.some(s => s.rules.some(r => r.name === '손 없는 날')))
    return '손 없는 날이야. 이동 계획을 세워 봐.';
  if (field === '종합' && value >= 74 && day.sources.some(s => s.rules.some(r => r.name.endsWith('생일'))))
    return '생일이야. 나를 위한 시간을 내 봐.';
  return readings[field][gradeOfAverage(value)];
}

const meanings: Record<string,string> = {
  '손 없는 날':'이동하기 좋은 날',
  황도일:'새 약속에 좋은 날', 흑도일:'결정을 서두르지 않는 날',
  대안:'새 출발에 좋은 날', 우인:'축하하기 좋은 날',
  선승:'오전이 편한 날', 선부:'오후가 편한 날',
  적구:'말을 조심하는 날', 불멸:'한 번 더 살피는 날',
  일립만배일:'작은 시작을 키우는 날', 불성취일:'조건을 다시 볼 날',
  '승리의 날':'도전하기 좋은 날', '버금 길일':'시작을 돕는 날',
  흉일:'계획을 점검할 날', 대흉일:'무리하지 않는 날',
  재성일:'돈을 관리할 때', 관성일:'약속을 정하기 좋은 날',
  인성일:'배우기 좋은 날', 비겁일:'지출을 살펴볼 날',
};

// These phrases describe the app's scoring rules, not predictions.
export function ruleMeaning(rule:Rule) {
  const name = rule.name.replace(/ \(.+\)$/, '');
  const symbol = rule.name.match(/\(([^)]+)\)$/)?.[1];
  if (rule.source === 'maya') return (symbol ?? name) + '의 날';
  if (name.startsWith('수비학')) return (symbol ?? name) + '의 날';
  if (name.endsWith('충')) return '내 리듬과 엇갈리는 날';
  if (name.endsWith('합')) return '내 리듬과 맞는 날';
  if (name.endsWith('생일')) return '나를 축하하는 날';
  return meanings[name] ?? name;
}

export function sourceReading(source:SourceResult, field:Field) {
  const relevant = source.rules.filter(rule => weight(rule,field) !== 0);
  if (relevant.length === 0) return field + ' 점수 변동 없음';
  const strongest = relevant.reduce((a,b) => Math.abs(weight(a,field)) >= Math.abs(weight(b,field)) ? a : b);
  if (relevant.some(rule => weight(rule,field)*weight(strongest,field) < 0)) return '좋고 나쁜 신호가 겹쳐요';
  if (source.id === 'maya') {
    const effect = weight(strongest,field) < 0 ? '잠시 쉬어가기' :
      strongest.signals.이동 ? '가볍게 나서기' : strongest.signals.재물 ? '저축 시작하기' :
      strongest.signals.계약 ? '제안 건네기' : '새로운 일 해보기';
    return ruleMeaning(strongest).replace(/의 날$/, '') + ' · ' + effect;
  }
  return ruleMeaning(strongest);
}
