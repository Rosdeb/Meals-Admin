const BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? 'http://localhost:3000/api/v1';
const ACCESS = 'ma_access';
const REFRESH = 'ma_refresh';

export const tokens = {
  get access() { return localStorage.getItem(ACCESS); },
  get refresh() { return localStorage.getItem(REFRESH); },
  set(a: string, r: string) { localStorage.setItem(ACCESS, a); localStorage.setItem(REFRESH, r); },
  clear() { localStorage.removeItem(ACCESS); localStorage.removeItem(REFRESH); },
};

/** Fired when the session can no longer be recovered (refresh token rejected). */
export const SESSION_EXPIRED = 'ma:session-expired';

export class ApiError extends Error {
  status: number;
  /** Machine-readable reason from the API body, e.g. MONTH_CLOSED. */
  code?: string;
  constructor(status: number, message: string, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

let refreshing: Promise<boolean> | null = null;

// Refresh tokens rotate: only one refresh may be in flight at a time.
function refreshOnce(): Promise<boolean> {
  if (refreshing) return refreshing;
  refreshing = (async () => {
    const rt = tokens.refresh;
    if (!rt) return false;
    try {
      const res = await fetch(`${BASE}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: rt }),
      });
      if (!res.ok) {
        if ([400, 401, 403].includes(res.status)) {
          tokens.clear();
          window.dispatchEvent(new Event(SESSION_EXPIRED));
        }
        return false;
      }
      const d = await res.json();
      tokens.set(d.accessToken, d.refreshToken);
      return true;
    } catch {
      return false; // offline: keep the session
    } finally {
      setTimeout(() => (refreshing = null), 0);
    }
  })();
  return refreshing;
}

function messageFrom(data: any, status: number): string {
  const parts: string[] = [];
  if (data && typeof data === 'object') {
    if (Array.isArray(data.errors)) parts.push(...data.errors.map(String));
    else if (Array.isArray(data.message)) parts.push(...data.message.map(String));
    else if (typeof data.message === 'string') parts.push(data.message);
    if (typeof data.detail === 'string') parts.push(data.detail);
  }
  return parts.join(' ') || `HTTP ${status}`;
}

async function request<T>(method: string, path: string, body?: unknown, query?: Record<string, string | number | boolean | undefined>, retried = false): Promise<T> {
  const url = new URL(BASE + path);
  if (query) for (const [k, v] of Object.entries(query)) if (v !== undefined) url.searchParams.set(k, String(v));
  const isAuth = path.startsWith('/auth/');
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (tokens.access) headers.Authorization = `Bearer ${tokens.access}`;

  let res: Response;
  try {
    res = await fetch(url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new ApiError(0, 'NETWORK');
  }
  if (res.status === 401 && !isAuth && !retried && (await refreshOnce())) {
    return request<T>(method, path, body, query, true);
  }
  const text = await res.text();
  let data: any = null;
  try { data = text ? JSON.parse(text) : null; } catch { /* non-JSON body */ }
  if (!res.ok) throw new ApiError(res.status, messageFrom(data, res.status), typeof data?.code === 'string' ? data.code : undefined);
  return data as T;
}

export const http = {
  get: <T,>(p: string, q?: Record<string, string | number | boolean | undefined>) => request<T>('GET', p, undefined, q),
  post: <T,>(p: string, b?: unknown) => request<T>('POST', p, b ?? {}),
  put: <T,>(p: string, b?: unknown) => request<T>('PUT', p, b ?? {}),
  del: <T,>(p: string, b?: unknown) => request<T>('DELETE', p, b ?? {}),
};
