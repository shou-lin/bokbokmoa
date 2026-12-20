import { demoMode } from './demo';
import { useBokReply } from './useBokReply';
import { consult } from './fortune/consult';
import { joinHistory, markSeen, unreadReplies, type ChatTurn } from './conversations';
import { useEffect, useMemo, useState } from 'react';
import { localOnly, CREATOR_EMAIL, saveAccount, supabase, signOut, useSession } from './account';
import { type Profile, sajuOf } from './fortune/personal';
import { type Field, gradeOfAverage, scoreDay } from './fortune/score';
import { buildIcs, openIcs } from './ics';
import { useAccountLoad, useAccountSave } from './useAccountData';
import { BokStage } from './screens/BokStage';
import brand from './assets/bokjji/brand.png';
import { BokIcon } from './screens/BokIcon';
import { ContactPhoto, Inbox, MailContext, MailLayout } from './screens/Inbox';
import { contacts, deliver } from './fortune/inbox';
import { CalendarIntro } from './screens/CalendarIntro';
import { EntryLayout } from './screens/EntryLayout';
import { dayInfo } from './fortune/date';
import { dailyNote, letterDue } from './fortune/daily';
import { BokHome, BokMessages } from './screens/BokHome';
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

const demo = !!demoMode;
const demoDate = parseYMD('2026-12-18');
export function App() {
  if (demoMode === 'love') return <SignedOut />;
  if (demo) return <Workspace initial={emptyData()} startInChat />;
  return <AccountApp/>;
}
function AccountApp() {
  const session = useSession();
  if (session === undefined) return <AccountStatus />;
  if (session) return <SignedIn key={session.user.id} id={session.user.id} email={session.user.email} />;
  return <SignedOut />;
}

function SignedOut() {
  const [guest, setGuest] = useState<'home' | 'chat' | 'move' | null>(null);
  const params = new URLSearchParams(location.search);
  if (!guest && (demoMode === 'love' || (document.documentElement.dataset.bok && !params.has('comparison') && !params.has('tab')))) {
    return <EntryLayout initialDate={demoMode === 'love' ? demoDate : undefined}><article>
      <strong>복복모아</strong>
      <div className="bk-welcome" aria-hidden="true"><BokStage play={-1} setPlay={()=>{}} welcome/></div>
      {demoMode === 'love' ? <form onSubmit={event => { event.preventDefault(); setGuest('chat'); }}>
        <h2 className="h-display">안녕, 난 복찌야!</h2>
        <p className="bk-purpose">좋아하는 사람에게 먼저 연락해 볼까?<br />첫마디부터 데이트 날짜까지 같이 생각해 보자.</p>
        <CalendarIntro />
        <p className="ui-caption">비회원 시연 · 2026년 12월 18일 기준<br />새로고침하면 처음으로 돌아와.</p>
        <button className="btn primary" type="submit">복찌에게 문자하기</button>
        <button className="btn secondary" type="button" onClick={() => setGuest('home')}>홈 둘러보기</button>
        <button className="guest-link" type="button" onClick={() => setGuest('move')}>이삿날 조건 비교하기</button>
      </form> : <AccountGroup isCreator={false} creatorOn={false} onCreator={() => {}} onGuest={() => setGuest('home')} />}
    </article></EntryLayout>;
  }
  const initial = emptyData();
  if (new URLSearchParams(location.search).get('comparison') === 'sample') {
    initial.profile = { birthDate: '2001-12-01', calendar: 'solar', isLeapMonth: false, birthTime: '02:52' };
    initial.schedules = [{ id: 'sample', title: '새집 이사', date: fmt(addDays(todayKST(), 7)), kind: '이사', createdAt: '' }];
  }
  return <Workspace initial={initial} startInChat={guest === 'chat' || guest === 'move'} loveDemo={demoMode === 'love' && guest !== 'move'} />;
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
  const { row: loaded, error, retry } = useAccountLoad(id);
  const [saved, setSaved] = useState<{ payload: UserData; version: number }>();
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState('');
  const row = saved ?? loaded;
  if (row === undefined) return <AccountStatus error={error} retry={retry} />;
  if (document.documentElement.dataset.bok && !row?.payload.profile && !row?.payload.onboarded) {
    const finish = async (profile: Profile | null) => {
      if (busy) return;
      const payload = { ...(row?.payload ?? emptyData()), profile, onboarded: true };
      setBusy(true);
      setFailure('');
      try {
        const version = await saveAccount(id, payload, row?.version ?? 0);
        setSaved({ payload, version });
      } catch (e) {
        setFailure(e instanceof Error ? e.message : '다시 시도해 주세요.');
      } finally { setBusy(false); }
    };
    return <EntryLayout><article>
      <strong>복복모아</strong>
      <div className="bk-welcome small" aria-hidden="true"><BokStage play={-1} setPlay={()=>{}} welcome/></div>
      <Onboarding first email={email} initial={null} busy={busy} error={failure}
        onLogin={() => {}} onDone={finish} onSkip={() => finish(null)} />
      <button className="guest-link" disabled={busy} onClick={async () => setFailure(await signOut() ?? '')}>로그아웃</button>
    </article></EntryLayout>;
  }
  return <Workspace userId={id} email={email} initial={row?.payload ?? emptyData()} version={row?.version ?? 0} />;
}

