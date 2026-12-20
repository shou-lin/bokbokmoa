import type { ChatTurn } from "./conversations";
import type { Delivery } from './fortune/inbox';
import type { Profile } from './fortune/personal';

export type Kind = '이사' | '계약' | '개업/투자' | '기타';

export interface Schedule {
  id: string;
  title: string;
  date: string;
  kind: Kind;
  createdAt: string;
}

export interface UserData {
  profile: Profile | null;
  schedules: Schedule[];
  onboarded: boolean;
  lastLetterRead?: string;
  messages?: Delivery[];
  history?: ChatTurn[];
}

export const emptyData = (): UserData => ({ profile: null, schedules: [], onboarded: false });
