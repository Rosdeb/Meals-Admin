import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { ApiError } from '../lib/api';
import { useI18n } from '../lib/i18n';
import { Icon, type IconName } from './Icon';

// ── error text ──
export function useErrorText() {
  const { t } = useI18n();
  return (e: unknown): string => {
    if (e instanceof ApiError) {
      if (e.code === 'MONTH_CLOSED') return t('এই মাস ক্লোজ করা হয়েছে — পরিবর্তন করতে আগে মাসটি আবার খুলুন।', 'This month is closed. Re-open it before making changes.');
      if (e.code === 'ALREADY_CLOSED') return t('এই মাস আগেই ক্লোজ করা হয়েছে।', 'This month is already closed.');
      if (e.code === 'LATER_MONTH_CLOSED' || e.code === 'CANNOT_CLOSE' || e.code === 'NOT_CLOSED') return e.message;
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

/** Right-side slide-over panel. Animates in on mount; Esc / backdrop click closes. */
export function Drawer({ title, subtitle, onClose, actions, footer, children, width = 'sm:max-w-md' }: {
  title: ReactNode; subtitle?: ReactNode; onClose: () => void; actions?: ReactNode; footer?: ReactNode; children: ReactNode; width?: string;
}) {
  const [shown, setShown] = useState(false);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const close = useCallback(() => { setShown(false); setTimeout(() => closeRef.current(), 200); }, []);
  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(true));
    const h = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('keydown', h);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { cancelAnimationFrame(id); window.removeEventListener('keydown', h); document.body.style.overflow = prev; };
  }, [close]);
  return (
    <div className="no-print fixed inset-0 z-50">
      <div className={`absolute inset-0 bg-slate-900/40 backdrop-blur-[2px] transition-opacity duration-200 ${shown ? 'opacity-100' : 'opacity-0'}`} onClick={close} />
      <aside role="dialog" aria-modal="true"
        className={`absolute inset-y-0 right-0 flex w-full flex-col bg-white shadow-2xl transition-transform duration-200 ease-out ${width} ${shown ? 'translate-x-0' : 'translate-x-full'}`}>
        <header className="flex items-start gap-3 border-b border-slate-100 px-5 py-4">
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-lg font-extrabold">{title}</h2>
            {subtitle && <div className="mt-0.5 text-xs text-slate-500">{subtitle}</div>}
          </div>
          {actions}
          <button aria-label="close" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100" onClick={close}><Icon name="close" className="h-5 w-5" /></button>
        </header>
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && <footer className="border-t border-slate-100 px-5 py-3">{footer}</footer>}
      </aside>
    </div>
  );
}

// ── shared stat card / segmented toggle (Reports, Statements, Meal calendar) ──
export type Tone = 'brand' | 'blue' | 'purple' | 'amber' | 'pink' | 'teal' | 'green' | 'red';
const TONE_CHIP: Record<Tone, string> = {
  brand: 'bg-brand-light text-brand-dark', blue: 'bg-blue-50 text-blue-600', purple: 'bg-purple-50 text-purple-600',
  amber: 'bg-amber-50 text-amber-600', pink: 'bg-pink-50 text-pink-600', teal: 'bg-teal-50 text-teal-600',
  green: 'bg-emerald-50 text-emerald-600', red: 'bg-red-50 text-red-600',
};

export function StatCard({ icon, label, value, sub, tone = 'brand', compact }: {
  icon: IconName; label: string; value: string; sub?: string; tone?: Tone; compact?: boolean;
}) {
  const valueColor = tone === 'red' ? 'text-red-600' : tone === 'green' ? 'text-emerald-700' : 'text-slate-900';
  return (
    <div className={`card flex h-full items-center gap-3 ${compact ? '!p-3' : ''}`}>
      <div className={`grid shrink-0 place-items-center rounded-xl ${compact ? 'h-9 w-9' : 'h-10 w-10'} ${TONE_CHIP[tone]}`}>
        <Icon name={icon} className={compact ? 'h-[18px] w-[18px]' : 'h-5 w-5'} />
      </div>
      <div className="min-w-0">
        <p className="truncate text-xs font-semibold text-slate-500">{label}</p>
        <p className={`truncate font-extrabold leading-tight ${compact ? 'text-lg' : 'mt-0.5 text-xl'} ${valueColor}`}>{value}</p>
        {sub && <p className="truncate text-[11px] text-slate-400">{sub}</p>}
      </div>
    </div>
  );
}

export function Segmented<K extends string>({ options, value, onChange }: { options: { id: K; label: string }[]; value: K; onChange: (k: K) => void }) {
  return (
    <div className="inline-flex rounded-lg bg-slate-100 p-0.5">
      {options.map((o) => (
        <button key={o.id} onClick={() => onChange(o.id)}
          className={`rounded-md px-2.5 py-1 text-xs font-bold transition ${value === o.id ? 'bg-white text-brand-dark shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Shown on pages whose data belongs to a closed (locked) month. */
export function ClosedMonthNotice({ closed }: { closed: boolean }) {
  const { t } = useI18n();
  if (!closed) return null;
  return (
    <div className="mb-4 flex items-center gap-2 rounded-xl bg-amber-50 px-4 py-2.5 text-sm font-medium text-amber-800">
      <Icon name="lock" className="h-4 w-4 shrink-0" />
      {t('এই মাস ক্লোজ করা হয়েছে — কিছু যোগ, এডিট বা মুছতে হলে স্টেটমেন্ট পেজ থেকে মাসটি আবার খুলুন।',
        'This month is closed. To add, edit or delete anything, re-open it from the Statements page.')}
    </div>
  );
}
