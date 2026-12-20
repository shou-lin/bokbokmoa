import { julianDay, type YMD } from './date';
import { ZODIAC } from './personal';

export const contacts = [
  { name:'연애운 복찌', label:'연애운', words:/연애|짝사랑|좋아하는사람|썸|고백|소개팅|애인|남친|여친|남자친구|여자친구|데이트|재회|사랑|커플|솔로|이성운/,
    notes:['마음을 가볍게 표현해 보기 좋은 날이야.','오늘은 상대가 좋아하는 것에 귀 기울여 봐.','빠른 답장보다 다정한 한마디가 더 빛날 수 있어.'],
    tips:['“이거 보니까 네 생각이 났어” 하고 노래 한 곡을 보내 볼래?','다음에 같이 가고 싶은 곳을 하나 물어봐.','따뜻했던 순간 하나를 골라 고맙다고 말해 봐.'] },
  { name:'금전운 복찌', label:'금전운', words:/금전|돈|재물|재테크|재정|소비|지출|저축|월급|투자|주식|통장|용돈|경제운|쇼핑/,
    notes:['오늘은 작은 지출을 챙겨 보자.','오늘은 갖고 싶은 것과 꼭 필요한 걸 구분해 보는 날이야.','뜻밖에 남는 돈이 있는지 한번 찾아볼까?'],
    tips:['최근에 쓰지 않은 정기 구독이 있는지 살펴봐.','장바구니에서 한 가지만 내일까지 미뤄 봐.','잊고 있던 포인트나 쿠폰이 있는지 찾아봐.'] },
  { name:'직장운 복찌', label:'직장운', words:/직장|회사|업무|직종|취업|이직|면접|커리어|승진|사업운|진로운|직업|일운|출근|상사/,
    notes:['작은 성과가 눈에 띌 수 있는 날이야.','우선순위를 정하면 일의 흐름이 편해질 거야.','오늘은 함께 일하는 사람과 호흡을 맞춰 봐.'],
    tips:['완성한 일을 한 줄로 기록해 둬.','시작하기 전에 오늘 끝낼 일 하나만 골라 봐.','모호한 요청은 짧게 되물어 보자.'] },
  { name:'학업운 복찌', label:'학업운', words:/공부|시험|학업|합격|과제|성적|수능|자격증|학습/,
    notes:['짧게 집중하는 시간이 잘 어울려.','익숙한 내용을 복습해 보면 좋겠어.','궁금했던 부분을 해결하기 좋은 날이야.'],
    tips:['알림을 끄고 15분 동안 한 문제만 풀어 봐.','틀린 문제 하나를 골라 풀이를 말로 설명해 봐.','헷갈리는 질문을 한 줄로 적어 보자.'] },
  { name:'관계운 복찌', label:'관계운', words:/인간관계|대인|친구|우정|인맥|가족|관계운|화해|갈등|동료|모임/,
    notes:['먼저 내미는 인사가 잘 어울리는 날이야.','오늘은 상대의 이야기를 조금 더 들어 봐.','오랜만에 안부를 건네 봐.'],
    tips:['요즘 어떻게 지내는지 한마디 물어볼까?','대답을 서두르지 말고 끝까지 들어 보자.','같이 웃었던 사진을 한 장 찾아봐.'] },
  { name:'이동운 복찌', label:'이동운', words:/여행|나들이|외출|이동운|출장|이동할|산책|드라이브|휴가/,
    notes:['새로운 길이 반가울 수 있어.','가벼운 발걸음으로 출발해 볼까?','오늘은 일정 사이에 여유를 조금 두자.'],
    tips:['평소 지나쳤던 골목을 천천히 걸어 봐.','가방을 한 번 더 가볍게 정리해 봐.','출발 전에 시간과 장소를 다시 확인해 봐.'] },
  { name:'휴식운 복찌', label:'휴식운', words:/휴식|컨디션|기분|피곤|스트레스|마음운|쉬고|힐링|휴식운|잠이/,
    notes:['오늘은 속도를 늦춰도 괜찮아.','작은 쉼표가 필요한 날이야.','나에게 다정한 시간을 선물해 봐.'],
    tips:['좋아하는 음악 한 곡이 끝날 때까지 쉬어 볼까?','잠시 화면을 내려놓고 창밖을 바라봐.','오늘 해낸 일 하나를 나에게 칭찬해 줘.'] },
  { name:'창작운 복찌', label:'창작운', words:/창작|영감|아이디어|그림|디자인|글쓰기|창의력|작품/,
    notes:['작은 호기심이 좋은 재료가 될 수 있어.','익숙한 것에 변화를 줘 봐.','오늘은 완성보다 시작에 마음을 써 봐.'],
    tips:['처음 떠오른 생각 세 개를 적어 봐.','평소와 다른 색을 한 가지 골라 봐.','빈 종이에 1분만 낙서해 볼까?'] },
  { name:'행운템 복찌', label:'행운템', words:/행운|럭키|아이템|행운색|행운컬러|오늘의색|오늘의컬러|복권|로또/,
    notes:['주변을 천천히 살펴봐.','사소한 우연을 눈여겨보면 좋겠어.','오늘의 행운을 함께 찾아볼까?'],
    tips:['길에서 오늘의 색을 세 번 찾아봐.','작은 행운을 사진으로 남겨 봐.','좋았던 일 하나를 잠들기 전에 기록해 보자.'] },
] as const;

