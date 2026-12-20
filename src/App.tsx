import { useMemo, useState } from 'react';
import { CREATOR_EMAIL, signOut, useSession } from './account';
import { type Profile, sajuOf } from './fortune/personal';
import { type Field, gradeOfAverage, scoreDay } from './fortune/score';
import { buildIcs, openIcs } from './ics';
import { useAccountLoad, useAccountSave } from './useAccountData';
import { AccountGroup } from './screens/Account';
import { KIND_FIELDS, fieldScore } from './fortune/finder';
import { Calendar, type Mode } from './screens/Calendar';
import { DayDetail } from './screens/DayDetail';
import { Finder } from './screens/Finder';
import { Welcome, Guide, needsGuide } from './screens/Welcome';
import { Intro } from './screens/Intro';
import { Onboarding } from './screens/Onboarding';
import { Settings } from './screens/Settings';
import { Today } from './screens/Today';
import { type Schedule, emptyData, type UserData } from './storage';
import { addDays, fmt, parseYMD, todayKST, type YMD, WEEKDAYS, weekdayOf } from './fortune/date';
import { type IconName, PhoneShell, PixelIcon, StatusBar } from './pixel';
import { BottomSheet, Disclaimer, Sheet, shortName, signalText, sourceLabel, useMedia } from './ui';

type Tab = 'home' | 'calendar' | 'finder' | 'settings';
const TABS: [Tab, string, IconName][] = [['home', '홈', 'house'], ['calendar', '달력', 'calendar'], ['finder', '좋은 날', 'star'], ['settings', '설정', 'gear']];

// 문자 인트로는 탭(창)을 새로 열 때마다 한 번. ?tab= 으로 바로 들어오면(비교 페이지 등) 건너뛴다
const INTRO_KEY = 'bokbokmoa.intro';
function introSeen() {
  try {
    return sessionStorage.getItem(INTRO_KEY) === '1';
  } catch {
    return false;
  }
}

export function App() {
  const session = useSession();
  if (session === undefined) return <AccountStatus />;
  if (session) return <SignedIn key={session.user.id} id={session.user.id} email={session.user.email} />;
  const initial = emptyData();
  if (new URLSearchParams(location.search).get('comparison') === 'sample') {
    initial.profile = { birthDate: '2001-12-01', calendar: 'solar', isLeapMonth: false, birthTime: '02:52' };
    initial.schedules = [{ id: 'sample', title: '새집 이사', date: fmt(addDays(todayKST(), 7)), kind: '이사', createdAt: '' }];
  }
  return <Workspace initial={initial} />;
}

function AccountStatus({ error, retry }: { error?: string; retry?: () => void }) {
  return (
    <main className="app">
      <StatusBar />
      <div className="columns cols-status">
        <PhoneShell title="내 계정" icon="me">
          <p role="status">{error || '내 정보를 불러오고 있어요…'}</p>
          {error && <button className="btn primary" onClick={retry}>다시 시도</button>}
          <button className="btn secondary" onClick={() => signOut()}>로그아웃</button>
        </PhoneShell>
      </div>
      <Disclaimer />
    </main>
  );
}

function SignedIn({ id, email }: { id: string; email?: string }) {
  const { row, error, retry } = useAccountLoad(id);
  if (row === undefined) return <AccountStatus error={error} retry={retry} />;
  return <Workspace userId={id} email={email} initial={row?.payload ?? emptyData()} version={row?.version ?? 0} />;
}

