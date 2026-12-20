// 서버 설정이 없는 미리보기 전용. 로그아웃하거나 새로고침하면 잠금이 풀린 상태를 유지하지 않는다.
import { emptyData, type UserData } from './storage';

type Row = { payload: UserData; version: number };
type Envelope = { salt: number[]; iv: number[]; body: number[] };
const encode = (s: string) => new TextEncoder().encode(s);
const unavailable = '이 브라우저에서는 저장할 수 없어요. 저장 공간과 사이트 설정을 확인해 주세요.';
const mismatch = '이 브라우저에 등록된 이메일과 비밀번호를 확인해 주세요.';
const conflict = '다른 창에서 정보가 바뀌었어요. 새로고침한 뒤 로그인해 주세요.';

async function unlockKey(password: string, salt: Uint8Array<ArrayBuffer>) {
  const base = await crypto.subtle.importKey('raw', encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', iterations: 600000, salt },
    base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function seal(id: string, key: CryptoKey, salt: number[], row: Row) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const bytes = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: encode(id) }, key, encode(JSON.stringify(row)));
  return JSON.stringify({ salt, iv: [...iv], body: [...new Uint8Array(bytes)] });
}

export function browserAccounts(storage: () => Pick<Storage, 'getItem' | 'setItem'>) {
  let active: { user: { id: string; email: string }; key: CryptoKey; salt: number[]; row: Row; raw: string } | undefined;
  const listeners = new Set<() => void>();
  const notify = () => listeners.forEach((fn) => fn());
  function write(id: string, before: string | null, raw: string) {
    if (storage().getItem(id) !== before) throw new Error(conflict);
    try { storage().setItem(id, raw); } catch { throw new Error(unavailable); }
  }
  function current(id: string) {
    if (!active || active.user.id !== id) throw new Error('다시 로그인해 주세요.');
    return active;
  }
  return {
    session: () => active ? { user: active.user } : null,
    subscribe(fn: () => void) {
      listeners.add(fn);
      return () => { listeners.delete(fn); };
    },
    async open(address: string, password: string, signup: boolean) {
      const email = address.trim().toLowerCase();
      try {
        if (!email || password.length < 8) return { ok: false, error: '이메일과 8자 이상의 비밀번호를 입력해 주세요.' } as const;
        const hash = await crypto.subtle.digest('SHA-256', encode(email));
        const id = 'bokbokmoa.local.v1.' + [...new Uint8Array(hash)].map(b => b.toString(16).padStart(2, '0')).join('');
        let raw = storage().getItem(id);
        if (signup && raw !== null) return { ok: false, error: '이 브라우저에 이미 가입한 이메일이에요. 로그인해 주세요.' } as const;
        if (!signup && raw === null) return { ok: false, error: mismatch } as const;
        const record: Envelope | null = raw === null ? null : JSON.parse(raw);
        const salt = record ? new Uint8Array(record.salt) : crypto.getRandomValues(new Uint8Array(16));
        const key = await unlockKey(password, salt);
        let row: Row;
        if (signup) {
          row = { payload: emptyData(), version: 0 };
          raw = await seal(id, key, [...salt], row);
          write(id, null, raw);
        } else {
          if (!record || !raw) throw new Error();
          try {
            const bytes = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: new Uint8Array(record.iv), additionalData: encode(id) },
              key, new Uint8Array(record.body));
            row = JSON.parse(new TextDecoder().decode(bytes));
          } catch { return { ok: false, error: mismatch } as const; }
        }
        active = { user: { id, email }, key, salt: [...salt], row, raw };
        notify();
        return { ok: true } as const;
      } catch { return { ok: false, error: unavailable } as const; }
    },
    close() { active = undefined; notify(); },
    load(id: string) { return current(id).row; },
    async save(id: string, payload: UserData, version: number) {
      const session = current(id);
      if (session.row.version !== version) throw new Error(conflict);
      const row = { payload, version: version + 1 };
      const before = session.raw;
      const raw = await seal(id, session.key, session.salt, row);
      if (session !== active) throw new Error('다시 로그인해 주세요.');
      write(id, before, raw);
      session.raw = raw;
      session.row = row;
      return row.version;
    },
  };
}
