import { useState } from 'react';
import { http } from '../lib/api';
import { toPaisa } from '../lib/data';
import { useI18n } from '../lib/i18n';
import type { Member, Shared } from '../lib/types';
import { useMonthData } from '../state/month';
import { useSession } from '../state/session';
import { Async, Field, Modal, useAction, useConfirm, useToast, ClosedMonthNotice } from '../components/ui';
import { Icon } from '../components/Icon';

const SPLIT_RULES = [
  { id: 'equal', label: 'সমান ভাগে', en: 'Equal split' },
  { id: 'proratedDays', label: 'সক্রিয় দিন অনুযায়ী', en: 'By active days' },
  { id: 'byRoomRent', label: 'রুম ভাড়া অনুযায়ী', en: 'By room rent' },
  { id: 'selectedMembers', label: 'নির্বাচিত সদস্য', en: 'Selected members' },
] as const;

export default function SharedPage() {
  const { t, money } = useI18n();
  const { messId } = useSession();
  const m = useMonthData();
  const monthClosed = !!m.data?.closings.some((c) => c.month === m.month);
  const confirm = useConfirm();
  const run = useAction();
  const [form, setForm] = useState<Shared | null | 'new'>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const shared = m.data?.shared ?? [];
  const members = m.data?.members.filter((x) => x.isActive) ?? [];
  const totalShared = shared.reduce((s, x) => s + x.amount, 0);

  const deleteShared = async (item: Shared) => {
    const yes = await confirm({
      title: t('এই খরচ মুছে ফেলবেন?', 'Delete this expense?'),
      message: `${item.title} — ${money(item.amount)}`,
      danger: true,
      confirmLabel: t('মুছুন', 'Delete'),
    });
    if (!yes) return;
    setBusyId(item.id);
    await run(() => http.del(`/messes/${messId}/shared-expenses/${item.id}`),
      t('খরচ মুছে ফেলা হয়েছে', 'Expense deleted'));
    await m.refresh();
    setBusyId(null);
  };

  const splitLabel = (rule: string) => {
    const r = SPLIT_RULES.find((x) => x.id === rule);
    return t(r?.label ?? rule, r?.en ?? rule);
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">{t('শেয়ার্ড খরচ', 'Shared expenses')}</h1>
        <button className="btn-primary" disabled={!m.data || monthClosed} onClick={() => setForm('new')}>
          <Icon name="plus" className="h-4 w-4" />
          {t('খরচ যোগ করুন', 'Add expense')}
        </button>
      </div>
      <ClosedMonthNotice closed={monthClosed} />

      <Async loading={m.isLoading} error={m.error} onRetry={() => m.refetch()}>
        {m.data && (
          <>
            {shared.length === 0 ? (
              <div className="py-16 text-center text-slate-500">
                <Icon name="bolt" className="mx-auto mb-3 h-10 w-10 text-slate-300" />
                <p className="font-semibold">{t('এই মাসে কোনো শেয়ার্ড খরচ নেই', 'No shared expenses this month')}</p>
                <p className="mt-1 text-sm text-slate-400">{t('বিদ্যুৎ, গ্যাস, ইন্টারনেট ইত্যাদি যোগ করুন', 'Add electricity, gas, internet etc.')}</p>
              </div>
            ) : (
              <>
                <div className="mb-4 flex items-center justify-between rounded-xl bg-slate-50 border border-slate-200 px-4 py-3">
                  <span className="text-sm font-semibold text-slate-600">{t('এই মাসের মোট শেয়ার্ড খরচ', 'Total shared expenses this month')}</span>
                  <span className="text-lg font-extrabold text-slate-800">{money(totalShared)}</span>
                </div>

                <div className="space-y-3">
                  {shared.map((item) => (
                    <div key={item.id} className="card flex items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand/10">
                        <Icon name="bolt" className="h-5 w-5 text-brand-dark" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold truncate">{item.title}</p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {splitLabel(item.splitRule)}
                          {item.splitRule === 'selectedMembers' && item.selectedMemberIds.length > 0 && (
                            <span className="ml-1 text-slate-400">
                              ({item.selectedMemberIds.length} {t('জন', 'members')})
                            </span>
                          )}
                        </p>
                      </div>
                      <span className="font-extrabold text-slate-800 shrink-0">{money(item.amount)}</span>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => setForm(item)}
                          className="p-1.5 text-slate-400 hover:text-brand hover:bg-brand/10 rounded-lg transition-colors"
                          title={t('সম্পাদনা', 'Edit')}
                        >
                          <Icon name="file" className="h-4 w-4" />
                        </button>
                        <button
                          disabled={busyId === item.id}
                          onClick={() => deleteShared(item)}
                          className="p-1.5 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-40"
                          title={t('মুছুন', 'Delete')}
                        >
                          <Icon name="trash" className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Per-member breakdown */}
                {m.summary && m.summary.statements.some((s) => s.sharedExpensesCost > 0) && (
                  <div className="mt-6">
                    <h2 className="mb-3 text-sm font-extrabold uppercase tracking-wide text-slate-400">
                      {t('সদস্যপ্রতি ভাগ', 'Per-member share')}
                    </h2>
                    <div className="card !p-0">
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="border-b border-slate-100 text-xs text-slate-400">
                              <th className="px-4 py-2.5 text-left">{t('সদস্য', 'Member')}</th>
                              <th className="px-4 py-2.5 text-right">{t('শেয়ার্ড খরচ', 'Shared cost')}</th>
                            </tr>
                          </thead>
                          <tbody>
                            {m.summary.statements
                              .filter((s) => s.sharedExpensesCost > 0)
                              .sort((a, b) => b.sharedExpensesCost - a.sharedExpensesCost)
                              .map((s) => (
                                <tr key={s.memberId} className="border-b border-slate-50 last:border-0 hover:bg-slate-50">
                                  <td className="px-4 py-3 font-semibold">{s.memberName}</td>
                                  <td className="px-4 py-3 text-right font-extrabold text-slate-700">{money(s.sharedExpensesCost)}</td>
                                </tr>
                              ))}
                          </tbody>
                          <tfoot>
                            <tr className="border-t-2 border-slate-200 bg-slate-50 text-xs font-bold text-slate-600">
                              <td className="px-4 py-2">{t('মোট', 'Total')}</td>
                              <td className="px-4 py-2 text-right">{money(totalShared)}</td>
                            </tr>
                          </tfoot>
                        </table>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </>
        )}
      </Async>

      {form !== null && (
        <SharedForm
          initial={form === 'new' ? null : form}
          month={m.month}
          members={members}
          onClose={() => setForm(null)}
          onDone={m.refresh}
        />
      )}
    </div>
  );
}

function SharedForm({
  initial,
  month,
  members,
  onClose,
  onDone,
}: {
  initial: Shared | null;
  month: string;
  members: Member[];
  onClose: () => void;
  onDone: () => Promise<unknown>;
}) {
  const { t, money } = useI18n();
  const { messId } = useSession();
  const toast = useToast();
  const run = useAction();
  const [title, setTitle] = useState(initial?.title ?? '');
  const [amount, setAmount] = useState(initial ? String(initial.amount) : '');
  const [splitRule, setSplitRule] = useState<string>(initial?.splitRule ?? 'equal');
  const [selectedIds, setSelectedIds] = useState<string[]>(initial?.selectedMemberIds ?? []);
  const [busy, setBusy] = useState(false);

  const toggleMember = (id: string) =>
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const submit = async () => {
    if (!title.trim()) return toast(t('খরচের নাম লিখুন', 'Enter a title'), 'err');
    const amt = parseFloat(amount);
    if (!(amt > 0)) return toast(t('সঠিক পরিমাণ লিখুন', 'Enter a valid amount'), 'err');
    if (splitRule === 'selectedMembers' && selectedIds.length === 0)
      return toast(t('কমপক্ষে একজন সদস্য বেছে নিন', 'Select at least one member'), 'err');

    setBusy(true);
    const body = {
      month,
      title: title.trim(),
      amountPaisa: toPaisa(amt),
      splitRule,
      ...(splitRule === 'selectedMembers' ? { selectedMemberIds: selectedIds } : {}),
    };

    if (initial) {
      await run(() => http.put(`/messes/${messId}/shared-expenses/${initial.id}`, body),
        t('খরচ আপডেট হয়েছে', 'Expense updated'));
    } else {
      await run(() => http.post(`/messes/${messId}/shared-expenses`, body),
        t('খরচ যোগ হয়েছে', 'Expense added'));
    }
    await onDone();
    setBusy(false);
    onClose();
  };

  return (
    <Modal
      title={initial ? t('খরচ সম্পাদনা', 'Edit expense') : t('শেয়ার্ড খরচ যোগ করুন', 'Add shared expense')}
      onClose={onClose}
    >
      <div className="space-y-3">
        <Field label={t('খরচের নাম', 'Title')}>
          <input
            className="input"
            placeholder={t('যেমন: বিদ্যুৎ, গ্যাস, ইন্টারনেট…', 'e.g. Electricity, Gas, Internet…')}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </Field>

        <Field label={t('পরিমাণ (৳)', 'Amount (৳)')}>
          <input
            className="input"
            inputMode="decimal"
            placeholder="0"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </Field>

        <Field label={t('ভাগের নিয়ম', 'Split rule')}>
          <div className="grid grid-cols-2 gap-2">
            {SPLIT_RULES.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setSplitRule(r.id)}
                className={`rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition ${
                  splitRule === r.id
                    ? 'border-brand bg-brand/10 text-brand-dark'
                    : 'border-slate-200 text-slate-600 hover:border-slate-300'
                }`}
              >
                <span className="block">{t(r.label, r.en)}</span>
              </button>
            ))}
          </div>
        </Field>

        {splitRule === 'selectedMembers' && (
          <Field label={t('সদস্য বেছে নিন', 'Select members')}>
            <div className="max-h-48 overflow-y-auto space-y-1 rounded-xl border border-slate-200 p-2">
              {members.map((mb) => (
                <label key={mb.id} className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 hover:bg-slate-50 transition-colors">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(mb.id)}
                    onChange={() => toggleMember(mb.id)}
                    className="h-4 w-4 rounded accent-brand"
                  />
                  <span className="text-sm font-medium">{mb.name}</span>
                </label>
              ))}
            </div>
            {selectedIds.length > 0 && (
              <p className="mt-1 text-xs text-slate-400">
                {selectedIds.length} {t('জন নির্বাচিত', 'selected')}
                {amount && parseFloat(amount) > 0 && (
                  <span className="ml-1">— {t('প্রতিজন', 'each')}: {money(parseFloat(amount) / selectedIds.length)}</span>
                )}
              </p>
            )}
          </Field>
        )}

        {splitRule === 'equal' && amount && parseFloat(amount) > 0 && members.length > 0 && (
          <div className="rounded-xl bg-slate-50 px-3 py-2.5 text-xs text-slate-500">
            {t('প্রতিজন পাবেন', 'Each member pays')}:{' '}
            <span className="font-bold text-slate-700">{money(parseFloat(amount) / members.length)}</span>
            {' '}({members.length} {t('জন', 'members')})
          </div>
        )}

        <button
          className="btn-primary w-full"
          disabled={busy}
          onClick={submit}
        >
          {busy ? '…' : initial ? t('আপডেট করুন', 'Update') : t('যোগ করুন', 'Add expense')}
        </button>
      </div>
    </Modal>
  );
}