function Workspace({ initial, userId, email, version = 0, startInChat = false, loveDemo = false }: { loveDemo?: boolean; startInChat?: boolean; initial: UserData; userId?: string; email?: string; version?: number }) {
  const [today, setToday] = useState(() => demo ? demoDate : todayKST());
  useEffect(() => {
    if(demo)return;
    const refresh = () => {
      if (document.hidden) return;
      const now = todayKST();
      setToday(previous => fmt(previous) === fmt(now) ? previous : now);
    };
    const timer = window.setInterval(refresh, 30000);
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('pageshow', refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('pageshow', refresh);
    };
  }, []);
  const [data, setData] = useState(initial);
  const { profile, schedules, onboarded } = data;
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
  const bok = !!document.documentElement.dataset.bok;
  const [weekOpen,setWeekOpen] = useState(false);
  const [thread, setThread] = useState<number | null>(startInChat ? -1 : null);
  const pending=useMemo(()=>unreadReplies(data.history),[data.history]);
  const unread = letterDue(!!userId, data, today)||pending.has(-1);
  const received = (data.messages ?? []).filter(m => m.date === fmt(today) && contacts[m.id]);
  for(const [id,t] of pending){
    if(id<0)continue;
    const index=received.findIndex(m=>m.id===id);
    if(index!==-1)received.splice(index,1);
    received.unshift({id,date:t.date,time:t.time,read:false});
  }
  const latest = received.find(m => !m.read);
  const anyNew = unread || !!latest;
  const [messageDate, setMessageDate] = useState(() => {
    const requested = new URLSearchParams(location.search).get('tab');
    return startInChat || (bok && requested === 'today') ? fmt(today) : '';
  });
  const [landing, setLanding] = useState(!startInChat && modern && !direct && (bok || !userId));
  const messagesOpen = bok && messageDate === fmt(today);
  const sync = useAccountSave(userId, initial, version, data, setData, messagesOpen);
  const splitMessages = useMedia('(min-width: 768px)');
  const [guide, setGuide] = useState(() => !bok && modern && !direct && !!userId && !initial.onboarded && needsGuide());
  const [intro, setIntro] = useState(() => !modern && !direct && !introSeen());
  const isCreator = !!supabase && email?.toLowerCase() === CREATOR_EMAIL;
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
  const swatch = dailyNote(dayInfo(today), me?.yearBranch).swatch;
  useEffect(() => {
    if (!bok) return;
    const style = document.documentElement.style;
    const meta = document.querySelector('meta[name="theme-color"]');
    const previous = meta?.getAttribute('content');
    style.setProperty('--lucky', swatch);
    meta?.setAttribute('content', swatch);
    return () => {
      style.removeProperty('--lucky');
      if (previous) meta?.setAttribute('content', previous);
    };
  }, [bok, swatch]);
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
    setWeekOpen(false);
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
  function openDate(date: YMD, nextField: Field, showDetail = true) {
    setMonth({ year: date.year, month: date.month });
    setField(nextField);
    setMode(me ? '나' : '일반');
    setSelected(date);
    navigate('calendar');
    setSheetOpen(showDetail && !sideDetail);
  }
  const front = landing || messagesOpen;
  function openFront(messages: boolean) {
    setLogin(false);
    setEditing(false);
    setWeekOpen(false);
    setSheetOpen(false);
    setGuide(false);
    if (intro) closeIntro();
    setMessageDate(messages ? fmt(today) : '');
    setLanding(true);
    window.scrollTo(0, 0);
  }
  function sendTopic(id: number, read = false) {
    const item = { id, date: fmt(today), time: new Date().toLocaleTimeString('ko-KR', {
      hour:'2-digit', minute:'2-digit', hourCycle:'h23', timeZone:'Asia/Seoul',
    }), read };
    setData(d => ({ ...d, messages: deliver(d.messages ?? [], item) }));
  }
  const responses=useBokReply(userId,messagesOpen?thread:null,(turn:ChatTurn)=>{
    setData(d=>({...d,history:joinHistory(d.history,[turn])}));
    if(!turn.source&&turn.unread&&!splitMessages)setThread(null);
  });
  function readTopic(id: number) {
    setData(d=>markSeen(d,id));
    if (id === -1 && unread) setData(d => ({ ...d, lastLetterRead:fmt(today) }));
    if (id >= 0) {
      const mail = received.find(m => m.id === id);
      if (!mail) sendTopic(id, true);
      else if (!mail.read) setData(d => ({ ...d, messages:d.messages?.map(m => m.id === id ? {...m, read:true} : m) }));
    }
    setThread(id);
    openFront(true);
  }
  function showList(){
    setThread(null);
    openFront(true);
  }
  // Do not silently clear unread previews when opening the wide layout.
  useEffect(()=>{
    if(!messagesOpen||!splitMessages||thread!==null)return;
    const last=data.history?.at(-1)?.sender??-1;
    if(!pending.has(last)&&!(last===-1&&unread))setThread(last);
    else if(!unread)setThread(-1);
  },[messagesOpen,splitMessages,thread,pending,unread,data.history]);
  const frontPage = messagesOpen ? (
    <MailLayout composing={thread===null} onQuestion={(text,ai)=>responses.addTurn(consult(text,today,me,null,data.history?.at(-1)),ai?(data.history??[]):undefined)}>
      {(splitMessages || thread === null) && <Inbox selected={thread}/>}
      {thread !== null ? <BokMessages key={fmt(today) + thread} today={today} me={me} schedules={schedules} openDate={openDate}
        close={()=>setThread(null)} details={() => navigate('home')}
        original={() => { navigate('home'); setIntro(true); }} /> :
        splitMessages && <section className="mail-empty">
          <button onClick={()=>readTopic(-1)}><ContactPhoto id={-1}/>
            <strong>복찌에게 물어보기</strong>
            <span>{unread ? '오늘의 운세 문자가 도착했어.' : '어떤 복찌에게 물어볼지 고민되면 나한테 말해 줘.'}</span></button>
        </section>}
    </MailLayout>
  ) : bok && !weekOpen ? (
    <BokHome key={fmt(today)} today={today} unread={anyNew} messages={showList}
      me={me} signedIn={!!userId} go={navigate} week={() => setWeekOpen(true)}
      guide={() => setGuide(true)} openDate={openDate} />
  ) : (
    <Welcome today={today} help={(date) => enter(date, true)}
      enter={(date) => enter(date, needsGuide())}
      login={() => { setLanding(false); if (userId) navigate('settings'); else setLogin(true); }} signedIn={!!userId} />
  );
  if (landing && !bok) return <>{frontPage}{tutorial}</>;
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
          if (bok && me) openDate(today, '종합', false);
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
    setMessageDate('');
    setSheetOpen(false);
    if (bok) window.scrollTo(0, 0);
    setLanding(false);
    setWeekOpen(false);
    if (intro) closeIntro();
    setLogin(false);
    setEditing(false);
    setOnboarded(true);
    setTab(next);
  }

  // 날짜 상세 칸이 화면에 있으면 거기에, 없으면 아래 시트로 연다
  const detailShown = front ? desktop : !entry && ((tab === 'calendar' && sideDetail) || (tab === 'home' && desktop));
  const select = (d: YMD, open = true) => {
    setSelected(d);
    if (front && sideDetail && !desktop && open) { navigate('calendar'); return; }
    if (open && !detailShown) setSheetOpen(true);
  };
  const calendar = (
    <Calendar showIntro={bok && !front && !entry && tab === 'calendar'} highlight={highlight} onClear={() => setHighlight(new Set())} month={month} onMonth={(m) => {
      setMonth(m);
      setSelected(m.year === today.year && m.month === today.month ? today : { ...m, day: 1 });
    }} today={today} selected={selected} onSelect={select} field={field} onField={setField} mode={me ? mode : '일반'} onMode={setMode} me={me} schedules={schedules} />
  );
  const detail = <DayDetail signedIn={!!userId} key={fmt(selected)} date={selected} me={calMe} field={field} schedules={schedules} onAdd={addSchedule} onExport={exportSchedule} />;

  return (
    <MailContext.Provider value={{
      thread:thread ?? -1, history:data.history,
      ...responses, pending, demo, loveDemo,
      storage:!userId?'guest':localOnly?'browser':'account',
      saving:sync.busy, failed:!!sync.error,
      list:received, unread, open:readTopic, showList }}>
      {bok ? <nav className="bok-tabs" aria-label="메뉴">
        <button type="button" data-unread={anyNew || undefined} aria-label={anyNew ? '오늘, 새 메시지' : '오늘 메시지'} aria-current={messagesOpen || intro ? 'page' : undefined} onClick={showList}>
          <BokIcon name="envelope" />오늘
        </button>
        {TABS.map(([id, label, icon]) => (
          <button key={id} type="button"
            aria-current={!messagesOpen && !intro && (landing ? id === 'home' : id === tab) ? 'page' : undefined}
            onClick={() => id === 'home' ? openFront(false) : navigate(id)}>
            <BokIcon name={icon} />{label}
          </button>
        ))}
      </nav> : <nav className="nav" aria-label="메뉴">
        <span className="logo">{desktop ? '복복모아' : '복복'}</span>
        {!modern && <button type="button" onClick={() => { setLogin(false); setEditing(false); setIntro(true); }}>
          <PixelIcon name="envelope" size={2} className="nav-icon" />
          오늘
        </button>}
        {TABS.map(([id, label, icon]) => (
          <button key={id} type="button" aria-current={!front && !entry && tab === id ? 'page' : undefined} onClick={() => navigate(id)}>
            <PixelIcon name={icon} size={2} className="nav-icon" />
            {label}
          </button>
        ))}
        <span className="today-label">
          {today.month}월 {today.day}일 {WEEKDAYS[weekdayOf(today)]}요일
        </span>
      </nav>}
      {front && <>
        {sync.error && <div className="sync-error" role="alert">저장되지 않았어요. {sync.error} <button className="mini-btn" onClick={sync.retry}>다시 저장</button></div>}
        {weekOpen ? frontPage : <div className="bok-front">
          {frontPage}
          {!messagesOpen && sideDetail && <Sheet className="front-month">{calendar}</Sheet>}
          {!messagesOpen && desktop && <Sheet className="front-detail">{detail}</Sheet>}
        </div>}
      </>}
      <main className="app" hidden={front}>
        {modern ? (
          <div className="app-heading">
            <button className="brand" onClick={() => openFront(false)}>{bok && <img src={brand} width="32" height="32" alt=""/>}복복모아</button>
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
        {!front && !entry && tab === 'home' && (
          <div className="columns cols-home">
            <Today today={today} me={me} schedules={schedules} onOpenSettings={() => setEditing(true)}
              openDate={modern ? openDate : undefined} />
            <Sheet className="wide-only">{calendar}</Sheet>
            <Sheet className="desktop-only">{detail}</Sheet>
          </div>
        )}
        {!front && !entry && tab === 'calendar' && (
          <div className="columns cols-calendar">
            <Sheet>{calendar}</Sheet>
            <Sheet className="wide-only">{detail}</Sheet>
          </div>
        )}
        {/* 다른 탭에 다녀와도 찾은 결과가 남도록 좋은 날 찾기는 숨기기만 한다 */}
        <Finder openDate={openDate} signedIn={!!userId} hidden={front || !!entry || tab !== 'finder'} today={today} me={me} schedules={schedules} onHighlight={setHighlight} onSave={addSchedule} onExport={exportSchedule} />
        {!front && !entry && tab === 'settings' && (
          <Settings saving={sync.busy}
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
    </MailContext.Provider>
  );
}