function Workspace({ initial, userId, email, version = 0 }: { initial: UserData; userId?: string; email?: string; version?: number }) {
  const today = useMemo(todayKST, []);
  const [data, setData] = useState(initial);
  const { profile, schedules, onboarded } = data;
  const sync = useAccountSave(userId, initial, version, data);
  const changeProfile = (profile: Profile | null) => setData((d) => ({ ...d, profile }));
  const setOnboarded = (value: boolean) => setData((d) => d.onboarded === value ? d : { ...d, onboarded: value });
  const setSchedules = (next: Schedule[] | ((list: Schedule[]) => Schedule[])) =>
    setData((d) => ({ ...d, schedules: typeof next === 'function' ? next(d.schedules) : next }));
  const [login, setLogin] = useState(false);
  const [tab, setTab] = useState<Tab>(() => {
    const t = new URLSearchParams(location.search).get('tab');
    return TABS.some(([id]) => id === t) ? (t as Tab) : 'home';
  });
  const [editing, setEditing] = useState(false);
  const modern = document.documentElement.dataset.theme === 'almanac';
  const direct = new URLSearchParams(location.search).has('tab');
  const [landing, setLanding] = useState(modern && !direct && !userId);
  const [guide, setGuide] = useState(() => modern && !direct && !!userId && !initial.onboarded && needsGuide());
  const [intro, setIntro] = useState(() => !modern && !direct && !introSeen());
  const isCreator = email?.toLowerCase() === CREATOR_EMAIL;
  const [creatorOn, changeCreator] = useState(false);
  const [highlight, setHighlight] = useState(() => new Set<string>());
  const [selected, setSelected] = useState<YMD>(today);
  const [month, setMonth] = useState({ year: today.year, month: today.month });
  const [field, setField] = useState<Field>('종합');
  const [mode, setMode] = useState<Mode>('나');
  const [sheetOpen, setSheetOpen] = useState(false);
  // 아이패드 가로·컴퓨터에서는 날짜 상세를 옆 칸에, 그 밖에는 아래 시트로 연다
  const sideDetail = useMedia('(min-width: 768px) and (orientation: landscape), (min-width: 1400px)');
  const desktop = useMedia('(min-width: 1400px)');

  const me = useMemo(() => {
    try {
      return profile ? sajuOf(profile) : undefined;
    } catch {
      return undefined;
    }
  }, [profile]);
  const calMe = mode === '나' ? me : undefined;

  // 원하면 같은 내용을 .ics로 열어 iOS 캘린더에도 넣는다
  const exportSchedule = (s: Schedule) => {
    const fields = KIND_FIELDS[s.kind];
    const day = scoreDay(parseYMD(s.date), me);
    const score = fieldScore(day, fields);
    const reasons = day.sources.flatMap((x) => x.rules).filter((r) => fields.some((field) => (r.signals[field] ?? 0) !== 0));
    const description = [
      `복복모아 · ${fields.join('·')} 평균 ${score}점 (${gradeOfAverage(score)})`,
      ...reasons.map((r) => `${sourceLabel(r.source)} · ${shortName(r.name)} ${signalText(r)}`),
      ...day.alerts.map((a) => `⚠️ ${a.name}`),
      '점수는 운의 흐름을 재미로 보여주는 것이며, 어떤 결과도 보장하지 않습니다.',
    ].join('\n');
    openIcs(buildIcs(s, description), `bokbokmoa-${s.date}.ics`);
  };
  const addSchedule = (s: Omit<Schedule, 'id' | 'createdAt'>) => {
    const created: Schedule = { ...s, id: crypto.randomUUID(), createdAt: new Date().toISOString() };
    setSchedules((list) => [...list, created].sort((a, b) => a.date.localeCompare(b.date)));
    return created;
  };

  const closeIntro = () => {
    try {
      sessionStorage.setItem(INTRO_KEY, '1');
    } catch {}
    setIntro(false);
  };
  const openApp = (date = selected) => {
    setGuide(false);
    setLanding(false);
    setLogin(false);
    setEditing(false);
    setOnboarded(true);
    setTab(fmt(date) === fmt(today) ? 'home' : 'calendar');
  };
  const enter = (date: YMD, explain: boolean) => {
    setSelected(date);
    setMonth({ year: date.year, month: date.month });
    if (explain) setGuide(true);
    else openApp(date);
  };
  const finishGuide = () => {
    if (landing || (userId && !onboarded && !direct)) openApp();
    else setGuide(false);
  };
  const tutorial = guide && <Guide today={today} signedIn={!!userId} back={() => setGuide(false)} finish={finishGuide} />;
  if (landing) return (
    <>
      <Welcome today={today} help={(date) => enter(date, true)}
        enter={(date) => enter(date, needsGuide())}
        login={() => { setLanding(false); if (userId) navigate('settings'); else setLogin(true); }} signedIn={!!userId} />
      {tutorial}
    </>
  );
  const entry = intro ? (
      <Intro
        today={today}
        me={me}
        onLogin={userId ? undefined : () => { closeIntro(); setLogin(true); }}
        onDetail={() => {
          closeIntro();
          setEditing(true);
        }}
        onSkip={() => {
          closeIntro();
          setOnboarded(true);
        }}
      />
  ) : login && !userId ? (
    <PhoneShell title="내 계정" icon="me">
      <Sheet>
        <AccountGroup isCreator={false} creatorOn={false} onCreator={changeCreator} />
        <button className="btn secondary" onClick={() => { setLogin(false); if (modern && !onboarded && !direct) setLanding(true); }}>돌아가기</button>
      </Sheet>
    </PhoneShell>
  ) : (!modern && !onboarded && !direct) || editing ? (
      <PhoneShell title={editing ? '내 정보 고치기' : '답장 · 생년월일'} icon="me">
        <Onboarding
          email={email}
          onLogin={() => setLogin(true)}
          initial={editing ? profile : null}
          onDone={(p) => {
            changeProfile(p);
            setMode('나');
            setOnboarded(true);
            setEditing(false);
          }}
          onSkip={() => {
            setOnboarded(true);
            setEditing(false);
          }}
        />
      </PhoneShell>
  ) : null;

  function navigate(next: Tab) {
    if (intro) closeIntro();
    setLogin(false);
    setEditing(false);
    setOnboarded(true);
    setTab(next);
  }

  // 날짜 상세 칸이 화면에 있으면 거기에, 없으면 아래 시트로 연다
  const detailShown = !entry && ((tab === 'calendar' && sideDetail) || (tab === 'home' && desktop));
  const select = (d: YMD, open = true) => {
    setSelected(d);
    if (open && !detailShown) setSheetOpen(true);
  };
  const calendar = (
    <Calendar highlight={highlight} onClear={() => setHighlight(new Set())} month={month} onMonth={(m) => {
      setMonth(m);
      setSelected(m.year === today.year && m.month === today.month ? today : { ...m, day: 1 });
    }} today={today} selected={selected} onSelect={select} field={field} onField={setField} mode={me ? mode : '일반'} onMode={setMode} me={me} schedules={schedules} />
  );
  const detail = <DayDetail signedIn={!!userId} key={fmt(selected)} date={selected} me={calMe} field={field} schedules={schedules} onAdd={addSchedule} onExport={exportSchedule} />;

  return (
    <>
      <nav className="nav" aria-label="메뉴">
        <span className="logo">{desktop ? '복복모아' : '복복'}</span>
        {!modern && <button type="button" onClick={() => { setLogin(false); setEditing(false); setIntro(true); }}>
          <PixelIcon name="envelope" size={2} className="nav-icon" />
          오늘
        </button>}
        {TABS.map(([id, label, icon]) => (
          <button key={id} type="button" aria-current={!entry && tab === id ? 'page' : undefined} onClick={() => navigate(id)}>
            <PixelIcon name={icon} size={2} className="nav-icon" />
            {label}
          </button>
        ))}
        <span className="today-label">
          {today.month}월 {today.day}일 {WEEKDAYS[weekdayOf(today)]}요일
        </span>
      </nav>
      <main className="app">
        {modern ? (
          <div className="app-heading">
            <button className="brand" onClick={() => { setLanding(true); setEditing(false); setLogin(false); }}>복복모아</button>
            <button onClick={() => setGuide(true)}>사용 방법</button>
            {!userId && !login && !editing && tab !== 'settings' && <button onClick={() => setLogin(true)}>로그인</button>}
          </div>
        ) : <StatusBar />}
        {sync.error && <div className="sync-error" role="alert">저장되지 않았어요. {sync.error} <button className="mini-btn" onClick={sync.retry}>다시 저장</button></div>}
        {sync.busy && <span className="sync-busy" role="status">계정에 저장 중…</span>}
        {/* 모든 탭이 같은 틀(칸 구성)을 쓴다. 칸 수는 화면 크기가 정한다: 1칸 · 2칸(아이패드 가로) · 3칸(컴퓨터) */}
        {entry && (
          <div className="columns cols-entry" key={intro ? 'intro' : login ? 'login' : 'profile'}>
            {desktop && <Today today={today} me={me} schedules={schedules} onOpenSettings={() => { setIntro(false); setLogin(false); setEditing(true); }} />}
            {entry}
            {sideDetail && <Sheet>{calendar}</Sheet>}
          </div>
        )}
        {!entry && tab === 'home' && (
          <div className="columns cols-home">
            <Today today={today} me={me} schedules={schedules} onOpenSettings={() => setEditing(true)}
              openDate={modern ? (date, nextField) => {
                setMonth({ year: date.year, month: date.month });
                setField(nextField);
                setMode(me ? '나' : '일반');
                setSelected(date);
                navigate('calendar');
                setSheetOpen(!sideDetail);
              } : undefined} />
            <Sheet className="wide-only">{calendar}</Sheet>
            <Sheet className="desktop-only">{detail}</Sheet>
          </div>
        )}
        {!entry && tab === 'calendar' && (
          <div className="columns cols-calendar">
            <Sheet>{calendar}</Sheet>
            <Sheet className="wide-only">{detail}</Sheet>
          </div>
        )}
        {/* 다른 탭에 다녀와도 찾은 결과가 남도록 좋은 날 찾기는 숨기기만 한다 */}
        <Finder signedIn={!!userId} hidden={!!entry || tab !== 'finder'} today={today} me={me} schedules={schedules} onHighlight={setHighlight} onSave={addSchedule} onExport={exportSchedule} />
        {!entry && tab === 'settings' && (
          <Settings
            profile={profile}
            me={me}
            schedules={schedules}
            onLogin={() => setLogin(true)}
            onEdit={() => setEditing(true)}
            onDeleteProfile={() => {
              changeProfile(null);
              setMode('일반');
            }}
            onRestoreProfile={(p) => {
              changeProfile(p);
              setMode('나');
            }}
            onUpdateSchedule={(updated) => setSchedules((list) => list
              .map((s) => s.id === updated.id ? updated : s)
              .sort((a, b) => a.date.localeCompare(b.date)))}
            onDeleteSchedule={(id) => setSchedules((l) => l.filter((s) => s.id !== id))}
            onRestoreSchedules={setSchedules}
            onExportSchedule={exportSchedule}
            onDeleteAll={() => setSchedules([])}
            account={{ email, isCreator, creatorOn, onCreator: changeCreator }}
          />
        )}
        <Disclaimer />
      </main>
      {tutorial}
      {sheetOpen && (
        <BottomSheet label={`${selected.month}월 ${selected.day}일 상세`} onClose={() => setSheetOpen(false)}>
          {detail}
        </BottomSheet>
      )}
    </>
  );
}
