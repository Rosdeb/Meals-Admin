import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useI18n, monthLabel } from '../lib/i18n';
import { loadPendingRequests } from '../lib/data';
import { useMonthData } from '../state/month';
import { useSession } from '../state/session';
import { Async, Chip } from '../components/ui';
import { Icon, type IconName } from '../components/Icon';

function Stat({ icon, label, value, highlight }: { icon: IconName; label: string; value: string; highlight?: 'green' | 'red' }) {
  return (
    <div className={`card ${highlight === 'green' ? 'border-emerald-200 bg-emerald-50' : highlight === 'red' ? 'border-red-200 bg-red-50' : ''}`}>
      <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
        <Icon name={icon} className={`h-4 w-4 ${highlight === 'green' ? 'text-emerald-600' : highlight === 'red' ? 'text-red-500' : 'text-brand-dark'}`} />
        {label}
      </div>
      <div className={`mt-2 text-2xl font-extrabold ${highlight === 'green' ? 'text-emerald-700' : highlight === 'red' ? 'text-red-600' : ''}`}>{value}</div>
    </div>
  );
}

export default function Dashboard() {
  const { t, money, num, lang } = useI18n();
  const { messId } = useSession();
  const m = useMonthData();
  const reqs = useQuery({ queryKey: ['requests', messId], queryFn: () => loadPendingRequests(messId!), enabled: !!messId });

  const d = m.data;
  const s = m.summary;

  // Cash in hand: total deposits (confirmed) + own-pocket bazar − total bazar − shared expenses
  const cashInHand = (() => {
    if (!d || !s) return null;
    const confirmedDeposits = d.deposits.filter((x) => x.status === 'confirmed').reduce((acc, x) => acc + x.amount, 0);
    const approvedBazar = d.bazar.filter((b) => b.status === 'approved');
    const totalBazar = approvedBazar.reduce((acc, b) => acc + b.amount, 0);
    const ownPocketBazar = approvedBazar.filter((b) => !b.paidFromFund).reduce((acc, b) => acc + b.amount, 0);
    const totalShared = d.shared.reduce((acc, e) => acc + e.amount, 0);
    return confirmedDeposits + ownPocketBazar - totalBazar - totalShared;
  })();

  const pending: { icon: IconName; title: string; n: number; to: string; loading: boolean }[] = [
    { icon: 'utensils', title: t('মিল পরিবর্তনের অনুরোধ', 'Meal update requests'), n: reqs.data?.length ?? 0, to: '/meals?tab=requests', loading: reqs.isLoading },
    { icon: 'cart', title: t('সদস্যের বাজার অনুমোদন', 'Member bazar approvals'), n: d?.bazar.filter((b) => b.status === 'pending').length ?? 0, to: '/bazar?tab=pending', loading: false },
    { icon: 'wallet', title: t('জমা নিশ্চিতকরণ', 'Deposit confirmations'), n: d?.deposits.filter((x) => x.status === 'pending').length ?? 0, to: '/money?tab=pending', loading: false },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold">{t('ড্যাশবোর্ড', 'Dashboard')}</h1>
      <Async loading={m.isLoading} error={m.error} onRetry={() => m.refetch()}>
        {d && s && (
          <>
            {d.closings.some((c) => c.month === m.month) && (
              <div className="flex items-center gap-2 rounded-xl bg-amber-50 px-4 py-2.5 text-sm font-medium text-amber-800">
                <Icon name="lock" className="h-4 w-4" />
                {t('এই মাস ক্লোজ করা হয়েছে', 'This month is closed')}
              </div>
            )}

            {/* Stat tiles — 3 cols on mobile, 6 on large */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              <Stat icon="trending" label={t('মিল রেট', 'Meal rate')} value={money(s.effectiveMealRate, true)} />
              <Stat icon="utensils" label={t('মোট মিল', 'Total meals')} value={num(s.totalMeals)} />
              <Stat icon="cart" label={t('মোট বাজার', 'Total bazar')} value={money(s.totalBazar)} />
              <Stat icon="wallet" label={t('মোট জমা', 'Total deposits')} value={money(s.totalDeposits)} />
              <Stat icon="users" label={t('সদস্য সংখ্যা', 'Members')} value={num(d.members.filter((x) => x.isActive).length)} />
              {cashInHand !== null && (
                <Stat
                  icon="trending"
                  label={t('নগদ হাতে', 'Cash in hand')}
                  value={`${cashInHand < 0 ? '−' : ''}${money(Math.abs(cashInHand))}`}
                  highlight={cashInHand >= 0 ? 'green' : 'red'}
                />
              )}
            </div>

            {/* Pending items */}
            <section>
              <h2 className="mb-3 font-extrabold">{t('অপেক্ষমাণ কাজ', 'Pending items')}</h2>
              <div className="grid gap-3 md:grid-cols-3">
                {pending.map((p) => (
                  <Link key={p.to} to={p.to} className="card flex items-center gap-3 transition hover:border-brand">
                    <Icon name={p.icon} className="h-6 w-6 shrink-0 text-brand-dark" />
                    <span className="flex-1 text-sm font-semibold">{p.title}</span>
                    {p.loading ? <span className="text-xs text-slate-400">…</span> : <Chip color={p.n > 0 ? 'amber' : 'gray'}>{num(p.n)}</Chip>}
                  </Link>
                ))}
              </div>
            </section>

            {/* Member balances with Insights button */}
            {s.statements.length > 0 && (
              <section>
                <div className="mb-3 flex items-center justify-between gap-3">
                  <h2 className="font-extrabold">
                    {t(`${monthLabel(m.month, lang)} — সদস্যদের ব্যালেন্স`, `${monthLabel(m.month, lang)} — Member balances`)}
                  </h2>
                  <div className="flex items-center gap-2">
                    <Link to="/reports" className="btn-outline !py-1.5 !text-xs flex items-center gap-1.5">
                      <Icon name="bar-chart" className="h-3.5 w-3.5" />
                      {t('ইনসাইটস', 'Insights')}
                    </Link>
                    <Link to="/statements" className="btn-primary !py-1.5 !text-xs flex items-center gap-1.5">
                      <Icon name="file" className="h-3.5 w-3.5" />
                      {t('বিস্তারিত', 'Full report')}
                    </Link>
                  </div>
                </div>
                <div className="card !p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-slate-100 text-xs text-slate-400">
                          <th className="px-4 py-2 text-left">{t('সদস্য', 'Member')}</th>
                          <th className="px-3 py-2 text-right">{t('মিল', 'Meals')}</th>
                          <th className="px-3 py-2 text-right">{t('মিল খরচ', 'Meal cost')}</th>
                          <th className="px-3 py-2 text-right">{t('জমা', 'Deposits')}</th>
                          <th className="px-4 py-2 text-right">{t('ব্যালেন্স', 'Balance')}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[...s.statements]
                          .sort((a, b) => a.netBalance - b.netBalance)
                          .map((r) => (
                            <tr key={r.memberId} className="border-b border-slate-50 last:border-0 hover:bg-slate-50">
                              <td className="px-4 py-2.5 font-semibold">{r.memberName}</td>
                              <td className="px-3 py-2.5 text-right text-slate-600">{num(r.totalMeals)}</td>
                              <td className="px-3 py-2.5 text-right text-slate-600">{money(r.mealCost)}</td>
                              <td className="px-3 py-2.5 text-right text-slate-600">{money(r.totalDeposits + r.bazarPaid)}</td>
                              <td className="px-4 py-2.5 text-right">
                                <span className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-xs font-extrabold ${r.netBalance >= 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                                  {r.netBalance >= 0 ? '↑' : '↓'} {money(Math.abs(r.netBalance))}
                                </span>
                                <span className="ml-1.5 text-[10px] text-slate-400">{r.netBalance >= 0 ? t('পাবেন', 'gets') : t('দেবেন', 'owes')}</span>
                              </td>
                            </tr>
                          ))}
                      </tbody>
                      <tfoot>
                        <tr className="border-t-2 border-slate-200 bg-slate-50 text-xs font-bold text-slate-600">
                          <td className="px-4 py-2" colSpan={4}>{t('নগদ হাতে (আনুমানিক)', 'Cash in hand (est.)')}</td>
                          <td className="px-4 py-2 text-right">
                            {cashInHand !== null && (
                              <span className={cashInHand >= 0 ? 'text-emerald-700' : 'text-red-600'}>
                                {cashInHand < 0 ? '−' : ''}{money(Math.abs(cashInHand))}
                              </span>
                            )}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>
                {d.closings.some((c) => c.month === m.month) && (
                  <p className="mt-1.5 flex items-center gap-1 text-xs text-slate-400">
                    <Icon name="lock" className="h-3 w-3" />
                    {t('এই মাস চূড়ান্ত করা হয়েছে', 'This month is finalised')}
                  </p>
                )}
              </section>
            )}
          </>
        )}
      </Async>
    </div>
  );
}
