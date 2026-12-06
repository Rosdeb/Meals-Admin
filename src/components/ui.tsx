import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { ApiError } from '../lib/api';
import { useI18n } from '../lib/i18n';
import { Icon, type IconName } from './Icon';

// ── error text ──
export function useErrorText() {
  const { t } = useI18n();
  return (e: unknown): string => {
    if (e instanceof ApiError) {
      if (e.status === 0) return t('সংযোগ ব্যর্থ হয়েছে, ইন্টারনেট চেক করে আবার চেষ্টা করুন', 'Connection failed. Check your internet and try again.');
      if (e.status === 401) return t('সেশন শেষ হয়েছে, আবার লগইন করুন', 'Session expired. Please sign in again.');
      if (e.status === 403) return t('এই কাজের অনুমতি আপনার নেই', 'You do not have permission for this.');
      if (e.status === 409) return t('এটি আগে থেকেই আছে', 'This already exists.');
      if (e.status >= 500) return t('সার্ভারে সমস্যা হয়েছে, কিছুক্ষণ পর আবার চেষ্টা করুন', 'Server error. Please try again shortly.');
      return e.message;
    }
    if (e instanceof Error && e.message === 'INVALID_PHONE') return t('সঠিক মোবাইল নম্বর দিন (যেমন: 01712345678)', 'Enter a valid mobile number (e.g. 01712345678)');
    return t('কিছু একটা ভুল হয়েছে', 'Something went wrong');
  };
}

// ── toast ──
type Toast = { id: number; text: string; kind: 'ok' | 'err' };
const ToastCtx = createContext<(text: string, kind?: 'ok' | 'err') => void>(() => {});
export const useToast = () => useContext(ToastCtx);

// ── confirm dialog (promise based) ──
interface ConfirmOpts { title: string; message: ReactNode; confirmLabel?: string; danger?: boolean }
const ConfirmCtx = createContext<(o: ConfirmOpts) => Promise<boolean>>(async () => false);
export const useConfirm = () => useContext(ConfirmCtx);

export function UiProvider({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const [toasts, setToasts] = useState<Toast[]>([]);
  const seq = useRef(0);
  const toast = useCallback((text: string, kind: 'ok' | 'err' = 'ok') => {
    const id = ++seq.current;
    setToasts((l) => [...l, { id, text, kind }]);
    setTimeout(() => setToasts((l) => l.filter((x) => x.id !== id)), 4200);
  }, []);

  const [dlg, setDlg] = useState<(ConfirmOpts & { resolve: (v: boolean) => void }) | null>(null);
  const confirm = useCallback((o: ConfirmOpts) => new Promise<boolean>((resolve) => setDlg({ ...o, resolve })), []);
  const close = (v: boolean) => { dlg?.resolve(v); setDlg(null); };

  return (
    <ToastCtx.Provider value={toast}>
      <ConfirmCtx.Provider value={confirm}>
        {children}
        <div className="no-print fixed bottom-4 right-4 z-[60] flex w-[min(92vw,360px)] flex-col gap-2">
          {toasts.map((x) => (
            <div key={x.id} role="status" className={`rounded-xl px-4 py-3 text-sm font-medium text-white shadow-lg ${x.kind === 'ok' ? 'bg-emerald-600' : 'bg-red-600'}`}>{x.text}</div>
          ))}
        </div>
        {dlg && (
          <Modal title={dlg.title} onClose={() => close(false)} size="sm">
            <div className="text-sm leading-relaxed">{dlg.message}</div>
            <div className="mt-5 flex justify-end gap-2">
              <button className="btn-outline" onClick={() => close(false)}>{t('বাতিল', 'Cancel')}</button>
              <button className={dlg.danger ? 'btn-danger' : 'btn-primary'} onClick={() => close(true)}>{dlg.confirmLabel ?? t('নিশ্চিত করুন', 'Confirm')}</button>
            </div>
          </Modal>
        )}
      </ConfirmCtx.Provider>
    </ToastCtx.Provider>
  );
}

export function Modal({ title, onClose, children, size = 'md' }: { title: string; onClose: () => void; children: ReactNode; size?: 'sm' | 'md' | 'lg' }) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);
  const w = size === 'sm' ? 'max-w-sm' : size === 'lg' ? 'max-w-2xl' : 'max-w-lg';
  return (
    <div className="no-print fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={title} className={`max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 shadow-2xl sm:rounded-2xl ${w}`}>
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-lg font-extrabold">{title}</h2>
          <button aria-label="close" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100" onClick={onClose}><Icon name="close" className="h-5 w-5" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

// ── async states ──
export function Spinner() {
  return <div className="flex justify-center py-16"><div className="h-8 w-8 animate-spin rounded-full border-4 border-brand/30 border-t-brand" /></div>;
}

export function ErrorBox({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const { t } = useI18n();
  const text = useErrorText()(error);
  return (
    <div className="card mx-auto my-10 max-w-md text-center">
      <Icon name="alert" className="mx-auto h-9 w-9 text-amber-500" />
      <p className="mt-2 text-sm">{text}</p>
      {onRetry && <button className="btn-outline mt-4" onClick={onRetry}>{t('আবার চেষ্টা করুন', 'Try again')}</button>}
    </div>
  );
}

export function Empty({ text, icon = 'inbox' }: { text: string; icon?: IconName }) {
  return (
    <div className="py-14 text-center text-slate-500">
      <Icon name={icon} className="mx-auto h-10 w-10 text-slate-400" />
      <p className="mt-2 text-sm">{text}</p>
    </div>
  );
}

/** loading → error (retry) → empty → content, used by every page. */
export function Async({ loading, error, onRetry, empty, emptyText, children }: {
  loading: boolean; error: unknown; onRetry: () => void; empty?: boolean; emptyText?: string; children: ReactNode;
}) {
  const { t } = useI18n();
  if (loading) return <Spinner />;
  if (error) return <ErrorBox error={error} onRetry={onRetry} />;
  if (empty) return <Empty text={emptyText ?? t('কিছু পাওয়া যায়নি', 'Nothing found')} />;
  return <>{children}</>;
}

export function Chip({ color, children }: { color: 'green' | 'amber' | 'red' | 'blue' | 'gray' | 'purple'; children: ReactNode }) {
  const map = {
    green: 'bg-emerald-100 text-emerald-700',
    amber: 'bg-amber-100 text-amber-700',
    red: 'bg-red-100 text-red-700',
    blue: 'bg-blue-100 text-blue-700',
    gray: 'bg-slate-100 text-slate-600',
    purple: 'bg-purple-100 text-purple-700',
  } as const;
  return <span className={`chip ${map[color]}`}>{children}</span>;
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block"><span className="label">{label}</span>{children}</label>;
}

/** Runs an async action with toast feedback; returns whether it worked. */
export function useAction() {
  const toast = useToast();
  const errText = useErrorText();
  return useCallback(async (fn: () => Promise<unknown>, success?: string): Promise<boolean> => {
    try {
      await fn();
      if (success) toast(success, 'ok');
      return true;
    } catch (e) {
      toast(errText(e), 'err');
      return false;
    }
  }, [toast, errText]);
}
