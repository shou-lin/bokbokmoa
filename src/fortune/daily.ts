import { fmt, julianDay, type DayInfo } from './date';
import { ZODIAC, zodiacMatch } from './personal';
import type { UserData } from '../storage';

// 문구와 소품은 복찌가 제안하는 하루 놀이로, 운세 점수에 더하지 않는다.
const notes = [
  ['먼저 안부를 건네 봐', '문득 생각난 친구에게 “뭐 하고 지내?” 한마디 보내 볼까?', '엽서'],
  ['천천히 걸어도 좋아', '늘 지나던 길에서 처음 보는 간판을 하나 찾아봐.', '운동화'],
  ['작은 시작이 잘 어울려', '미뤄 둔 일을 딱 5분만 해 보자. 그만해도 괜찮아.', '타이머'],
  ['좋은 말은 오늘 전해 봐', '고마웠던 순간을 하나 콕 집어서 이야기해 줘.', '편지지'],
  ['머릿속에 자리를 비워 봐', '생각이 많은 날엔 종이에 적고 가장 작은 일에 동그라미!', '연필'],
  ['새로운 취향을 만날지도', '친구에게 요즘 자주 듣는 노래 한 곡을 물어봐.', '이어폰'],
  ['작은 기쁨을 남겨 봐', '오늘 마음에 든 풍경을 한 장 찍어 두자.', '카메라'],
  ['나에게도 여유를 줘', '다음 약속 전 10분은 아무 계획 없이 남겨 두자.', '손목시계'],
  ['익숙한 하루에 변화를 줘', '점심을 먹고 평소와 다른 길로 잠깐 걸어 볼까?', '가방'],
  ['혼자 고민하지 않아도 돼', '막힌 일이 있다면 믿는 사람에게 힌트 하나만 부탁해 봐.', '메모지'],
  ['나만의 시간을 챙겨 봐', '좋아하는 음료를 마실 때만큼은 휴대폰을 살짝 내려놓자.', '머그컵'],
  ['기분 좋은 약속을 잡아 봐', '보고 싶은 사람에게 같이 밥 먹을 날짜를 두 개 제안해 봐.', '달력'],
  ['오늘은 가볍게 시작해', '책상 위 한 뼘만 비워 봐. 좋아하는 물건 하나는 남겨 두고.', '작은 화분'],
  ['내 마음도 한번 물어봐', '오늘 하고 싶은 일을 세 글자로 적어 볼까?', '수첩'],
  ['새 이야기를 만나 봐', '눈에 들어온 책의 첫 문장을 소리 내서 읽어 봐.', '책갈피'],
  ['좋은 기억을 꺼내 봐', '지난 사진 한 장을 골라 함께 찍은 사람에게 보내 봐.', '사진첩'],
  ['오늘은 듣는 쪽이 돼 봐', '친구의 이야기 끝에 “그래서 어떻게 됐어?” 하고 물어봐.', '찻잔'],
  ['나한테도 칭찬 한마디', '오늘 해낸 작은 일 하나를 잊기 전에 적어 두자.', '스티커'],
  ['느긋하게 한 번 더 살펴봐', '약속을 잡았다면 시간과 장소부터 가볍게 확인해 보자.', '볼펜'],
] as const;
const colors = [
  ['살구색', '#ed9a72'], ['하늘색', '#7fb8de'], ['연두색', '#a1bd67'], ['라일락색', '#b299d0'],
  ['산호색', '#eb7969'], ['남색', '#475478'], ['버터색', '#f2d579'], ['민트색', '#7bc4ae'],
  ['장밋빛', '#c76383'], ['밤색', '#8c5746'], ['청록색', '#318e90'],
] as const;

export function dailyNote(info: DayInfo, branch?: string) {
  const index = Object.keys(ZODIAC).indexOf(branch ?? '') + 1;
  const day = julianDay(info.date);
  const [title, action, item] = notes[(day + index * 7) % notes.length];
  const [color, swatch] = colors[(day + index * 3) % colors.length];
  return { title, action, item, color, swatch };
}

export function luckyAnimals(info: DayInfo) {
  return Object.keys(ZODIAC).filter(branch => {
    const match = zodiacMatch(branch, info.dayBranch);
    return match === '육합' || match === '삼합';
  }).map(branch => ZODIAC[branch] + '띠');
}

export function letterDue(signedIn: boolean, data: Pick<UserData, 'lastLetterRead'>, date: DayInfo['date']) {
  return signedIn && data.lastLetterRead !== fmt(date);
}
