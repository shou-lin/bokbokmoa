import { localOnly } from '../account';
import { useEffect, useState } from 'react';
import { type Profile, type Saju, ZODIAC } from '../fortune/personal';
import type { Schedule } from '../storage';
import { KINDS } from '../fortune/finder';
import { BottomSheet, josa, Segmented, Sheet } from '../ui';
import { AccountGroup, FeedbackPanel } from './Account';

type Undo = { label: string; restore: () => void };

export function Settings(props: {
  saving?: boolean;
  profile: Profile | null;
  me?: Saju;
  schedules: Schedule[];
  onLogin: () => void;
  onEdit: () => void;
  onDeleteProfile: () => void;
  onRestoreProfile: (p: Profile) => void;
  onUpdateSchedule: (schedule: Schedule) => void;
  onDeleteSchedule: (id: string) => void;
  onRestoreSchedules: (list: Schedule[]) => void;
  onExportSchedule: (s: Schedule) => void;
  onDeleteAll: () => void;
  account: { email?: string; isCreator: boolean; creatorOn: boolean; onCreator: (on: boolean) => void };
}) {
  const { profile, me, schedules, account } = props;
  // 지우면 바로 지우고, 몇 초 동안 "되돌리기"를 보여준다 (확인 창 대신)
  const [draft, setDraft] = useState<Schedule | null>(null);
  const [undo, setUndo] = useState<Undo | null>(null);
  useEffect(() => {
    if (!undo) return;
    const id = setTimeout(() => setUndo(null), 6000);
    return () => clearTimeout(id);
  }, [undo]);
  const remove = (label: string, action: () => void, restore: () => void) => {
    action();
    setUndo({ label, restore });
  };
  const undoRow = (
    <div role="status">
      {undo && (
        <div className="undo-row">
          <span className="grow">{undo.label}</span>
          <button
            type="button"
            className="mini-btn"
            onClick={() => {
              undo.restore();
              setUndo(null);
            }}
          >
            되돌리기
          </button>
        </div>
      )}
    </div>
  );

  return (
    <>
    <div className="columns cols-settings">
      <Sheet className="p-profile">
        <h1 className="h-display">설정</h1>
        <p className="ui-caption">내 정보</p>
        <div className="group">
          <button className="row" type="button" onClick={props.onEdit}>
            <span className="grow">생년월일시</span>
            <span className="value">{profile ? `${profile.calendar === 'lunar' ? '음력 ' : ''}${profile.birthDate} ${profile.birthTime ?? '시간 모름'}` : '입력하기'}</span>
          </button>
          {me && (
            <div className="row">
              <span className="grow">띠 · 사주</span>
              <span className="value">
                {ZODIAC[me.yearBranch]}띠 · {me.pillars.join(' ')}
              </span>
            </div>
          )}
          {profile && (
            <button className="row danger" type="button" onClick={() => remove('내 정보를 지웠어요', props.onDeleteProfile, () => props.onRestoreProfile(profile))}>
              내 정보 삭제 (일반 모드로)
            </button>
          )}
        </div>
        {account.email ? <AccountGroup {...account} saving={props.saving} /> : (
          <button type="button" className="btn primary" onClick={props.onLogin}>로그인 · 회원가입</button>
        )}
      </Sheet>
      <Sheet className="p-schedules">
        <h2 className="h-display">일정 {schedules.length}개</h2>
        {!account.email && schedules.length > 0 && <p className="h-note">새로고침하면 비회원 일정은 사라져요. 필요한 일정은 캘린더로 내보내세요.</p>}
        {undoRow}
        {schedules.length === 0 && <p className="h-note">좋은 날 찾기나 달력에서 고른 날을 일정으로 저장하면 여기에 모여요</p>}
        {schedules.length > 0 && (
          <div className="group">
            {schedules.map((s) => (
              <div className="row" key={s.id}>
                <button type="button" className="schedule-edit grow" aria-label={`${s.date} ${s.title} 수정`} onClick={() => setDraft(s)}>
                  <span>{s.date} · 수정</span>
                  <span className="ellipsis">{s.title}</span>
                </button>
                <button type="button" className="mini-btn" onClick={() => props.onExportSchedule(s)}>
                  캘린더
                </button>
                <button type="button" className="mini-btn danger" aria-label={`${s.title} 삭제`} onClick={() => remove(`'${s.title}'${josa(s.title, '을', '를')} 지웠어요`, () => props.onDeleteSchedule(s.id), () => props.onRestoreSchedules(schedules))}>
                  삭제
                </button>
              </div>
            ))}
            <button className="row danger" type="button" onClick={() => remove(`일정 ${schedules.length}개를 모두 지웠어요`, props.onDeleteAll, () => props.onRestoreSchedules(schedules))}>
              일정 전체 삭제
            </button>
          </div>
        )}
      </Sheet>
      <Sheet className="p-about">
        {window.self === window.top && <a href="./devices.html" target="_blank" rel="noopener" className="device-link">기기별 화면 미리보기 ↗</a>}
        <FeedbackPanel email={account.email} creatorOn={account.isCreator && account.creatorOn} />
        <p className="ui-caption">{account.email ? localOnly ? '브라우저 데이터를 지우면 내 정보와 일정도 삭제돼요.' : '생년월일시와 일정은 계정에 저장돼요. 다른 기기에서도 로그인해 불러올 수 있어요.' : '비회원 정보는 새로고침하거나 로그인하면 사라져요. 로그인 후 입력한 정보만 계정에 저장돼요.'}</p>
        <p className="h-note">점수는 운의 흐름을 재미로 보여줄 뿐, 어떤 결과도 보장하지 않아요.</p>
      </Sheet>
    </div>
    {draft && (
      <BottomSheet label="일정 수정" onClose={() => setDraft(null)}>
        <form className="schedule-form" onSubmit={(e) => {
          e.preventDefault();
          if (!draft.title.trim()) return;
          props.onUpdateSchedule({ ...draft, title: draft.title.trim() });
          setUndo(null);
          setDraft(null);
        }}>
          <h2 className="h-display">일정 수정</h2>
          <div className="group">
            <label className="row">
              <span>일정 이름</span>
              <input required value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
            </label>
            <label className="row">
              <span className="grow">날짜</span>
              <input type="date" required min="1900-01-01" max="2100-12-31" value={draft.date}
                onChange={(e) => setDraft({ ...draft, date: e.target.value })} />
            </label>
          </div>
          <Segmented label="일 종류" options={KINDS} value={draft.kind} onChange={(kind) => setDraft({ ...draft, kind })} />
          <button type="submit" className="btn primary" disabled={!draft.title.trim() || !draft.date}>변경 사항 저장</button>
        </form>
      </BottomSheet>
    )}
    </>
  );
}
