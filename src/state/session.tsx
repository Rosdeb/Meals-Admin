import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { ApiError, http, SESSION_EXPIRED, tokens } from '../lib/api';
import { mapMess } from '../lib/data';
import type { Mess, Role } from '../lib/types';

export type Status = 'loading' | 'out' | 'ready';
export interface SessionState {
  status: Status;
  user: { id: string; name: string; email: string } | null;
  messes: Mess[];
  messId: string | null;
  role: Role | null;
}

const EMPTY: SessionState = { status: 'out', user: null, messes: [], messId: null, role: null };
export const isAdminRole = (r: Role | null) => r === 'OWNER' || r === 'MANAGER';

/** What the route guard does for a given session. Members never reach the panel. */
export type GuardResult = 'wait' | 'login' | 'no-access' | 'allow';
export function guardDecision(s: SessionState): GuardResult {
  if (s.status === 'loading') return 'wait';
  if (s.status === 'out') return 'login';
  if (s.messes.length > 0 && s.messId === null) return 'wait'; // role still being worked out
  return isAdminRole(s.role) ? 'allow' : 'no-access';
}

interface Ctx extends SessionState {
  isAdmin: boolean;
  mess: Mess | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  selectMess: (id: string) => Promise<void>;
}
const SessionCtx = createContext<Ctx | null>(null);

async function roleIn(messId: string, userId: string): Promise<Role> {
  const members = await http.get<any[]>(`/messes/${messId}/members`);
  const me = members.find((m) => m.userId === userId);
  return (me?.role ?? 'MEMBER') as Role;
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [s, setS] = useState<SessionState>({ ...EMPTY, status: 'loading' });

  const selectMessFor = useCallback(async (user: SessionState['user'], messes: Mess[], messId: string) => {
    const role = await roleIn(messId, user!.id);
    localStorage.setItem('ma_mess', messId);
    setS({ status: 'ready', user, messes, messId, role });
  }, []);

  const load = useCallback(async () => {
    const [profile, messesRaw] = await Promise.all([http.get<any>('/me'), http.get<any[]>('/messes')]);
    const user = { id: String(profile.id), name: profile.name ?? '', email: profile.email ?? '' };
    const messes = messesRaw.map(mapMess);
    if (messes.length === 0) {
      setS({ status: 'ready', user, messes, messId: null, role: null });
      return;
    }
    setS({ status: 'ready', user, messes, messId: null, role: null });
    const saved = localStorage.getItem('ma_mess');
    const pick = messes.find((m) => m.id === saved) ?? messes[0];
    await selectMessFor(user, messes, pick.id);
  }, [selectMessFor]);

  useEffect(() => {
    const onExpired = () => setS(EMPTY);
    window.addEventListener(SESSION_EXPIRED, onExpired);
    if (!tokens.access) setS(EMPTY);
    else load().catch((e) => {
      if (e instanceof ApiError && (e.status === 401 || e.status === 403)) tokens.clear();
      setS(EMPTY);
    });
    return () => window.removeEventListener(SESSION_EXPIRED, onExpired);
  }, [load]);

  const value = useMemo<Ctx>(() => ({
    ...s,
    isAdmin: isAdminRole(s.role),
    mess: s.messes.find((m) => m.id === s.messId) ?? null,
    login: async (email, password) => {
      const d = await http.post<any>('/auth/login', { email: email.trim().toLowerCase(), password });
      tokens.set(d.accessToken, d.refreshToken);
      await load();
    },
    logout: async () => {
      try { await http.post('/auth/logout', { refreshToken: tokens.refresh }); } catch { /* signing out anyway */ }
      tokens.clear();
      setS(EMPTY);
    },
    deleteAccount: async () => {
      await http.del('/me');
      tokens.clear();
      setS(EMPTY);
    },
    selectMess: async (id) => { await selectMessFor(s.user, s.messes, id); },
  }), [s, load, selectMessFor]);

  return <SessionCtx.Provider value={value}>{children}</SessionCtx.Provider>;
}

export function useSession(): Ctx {
  const c = useContext(SessionCtx);
  if (!c) throw new Error('SessionProvider missing');
  return c;
}
