import type { IconName } from '../pixel';

const shapes = {
  send: <path d="M12 20V4m-7 7 7-7 7 7"/>,
  previous: <path d="m15 5-7 7 7 7"/>,
  next: <path d="m9 5 7 7-7 7"/>,
  globe: <><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/></>,
  warn: <path d="M10 4a2.3 2.3 0 0 1 4 0l7.4 13a2.3 2.3 0 0 1-2 3.5H4.6a2.3 2.3 0 0 1-2-3.5ZM12 9v4m0 3.5v.1"/>,
  me: <><circle cx="12" cy="8" r="4"/><path d="M4 20c0-8 16-8 16 0Z"/></>,
  kr: <><circle cx="12" cy="12" r="9"/><path d="M3 12a4.5 4.5 0 0 0 9 0 4.5 4.5 0 0 1 9 0"/></>,
  jp: <><circle cx="12" cy="10" r="5"/><path d="M3 18h18M7 21h10"/></>,
  th: <path d="M12 20C4 19 3 15 3 9q9 1 9 11Zm0 0q0-10 9-11c0 6-1 10-9 11ZM8 10q1-5 4-7 3 2 4 7"/>,
  maya: <path d="M2 20h20v-4h-3v-4h-3V8h-2V4h-4v4H8v4H5v4H2Z"/>,
  envelope: <><path d="M21.5 11.5c0 4.8-4.2 8.5-9.5 8.5-1.6 0-3-.3-4.3-.9L3 20.5l1.3-4.1a7.8 7.8 0 0 1-1.8-4.9C2.5 6.7 6.7 3 12 3s9.5 3.7 9.5 8.5Z"/><path d="M8 11.5h.1m3.9 0h.1m3.9 0h.1"/></>,
  house: <path d="M3 11q0-1.6 1.3-2.6L10 3.8a3.3 3.3 0 0 1 4 0l5.7 4.6Q21 9.4 21 11v6.5a3 3 0 0 1-3 3h-3.5V15a2.5 2.5 0 0 0-5 0v5.5H6a3 3 0 0 1-3-3Z"/>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="4"/><path d="M3 10h18M8 3v4m8-4v4M8 14h1m3 0h1m3 0h.1M8 17h1m3 0h1"/></>,
  star: <><path d="M10 4q1 9 8 9-7 1-8 9-1-8-8-9 7-1 8-9Z"/><path d="M18 2v6m-3-3h6m-1 12v3m-1.5-1.5h3"/></>,
  gear: <><circle cx="12" cy="12" r="3.2"/><path d="m9.8 3 .6-1h3.2l1 2.4 2 .9 2.4-.8 2 2.6-1 2.2.5 2.1 1.5 1.7-1 3.2-2.5.6-1.5 1.6-.4 2.4-3.3 1.1-1.8-1.7-2.1-.4-2.3 1-2.6-2.2.7-2.5-.9-2L2 13.1V10l2.4-.9.9-2-.7-2.3 2.6-2 2.1 1Z"/></>,
};
export function BokIcon({ name, size=24, className }: { name: IconName | keyof typeof shapes; size?:number; className?:string }) {
  return <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{shapes[name]}</svg>;
}
