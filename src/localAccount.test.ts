import { describe, expect, it } from 'vitest';
import { browserAccounts } from './localAccount';
import { emptyData, type UserData } from './storage';

function fixture() {
  const store = new Map<string, string>();
  const storage = () => ({
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => { store.set(k, v); },
  });
  return { store, app: browserAccounts(storage), other: browserAccounts(storage) };
}
const user = 'sample@example.org';
const password = 'preview-only-2026';
const info: UserData = {
  onboarded: true,
  history:[{id:'qa',createdAt:1,sender:0,question:'나만의 질문',date:'2026-12-20',time:'10:02',
    reply:{text:'나만의 답장',field:'종합',days:[]}}],
  profile: { calendar: 'solar', birthDate: '1999-03-20', isLeapMonth: false },
  schedules: [{ id: '01', title: '테스트 이사', date: '2027-01-05', createdAt: '', kind: '이사' }],
};

describe('미리보기 계정', () => {
  it('로그아웃하고 다시 로그인하면 저장한 프로필, 일정과 대화를 복원한다', async () => {
    const { app, other, store } = fixture();
    expect((await app.open(user, password, true)).ok).toBe(true);
    const id = app.session()!.user.id;
    expect(app.load(id).payload).toEqual(emptyData());
    expect(await app.save(id, info, 0)).toBe(1);
    const raw = JSON.stringify([...store]);
    for (const s of [password, user, '1999-03-20', '테스트 이사', '나만의 질문', '나만의 답장']) expect(raw.includes(s)).toBe(false);
    app.close();
    expect(app.session()).toBe(null);
    expect((await other.open(user, password + '!', false)).ok).toBe(false);
    expect(other.session()).toBe(null);
    expect((await other.open(user, password, true)).ok).toBe(false);
    expect((await other.open(user.toUpperCase(), password, false)).ok).toBe(true);
    expect(other.load(id)).toEqual({ payload: info, version: 1 });
    other.close();
    await other.open('b@example.org', password, true);
    expect(other.load(other.session()!.user.id).payload).toEqual(emptyData());
  });
  it('다른 탭이 먼저 저장한 내용을 덮어쓰지 않는다', async () => {
    const { app, other } = fixture();
    await app.open(user, password, true);
    await other.open(user, password, false);
    const id = app.session()!.user.id;
    await app.save(id, info, 0);
    expect(await other.save(id, emptyData(), 0).then(() => false, () => true)).toBe(true);
  });
});
