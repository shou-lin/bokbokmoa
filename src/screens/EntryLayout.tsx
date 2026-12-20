import { useState, type ReactNode } from 'react';
import { Calendar } from './Calendar';
import { Today } from './Today';
import { Sheet, useMedia } from '../ui';
import { todayKST, fmt, type YMD } from '../fortune/date';
import { scoreDay, type Field } from '../fortune/score';

// Before sign-in only general public scores are shown. Changing a date never creates a user record.
export function EntryLayout({ children, initialDate }: { children: ReactNode; initialDate?: YMD }) {
  const desktop = useMedia('(min-width: 1400px)');
  const wide = useMedia('(min-width: 768px) and (orientation: landscape), (min-width: 1400px)');
  const [today] = useState(() => initialDate ?? todayKST());
  const [selected, select] = useState(today);
  const [month, setMonth] = useState({ year: today.year, month: today.month });
  const [field, setField] = useState<Field>('종합');
  return <div className="entry-layout">
    {desktop && <Today today={today} schedules={[]} onOpenSettings={() => document.querySelector<HTMLInputElement>('.bk-entry input, .bk-entry button.primary')?.focus()} />}
    <main className="bk-entry">{children}</main>
    {wide && <Sheet className="public-month">
      <Calendar today={today} month={month} onMonth={m=>{setMonth(m);select({...m,day:1});}} selected={selected} onSelect={select}
        field={field} onField={setField} mode="일반" onMode={()=>{}} schedules={[]} highlight={new Set()} onClear={()=>{}}/>
      <p className="entry-score" aria-live="polite">{fmt(selected)} · 일반 {field} {scoreDay(selected).average[field]}점</p>
    </Sheet>}
  </div>;
}