export type Delivery = { id: number; date: string; time: string; read: boolean };
function normalize(text:string){
  return text.replace(/\s/g,'').replace(/남자친구|여자친구/g,'애인').replace(/내일운/g,'내일의운');
}
export function followsTopic(text:string){
  const q=normalize(text);
  return matches(q).length===0 && /^(그럼|그러면|그사람|왜|어떻게|좀더|어떤말|뭐라고|보낼까)/.test(q)
    && !/종합|전체|이사|계약|건강|점수|운세|언제|둘다/.test(q);
}
function matches(q:string){
  return contacts.flatMap((c,id)=>c.words.test(q)?[id]:[]);
}

export function classify(text: string) {
  const q=normalize(text);
  if (/아니|말고|빼고|모르겠|여러가지|복합|종합|전체|전반|둘다|건강|궁합|이사|계약|언제|다음주|이번주|어제|모레|다음달|이번달|\d+[월일]/.test(q)) return -1;
  const candidates = matches(q);
  return candidates.length === 1 ? candidates[0] : -1;
}
export function deliver(list: Delivery[], item: Delivery) {
  return [item, ...list.filter(d => d.id !== item.id && d.date === item.date)];
}
export function topicText(id: number, date: YMD, branch?: string) {
  const topic = contacts[id];
  const index = julianDay(date) + Object.keys(ZODIAC).indexOf(branch ?? '') + 1 + id;
  return { intro: topic.notes[index % 3], tip: topic.tips[Math.floor(index / 3) % 3] };
}

// 여러 가지가 섞이면 복찌가 답한다. 별도의 문자 알림을 여러 개 만들지 않는다.
export function combinedReply(question: string, date: YMD, branch?: string) {
  const q=normalize(question);
  const hits=matches(q);
  if (hits.length < 2 || /아니|말고|빼고|어제|다음|모레/.test(q)) return '';
  const pair=hits.join(',');
  if(pair==='0,1')return '연애운과 금전운을 같이 보면, 비싼 선물보다 함께 보낼 시간이 더 잘 어울려. 가볍게 산책하자고 먼저 말해 봐.';
  if(pair==='2,3')return '직장운과 학업운을 함께 챙기려면 오늘 배운 걸 일에 하나만 써 봐. 작은 성과가 기억에도 오래 남을 거야.';
  if(pair==='2,6')return '직장운과 휴식운 모두 속도 조절이 중요해. 가장 급한 일 하나를 끝내고 잠깐 자리를 비워 봐.';
  return hits.map(id =>
    contacts[id].label + ' · ' + topicText(id,date,branch).tip).join(' ');
}
