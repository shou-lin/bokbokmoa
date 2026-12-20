import {useRef} from 'react';
import {BokIcon} from './BokIcon';
import {THAI_KALAYOK} from '../fortune/rules';

const title = '달력 하나하나 뭐를 말하는 걸까?';
const calendars = [
  ['한국', '이동과 약속', '음력 날짜로 손 없는 날을 찾아 이동 점수에 반영해. 황도일과 흑도일은 약속을 정할 때 참고해.'],
  ['일본', '새 출발과 계약', '하루에 여섯 이름 중 하나를 붙이는 육요를 봐. 대안은 새 일을 시작하기 좋은 날로, 불멸은 한 번 더 살필 날로 읽어. 일립만배일은 재물과 계약에도 반영해.'],
  ['태국', '요일과 계획', '해마다 정한 요일표를 봐. 도전하기 좋은 요일과 계획을 점검할 요일을 종합·계약 점수에 반영해.'],
  ['마야', '하루의 상징', '숫자 13개와 날 이름 20개를 짝짓는 260일 달력인 촐킨을 봐. 복복모아에서는 ‘길’을 뜻하는 에브를 이동에, ‘씨앗’을 뜻하는 칸을 재물에 연결해.'],
] as const;

export function CalendarIntro() {
  const modal = useRef<HTMLDialogElement>(null);
  const period = THAI_KALAYOK[0];
  return <>
    <button type="button" className="calendar-intro-link" aria-haspopup="dialog" onClick={()=>modal.current?.showModal()}>
      <BokIcon name="calendar" size={18}/><span>{title}</span><BokIcon name="next" size={15}/>
    </button>
    <dialog ref={modal} aria-label={title} className="calendar-intro"
      onClick={e=>{if(e.target===e.currentTarget)modal.current?.close()}}>
      <div>
        <header><h2>{title}</h2><button type="button" onClick={()=>modal.current?.close()}>닫기</button></header>
        <p>같은 날도 달력마다 다르게 읽어. 복찌가 어떤 기준을 함께 보는지 알려 줄게.</p>
        <dl>{calendars.map(([name,role,text])=><div key={name}>
          <dt>{name} <span>{role}</span></dt>
          <dd>{text}</dd>
        </div>)}</dl>
        <p>예를 들어 계약 날짜를 고르면 각 달력의 계약 점수를 평균 내. ‘나’를 선택하면 내 생년월일로 계산한 점수도 함께 들어가.</p>
        <small>태국은 {period.from} ~ {period.to}만 반영해. 서양의 주의 알림은 점수에서 제외해. 해석은 복복모아에서 재미로 볼 수 있게 정한 기준이야.</small>
      </div>
    </dialog>
  </>;
}
