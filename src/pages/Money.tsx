import { useState } from 'react';
import { http } from '../lib/api';
import { toPaisa } from '../lib/data';
import { todayStr } from '../lib/dates';
import { useI18n, monthLabel } from '../lib/i18n';
import type { Deposit, Member } from '../lib/types';
import { useMonthData } from '../state/month';
import { useSession } from '../state/session';
import { Async, Chip, Field, Modal, useAction, useConfirm, useToast, ClosedMonthNotice } from '../components/ui';
import { Tabs, useTab } from '../components/Tabs';
import { Icon } from '../components/Icon';

const METHODS = ['Cash', 'bKash', 'Nagad', 'Rocket', 'Bank'];

function FundCard() {
  const { t, money, lang } = useI18n();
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
    <div className="mb-5 overflow-hidden rounded-2xl shadow-lg" style={{ background: 'linear-gradient(135deg, #6fa764 0%, #5d9253 50%, #4c8541 100%)' }}>
      {/* decorative circles */}
      <div className="relative">
        <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full opacity-20" style={{ background: 'rgba(255,255,255,0.3)' }} />
        <div className="pointer-events-none absolute -bottom-8 -left-8 h-28 w-28 rounded-full opacity-15" style={{ background: 'rgba(255,255,255,0.2)' }} />
      </div>

      <div className="relative px-5 py-4">
        {/* header */}
        <div className="flex items-start justify-between">
          <div>
            <p className="text-base font-bold text-white">{d.mess.name}</p>
            <p className="text-xs text-white/70">{t('মেস তহবিল ও ব্যালেন্স', 'Mess fund & balance')}</p>
          </div>
          <span className="text-sm font-bold text-white/90">{monthLabel(m.month, lang)}</span>
        </div>

        {/* main balance */}
        <div className="mt-3 flex items-center gap-3">
          <span className="text-4xl font-extrabold tracking-tight text-white">
            ৳{Math.abs(cashInHand).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
          </span>
          <span className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold ${isSurplus ? 'bg-emerald-800/40 text-emerald-200 border border-emerald-400/50' : 'bg-red-800/40 text-red-200 border border-red-400/50'}`}>
            {isSurplus ? '↓' : '↑'} {isSurplus ? t('উদ্বৃত্ত ফান্ড', 'Surplus fund') : t('ঘাটতি ফান্ড', 'Deficit fund')}
          </span>
        </div>

        {/* 3-col summary */}
        <div className="mt-3 grid grid-cols-3 divide-x divide-white/20 border-t border-white/20 pt-3">
          {[
            { label: t('মোট জমা', 'Total deposits'), value: money(totalDepositsIn) },
            { label: t('বাজার খরচ', 'Bazar cost'), value: money(totalBazar) },
            { label: t('অন্যান্য খরচ', 'Other costs'), value: money(totalShared) },
          ].map((col) => (
            <div key={col.label} className="px-3 text-center first:pl-0 last:pr-0">
              <p className="text-[11px] text-white/70">{col.label}</p>
              <p className="mt-0.5 text-sm font-bold text-white">{col.value}</p>
            </div>
          ))}
        </div>

        {/* per-member balance mini list */}
        {statRows.length > 0 && (
          <div className="mt-3 space-y-1.5 border-t border-white/20 pt-3">
            <p className="mb-2 text-xs font-semibold text-white/60">{t('সদস্যদের ব্যালেন্স', 'Member balances')}</p>
            {statRows.map((r) => (
              <div key={r.memberId} className="flex items-center justify-between">
                <span className="text-sm text-white/90">{r.memberName}</span>
                <span className={`text-sm font-bold ${r.netBalance >= 0 ? 'text-emerald-300' : 'text-red-300'}`}>
                  {r.netBalance >= 0 ? '+' : '−'}৳{Math.abs(r.netBalance).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                  <span className="ml-1 text-[10px] font-normal opacity-80">{r.netBalance >= 0 ? t('পাবেন', 'gets') : t('দেবেন', 'owes')}</span>
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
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

      <Tabs active={tab} onChange={setTab} tabs={[
        { id: 'pending', label: <>{t('নিশ্চিতকরণ', 'Confirmations')}{pending.length > 0 && <span className="ml-1.5"><Chip color="amber">{num(pending.length)}</Chip></span>}</> },
        { id: 'all', label: t('সব জমা', 'All deposits') },
      ]} />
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
