import { useState } from 'react';
import { dailyNote, luckyAnimals } from '../fortune/daily';
import { ZODIAC } from '../fortune/personal';
import type { DayInfo } from '../fortune/date';

export function Daily({ info, branch }: { info: DayInfo; branch?: string }) {
  const [pick, setPick] = useState(branch ?? '');
  const note = dailyNote(info, pick);
  return <section className="daily-note" aria-label="복찌의 한마디">
    <label>복찌의 한마디
      <select aria-label="한마디를 볼 띠" value={pick} onChange={e => setPick(e.target.value)}>
        <option value="">모두에게</option>
        {Object.entries(ZODIAC).map(([id, name]) => <option key={id} value={id}>{name}띠{branch === id ? ' · 나' : ''}</option>)}
      </select>
    </label>
    <div aria-live="polite">
      <strong>{note.title}</strong>
      <p>{note.action}</p>
      <div className="daily-lucky">행운의 색 <i style={{ background: note.swatch }} />{note.color}　·　{note.item}</div>
    </div>
    <details><summary>오늘 일진과 잘 맞는 띠</summary>
      <p>{luckyAnimals(info).join(' · ')}<br/>오늘의 일진과 육합 또는 삼합인 띠야.</p>
      <small>띠를 바꾸면 한마디와 행운의 소품만 달라져. 점수와 내 정보는 그대로야.</small>
    </details>
  </section>;
}
