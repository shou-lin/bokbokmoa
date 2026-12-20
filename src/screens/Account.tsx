import { CalendarIntro } from './CalendarIntro';
import { type FormEvent, useEffect, useState } from 'react';
import { type Feedback, canLogin, localOnly, listFeedback, sendFeedback, signIn, signOut, signUp, supabase } from '../account';

/** 설정 > 계정: 로그인 전에는 이메일·비밀번호, 로그인 뒤에는 계정과 (제작자라면) 제작자 모드 스위치 */
export function AccountGroup({ email, isCreator, creatorOn, onCreator, onGuest, saving }: { onGuest?: () => void; saving?: boolean; email?: string; isCreator: boolean; creatorOn: boolean; onCreator: (on: boolean) => void }) {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [form, setForm] = useState({ email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  if (email) {
    return (
      <>
        <p className="ui-caption">계정</p>
        <div className="group">
          <div className="row">
            <span className="grow ellipsis">{email}</span>
            <button type="button" className="mini-btn" disabled={saving} onClick={async () => {
              const error = await signOut();
              if (error) setMessage(error);
            }}>
              로그아웃
            </button>
          </div>
          {isCreator && (
            <label className="row">
              <span className="grow">제작자 모드</span>
              <input className="toggle" type="checkbox" checked={creatorOn} onChange={(e) => onCreator(e.target.checked)} />
            </label>
          )}
        </div>
        {message && <p className="h-note" role="alert">{message}</p>}
        <p className="ui-caption">{localOnly ? '이 브라우저에서 다시 로그인하면 내 정보와 일정, 대화를 불러와요.' : '다른 기기에서 같은 계정으로 로그인하면 생년월일시와 일정, 대화를 불러와요.'}</p>
      </>
    );
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!canLogin || busy) return;
    setBusy(true);
    setMessage('');
    try {
      const r = mode === 'login' ? await signIn(form.email.trim(), form.password) : await signUp(form.email.trim(), form.password);
      if (r.ok) {
        setForm({ ...form, password: '' });
        if (r.note) setMode('login');
      }
      setMessage(r.ok ? (r.note ?? '') : r.error);
    } catch {
      setMessage('연결을 확인하고 다시 시도해 주세요.');
    } finally { setBusy(false); }
  };

  return (
    <form onSubmit={submit}>
      <h2 className="h-display">{onGuest ? (mode === 'login' ? '안녕, 난 복찌야!' : '나만의 달력을 만들어요') : mode === 'login' ? '로그인' : '회원가입'}</h2>
      {onGuest && <p className="bk-purpose">{mode === 'login'
        ? <>로그인하면 매일 오늘의 점수와<br />행운의 아이템을 문자로 알려 줄게.</>
        : <>매일 앱에서 복찌의 문자를 받고<br />내 정보와 일정도 저장해 보세요.</>}</p>}
      {onGuest && <CalendarIntro/>}
      {!canLogin ? <p className="h-note" role="status">여기서는 비회원으로만 둘러볼 수 있어요.</p> :
        <p className="ui-caption">{localOnly
          ? '이 브라우저에만 내 정보와 일정, 대화를 저장해요. 비밀번호를 잊거나 사이트 데이터를 지우면 복구할 수 없어요.'
          : '로그인하면 생년월일시와 일정, 대화를 다른 기기에서도 불러올 수 있어요.'}
          {!onGuest && ' 비회원 정보는 옮겨지지 않아요.'}</p>}
      <div className="group">
        <label className="row">
          <span>이메일</span>
          <input disabled={busy || !canLogin} type="email" autoComplete="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="name@example.com" />
        </label>
        <label className="row">
          <span>비밀번호</span>
          <input disabled={busy || !canLogin} type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={localOnly ? 8 : 6} required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder={localOnly ? '8자 이상' : '6자 이상'} />
        </label>
      </div>
      <p className="ui-caption" role="status">
        {message}
      </p>
      <button className="btn primary" type="submit" disabled={busy || !canLogin}>
        {busy ? '잠시만요…' : mode === 'login' ? '로그인' : '가입하기'}
      </button>
      <button
        className="btn secondary"
        disabled={busy || !canLogin}
        type="button"
        onClick={() => {
          setForm({ ...form, password: '' });
          setMode(mode === 'login' ? 'signup' : 'login');
          setMessage('');
        }}
      >
        {mode === 'login' ? '처음이에요 · 가입하기' : '이미 계정이 있어요 · 로그인'}
      </button>
      {onGuest && <button type="button" className="guest-link" disabled={busy} onClick={onGuest}>저장 없이 둘러보기</button>}
    </form>
  );
}

/** 설정 셋째 칸: 보통은 피드백 보내기, 제작자 모드에서는 받은 피드백 목록 */
export function FeedbackPanel({ email, creatorOn }: { email?: string; creatorOn: boolean }) {
  // 서버 주소가 없으면(로그인 기능을 켜기 전) 계정·피드백 화면을 감춘다
  if (!supabase) return <h2 className="h-display">저장과 안내</h2>;
  if (creatorOn) return <FeedbackInbox />;
  return (
    <>
      <h2 className="h-display">제작자에게 피드백</h2>
      {email ? <FeedbackForm /> : <p className="h-note">설정 &gt; 계정에서 로그인하면 제작자에게 의견을 보낼 수 있어요.</p>}
    </>
  );
}

function FeedbackForm() {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (!text.trim()) return;
        setBusy(true);
        const r = await sendFeedback(text.trim());
        setBusy(false);
        if (r.ok) setText('');
        setMessage(r.ok ? '보냈어요. 고마워요!' : r.error);
      }}
    >
      <label className="sr-only" htmlFor="feedback-text">
        피드백 내용
      </label>
      <textarea id="feedback-text" className="feedback-input" maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} placeholder="불편했던 점, 바랐던 기능, 틀린 점수 같은 걸 적어 주세요" />
      <p className="ui-caption" role="status">
        {message}
      </p>
      <button className="btn primary" type="submit" disabled={busy || !text.trim()}>
        {busy ? '보내는 중…' : '보내기'}
      </button>
    </form>
  );
}

function FeedbackInbox() {
  const [items, setItems] = useState<Feedback[] | null>(null);
  const [error, setError] = useState('');
  const load = async () => {
    const r = await listFeedback();
    setItems(r.items);
    setError(r.error ?? '');
  };
  useEffect(() => {
    load();
  }, []);
  return (
    <>
      <div className="inbox-head">
        <h2 className="h-display">받은 피드백 {items ? items.length : ''}</h2>
        <button type="button" className="mini-btn" onClick={load}>
          새로고침
        </button>
      </div>
      {error && <p className="h-note">{error}</p>}
      {items?.length === 0 && !error && <p className="h-note">아직 받은 피드백이 없어요.</p>}
      {items?.map((f) => (
        <article key={f.id} className="sticky">
          <div className="t">
            {f.email} · {new Date(f.created_at).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
          </div>
          <div className="d">{f.message}</div>
        </article>
      ))}
    </>
  );
}
