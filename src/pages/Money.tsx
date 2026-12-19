import { useState } from 'react';
import { http } from '../lib/api';
import { toPaisa } from '../lib/data';
import { todayStr } from '../lib/dates';
import { useI18n, monthLabel } from '../lib/i18n';
import type { Deposit, Member } from '../lib/types';
import { useMonthData } from '../state/month';
import { useSession } from '../state/session';
import { Async, Chip, Field, Modal, useAction, useConfirm, useToast, ClosedMonthNotice } from '../components/ui';
import { useTab } from '../components/Tabs';
import { Icon } from '../components/Icon';

const METHODS = ['Cash', 'bKash', 'Nagad', 'Rocket', 'Bank'];

function FundCard() {
  const { t, money, lang, num } = useI18n();
  const m = useMonthData();
  const s = m.summary;
  const d = m.data;
  if (!s || !d) return null;

  // Mirror calc.ts exactly: totalDeposits = cash deposits + own-pocket bazar
  const confirmedDeposits = d.deposits.filter((x) => x.status === 'confirmed').reduce((acc, x) => acc + x.amount, 0);
  const approvedBazar = d.bazar.filter((b) => b.status === 'approved');
  const totalBazar = approvedBazar.reduce((acc, b) => acc + b.amount, 0);
  const ownPocketBazar = approvedBazar.filter((b) => !b.paidFromFund).reduce((acc, b) => acc + b.amount, 0);
  const totalDepositsIn = confirmedDeposits + ownPocketBazar;
  const totalShared = d.shared.reduce((acc, e) => acc + e.amount, 0);
  const cashInHand = totalDepositsIn - totalBazar - totalShared;
  const isSurplus = cashInHand >= 0;

  const statRows = [...s.statements].sort((a, b) => a.netBalance - b.netBalance);

  return (
    <>
      <div className="mb-5 w-full">
        <div className="relative isolate flex min-h-[330px] flex-col justify-between gap-5 overflow-hidden rounded-[26px] border border-brand-dark bg-brand-dark p-5 text-white shadow-xl shadow-brand-dark/20 sm:min-h-[350px] sm:p-6">
          <div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-20 -z-10 h-64 w-64 rounded-full border border-white/[0.08]" />
          <div aria-hidden="true" className="pointer-events-none absolute -right-2 -top-10 -z-10 h-44 w-44 rounded-full border border-white/[0.06]" />
          <div className="flex items-start justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10">
                <Icon name="wallet" className="h-5 w-5 text-brand-light" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold sm:text-base">{d.mess.name}</p>
                <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/70">
                  {t('মেস ফান্ড', 'Mess fund')}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1.5 text-xs font-semibold text-white/80">
              <Icon name="calendar" className="h-3.5 w-3.5" />
              {monthLabel(m.month, lang)}
            </div>
          </div>

          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/70">
              {t('বর্তমান ব্যালেন্স', 'Available balance')}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2.5">
              <p className="text-3xl font-extrabold tracking-tight sm:text-5xl">{money(Math.abs(cashInHand))}</p>
              <span className={`rounded-full border px-2.5 py-1 text-[10px] font-bold sm:text-xs ${isSurplus ? 'border-emerald-300/30 bg-emerald-300/10 text-emerald-200' : 'border-rose-300/30 bg-rose-300/10 text-rose-200'}`}>
                {isSurplus ? t('উদ্বৃত্ত', 'Surplus') : t('ঘাটতি', 'Deficit')}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-3 divide-x divide-white/15 border-t border-white/15 pt-4">
            {[
              { label: t('মোট জমা', 'Total deposits'), value: money(totalDepositsIn) },
              { label: t('বাজার খরচ', 'Bazar costs'), value: money(totalBazar) },
              { label: t('অন্যান্য খরচ', 'Other costs'), value: money(totalShared) },
            ].map((item) => (
              <div key={item.label} className="min-w-0 px-2 first:pl-0 last:pr-0 sm:px-4">
                <p className="truncate text-[10px] font-medium text-white/70 sm:text-xs">{item.label}</p>
                <p className="mt-1 truncate text-xs font-bold sm:text-sm">{item.value}</p>
              </div>
            ))}
          </div>

          <div className="flex items-end justify-between gap-4 border-t border-white/15 pt-4">
            <div className="flex min-w-0 items-center gap-3">
              <div aria-hidden="true" className="relative h-9 w-12 shrink-0 overflow-hidden rounded-md border border-amber-100/70 bg-[#d6b455] shadow-inner">
                <span className="absolute inset-x-0 top-1/2 border-t border-amber-800/40" />
                <span className="absolute inset-y-0 left-1/2 border-l border-amber-800/40" />
                <span className="absolute left-1/2 top-1/2 h-4 w-5 -translate-x-1/2 -translate-y-1/2 rounded-sm border border-amber-800/40" />
              </div>
              <div className="min-w-0">
                <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-white/60">{t('কার্ড হোল্ডার', 'Account holder')}</p>
                <p className="truncate text-xs font-bold sm:text-sm">{d.mess.name}</p>
              </div>
            </div>
            <p aria-label="Meals Kit" className="shrink-0 text-lg font-extrabold tracking-tight text-white sm:text-xl">Meals Kit</p>
          </div>
        </div>
      </div>

      {statRows.length > 0 && (
        <section className="mb-5 w-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3.5 sm:px-5">
            <div>
              <h2 className="text-sm font-bold text-slate-800">{t('সদস্যদের ব্যালেন্স', 'Member balances')}</h2>
              <p className="mt-0.5 text-xs text-slate-500">{t('এই মাসের হিসাব', 'This month’s summary')}</p>
            </div>
            <Chip color="blue">{num(statRows.length)} {t('জন সদস্য', 'members')}</Chip>
          </div>
          <div className="divide-y divide-slate-100">
            {statRows.map((r) => (
              <div key={r.memberId} className="flex items-center justify-between gap-4 px-4 py-3 sm:px-5">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-light text-sm font-extrabold text-brand-dark ring-2 ring-white">
                    {r.memberName.trim().charAt(0).toLocaleUpperCase() || '?'}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-700">{r.memberName}</p>
                    <p className="mt-0.5 text-xs text-slate-500">{r.netBalance >= 0 ? t('পাবেন', 'Gets back') : t('দেবেন', 'Owes')}</p>
                  </div>
                </div>
                <p className={`shrink-0 text-sm font-bold ${r.netBalance >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {r.netBalance >= 0 ? '+' : '−'}{money(Math.abs(r.netBalance))}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </>
  );
}

export default function Money() {
  const { t, num, money, d: dg } = useI18n();
  const { messId } = useSession();
  const confirm = useConfirm();
  const run = useAction();
  const m = useMonthData();
  const monthClosed = !!m.data?.closings.some((c) => c.month === m.month);
  const [tab, setTab] = useTab(['pending', 'all'], 'all');
  const [adding, setAdding] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const pending = m.data?.deposits.filter((x) => x.status === 'pending') ?? [];
  const all = [...(m.data?.deposits ?? [])].sort((a, b) => b.date.localeCompare(a.date));
  const confirmedTotal = all.filter((x) => x.status === 'confirmed').reduce((s, x) => s + x.amount, 0);

  const deleteDeposit = async (dep: Deposit) => {
    const yes = await confirm({
      title: t('এই জমা মুছে ফেলবেন?', 'Delete this deposit?'),
      message: `${dep.memberName} — ${money(Math.abs(dep.amount))} (${dep.method}, ${dg(dep.date)})`,
      danger: true,
      confirmLabel: t('মুছুন', 'Delete'),
    });
    if (!yes) return;
    setBusyId(dep.id);
    await run(() => http.del(`/messes/${messId}/deposits/${dep.id}`),
      t('জমা মুছে ফেলা হয়েছে', 'Deposit deleted'));
    await m.refresh();
    setBusyId(null);
  };

  const decide = async (dep: Deposit, ok: boolean) => {
    const yes = await confirm({
      title: ok ? t('জমা নিশ্চিত করবেন?', 'Confirm this deposit?') : t('জমা বাতিল করবেন?', 'Reject this deposit?'),
      message: `${dep.memberName} — ${money(Math.abs(dep.amount))} (${dep.method}, ${dg(dep.date)})`,
      danger: !ok,
      confirmLabel: ok ? t('নিশ্চিত করুন', 'Confirm') : t('বাতিল করুন', 'Reject'),
    });
    if (!yes) return;
    setBusyId(dep.id);
    await run(() => http.put(`/messes/${messId}/deposits/${dep.id}/status`, { status: ok ? 'CONFIRMED' : 'REJECTED' }),
      ok ? t('জমা নিশ্চিত হয়েছে', 'Deposit confirmed') : t('জমা বাতিল হয়েছে', 'Deposit rejected'));
    await m.refresh();
    setBusyId(null);
  };

  const chip = (s: Deposit['status']) =>
    s === 'confirmed' ? <Chip color="green">{t('নিশ্চিত', 'Confirmed')}</Chip> : s === 'pending' ? <Chip color="amber">{t('অপেক্ষমাণ', 'Pending')}</Chip> : <Chip color="red">{t('বাতিল', 'Rejected')}</Chip>;

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">{t('টাকা', 'Money')}</h1>
        <button className="btn-primary" disabled={!m.data || monthClosed} onClick={() => setAdding(true)}><Icon name="plus-minus" className="h-4 w-4" />{t('জমা / কর্তন', 'Add / deduct')}</button>
      </div>
      <ClosedMonthNotice closed={monthClosed} />

      <Async loading={m.isLoading} error={m.error} onRetry={() => m.refetch()}>
        <FundCard />
      </Async>

      <div
        role="tablist"
        aria-label={t('টাকার ট্যাব', 'Money tabs')}
        className="no-print relative mb-4 grid grid-cols-2 gap-1.5 overflow-hidden rounded-2xl border border-brand-dark bg-brand-dark p-1.5 pl-2.5 shadow-lg shadow-brand-dark/20 sm:inline-grid sm:grid-cols-[auto_auto]"
      >
        <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 w-1 bg-brand-light/70" />
        <div aria-hidden="true" className="pointer-events-none absolute -right-6 -top-8 h-24 w-24 rounded-full border border-white/[0.08]" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 left-1/3 h-24 w-24 rounded-full bg-brand-light/[0.08]" />
        {[
          {
            id: 'pending',
            icon: 'check' as const,
            label: t('নিশ্চিতকরণ', 'Confirmations'),
            count: pending.length,
          },
          {
            id: 'all',
            icon: 'wallet' as const,
            label: t('সব জমা', 'All deposits'),
            count: 0,
          },
        ].map((item) => {
          const isActive = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setTab(item.id)}
              className={`relative flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-light/80 ${
                isActive
                  ? 'bg-white text-brand-dark shadow-md shadow-brand-dark/20'
                  : 'text-brand-light hover:bg-white/[0.08] hover:text-white'
              }`}
            >
              <Icon
                name={item.icon}
                className={`h-4 w-4 shrink-0 ${isActive ? 'text-brand-dark' : 'text-brand-light'}`}
              />
              <span className="truncate">{item.label}</span>
              {item.count > 0 && (
                <span
                  className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[11px] font-bold leading-none ${
                    isActive
                      ? 'border-amber-200 bg-amber-100 text-amber-800'
                      : 'border-amber-300/30 bg-amber-300/15 text-amber-200'
                  }`}
                >
                  {num(item.count)}
                </span>
              )}
            </button>
          );
        })}
      </div>
      <Async loading={m.isLoading} error={m.error} onRetry={() => m.refetch()}>
        {tab === 'pending' ? (
          pending.length === 0 ? <p className="py-12 text-center text-slate-500"><Icon name="check" className="mx-auto mb-2 h-9 w-9 text-emerald-500" />{t('কোনো অপেক্ষমাণ জমা নেই', 'No pending deposits')}</p> : (
            <div className="grid gap-3 md:grid-cols-2">
              {pending.map((dep) => (
                <div key={dep.id} className="card">
                  <div className="flex items-center justify-between"><b>{dep.memberName}</b><b className="text-lg">{money(Math.abs(dep.amount))}</b></div>
                  <p className="mt-1 text-sm text-slate-500">{dep.method} • {dg(dep.date)}{dep.reference ? ` • ${dep.reference}` : ''}</p>
                  {dep.note && <p className="text-sm">{dep.note}</p>}
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <button className="btn-outline !border-red-500 !text-red-600" disabled={busyId === dep.id} onClick={() => decide(dep, false)}>{t('বাতিল করুন', 'Reject')}</button>
                    <button className="btn-primary" disabled={busyId === dep.id} onClick={() => decide(dep, true)}>{t('নিশ্চিত করুন', 'Confirm')}</button>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : all.length === 0 ? <p className="py-12 text-center text-slate-500"><Icon name="wallet" className="mx-auto mb-2 h-9 w-9 text-slate-400" />{t('এই মাসে কোনো জমা নেই', 'No deposits this month')}</p> : (
          <div className="card !p-0">
            <div className="border-b border-slate-100 px-4 py-3 text-sm font-bold">{t('নিশ্চিত মোট জমা', 'Confirmed total')}: {money(confirmedTotal)}</div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-sm">
                <tbody>
                  {all.map((dep) => (
                    <tr key={dep.id} className="border-b border-slate-100 last:border-0 group">
                      <td className="px-4 py-3"><div className="font-semibold">{dep.memberName}</div><div className="text-xs text-slate-500">{dep.method} • {dg(dep.date)}{dep.recordedByName ? ` • ${t('রেকর্ড করেছেন', 'by')} ${dep.recordedByName}` : ''}</div></td>
                      <td className={`px-4 text-right font-extrabold ${dep.amount < 0 ? 'text-red-600' : 'text-emerald-600'}`}>{dep.amount < 0 ? '−' : '+'}{money(Math.abs(dep.amount))}</td>
                      <td className="px-4 text-right">{chip(dep.status)}</td>
                      <td className="px-3 text-right">
                        <button
                          disabled={busyId === dep.id}
                          onClick={() => deleteDeposit(dep)}
                          className="p-1.5 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-40"
                          title={t('মুছুন', 'Delete')}
                        >
                          <Icon name="trash" className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </Async>
      {adding && m.data && <MoneyForm members={m.data.members.filter((x) => x.isActive)} onClose={() => setAdding(false)} onDone={m.refresh} />}
    </div>
  );
}

function MoneyForm({ members, onClose, onDone }: { members: Member[]; onClose: () => void; onDone: () => Promise<unknown> }) {
  const { t, money } = useI18n();
  const { messId } = useSession();
  const confirm = useConfirm();
  const toast = useToast();
  const run = useAction();
  const [deduct, setDeduct] = useState(false);
  const [memberId, setMemberId] = useState('');
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('Cash'); // Cash by default
  const [date, setDate] = useState(todayStr());
  const [ref, setRef] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const amt = parseFloat(amount);
    if (!memberId) return toast(t('সদস্য বেছে নিন', 'Choose a member'), 'err');
    if (!(amt > 0)) return toast(t('সঠিক পরিমাণ লিখুন', 'Enter a valid amount'), 'err');
    const who = members.find((x) => x.id === memberId)!.name;
    if (!(await confirm({
      title: deduct ? t('টাকা কর্তন করবেন?', 'Deduct this amount?') : t('টাকা জমা নেবেন?', 'Record this deposit?'),
      message: `${who} — ${money(amt)} (${method})`, danger: deduct,
    }))) return;
    setBusy(true);
    const ok = await run(() => http.post(`/messes/${messId}/deposits`, {
      memberId, date, amountPaisa: toPaisa(amt), type: deduct ? 'DEDUCT' : 'ADD', method, status: 'CONFIRMED',
      ...(ref.trim() ? { reference: ref.trim() } : {}), ...(note.trim() ? { note: note.trim() } : {}),
    }), deduct ? t('কর্তন করা হয়েছে', 'Deducted') : t('জমা যোগ হয়েছে', 'Deposit added'));
    await onDone();
    setBusy(false);
    if (ok) onClose();
  };

  return (
    <Modal title={t('জমা / কর্তন', 'Add / deduct money')} onClose={onClose}>
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-2">
          <button className={deduct ? 'btn-outline' : 'btn-primary'} onClick={() => setDeduct(false)}>{t('টাকা যোগ', 'Add money')}</button>
          <button className={deduct ? 'btn-danger' : 'btn-outline'} onClick={() => setDeduct(true)}>{t('টাকা কর্তন', 'Deduct money')}</button>
        </div>
        <Field label={t('সদস্য', 'Member')}>
          <select className="input" value={memberId} onChange={(e) => setMemberId(e.target.value)}>
            <option value="">{t('— বেছে নিন —', '— choose —')}</option>
            {members.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('পরিমাণ (৳)', 'Amount (৳)')}><input className="input" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
          <Field label={t('তারিখ', 'Date')}><input type="date" className="input" value={date} max={todayStr()} onChange={(e) => e.target.value && setDate(e.target.value)} /></Field>
        </div>
        <div className="flex flex-wrap gap-2">
          {METHODS.map((x) => <button key={x} className={method === x ? 'btn-primary !py-1.5' : 'btn-outline !py-1.5'} onClick={() => setMethod(x)}>{x}</button>)}
        </div>
        <Field label={t('রেফারেন্স / TrxID (ঐচ্ছিক)', 'Reference / TrxID (optional)')}><input className="input" value={ref} onChange={(e) => setRef(e.target.value)} /></Field>
        <Field label={t('নোট (ঐচ্ছিক)', 'Note (optional)')}><input className="input" value={note} onChange={(e) => setNote(e.target.value)} /></Field>
        <button className={deduct ? 'btn-danger w-full' : 'btn-primary w-full'} disabled={busy} onClick={submit}>{busy ? '…' : deduct ? t('কর্তন করুন', 'Deduct') : t('জমা যোগ করুন', 'Add deposit')}</button>
      </div>
    </Modal>
  );
}
