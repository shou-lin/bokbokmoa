import { useEffect, useRef, useState } from 'react';
import { loadAccount, saveAccount } from './account';
import type { UserData } from './storage';

// 한 번에 한 요청만 보내고 저장 중 추가 변경은 최신 상태로 모아 보낸다.
export function useAccountSave(id: string | undefined, initial: UserData, initialVersion: number, data: UserData) {
  const version = useRef(initialVersion);
  const saved = useRef(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!id || busy || error || saved.current === data) return;
    setBusy(true);
    saveAccount(id, data, version.current).then((next) => {
      version.current = next;
      saved.current = data;
    }).catch((e) => setError(e.message)).finally(() => setBusy(false));
  }, [id, data, busy, error]);
  return { busy, error, retry: () => setError('') };
}

export function useAccountLoad(id: string) {
  const [row, setRow] = useState<Awaited<ReturnType<typeof loadAccount>>>();
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    loadAccount(id).then((value) => {
      if (live) setRow(value);
    }).catch((e) => { if (live) setError(e.message); });
    return () => { live = false; };
  }, [id, attempt]);
  return { row, error, retry: () => { setError(''); setAttempt((n) => n + 1); } };
}
