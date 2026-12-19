import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { http } from '../lib/api';
import { monthLabel, useI18n } from '../lib/i18n';
import type { Summary } from '../lib/types';
import { Modal, Spinner, ErrorBox, useAction } from '../components/ui';
import { Icon } from '../components/Icon';

interface Issue { code: string; message: string; count?: number }
interface CloseCheck { month: string; closed: boolean; canClose: boolean; blockers: Issue[]; warnings: Issue[]; latestClosedMonth: string | null }

/** Step-by-step close: server checklist → summary → explicit confirmation → close. */
export function CloseMonthModal({ messId, month, summary, owesTotal, getsTotal, onClose, onDone }: {
  messId: string; month: string; summary: Summary; owesTotal: number; getsTotal: number;
  onClose: () => void; onDone: () => Promise<void> | void;
}) {
  const { t, lang, money, num } = useI18n();
  const run = useAction();
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const q = useQuery({
    queryKey: ['close-check', messId, month],
    queryFn: () => http.get<CloseCheck>(`/messes/${messId}/months/${month}/close-check`),
    staleTime: 0,
  });

  const label = (i: Issue): { text: string; to?: string; fix?: string } => {
    const n = i.count ? ` (${num(i.count)})` : '';
    switch (i.code) {
      case 'PENDING_BAZAR': return { text: t(`অনুমোদনের অপেক্ষায় বাজার${n}`, `Bazar waiting for approval${n}`), to: '/bazar?tab=pending', fix: t('অনুমোদন করুন', 'Review') };
      case 'PENDING_DEPOSITS': return { text: t(`নিশ্চিতকরণের অপেক্ষায় জমা${n}`, `Deposits waiting for confirmation${n}`), to: '/money?tab=pending', fix: t('নিশ্চিত করুন', 'Review') };
      case 'PENDING_MEAL_REQUESTS': return { text: t(`সিদ্ধান্তের অপেক্ষায় মিলের অনুরোধ${n}`, `Meal requests waiting for a decision${n}`), to: '/meals?tab=requests', fix: t('দেখুন', 'Review') };
      case 'MONTH_NOT_OVER': return { text: t('মাস এখনো শেষ হয়নি — শেষ দিন থেকে ক্লোজ করা যাবে', 'The month is not over yet — it can be closed from its last day') };
      case 'FUTURE_MONTH': return { text: t('আগামী মাস ক্লোজ করা যায় না', 'A future month cannot be closed') };
      case 'ALREADY_CLOSED': return { text: t('এই মাস আগেই ক্লোজ করা হয়েছে', 'This month is already closed') };
      case 'LATER_MONTH_CLOSED': return { text: t('পরের একটি মাস আগেই ক্লোজ করা আছে', 'A later month is already closed') };
      case 'PREVIOUS_NOT_CLOSED': return { text: t('আগের মাস ক্লোজ করা হয়নি — জের তার আগের ক্লোজ করা মাস থেকে আসবে', 'The previous month is not closed — balances will carry from the last closed month') };
      default: return { text: i.message };
    }
  };

  const checks = [
    { ok: !q.data?.blockers.some((b) => ['MONTH_NOT_OVER', 'FUTURE_MONTH'].includes(b.code)), text: t('মাস শেষ হয়েছে', 'Month is over') },
    { ok: !q.data?.blockers.some((b) => b.code.startsWith('PENDING_')), text: t('কোনো অপেক্ষমাণ কাজ নেই', 'Nothing is pending') },
    { ok: !q.data?.blockers.some((b) => ['LATER_MONTH_CLOSED', 'ALREADY_CLOSED'].includes(b.code)), text: t('ক্লোজ করার ক্রম ঠিক আছে', 'Closing order is correct') },
  ];

  const submit = async () => {
    setBusy(true);
    const ok = await run(() => http.post(`/messes/${messId}/months/${month}/close`, {
      totalMeals: summary.totalMeals, totalBazar: summary.totalBazar, mealRate: summary.effectiveMealRate, snapshots: summary.statements,
    }), t('মাস ক্লোজ হয়েছে', 'Month closed'));
    if (ok) { await onDone(); onClose(); } else { setBusy(false); q.refetch(); }
  };

  return (
    <Modal title={t(`${monthLabel(month, lang)} ক্লোজ করুন`, `Close ${monthLabel(month, lang)}`)} onClose={onClose} size="md">
      {q.isLoading ? <Spinner /> : q.error ? <ErrorBox error={q.error} onRetry={() => q.refetch()} /> : q.data && (
        <div className="space-y-4">
          {/* Checklist */}
          <ul className="space-y-1.5">
            {checks.map((c) => (
              <li key={c.text} className="flex items-center gap-2.5 text-sm">
                <span className={`grid h-5 w-5 place-items-center rounded-full text-white ${c.ok ? 'bg-[#34C759]' : 'bg-[#FF3B30]'}`}>
                  <Icon name={c.ok ? 'check' : 'close'} className="h-3 w-3" />
                </span>
                <span className={c.ok ? 'text-slate-700' : 'font-semibold text-slate-900'}>{c.text}</span>
              </li>
            ))}
          </ul>

          {q.data.blockers.length > 0 && (
            <div className="rounded-xl bg-red-50 p-3">
              <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-red-700">{t('ক্লোজ করার আগে ঠিক করুন', 'Fix before closing')}</p>
              <ul className="space-y-1.5">
                {q.data.blockers.map((b) => {
                  const l = label(b);
                  return (
                    <li key={b.code} className="flex items-center justify-between gap-3 text-sm text-red-800">
                      <span>{l.text}</span>
                      {l.to && <Link to={l.to} onClick={onClose} className="shrink-0 rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-red-700 shadow-sm hover:bg-red-100">{l.fix} →</Link>}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {q.data.warnings.map((w) => (
            <p key={w.code} className="flex items-start gap-2 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800">
              <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" />{label(w).text}
            </p>
          ))}

          {/* What will be saved */}
          <div className="rounded-xl border border-slate-200">
            <p className="border-b border-slate-100 px-3 py-2 text-xs font-bold uppercase tracking-wide text-slate-400">{t('যা চূড়ান্ত হবে', 'What will be finalised')}</p>
            <dl className="grid grid-cols-2 gap-px bg-slate-100 text-sm">
              {([
                [t('মিল রেট', 'Meal rate'), money(summary.effectiveMealRate, true)],
                [t('মোট মিল', 'Total meals'), num(summary.totalMeals)],
                [t('মোট বাজার', 'Total bazar'), money(summary.totalBazar)],
                [t('সদস্য', 'Members'), num(summary.statements.length)],
                [t('আদায় বাকি', 'To collect'), money(owesTotal)],
                [t('জমা থাকবে', 'Credit carried'), money(getsTotal)],
              ] as const).map(([k, v]) => (
                <div key={k} className="bg-white px-3 py-2">
                  <dt className="text-[11px] text-slate-400">{k}</dt>
                  <dd className="font-bold text-slate-800">{v}</dd>
                </div>
              ))}
            </dl>
          </div>

          <label className={`flex cursor-pointer items-start gap-3 rounded-xl border px-3 py-2.5 text-sm ${agree ? 'border-brand bg-brand-light/50' : 'border-slate-200'}`}>
            <input type="checkbox" className="mt-0.5 h-4 w-4 accent-brand" checked={agree} disabled={!q.data.canClose} onChange={(e) => setAgree(e.target.checked)} />
            <span className="text-slate-700">
              {t('আমি বুঝেছি: ক্লোজ করলে এই মাসের মিল, বাজার, জমা ও শেয়ারড খরচ লক হবে এবং ব্যালেন্স পরের মাসে যাবে।',
                'I understand: closing locks this month\'s meals, bazar, deposits and shared costs, and carries balances into next month.')}
            </span>
          </label>

          <div className="flex justify-end gap-2">
            <button className="btn-outline" onClick={onClose}>{t('বাতিল', 'Cancel')}</button>
            <button className="btn-danger" disabled={!q.data.canClose || !agree || busy} onClick={submit}>
              <Icon name="lock" className="h-4 w-4" />{busy ? '…' : t('মাস ক্লোজ করুন', 'Close month')}
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
